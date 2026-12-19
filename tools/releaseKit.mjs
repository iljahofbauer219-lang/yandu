/**
 * 发版纯函数：版本递增、win 交叉构建参数、运行时校验、下载页渲染。
 * 抽成模块是为了让 vitest 能钉住这些判定，避免错了要等发版当天才暴露。
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'

const SEMVER = /^\d+\.\d+\.\d+$/
const KINDS = ['patch', 'minor', 'major']

export function bumpSemver(version, kind) {
  if (!SEMVER.test(String(version))) throw new Error(`版本号非法：${version}`)
  if (!KINDS.includes(kind)) throw new Error(`递增段位非法：${kind}`)
  const [major, minor, patch] = String(version).split('.').map(Number)
  if (kind === 'major') return `${major + 1}.0.0`
  if (kind === 'minor') return `${major}.${minor + 1}.0`
  return `${major}.${minor}.${patch + 1}`
}

// yml 里 electronDist: node_modules/electron/dist 在 mac 上是 darwin 运行时，
// win 目标必须显式覆盖到真正的 win 运行时，否则 win-unpacked 里没有 electron.exe 可改名
export function winBuildArgs(root, runtimeDir = path.join(root, '.cache', 'electron-win32-x64')) {
  return ['--win', '--x64', '--publish', 'never', `--config.electronDist=${runtimeDir}`]
}

export function verifySha256(expected, actual) {
  const left = String(expected ?? '').trim().toLowerCase()
  const right = String(actual ?? '').trim().toLowerCase()
  return Boolean(left) && left === right
}

export function releaseArtifactProblems(target, version, releaseDir) {
  if (target !== 'win') return []
  const base = `YanduCrossBorder-Setup-${version}.exe`
  const problems = []
  for (const name of [base, `${base}.blockmap`]) {
    if (!fs.existsSync(path.join(releaseDir, name))) problems.push(`缺少 ${name}`)
  }
  if (problems.length) return problems
  try {
    const map = JSON.parse(gunzipSync(fs.readFileSync(path.join(releaseDir, `${base}.blockmap`))).toString('utf8'))
    if (!Array.isArray(map.files) || map.files.length === 0) return [`${base}.blockmap 没有文件块`]
    const valid = map.version === '2' && map.files.every(file =>
      file && typeof file.name === 'string' && file.name.length > 0 &&
      Number.isSafeInteger(file.offset) && file.offset >= 0 &&
      Array.isArray(file.checksums) && Array.isArray(file.sizes) &&
      file.checksums.length > 0 && file.checksums.length === file.sizes.length &&
      file.checksums.every(checksum => typeof checksum === 'string' && checksum.length > 0) &&
      file.sizes.every(size => Number.isSafeInteger(size) && size > 0)
    )
    if (!valid) return [`${base}.blockmap 文件块字段无效`]
  } catch {
    return [`${base}.blockmap 无法解析`]
  }
  return []
}

export function feedBackupName(feed, version) {
  if (!['latest.yml', 'latest-mac.yml'].includes(feed) || !SEMVER.test(String(version))) {
    throw new Error(`更新清单备份参数非法：${feed} ${version}`)
  }
  return `/root/${feed}.bak-${version}`
}

export function remoteVerificationNames(files) {
  return files.filter(name => name !== 'latest.yml' && name !== 'latest-mac.yml')
}

export function windowsFeedProblems(feedText, version, bytes) {
  const name = `YanduCrossBorder-Setup-${version}.exe`
  const entries = [...feedText.matchAll(/^[ \t]*- url:[ \t]*(\S+)[ \t]*\n[ \t]*sha512:[ \t]*(\S+)[ \t]*\n[ \t]*size:[ \t]*(\d+)[ \t]*$/gm)]
  const selected = entries.filter(entry => entry[1] === name)
  if (selected.length === 0) return [`latest.yml 缺少 ${name} 的完整 sha512/size 条目`]
  const expected = crypto.createHash('sha512').update(bytes).digest('base64')
  const problems = []
  if (selected.some(entry => entry[2] !== expected)) problems.push(`latest.yml ${name} 的 sha512 与本地安装包不一致`)
  if (selected.some(entry => Number(entry[3]) !== bytes.length)) problems.push(`latest.yml ${name} 的 size 与本地安装包不一致`)
  const topLevel = feedText.match(/^path:[ \t]*(\S+)[ \t]*\nsha512:[ \t]*(\S+)[ \t]*$/m)
  if (!topLevel || topLevel[1] !== name || topLevel[2] !== expected) problems.push('latest.yml path/sha512 与本次安装包不一致')
  return problems
}

export async function verifyRemoteArtifacts(baseUrl, artifacts, fetchImpl = fetch) {
  const problems = []
  for (const { name, bytes } of artifacts) {
    const url = new URL(name, baseUrl).href
    const range = await fetchImpl(url, { headers: { Range: 'bytes=0-15' }, signal: AbortSignal.timeout(120_000) })
    if (range.status !== 206) {
      problems.push(`${name} 不支持分段下载（期望 HTTP 206）`)
      continue
    }
    if ((await range.arrayBuffer()).byteLength !== Math.min(16, bytes.length)) {
      problems.push(`${name} 分段响应长度不符`)
      continue
    }
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(600_000) })
    if (!response.ok) {
      problems.push(`${name} 公网读取失败（HTTP ${response.status}）`)
      continue
    }
    const remote = Buffer.from(await response.arrayBuffer())
    const digest = buffer => crypto.createHash('sha512').update(buffer).digest('base64')
    if (digest(remote) !== digest(bytes)) problems.push(`${name} 公网 SHA512 与本地不一致`)
  }
  return problems
}

export function renderDownloadPage(template, versions) {
  const win = String(versions?.win ?? '')
  const mac = String(versions?.mac ?? '')
  if (!SEMVER.test(win) || !SEMVER.test(mac)) throw new Error(`下载页版本非法：win=${win} mac=${mac}`)
  if (!template.includes('{{WIN_VERSION}}') || !template.includes('{{MAC_VERSION}}')) {
    throw new Error('下载页模板缺少版本占位符')
  }
  const html = template.replaceAll('{{WIN_VERSION}}', win).replaceAll('{{MAC_VERSION}}', mac)
  if (html.includes('{{')) throw new Error('下载页渲染后仍有未替换占位符')
  return html
}