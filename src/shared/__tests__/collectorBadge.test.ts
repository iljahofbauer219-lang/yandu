import { describe, expect, it } from 'vitest'
import { collectorBadgeAnchor, collectorBadgeState, collectorBadgeView } from '../collectorBadge'

const PRODUCT = 'https://www.gigab2b.com/index.php?route=product/product&product_id=1091290'

describe('采集插件状态标识口径', () => {
  it('未采集/已选择/已入库三态互斥', () => {
    const selected = new Set([`${PRODUCT}&s=1`])
    const collected = new Set([`${PRODUCT}&c=1`])
    expect(collectorBadgeState(`${PRODUCT}&c=1`, selected, collected)).toBe('collected')
    expect(collectorBadgeState(`${PRODUCT}&s=1`, selected, collected)).toBe('selected')
    expect(collectorBadgeState(`${PRODUCT}&x=1`, selected, collected)).toBe('uncollected')
  })

  it('已入库优先于已选择：入库商品不再提供取消采集的动作', () => {
    const both = new Set([PRODUCT])
    expect(collectorBadgeState(PRODUCT, both, both)).toBe('collected')
  })

  it('三态的图标/文案/配色/提示两两不同，一眼可分', () => {
    const views = (['uncollected', 'selected', 'collected'] as const).map(collectorBadgeView)
    expect(new Set(views.map(view => view.icon)).size).toBe(3)
    expect(new Set(views.map(view => view.label)).size).toBe(3)
    expect(new Set(views.map(view => view.tone)).size).toBe(3)
    expect(new Set(views.map(view => view.title)).size).toBe(3)
    expect(new Set(views.map(view => view.className)).size).toBe(3)
  })

  it('状态文案为完整中文并给出动作指引', () => {
    expect(collectorBadgeView('uncollected').label).toBe('未采集')
    expect(collectorBadgeView('selected').label).toBe('准备采集')
    expect(collectorBadgeView('collected').label).toBe('已入库')
    expect(collectorBadgeView('uncollected').title).toContain('采集')
    expect(collectorBadgeView('selected').title).toContain('取消')
    expect(collectorBadgeView('collected').title).toContain('入库')
    for (const view of (['uncollected', 'selected', 'collected'] as const).map(collectorBadgeView)) {
      expect(view.title).not.toMatch(/[A-Za-z]/)
      expect(view.label).not.toMatch(/[A-Za-z]/)
    }
  })

  it('标识锚点固定在商品图右上角内侧 8px', () => {
    const rect = { top: 300, left: 200, right: 600, bottom: 600, width: 400, height: 300 }
    expect(collectorBadgeAnchor(rect, { width: 1440, height: 900 })).toEqual({ top: 308, left: 592 })
  })

  it('商品部分滚出视口时标识随商品一起移出，不得被夹到视口顶部', () => {
    const rect = { top: -120, left: 200, right: 600, bottom: 180, width: 400, height: 300 }
    expect(collectorBadgeAnchor(rect, { width: 1440, height: 900 })).toEqual({ top: -112, left: 592 })
  })

  it('商品尺寸未就绪或完全在视口外时隐藏标识，不落到视口角落', () => {
    expect(collectorBadgeAnchor({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }, { width: 1440, height: 900 })).toBeNull()
    expect(collectorBadgeAnchor({ top: 1200, left: 200, right: 600, bottom: 1500, width: 400, height: 300 }, { width: 1440, height: 900 })).toBeNull()
    expect(collectorBadgeAnchor({ top: 300, left: 2000, right: 2400, bottom: 600, width: 400, height: 300 }, { width: 1440, height: 900 })).toBeNull()
  })
})

describe('采集插件注入脚本接线', () => {
  const workspace = require('node:fs').readFileSync(require('node:path').resolve(__dirname, '../../main/browser/BrowserWorkspace.ts'), 'utf8') as string
  const adapters = require('node:fs').readFileSync(require('node:path').resolve(__dirname, '../collectorAdapters.ts'), 'utf8') as string
  const badge = require('node:fs').readFileSync(require('node:path').resolve(__dirname, '../collectorBadge.ts'), 'utf8') as string
  const gigaStart = workspace.indexOf('private async injectBuiltInCollector')
  const gigaEnd = workspace.indexOf('private async loadEbayWithDirectFallback', gigaStart)
  const gigaScript = workspace.slice(gigaStart, gigaEnd)

  it('大健云仓注入脚本改用共享三态与锚点口径', () => {
    expect(gigaScript).toContain('collectorBadgeState')
    expect(gigaScript).toContain('collectorBadgeView')
    expect(gigaScript).toContain('collectorBadgeAnchor')
    expect(adapters).toContain('collectorBadgeState')
    expect(adapters).toContain('collectorBadgeView')
    expect(adapters).toContain('collectorBadgeAnchor')
  })

  it('两处注入脚本都不再把标识夹到视口边缘（旧错位根因）', () => {
    expect(gigaScript).not.toContain('Math.max(6,rect.top+8)')
    expect(gigaScript).not.toContain('Math.min(innerWidth-8')
    expect(adapters).not.toContain('Math.max(6, rect.top + 8)')
    expect(adapters).not.toContain('Math.min(innerWidth - 8')
  })

  it('两处注入脚本共用同一份标识样式，不会各改各的', () => {
    expect(gigaScript).toContain('COLLECTOR_BADGE_CSS')
    expect(adapters).toContain('COLLECTOR_BADGE_CSS')
  })

  it('已选择与已入库使用不同配色，两态不再同色', () => {
    const selectedRule = badge.match(/\.cross-border-collector-select\.is-selected\{[^}]*\}/)?.[0] || ''
    const collectedRule = badge.match(/\.cross-border-collector-select\.is-collected\{[^}]*\}/)?.[0] || ''
    expect(selectedRule).toBeTruthy()
    expect(collectedRule).toBeTruthy()
    expect(selectedRule).not.toBe(collectedRule)
    expect(collectedRule).toContain('#2f9e44')
    expect(selectedRule).not.toContain('#2f9e44')
  })

  it('已入库商品用独立卡片描边区分于待采集商品', () => {
    expect(badge).toContain('cross-border-collector-card-collected')
  })
})
