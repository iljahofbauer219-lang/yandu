// 抓取货盘平台官网 logo 落到 src/renderer/assets/logos/sites/，并生成 siteLogos.generated.ts。
// 用法：node tools/fetch-site-logos.mjs [--only=host1,host2]
// 优先级：页面 <link rel="apple-touch-icon"|"icon"> → /favicon.ico → favicon.im → icon.horse；全部转成 png（仅 *.png 有类型声明）。
// 兜底服务给不出真 favicon 时会生成字母占位图（纯灰、底 #e2e2e2 + 字 #787878），这类图一律拒收。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { inflateSync } from 'node:zlib'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'src/renderer/assets/logos/sites')
const generatedFile = join(root, 'src/renderer/assets/logos/siteLogos.generated.ts')
// 货盘采集卡片里没有 PALLET_HOME_URLS 条目的站点（App.tsx 的 aiCollectSiteLogoUrls 同样登记这些网址）
const EXTRA_SOURCES = { 'www.ozon.ru': 'https://www.ozon.ru/' }
// 站点自身 favicon 只有 ≤32px 时改用页头/品牌 logo；数组顺序即优先级，取不到就回落原有 favicon 链路
const HEADER_LOGO_SOURCES = {
  'sale.alibaba.com': ['https://s.alicdn.com/@img/tfs/TB1v02kzoT1gK0jSZFrXXcNCXXa-200-200.png'],
  'www.alibaba.com': ['https://s.alicdn.com/@img/tfs/TB1v02kzoT1gK0jSZFrXXcNCXXa-200-200.png'],
  'www.eggracks.com': ['https://www.eggracks.com/u_file/2302/photo/8215b5b3f8.png'],
  'www.wholesale2b.com': ['https://wholesale2b.gumlet.io/assetsb5/images/wholesale2b-logo-big2.png'],
  'www.made-in-china.com': ['https://www.made-in-china.com/images/logo.png'],
  'www.carparts.com': ['https://favicon.im/www.carparts.com?s=512'],
  'www.ichunt.com': ['https://static.ichunt.com/dist/res/home/images/LOGO20251223.png'],
  'www.boqii.com': ['https://a.boqiicdn.com/Images/sitenew/logo3.png'],
  'global.saleyee.com': ['https://global.saleyee.com/Content/images/logo.png'],
  'www.haibeigoods.com': ['https://img.chwang.com/catalog/web/hbfx-logo.png'],
  'codpartner.com': ['https://codpartner.com/assets/images/logo-dark.png'],
  'saazautospareparts.ae': ['https://saazautospareparts.ae/wp-content/uploads/2025/08/web-logo.png'],
}
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'

async function loadHomeUrls() {
  try {
    const mod = await import('../src/shared/supplyPlatformSessions.ts')
    return mod.PALLET_HOME_URLS
  } catch {
    const src = readFileSync(join(root, 'src/shared/supplyPlatformSessions.ts'), 'utf8')
    const body = src.match(/PALLET_HOME_URLS[^=]*=\s*\{([\s\S]*?)\n\}/)[1]
    return Object.fromEntries([...body.matchAll(/'?([A-Z0-9_]+)'?:\s*'([^']+)'/g)].map(m => [m[1], m[2]]))
  }
}

async function fetchWithTimeout(url, timeout = 15000, referer) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const headers = { 'user-agent': UA, accept: '*/*' }
    if (referer) headers.referer = referer
    return await fetch(url, { headers, redirect: 'follow', signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

function sniff(buf) {
  if (buf.length < 8) return null
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png'
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'jpeg'
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return 'gif'
  if (buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return 'webp'
  if (buf[0] === 0 && buf[1] === 0 && buf[2] === 1 && buf[3] === 0) return 'ico'
  return null
}

function iconCandidates(html, baseUrl) {
  const out = []
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = (tag.match(/rel\s*=\s*["']?([^"'\s>]+)/i)?.[1] ?? '').toLowerCase()
    const href = tag.match(/href\s*=\s*["']([^"']+)["']/i)?.[1]
    if (!href || href.startsWith('data:')) continue
    const type = (tag.match(/type\s*=\s*["']?([^"'\s>]+)/i)?.[1] ?? '').toLowerCase()
    if (type.includes('svg') || /\.svg(\?|$)/i.test(href)) continue
    const sizes = Number.parseInt(tag.match(/sizes\s*=\s*["']?(\d+)/i)?.[1] ?? '0', 10) || 0
    let score = 0
    if (rel.includes('apple-touch-icon')) score = 100 + sizes
    else if (rel === 'icon' && type.includes('png')) score = 80 + sizes
    else if (rel === 'icon') score = 60 + sizes
    else if (rel.includes('shortcut')) score = 50 + sizes
    else continue
    try { out.push({ url: new URL(href, baseUrl).toString(), score }) } catch { /* 忽略非法 href */ }
  }
  return out.sort((a, b) => b.score - a.score).map(item => item.url)
}

function toPng(buffer, kind, target) {
  if (kind === 'png') { writeFileSync(target, buffer); return true }
  const tmp = join(tmpdir(), `site-logo-${process.pid}-${Math.random().toString(36).slice(2)}.${kind}`)
  try {
    writeFileSync(tmp, buffer)
    execFileSync('/usr/bin/sips', ['-s', 'format', 'png', tmp, '--out', target], { stdio: 'ignore' })
    return existsSync(target)
  } catch {
    return false
  } finally {
    rmSync(tmp, { force: true })
  }
}

function pngSize(file) {
  try {
    const out = execFileSync('/usr/bin/sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file], { encoding: 'utf8' })
    const w = Number.parseInt(out.match(/pixelWidth:\s*(\d+)/)?.[1] ?? '0', 10)
    const h = Number.parseInt(out.match(/pixelHeight:\s*(\d+)/)?.[1] ?? '0', 10)
    return { w, h }
  } catch { return { w: 0, h: 0 } }
}

const UPGRADE_PATHS = ['/apple-touch-icon.png', '/apple-touch-icon-precomposed.png', '/android-chrome-192x192.png', '/favicon-192x192.png', '/favicon-96x96.png', '/icon-192x192.png', '/favicon-64x64.png']

function decodePng(buffer) {
  let offset = 8
  let width = 0, height = 0, depth = 0, type = 0, interlace = 0
  const idat = []
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const name = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    if (name === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); depth = data[8]; type = data[9]; interlace = data[12] }
    else if (name === 'IDAT') idat.push(data)
    else if (name === 'IEND') break
    offset += 12 + length
  }
  if (depth !== 8 || interlace !== 0 || (type !== 2 && type !== 6)) return null
  const bpp = type === 6 ? 4 : 3
  const raw = inflateSync(Buffer.concat(idat))
  const stride = width * bpp
  const pixels = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const source = y * (stride + 1) + 1
    const target = y * stride
    for (let x = 0; x < stride; x++) {
      const left = x >= bpp ? pixels[target + x - bpp] : 0
      const up = y > 0 ? pixels[target - stride + x] : 0
      const upLeft = x >= bpp && y > 0 ? pixels[target - stride + x - bpp] : 0
      let value = raw[source + x]
      if (filter === 1) value += left
      else if (filter === 2) value += up
      else if (filter === 3) value += (left + up) >> 1
      else if (filter === 4) {
        const estimate = left + up - upLeft
        const dl = Math.abs(estimate - left), du = Math.abs(estimate - up), dul = Math.abs(estimate - upLeft)
        value += dl <= du && dl <= dul ? left : du <= dul ? up : upLeft
      }
      pixels[target + x] = value & 255
    }
  }
  return { width, height, bpp, pixels }
}

// icon.horse 等兜底服务在拿不到真 favicon 时会生成字母占位图：整图不透明、纯灰，底色 #e2e2e2 + 字色 #787878
function isLetterPlaceholder(file) {
  try {
    const image = decodePng(readFileSync(file))
    if (!image) return false
    const { width, height, bpp, pixels } = image
    let opaque = 0, background = 0, glyph = 0
    for (let i = 0; i < pixels.length; i += bpp) {
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
      if (bpp === 4 && pixels[i + 3] < 128) return false
      if (Math.abs(r - g) > 10 || Math.abs(g - b) > 10) return false
      opaque++
      if (r === 226) background++
      else if (r === 120) glyph++
    }
    return opaque === width * height && background / opaque >= 0.8 && glyph / opaque >= 0.02
  } catch {
    return false
  }
}

async function download(url, file, referer) {
  try {
    const res = await fetchWithTimeout(url, 12000, referer)
    if (!res.ok) return null
    const buffer = Buffer.from(await res.arrayBuffer())
    const kind = sniff(buffer)
    if (!kind || !toPng(buffer, kind, file)) return null
    const { w, h } = pngSize(file)
    if (w < 16 || h < 16 || isLetterPlaceholder(file)) { rmSync(file, { force: true }); return null }
    return { w, h }
  } catch {
    return null
  }
}

async function grab(host, homeUrl) {
  const target = join(outDir, `${host.replace(/^www\./, '').replace(/[^a-z0-9]+/gi, '-')}.png`)
  const scratch = `${target}.scratch.png`
  const candidates = [...(HEADER_LOGO_SOURCES[host] ?? [])]
  let base = homeUrl
  try {
    const res = await fetchWithTimeout(homeUrl)
    base = res.url || homeUrl
    const html = (await res.text()).slice(0, 400000)
    candidates.push(...iconCandidates(html, base))
  } catch { /* 首页不可达时直接走兜底 */ }
  candidates.push(new URL('/favicon.ico', base).toString())
  candidates.push(`https://favicon.im/${host}?s=256`, `https://favicon.im/${host.replace(/^www\./, '')}?s=256`)
  candidates.push(`https://icon.horse/icon/${host}`, `https://icon.horse/icon/${host.replace(/^www\./, '')}`)

  let best = null
  for (const url of candidates) {
    const size = await download(url, scratch, base)
    if (!size) continue
    if (!best || size.w * size.h > best.w * best.h) {
      writeFileSync(target, readFileSync(scratch))
      best = { host, file: target, source: url, ...size }
    }
    if (best.w >= 64) break
  }
  if (best && best.w < 48) {
    for (const path of UPGRADE_PATHS) {
      const url = new URL(path, base).toString()
      const size = await download(url, scratch, base)
      if (size && size.w * size.h > best.w * best.h) {
        writeFileSync(target, readFileSync(scratch))
        best = { host, file: target, source: url, ...size }
      }
      if (best.w >= 64) break
    }
  }
  rmSync(scratch, { force: true })
  return best ?? { host, file: null, source: null, w: 0, h: 0 }
}

function parseGenerated(file) {
  if (!existsSync(file)) return new Map()
  const src = readFileSync(file, 'utf8')
  const imports = new Map([...src.matchAll(/import logo(\d+) from '\.\/sites\/([^']+)'/g)].map(m => [m[1], m[2]]))
  return new Map([...src.matchAll(/'([^']+)':\s*logo(\d+)/g)].map(m => [m[1], imports.get(m[2])]).filter(([, name]) => name))
}

const onlyArg = process.argv.find(arg => arg.startsWith('--only='))
const only = onlyArg ? new Set(onlyArg.slice('--only='.length).split(',').filter(Boolean)) : null

mkdirSync(outDir, { recursive: true })
const homeUrls = { ...(await loadHomeUrls()), ...EXTRA_SOURCES }
const hosts = new Map()
for (const url of Object.values(homeUrls)) {
  const host = new URL(url).hostname.toLowerCase()
  if (!hosts.has(host) && (!only || only.has(host))) hosts.set(host, url)
}

const results = []
const queue = [...hosts.entries()]
const workers = Array.from({ length: 6 }, async () => {
  while (queue.length) {
    const [host, url] = queue.shift()
    const result = await grab(host, url)
    results.push(result)
    console.log(result.file ? `✓ ${host} ← ${result.source} (${result.w}x${result.h})` : `✗ ${host}`)
  }
})
await Promise.all(workers)

const ok = new Map(results.filter(item => item.file).map(item => [item.host, item.file]))
const final = new Map(ok)
if (only) {
  // 局部重抓时其余域名沿用磁盘上已有 logo，避免被当成过期文件清掉
  for (const [host, name] of parseGenerated(generatedFile)) {
    if (final.has(host)) continue
    const file = join(outDir, name)
    if (existsSync(file)) final.set(host, file)
  }
}
const keep = new Set([...final.values()].map(file => file.split('/').pop()))
for (const name of readdirSync(outDir)) if (!keep.has(name)) rmSync(join(outDir, name), { force: true })

const entries = [...final.entries()].sort((a, b) => a[0].localeCompare(b[0]))
const imports = entries.map(([, file], index) => `import logo${index} from './sites/${file.split('/').pop()}'`).join('\n')
const map = entries.map(([host], index) => `  '${host}': logo${index}`).join(',\n')
writeFileSync(generatedFile, `// 由 tools/fetch-site-logos.mjs 生成，勿手改；重新抓取请跑 node tools/fetch-site-logos.mjs\n${imports}\n\nexport const SITE_LOGOS_BY_HOST: Record<string, string> = {\n${map}\n}\n`)

console.log(`\n完成：本轮 ${ok.size}/${hosts.size} 个域名拿到 logo（共 ${entries.length} 个域名有 logo）；生成 ${generatedFile.replace(`${root}/`, '')}`)
const failed = results.filter(item => !item.file).map(item => item.host)
if (failed.length) console.log(`未拿到：${failed.join(', ')}`)
