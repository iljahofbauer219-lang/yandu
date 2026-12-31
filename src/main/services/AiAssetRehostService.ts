/**
 * AI 资产转存：把 AI 生成图 / 生成视频的字节上传到自有服务器 /api/ai-assets，
 * 换回 /ai-assets/{id}/{name} 永久 URL。两个时机调用：
 * ①大模型出图 / 出视频当刻（permanentizeGeneratedMediaUrls，见 image:generate、视频工作室）；
 * ②最终保存时刻（存入优品仓库、发布视频生成）。中间环节的临时 URL / 本地路径不受影响。
 *
 * 生成资产先私有落盘并校验，再转存；恢复 API 逐项返回状态，严格包装器拒绝未转存结果。
 * 旧保存入口仍以 warnings 返回非认证失败并保留原 URL；视频沿用旧分块上传。
 *
 * 安全边界：本地路径只接受本应用自己写出的资源——cross-media 协议的 local 主机
 * 限 userData/ebay-local-products 之内、project 主机限其自身工作区之内（与
 * protocol.handle('cross-media') 同一套越权口径）；data: 与 http(s): 直读字节。
 */
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { app, net } from 'electron'

export interface AiAssetRehostResult {
  /** 原始 URL → 服务器永久 URL（仅成功转存的条目） */
  map: Record<string, string>
  /** 中文警告；部分失败时逐条，整体失败时一条 */
  warnings: string[]
}

/** 上传被服务器判为未认证（401）：调用方应转成 SERVER_SESSION_EXPIRED 让渲染端刷新令牌重试 */
export class AiAssetAuthError extends Error {}

export interface AiAssetRehostOptions {
  serverUrl: string
  accessToken: string
  urls: string[]
  /** 整体失败时中文警告的后半句；默认按「保存」口径描述 */
  failureHint?: string
}

const MAX_ASSETS = 40
const DOWNLOAD_TIMEOUT_MS = 120_000
const UPLOAD_TIMEOUT_MS = 240_000

// 生产服务端为自签证书：Node 全局 fetch 会拒证书，须走 Electron net.fetch（Chromium 栈，尊重 setCertificateVerifyProc 钉扎）
function resolveHttpFetch(): (input: string, init?: RequestInit) => Promise<Response> {
  try {
    if (net && typeof net.fetch === 'function') return (input, init) => net.fetch(input, init)
  } catch { /* 单测 electron mock 未导出 net 时回退全局 fetch */ }
  return (input, init) => globalThis.fetch(input, init)
}

const EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'video/mp4': 'mp4'
}

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif',
  '.mp4': 'video/mp4'
}

interface LoadedAsset {
  contentType: string
  buffer: Buffer
}

function extensionContentType(value: string): string {
  return CONTENT_TYPE_BY_EXT[path.extname(value).toLowerCase()] ?? ''
}

function normalizeContentType(candidate: string, url: string): string {
  const clean = candidate.trim().toLowerCase()
  if (Object.hasOwn(EXTENSION_BY_CONTENT_TYPE, clean)) return clean
  try {
    return extensionContentType(new URL(url).pathname)
  } catch {
    return ''
  }
}

/**
 * cross-media://local/<encoded abs>（限 ebay-local-products 内）、
 * cross-media://project/<encoded workspace>/<encoded rel>（限工作区内）→ 绝对路径；其余返回 null
 */
function resolveLocalAssetPath(value: string): string | null {
  if (!value.startsWith('cross-media://')) return null
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.hostname === 'local') {
    const root = path.join(app.getPath('userData'), 'ebay-local-products')
    const decoded = decodeURIComponent(url.pathname.slice(1))
    const filePath = path.resolve(root, path.isAbsolute(decoded) ? path.relative(root, decoded) : decoded)
    return filePath.startsWith(`${root}${path.sep}`) ? filePath : null
  }
  if (url.hostname === 'project') {
    const segments = decodeURIComponent(url.pathname).replace(/^\/+/, '').split('/')
    if (segments.length < 2) return null
    const workspacePath = path.resolve(segments[0])
    const filePath = path.resolve(workspacePath, segments.slice(1).join('/'))
    return filePath.startsWith(`${workspacePath}${path.sep}`) ? filePath : null
  }
  return null
}

async function loadAsset(url: string): Promise<LoadedAsset> {
  if (url.startsWith('data:')) {
    const match = /^data:([^;,]*)(;base64)?,([\s\S]*)$/.exec(url)
    if (!match) throw new Error('data URL 格式不合法')
    const buffer = match[2]
      ? Buffer.from(match[3], 'base64')
      : Buffer.from(decodeURIComponent(match[3]), 'utf8')
    if (!buffer.length) throw new Error('data URL 内容为空')
    const contentType = normalizeContentType(match[1], '')
    if (!contentType) throw new Error(`不支持的资源类型：${match[1] || '未知'}`)
    return { contentType, buffer }
  }
  const localPath = resolveLocalAssetPath(url)
  if (localPath) {
    const buffer = await fsp.readFile(localPath)
    if (!buffer.length) throw new Error('本地文件内容为空')
    const contentType = normalizeContentType(extensionContentType(localPath), url)
    if (!contentType) throw new Error(`不支持的资源类型：${path.extname(localPath) || '未知'}`)
    return { contentType, buffer }
  }
  if (!/^https?:\/\//i.test(url)) throw new Error('无法识别的地址协议')
  const response = await resolveHttpFetch()(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS), headers: { 'User-Agent': 'Mozilla/5.0' } })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const buffer = Buffer.from(await response.arrayBuffer())
  if (!buffer.length) throw new Error('下载内容为空')
  const header = (response.headers.get('content-type') || '').split(';')[0].toLowerCase()
  const contentType = normalizeContentType(header || extensionContentType(url), url)
  if (!contentType) throw new Error(`不支持的资源类型：${header || path.extname(url) || '未知'}`)
  return { contentType, buffer }
}

async function postAssetChunk(url: string, accessToken: string, payload: unknown, retryable: boolean): Promise<{ id?: string; url?: string }> {
  const body = gzipSync(Buffer.from(JSON.stringify(payload)))
  for (let attempt = 0; ; attempt += 1) {
    let response: Response
    try {
      response = await resolveHttpFetch()(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'content-encoding': 'gzip', authorization: `Bearer ${accessToken}` },
        body,
        signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS)
      })
    } catch (error) {
      if (retryable && attempt < 2) continue
      throw error
    }
    if (response.status === 401) throw new AiAssetAuthError('SERVER_SESSION_EXPIRED：登录会话已过期')
    if (!response.ok) {
      const detail = await response.json().catch(() => null) as { message?: string } | null
      if (retryable && attempt < 2 && [408, 502, 503, 504].includes(response.status)) continue
      throw new Error(`HTTP ${response.status}${detail?.message ? `：${detail.message}` : ''}`)
    }
    return await response.json() as { id?: string; url?: string }
  }
}

async function uploadAssets(serverUrl: string, accessToken: string, assets: LoadedAsset[]): Promise<string[]> {
  const urls: string[] = []
  for (const asset of assets) {
    if (asset.buffer.length > 48 * 1024 * 1024) throw new Error('单个 AI 资产超过 48MB 上限')
    const root = `${serverUrl}/api/ai-assets/uploads`
    const created = await postAssetChunk(root, accessToken, {
      contentType: asset.contentType,
      sizeBytes: asset.buffer.length,
      sha256: createHash('sha256').update(asset.buffer).digest('hex')
    }, false)
    if (!created.id || !/^[A-Za-z0-9_-]+$/.test(created.id)) throw new Error('转存响应缺少有效上传标识')
    for (let offset = 0; offset < asset.buffer.length; offset += 36_000) {
      await postAssetChunk(`${root}/${created.id}/chunks`, accessToken, {
        offset, chunk: asset.buffer.subarray(offset, offset + 36_000).toString('base64')
      }, true)
    }
    const completed = await postAssetChunk(`${root}/${created.id}/complete`, accessToken, {}, true)
    if (!completed.url || !completed.url.startsWith(`/ai-assets/${created.id}/`)) throw new Error('转存响应缺少有效永久地址')
    urls.push(new URL(completed.url, `${serverUrl}/`).toString())
  }
  return urls
}

export async function rehostAiAssetUrls(options: AiAssetRehostOptions): Promise<AiAssetRehostResult> {
  const serverUrl = options.serverUrl.replace(/\/+$/, '')
  const permanentPrefix = `${serverUrl}/ai-assets/`
  const map: Record<string, string> = {}
  const warnings: string[] = []
  const targets = [...new Set(options.urls.filter(Boolean))].filter(url => !url.startsWith(permanentPrefix))
  console.info(`[ai-asset] 转存入口：候选 ${options.urls.filter(Boolean).length} 个，需转存 ${targets.length} 个，令牌${options.accessToken ? '已带' : '缺失'}，永久前缀 ${permanentPrefix}`)
  if (!targets.length || !options.accessToken) return { map, warnings }

  const loaded: Array<{ url: string; asset: LoadedAsset }> = []
  for (const url of targets) {
    try {
      loaded.push({ url, asset: await loadAsset(url) })
    } catch (error) {
      const message = error instanceof Error ? error.message : '未知错误'
      console.warn(`[ai-asset] 取字节失败（${message}）：${url.slice(0, 90)}`)
      warnings.push(`1 张资产转存失败（${message}），已保留原地址`)
    }
  }
  if (!loaded.length) return { map, warnings }

  try {
    const serverUrls = await uploadAssets(serverUrl, options.accessToken, loaded.map(entry => entry.asset))
    loaded.forEach((entry, index) => { map[entry.url] = serverUrls[index] })
    console.info(`[ai-asset] 转存成功 ${serverUrls.length} 个 → ${serverUrls.join(' , ')}`)
  } catch (error) {
    if (error instanceof AiAssetAuthError) throw error
    const message = error instanceof Error ? error.message : '未知错误'
    console.warn(`[ai-asset] 上传失败：${message}`)
    warnings.push(`AI 资产转存到自有服务器失败（${message}），${options.failureHint ?? '本次保存仍使用原地址'}`)
  }
  return { map, warnings }
}

export interface GeneratedMediaRecoveryOptions {
  serverUrl: string
  accessToken: string
  urls: string[]
  taskId?: string
  /** 用户重试时核实永久资产是否仍可访问；生成流程默认不额外探测。 */
  verifyStored?: boolean
}

export interface GeneratedMediaRecoveryItem {
  sourceUrl: string
  /** 未完成时为空，绝不将厂商临时地址冒充永久地址。 */
  url: string
  status: 'STORED' | 'PENDING' | 'MISSING'
  error?: string
}

interface RecoveryManifest {
  version: 1
  sourceUrl: string
  taskId?: string
  contentType?: string
  sha256?: string
  destinations: Record<string, string>
  /** 按服务器保留被替换的永久 URL，供尚未同步数据库的调用方反查。 */
  aliases?: Record<string, string[]>
}

function serverDestination(value: string): string {
  const url = new URL(value)
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error('服务器地址无效')
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}`
}

/** 只认可配置服务器的规范资产路径，不按厂商域名黑名单猜测所有权。 */
export function isServerHostedAiAsset(value: string, serverUrl: string): boolean {
  try {
    const destination = serverDestination(serverUrl)
    const url = new URL(value)
    if (url.username || url.password || url.search || url.hash) return false
    const prefix = `${destination}/ai-assets/`
    return url.href.startsWith(prefix) && /^[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\.[A-Za-z0-9]+$/.test(url.href.slice(prefix.length))
  } catch { return false }
}

const recoveryLocks = new Map<string, Promise<unknown>>()
const checksum = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex')
const isAbsent = (error: unknown) => (error as NodeJS.ErrnoException)?.code === 'ENOENT'

/** 同目录 rename + fsync；私有文件不含登录令牌，不输出签名源地址。 */
async function atomicRecoveryWrite(filePath: string, contents: string | Buffer): Promise<void> {
  const temporary = `${filePath}.${randomUUID()}.tmp`
  try {
    const file = await fsp.open(temporary, 'wx', 0o600)
    try { await file.writeFile(contents); await file.sync() } finally { await file.close() }
    await fsp.rename(temporary, filePath)
    // Windows 不支持对目录 fsync；文件内容仍已同步并原子替换。
    if (process.platform !== 'win32') {
      const directory = await fsp.open(path.dirname(filePath), 'r')
      try { await directory.sync() } finally { await directory.close() }
    }
  } finally { await fsp.unlink(temporary).catch(() => undefined) }
}

/** 单次限时 HEAD，不携带登录令牌、不跟随跳转，不将错误页当作图片。 */
async function verifyStoredAsset(url: string): Promise<{ status: 'STORED' | 'MISSING' | 'PENDING'; error?: string }> {
  try {
    const response = await resolveHttpFetch()(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(15_000) })
    if (response.status === 404 || response.status === 410) return { status: 'MISSING' }
    const mime = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
    if (response.status === 200 && /^(image|video)\/[a-z0-9.+-]+$/.test(mime)) return { status: 'STORED' }
    return { status: 'PENDING', error: response.status === 401 || response.status === 403
      ? `服务器图片访问被拒绝（${response.status}），已保留恢复记录，请检查登录与访问权限后重试`
      : `暂时无法确认服务器图片可用（HTTP ${response.status}${response.status === 200 ? '，响应不是图片或视频' : ''}），已保留恢复记录，请稍后重试` }
  } catch {
    return { status: 'PENDING', error: '服务器图片检查超时或网络异常，已保留恢复记录，请检查网络后重试' }
  }
}

/** 完整遍历合法 manifest，精确匹配当前服务器的 URL 或历史别名，不猜测来源。 */
async function findRecoverySource(root: string, destination: string, stored: string): Promise<string | undefined> {
  try {
    const directory = await fsp.opendir(root)
    for await (const entry of directory) {
      if (!entry.isFile() || !/^[a-f0-9]{64}\.json$/.test(entry.name)) continue
      const filePath = path.join(root, entry.name)
      try {
        const manifest = JSON.parse(await fsp.readFile(filePath, 'utf8')) as RecoveryManifest
        if (manifest.version === 1 && typeof manifest.sourceUrl === 'string' &&
            entry.name === `${checksum(manifest.sourceUrl)}.json` &&
            !isServerHostedAiAsset(manifest.sourceUrl, destination) &&
            (manifest.destinations?.[destination] === stored ||
              (Array.isArray(manifest.aliases?.[destination]) && manifest.aliases[destination].includes(stored)))) return manifest.sourceUrl
      } catch { /* 损坏记录不能充当来源，继续扫描。 */ }
    }
  } catch (error) { if (!isAbsent(error)) throw error }
  return undefined
}

async function recoverOne(options: GeneratedMediaRecoveryOptions, sourceUrl: string, root: string, knownMissing?: string): Promise<GeneratedMediaRecoveryItem> {
  const pending = (error: string): GeneratedMediaRecoveryItem => ({ sourceUrl, url: '', status: 'PENDING', error })
  let stage: 'local' | 'download' | 'upload' = 'local'
  try {
    await fsp.mkdir(root, { recursive: true, mode: 0o700 })
    await fsp.chmod(root, 0o700)
    const key = checksum(sourceUrl)
    const manifestPath = path.join(root, `${key}.json`)
    const bytesPath = path.join(root, `${key}.bin`)
    let manifest: RecoveryManifest
    try {
      manifest = JSON.parse(await fsp.readFile(manifestPath, 'utf8')) as RecoveryManifest
      if (manifest.version !== 1 || manifest.sourceUrl !== sourceUrl || !manifest.destinations ||
          typeof manifest.destinations !== 'object' || Array.isArray(manifest.destinations)) return pending('本地恢复记录校验失败，已停止上传')
    } catch (error) {
      if (!isAbsent(error)) return pending('本地恢复记录校验失败，已停止上传')
      manifest = { version: 1, sourceUrl, taskId: options.taskId, destinations: {} }
      await atomicRecoveryWrite(manifestPath, JSON.stringify(manifest))
    }
    let missingStored = Boolean(knownMissing)
    // 核实缓存地址必须在下载之前；服务器丢失的资产只可用已校验的本机副本修复。
    if (options.verifyStored) {
      const destination = serverDestination(options.serverUrl)
      const stored = manifest.destinations[destination]
      if (typeof stored === 'string' && isServerHostedAiAsset(stored, destination)) {
        const checked = stored === knownMissing ? { status: 'MISSING' as const } : await verifyStoredAsset(stored)
        if (checked.status === 'STORED') return { sourceUrl, url: stored, status: 'STORED' }
        if (checked.status === 'PENDING') return pending(checked.error!)
        missingStored = true
      }
    }
    let asset: LoadedAsset | undefined
    try {
      const buffer = await fsp.readFile(bytesPath)
      if (!buffer.length || checksum(buffer) !== manifest.sha256 || !manifest.contentType ||
          !Object.hasOwn(EXTENSION_BY_CONTENT_TYPE, manifest.contentType)) return pending('本地图片字节校验失败，已停止上传；请保留恢复目录')
      asset = { buffer, contentType: manifest.contentType }
    } catch (error) { if (!isAbsent(error)) throw error }

    // 先救回字节，再检查服务器配置和令牌；登录失效不能丢失刚生成的图片。
    if (!asset) {
      if (missingStored) return { sourceUrl, url: '', status: 'MISSING', error: '服务器图片已丢失，本机暂无可恢复字节，请手动补充原图片' }
      stage = 'download'
      asset = await loadAsset(sourceUrl)
      stage = 'local'
      manifest.sha256 = checksum(asset.buffer)
      manifest.contentType = asset.contentType
      // 先落 checksum，再原子落字节，避免崩溃留下无法验证的孤立字节。
      await atomicRecoveryWrite(manifestPath, JSON.stringify(manifest))
      await atomicRecoveryWrite(bytesPath, asset.buffer)
    }
    const destination = serverDestination(options.serverUrl)
    // 失败或未登录时仍保留旧映射供下次精确反查，但不能把已确认丢失的地址当作成功。
    const stored = manifest.destinations[destination]
    if (!missingStored && typeof stored === 'string' && isServerHostedAiAsset(stored, destination)) return { sourceUrl, url: stored, status: 'STORED' }
    if (!options.accessToken) return pending('SERVER_SESSION_EXPIRED：未登录砚都服务器，图片已安全保存在本机，请登录后重试转存')
    stage = 'upload'
    const [url] = await uploadAssets(destination, options.accessToken, [asset])
    if (!isServerHostedAiAsset(url, destination)) return pending('服务器返回的永久图片地址校验失败，图片已保存在本机')
    if (typeof stored === 'string' && stored !== url && isServerHostedAiAsset(stored, destination)) {
      const aliases = Array.isArray(manifest.aliases?.[destination]) ? manifest.aliases[destination] : []
      manifest.aliases = { ...manifest.aliases, [destination]: [...new Set([...aliases, stored])] }
    }
    manifest.destinations[destination] = url
    stage = 'local'
    await atomicRecoveryWrite(manifestPath, JSON.stringify(manifest))
    return { sourceUrl, url, status: 'STORED' }
  } catch (error) {
    // 不透传网络异常文本：其中可能带签名 URL、令牌或服务器响应内容。
    const status = error instanceof Error ? /^HTTP (\d{3})\b/.exec(error.message)?.[1] : undefined
    if (stage === 'download' && (status === '403' || status === '404')) return { sourceUrl, url: '', status: 'MISSING', error: `原图片地址已失效（${status}），本机暂无可恢复字节` }
    if (error instanceof AiAssetAuthError) return pending('SERVER_SESSION_EXPIRED：登录会话已过期，图片已安全保存在本机，请登录后重试转存')
    if (stage === 'download') return pending('暂时无法下载原图片，恢复记录已保存，请稍后重试')
    if (stage === 'upload') return pending(`图片已安全保存在本机，服务器转存失败${status ? `（${status}）` : ''}，请稍后重试`)
    return pending('本地恢复记录读写失败或服务器配置无效，未完成转存，请检查磁盘与配置后重试')
  }
}

/** 仅下载、落盘与转存现有资产，绝不重新调用生成模型。 */
export async function recoverGeneratedMediaUrls(options: GeneratedMediaRecoveryOptions): Promise<{ items: GeneratedMediaRecoveryItem[] }> {
  const urls = [...new Set(options.urls.filter(url => typeof url === 'string' && Boolean(url.trim())))]
  if (!urls.length) return { items: [] }
  const root = path.join(app.getPath('userData'), 'ebay-local-products', 'ai-recovery')
  const items = await Promise.all(urls.map(async (sourceUrl): Promise<GeneratedMediaRecoveryItem> => {
    let originalSource = sourceUrl
    let knownMissing: string | undefined
    if (isServerHostedAiAsset(sourceUrl, options.serverUrl)) {
      if (!options.verifyStored) return { sourceUrl, url: sourceUrl, status: 'STORED' }
      const checked = await verifyStoredAsset(sourceUrl)
      if (checked.status !== 'MISSING') return { sourceUrl, url: checked.status === 'STORED' ? sourceUrl : '', ...checked }
      try {
        const found = await findRecoverySource(root, serverDestination(options.serverUrl), sourceUrl)
        if (!found) return { sourceUrl, url: '', status: 'MISSING', error: '服务器图片已丢失，本机未找到对应的原始图片恢复记录，请手动补充原图片' }
        originalSource = found
        knownMissing = sourceUrl
      } catch {
        return { sourceUrl, url: '', status: 'PENDING', error: '本地图片恢复记录无法读取，请检查磁盘权限后重试' }
      }
    }
    // 永久地址与原始来源共用同一把锁，避免同时改写恢复记录。
    const key = path.join(root, checksum(originalSource))
    const previous = recoveryLocks.get(key) ?? Promise.resolve()
    const current = previous.catch(() => undefined).then(() => recoverOne(options, originalSource, root, knownMissing))
    recoveryLocks.set(key, current)
    const result = await current.finally(() => { if (recoveryLocks.get(key) === current) recoveryLocks.delete(key) })
    return { ...result, sourceUrl }
  }))
  return { items }
}

// 转存失败不能把临时链接作为生成成功结果交给渲染器持久化。
export async function permanentizeGeneratedMediaUrls(options: GeneratedMediaRecoveryOptions): Promise<{ urls: string[]; warnings: string[] }> {
  const { items } = await recoverGeneratedMediaUrls(options)
  const failed = items.filter(item => item.status !== 'STORED')
  if (failed.length) {
    const message = failed.map(item => item.error).join('；')
    if (message.includes('SERVER_SESSION_EXPIRED')) throw new AiAssetAuthError(message)
    throw new Error(message || 'AI 图片转存未完成，未保存厂商临时链接')
  }
  return { urls: items.map(item => item.url), warnings: [] }
}

/** 15 秒视频生成成功后的单文件转存：filePath 限 userData/ebay-videos 之内（与视频服务写出目录一致） */
export async function rehostVideoFileToServer(options: {
  serverUrl: string
  accessToken: string
  filePath: string
}): Promise<{ serverUrl?: string; warning?: string }> {
  const root = path.join(app.getPath('userData'), 'ebay-videos')
  const resolved = path.resolve(options.filePath)
  if (!options.accessToken) return { warning: '未登录砚都服务器，视频仍存放在本机（换机或清理后无法播放）；请重新登录砚都账号后重新生成' }
  if (!resolved.startsWith(`${root}${path.sep}`)) return { warning: '视频文件不在系统视频目录内，跳过转存' }
  try {
    const buffer = await fsp.readFile(resolved)
    if (!buffer.length) throw new Error('视频文件内容为空')
    const contentType = normalizeContentType(extensionContentType(resolved), '')
    if (!contentType) throw new Error(`不支持的资源类型：${path.extname(resolved) || '未知'}`)
    const serverUrls = await uploadAssets(options.serverUrl.replace(/\/+$/, ''), options.accessToken, [{ contentType, buffer }])
    return { serverUrl: serverUrls[0] }
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知错误'
    return { warning: `视频转存自有服务器失败（${message}），本机文件仍可用` }
  }
}
