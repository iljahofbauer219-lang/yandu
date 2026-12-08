/**
 * AI 资产转存端点（AI 生成图 / AI 生成视频永久托管）：
 * 桌面端在「确认并存入优品仓库」与 15 秒视频生成成功这两个最终保存时刻，
 * 把临时 URL / 本地文件字节上传至此处，换回 /ai-assets/{id}/{name} 永久 URL，
 * 使优品草稿与发布任务不再持有会过期的签名 OSS 链接或仅存本地的路径。
 *
 * 安全边界：与 /api/* 同源（nginx location / 反代 127.0.0.1:8787），公开托管沿用产品页的
 * CSP+sandbox 安全头；id 由服务端随机生成（不可枚举），文件名由服务端按序分配
 * （nn.ext，客户端无法借名注入路径）；id 允许 `..` 字符故读取时必须做 startsWith 越界防护。
 * 每次上传生成新 id 且内容永不覆盖，公开响应可放心 immutable 缓存。
 *
 * - POST /api/ai-assets                     旧客户端批量转存（登录 + product.edit）
 * - POST /api/ai-assets/uploads             创建单资产分块上传
 * - POST /api/ai-assets/uploads/:id/chunks   顺序追加 / 相同字节重放
 * - POST /api/ai-assets/uploads/:id/complete 校验长度和 SHA-256 后原子发布
 * - GET  /ai-assets/:id/:name               公开只读（无需登录）
 */
import crypto from 'node:crypto'
import { createReadStream } from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { config } from '../../config.js'
import { writeAudit } from '../../lib/audit.js'
import { httpError } from '../../lib/errors.js'
import { prisma } from '../../lib/prisma.js'
import { applyProductPageSecurityHeaders } from '../product-pages/sanitize.js'

const MAX_BODY_BYTES = 256 * 1024 * 1024
const MAX_ASSETS = 40
// 单资产 base64 上限：15 秒 1080p mp4 约 30MB，base64 膨胀 4/3 后留余量
const MAX_ASSET_BASE64_CHARS = 64 * 1024 * 1024

// base64url 字符集落在白名单内；注意 `..` 也在白名单内，读取端必须做 startsWith 越界防护
const ASSET_ID_PATTERN = /^[A-Za-z0-9._-]{1,120}$/
const ASSET_NAME_PATTERN = /^\d{2}\.(?:jpg|jpeg|png|webp|gif|avif|mp4)$/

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

const uploadSchema = z.object({
  assets: z.array(z.object({
    contentType: z.string().refine(value => Object.hasOwn(EXTENSION_BY_CONTENT_TYPE, value.toLowerCase()), 'contentType 仅支持 jpg/png/webp/gif/avif/mp4'),
    dataBase64: z.string().min(4).max(MAX_ASSET_BASE64_CHARS)
  })).min(1).max(MAX_ASSETS)
})

const MAX_UPLOAD_BYTES = 48 * 1024 * 1024
const MAX_CHUNK_CHARS = 48000
const UPLOAD_TTL_MS = 24 * 60 * 60 * 1000
// 按声明大小预占而非已写字节计数，避免大量空会话绕过磁盘上限。
const MAX_OWNER_UPLOADS = 16
const MAX_OWNER_BYTES = 192 * 1024 * 1024
const MAX_PENDING_UPLOADS = 256
const MAX_PENDING_BYTES = 1024 * 1024 * 1024
// 18 随机字节；与旧批量上传的 16 字符 ID 分离，禁止路径分隔符和点。
const UPLOAD_ID_PATTERN = /^[A-Za-z0-9_-]{24}$/

const initiateSchema = z.object({
  contentType: z.string().toLowerCase().refine(value => Object.hasOwn(EXTENSION_BY_CONTENT_TYPE, value), '不支持的资产类型'),
  sizeBytes: z.number().int().min(1).max(MAX_UPLOAD_BYTES),
  sha256: z.string().regex(/^[a-fA-F0-9]{64}$/).toLowerCase()
})
const chunkSchema = z.object({
  offset: z.number().int().min(0).max(MAX_UPLOAD_BYTES),
  chunk: z.string().min(4).max(MAX_CHUNK_CHARS)
})
type UploadMeta = z.infer<typeof initiateSchema> & {
  id: string
  orgId: string
  userId: string
  expiresAt: number
}

function assetsRoot(): string {
  return path.resolve(config.aiAssetsDir)
}

// 暂存必须位于资产挂载卷内，否则 Docker 跨卷 rename 会报 EXDEV。
function uploadsRoot(): string {
  return path.join(assetsRoot(), '.uploads')
}

// 单进程服务的按路径互斥：跨 Fastify 实例共享；清理与完成也必须持同一把锁。
// 全局 admission 锁只保护预占/清理，分块写入与哈希验证使用各自的 upload 锁。
const uploadLocks = new Map<string, Promise<void>>()
async function withUploadLock<T>(key: string, operation: () => Promise<T>): Promise<T> {
  const previous = uploadLocks.get(key) ?? Promise.resolve()
  let release!: () => void
  const pending = new Promise<void>(resolve => { release = resolve })
  uploadLocks.set(key, pending)
  await previous
  try {
    return await operation()
  } finally {
    if (uploadLocks.get(key) === pending) uploadLocks.delete(key)
    release()
  }
}

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === 'ENOENT'
}
async function readUploadMeta(dir: string): Promise<UploadMeta | undefined> {
  try {
    return JSON.parse(await fsp.readFile(path.join(dir, 'meta.json'), 'utf8')) as UploadMeta
  } catch (error) {
    // meta 只在创建时写一次；进程中断留下的半个 JSON 与无 meta 的孤儿同样回收。
    if (isMissing(error) || error instanceof SyntaxError) return undefined
    throw error
  }
}
function uploadName(meta: UploadMeta): string {
  return `01.${EXTENSION_BY_CONTENT_TYPE[meta.contentType]}`
}
function uploadUrl(meta: UploadMeta): string {
  return `/ai-assets/${meta.id}/${uploadName(meta)}`
}
function uploadId(request: FastifyRequest): string {
  const { id } = request.params as { id: string }
  if (!UPLOAD_ID_PATTERN.test(id)) throw httpError(404, 'NOT_FOUND', '上传不存在')
  return id
}

/** 在 upload 锁内读取；公开目录的存在本身即完成标记，不再写入公开文件。 */
async function ownedUpload(id: string, request: FastifyRequest) {
  const publishedDir = path.join(assetsRoot(), id)
  let dir = publishedDir
  let meta = await readUploadMeta(dir)
  const completed = !!meta
  if (!meta) {
    dir = path.join(uploadsRoot(), id)
    meta = await readUploadMeta(dir)
  }
  if (!meta || meta.orgId !== request.currentUser.orgId || meta.userId !== request.currentUser.id) {
    throw httpError(404, 'NOT_FOUND', '上传不存在')
  }
  if (!completed && meta.expiresAt <= Date.now()) {
    await fsp.rm(dir, { recursive: true, force: true })
    throw httpError(410, 'UPLOAD_EXPIRED', '上传已过期，请重新上传')
  }
  return { meta, dir, completed }
}

/** 在 admission 锁内调用；只扫描私有暂存，不触碰永久资产。 */
async function pendingUploads(): Promise<UploadMeta[]> {
  const active: UploadMeta[] = []
  for (const entry of await fsp.readdir(uploadsRoot(), { withFileTypes: true })) {
    if (!entry.isDirectory() || !UPLOAD_ID_PATTERN.test(entry.name)) continue
    const dir = path.join(uploadsRoot(), entry.name)
    await withUploadLock(dir, async () => {
      const meta = await readUploadMeta(dir)
      if (!meta || meta.expiresAt <= Date.now()) {
        // 无 meta 是创建过程意外中断的孤儿；admission 锁排除仍在创建的会话。
        await fsp.rm(dir, { recursive: true, force: true })
      } else {
        active.push(meta)
      }
    })
  }
  return active
}

async function createUpload(body: z.infer<typeof initiateSchema>, request: FastifyRequest): Promise<string> {
  return withUploadLock(uploadsRoot(), async () => {
    const active = await pendingUploads()
    const owned = active.filter(meta => meta.orgId === request.currentUser.orgId && meta.userId === request.currentUser.id)
    const reservedBytes = (items: UploadMeta[]) => items.reduce((sum, meta) => sum + meta.sizeBytes, 0)
    if (owned.length >= MAX_OWNER_UPLOADS || reservedBytes(owned) + body.sizeBytes > MAX_OWNER_BYTES
      || active.length >= MAX_PENDING_UPLOADS || reservedBytes(active) + body.sizeBytes > MAX_PENDING_BYTES) {
      throw httpError(429, 'UPLOAD_QUOTA_EXCEEDED', '未完成上传过多，请完成已有上传或等待过期清理')
    }
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const id = crypto.randomBytes(18).toString('base64url')
      if (await pathExists(path.join(assetsRoot(), id))) continue
      const dir = path.join(uploadsRoot(), id)
      try {
        await fsp.mkdir(dir, { mode: 0o700 })
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'EEXIST') continue
        throw error
      }
      try {
        const meta: UploadMeta = { ...body, id, orgId: request.currentUser.orgId,
          userId: request.currentUser.id, expiresAt: Date.now() + UPLOAD_TTL_MS }
        await fsp.writeFile(path.join(dir, uploadName(meta)), Buffer.alloc(0), { flag: 'wx' })
        await fsp.writeFile(path.join(dir, 'meta.json'), JSON.stringify(meta), { flag: 'wx' })
        return id
      } catch (error) {
        await fsp.rm(dir, { recursive: true, force: true })
        throw error
      }
    }
    throw httpError(500, 'ASSET_ID_EXHAUSTED', '生成资产标识失败，请重试')
  })
}

async function appendUploadChunk(id: string, request: FastifyRequest, offset: number, bytes: Buffer) {
  return withUploadLock(path.join(uploadsRoot(), id), async () => {
    const { meta, dir, completed } = await ownedUpload(id, request)
    if (offset + bytes.length > meta.sizeBytes) throw httpError(400, 'ASSET_TOO_LARGE', '分块超出声明的资产大小')
    const file = await fsp.open(path.join(dir, uploadName(meta)), completed ? 'r' : 'r+')
    try {
      const { size } = await file.stat()
      if (offset < size && offset + bytes.length <= size) {
        const existing = Buffer.alloc(bytes.length)
        let read = 0
        while (read < existing.length) {
          const { bytesRead } = await file.read(existing, read, existing.length - read, offset + read)
          if (!bytesRead) break
          read += bytesRead
        }
        if (read !== bytes.length || !existing.equals(bytes)) throw httpError(409, 'CHUNK_CONFLICT', '重复分块与已存内容不同')
        return { offset: size }
      }
      if (completed || offset !== size) throw httpError(409, 'INVALID_OFFSET', '分块偏移必须等于已接收字节数')
      try {
        let written = 0
        while (written < bytes.length) {
          const { bytesWritten } = await file.write(bytes, written, bytes.length - written, offset + written)
          if (!bytesWritten) throw new Error('无法写入资产分块')
          written += bytesWritten
        }
      } catch (error) {
        // 写盘失败回滚本次追加；重放分支从不 write/truncate，完成后仅以 r 打开。
        await file.truncate(size)
        throw error
      }
      return { offset: size + bytes.length }
    } finally {
      await file.close()
    }
  })
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await fsp.access(target)
    return true
  } catch {
    return false
  }
}

async function allocateAssetId(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = crypto.randomBytes(12).toString('base64url')
    if (!(await pathExists(path.join(assetsRoot(), candidate)))) return candidate
  }
  throw httpError(500, 'ASSET_ID_EXHAUSTED', '生成资产标识失败，请重试')
}

/** 登录态路由：AI 生成图/视频最终保存时的批量转存 */
export async function aiAssetRoutes(app: FastifyInstance) {
  app.addHook('preHandler', app.authenticate)
  await fsp.mkdir(assetsRoot(), { recursive: true })
  await fsp.mkdir(uploadsRoot(), { recursive: true, mode: 0o700 })
  const sweep = () => withUploadLock(uploadsRoot(), pendingUploads)
  await sweep()
  // 无后续请求也回收过期暂存；关闭 Fastify 时撤销定时器并等待正在进行的清理。
  let sweeping: Promise<unknown> | undefined
  const cleanupTimer = setInterval(() => {
    if (sweeping) return
    sweeping = sweep().catch(error => app.log.error(error, 'AI 上传暂存清理失败')).finally(() => { sweeping = undefined })
  }, 60 * 60 * 1000)
  cleanupTimer.unref()
  app.addHook('onClose', async () => {
    clearInterval(cleanupTimer)
    await sweeping
  })

  app.post('/uploads', {
    bodyLimit: 4096,
    preHandler: [app.requirePermission('product.edit')]
  }, async request => ({ id: await createUpload(initiateSchema.parse(request.body), request) }))

  app.post('/uploads/:id/chunks', {
    bodyLimit: 64 * 1024,
    preHandler: [app.requirePermission('product.edit')]
  }, async request => {
    const id = uploadId(request)
    const { offset, chunk } = chunkSchema.parse(request.body)
    const bytes = Buffer.from(chunk, 'base64')
    // Node 的解码器默认容忍无效字符/缺失填充；只接受规范 base64，避免静默损坏。
    if (bytes.toString('base64') !== chunk) throw httpError(400, 'INVALID_CHUNK', '分块不是合法的 base64')
    return appendUploadChunk(id, request, offset, bytes)
  })

  app.post('/uploads/:id/complete', {
    bodyLimit: 4096,
    preHandler: [app.requirePermission('product.edit')]
  }, async request => {
    const id = uploadId(request)
    return withUploadLock(path.join(uploadsRoot(), id), async () => {
      const { meta, dir, completed } = await ownedUpload(id, request)
      const url = uploadUrl(meta)
      if (completed) return { url }
      const file = path.join(dir, uploadName(meta))
      if ((await fsp.stat(file)).size !== meta.sizeBytes) throw httpError(409, 'UPLOAD_INCOMPLETE', '资产尚未上传完整')
      const hash = crypto.createHash('sha256')
      for await (const chunk of createReadStream(file)) hash.update(chunk)
      if (hash.digest('hex') !== meta.sha256) throw httpError(400, 'ASSET_HASH_MISMATCH', '资产 SHA-256 校验失败，请重新上传')
      // 审计失败保持私有并允许重试；完成目录原子发布后，重试不再写文件或重复审计。
      await writeAudit(prisma, {
        orgId: meta.orgId, userId: meta.userId, action: 'ai-asset.upload',
        targetType: 'ai-asset', targetId: id, detail: { count: 1, sizeBytes: meta.sizeBytes }, ip: request.ip
      })
      await fsp.rename(dir, path.join(assetsRoot(), id))
      return { url }
    })
  })

  app.post('/', {
    bodyLimit: MAX_BODY_BYTES,
    preHandler: [app.requirePermission('product.edit')]
  }, async request => {
    const body = uploadSchema.parse(request.body)
    const orgId = request.currentUser.orgId
    const id = await allocateAssetId()
    const dir = path.join(assetsRoot(), id)
    await fsp.mkdir(dir, { recursive: true })
    const items: Array<{ name: string; contentType: string; sizeBytes: number; url: string }> = []
    try {
      let index = 0
      for (const asset of body.assets) {
        const ext = EXTENSION_BY_CONTENT_TYPE[asset.contentType.toLowerCase()]
        const name = `${String(++index).padStart(2, '0')}.${ext}`
        const buffer = Buffer.from(asset.dataBase64, 'base64')
        if (!buffer.length) throw httpError(400, 'INVALID_ASSET', '资产内容为空')
        await fsp.writeFile(path.join(dir, name), buffer)
        items.push({ name, contentType: asset.contentType, sizeBytes: buffer.length, url: `/ai-assets/${id}/${name}` })
      }
      await fsp.writeFile(path.join(dir, 'meta.json'), JSON.stringify({
        id, orgId, userId: request.currentUser.id, uploadedAt: new Date().toISOString(), assets: items
      }, null, 2), 'utf8')
    } catch (error) {
      await fsp.rm(dir, { recursive: true, force: true })
      throw error
    }
    await writeAudit(prisma, {
      orgId,
      userId: request.currentUser.id,
      action: 'ai-asset.upload',
      targetType: 'ai-asset',
      targetId: id,
      detail: { count: items.length, sizeBytes: items.reduce((sum, item) => sum + item.sizeBytes, 0) },
      ip: request.ip
    })
    return { id, items }
  })
}

/** 公共只读路由：AI 资产静态托管（无需登录） */
export async function aiAssetPublicRoutes(app: FastifyInstance) {
  app.get('/ai-assets/:id/:name', async (request: FastifyRequest, reply: FastifyReply) => {
    const { id, name } = request.params as { id: string; name: string }
    const file = path.resolve(assetsRoot(), id, name)
    if (id === '.uploads' || !ASSET_ID_PATTERN.test(id) || !ASSET_NAME_PATTERN.test(name)
      || !file.startsWith(assetsRoot() + path.sep) || !(await pathExists(file))) {
      throw httpError(404, 'NOT_FOUND', '资源不存在')
    }
    applyProductPageSecurityHeaders((header, value) => reply.header(header, value))
    reply.header('content-type', CONTENT_TYPE_BY_EXT[path.extname(name).toLowerCase()] ?? 'application/octet-stream')
    // id 一次性分配且内容永不覆盖，可放心 immutable；nosniff 由安全头统一携带
    reply.header('cache-control', 'public, max-age=31536000, immutable')
    return reply.send(await fsp.readFile(file))
  })
}
