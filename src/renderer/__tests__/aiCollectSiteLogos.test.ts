import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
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
})
