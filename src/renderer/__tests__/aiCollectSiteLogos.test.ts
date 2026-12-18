import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { siteLogoFallbackText, siteLogoFor } from '../siteLogos'

const appSource = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../App.tsx'), 'utf8')
const cssSource = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../ai-collect.css'), 'utf8')
const slotBoxRule = cssSource.match(/\.ai-collect-site-logo \{([^}]*)\}/)?.[1] ?? ''
const slotImgRule = cssSource.match(/\.ai-collect-site-logo img \{([^}]*)\}/)?.[1] ?? ''
const countRule = cssSource.match(/\.ai-collect-card-count \{([^}]*)\}/)?.[1] ?? ''
const sitesBlock = appSource.slice(appSource.indexOf('const aiCollectSites'), appSource.indexOf('const aiCollectSiteCountries'))
const siteKeys = [...sitesBlock.matchAll(/\{key:'([A-Za-z0-9_]+)'/g)].map(match => match[1])
const manualBlock = appSource.slice(appSource.indexOf('const aiCollectSiteLogos'), appSource.indexOf('const warehouseRuleProfiles'))
const manualCodes = new Set([...manualBlock.matchAll(/'?([A-Za-z0-9_]+)'?:logo/g)].map(match => match[1]))

function decodePng(buffer: Buffer) {
  let offset = 8
  let width = 0, height = 0, depth = 0, type = 0, interlace = 0
  const idat: Buffer[] = []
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

// 兜底服务（icon.horse 等）拿不到真 favicon 时生成的字母占位图：整图不透明、纯灰，底色 #e2e2e2 + 字色 #787878
function isLetterPlaceholder(file: string) {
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
}

describe('货盘采集站点 logo', () => {
  it('站点清单解析完整', () => {
    expect(siteKeys.length).toBeGreaterThan(80)
  })

  it('每个站点卡片都有 logo，不再出现空槽', () => {
    const missing = siteKeys.filter(key => !siteLogoFor(key, manualCodes.has(key) ? 'manual' : undefined))
    expect(missing).toEqual([])
  })

  it('抓不到 logo 时用文字兜底而不是留空', () => {
    expect(siteLogoFor('__NO_SUCH_CODE__')).toBeUndefined()
    expect(siteLogoFallbackText('赛盈')).toBe('赛盈')
    expect(siteLogoFallbackText('Saleyee')).toBe('SA')
    expect(appSource).toContain('siteLogoFallbackText')
  })

  it('logo 用像素上限的白底小卡，不再靠 multiply 融底', () => {
    expect(slotImgRule).not.toMatch(/mix-blend-mode:\s*multiply/)
    expect(slotImgRule).toMatch(/max-width:\s*\d+px/)
    expect(slotImgRule).toMatch(/max-height:\s*\d+px/)
    expect(slotImgRule).toMatch(/background:\s*var\(--panel/)
    expect(slotImgRule).toMatch(/border-radius:\s*\d+px/)
  })

  it('logo 槽外框尺寸不变，候选徽标等宽保证整列右缘对齐', () => {
    expect(slotBoxRule).toMatch(/width:\s*72px/)
    expect(slotBoxRule).toMatch(/height:\s*40px/)
    expect(countRule).toMatch(/min-width:\s*[\d.]+px/)
    expect(countRule).toMatch(/text-align:\s*center/)
  })

  it('站点图不得是兜底服务生成的字母占位图', () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), '../assets/logos/sites')
    const placeholders = readdirSync(dir).filter(name => name.endsWith('.png') && isLetterPlaceholder(join(dir, name)))
    expect(placeholders).toEqual([])
  })
})
