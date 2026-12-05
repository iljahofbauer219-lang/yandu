import { describe, expect, it } from 'vitest'
import {
  COLLECTOR_BADGE_CSS,
  collectorBadgeAnchor,
  collectorBadgeCss,
  collectorBadgeState,
  collectorBadgeView,
  collectorEffectiveCollected
} from '../collectorBadge'

const PRODUCT = 'https://www.gigab2b.com/index.php?route=product/product&product_id=1091290'

const EBAY_CSS = collectorBadgeCss({
  overlayId: 'cross-border-ebay-plugin-overlay',
  selectClass: 'cross-border-ebay-select',
  cardActiveClass: 'cross-border-ebay-card-active',
  cardCollectedClass: 'cross-border-ebay-card-collected',
  currentClass: 'cross-border-ebay-current'
})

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

describe('采集标识锚点扩展口径（eBay 列表页与研报表格）', () => {
  it('商品图未达最小尺寸时视为未就绪，标识不出现', () => {
    const rect = { top: 300, left: 200, right: 260, bottom: 360, width: 60, height: 60 }
    expect(collectorBadgeAnchor(rect, { width: 1440, height: 900 }, { minSize: 80 })).toBeNull()
    expect(collectorBadgeAnchor(rect, { width: 1440, height: 900 }, { minSize: 60 })).not.toBeNull()
  })

  it('标识比商品图还宽时改贴商品图右侧外沿，仍与商品绑定', () => {
    const rect = { top: 300, left: 200, right: 260, bottom: 600, width: 60, height: 300 }
    expect(collectorBadgeAnchor(rect, { width: 1440, height: 900 }, { badgeWidth: 80 })).toEqual({ top: 308, left: 348 })
  })

  it('研报表格缩略图走外沿贴靠，绝不夹视口', () => {
    const rect = { top: 300, left: 200, right: 240, bottom: 360, width: 40, height: 60 }
    expect(
      collectorBadgeAnchor(rect, { width: 1440, height: 900 }, { minSize: 20, place: 'after', gapAfter: 44, badgeWidth: 30 })
    ).toEqual({ top: 308, left: 314 })
  })

  it('已被忽略的入库商品不再算已入库，可重新进入准备采集态', () => {
    const collected = new Set([PRODUCT])
    expect(collectorBadgeState(PRODUCT, new Set(), collectorEffectiveCollected(collected, new Set([PRODUCT])))).toBe('uncollected')
    expect(collectorBadgeState(PRODUCT, new Set([PRODUCT]), collectorEffectiveCollected(collected, new Set([PRODUCT])))).toBe('selected')
    expect(collectorBadgeState(PRODUCT, new Set(), collectorEffectiveCollected(collected, new Set()))).toBe('collected')
  })
})

describe('采集标识样式同源生成', () => {
  it('eBay 标识与货源标识共用同一套三态配色', () => {
    expect(EBAY_CSS).toContain('.cross-border-ebay-select.is-uncollected{background:#4f92cf!important}')
    expect(EBAY_CSS).toContain('.cross-border-ebay-select.is-selected{background:#e5484d!important}')
    expect(EBAY_CSS).toContain('.cross-border-ebay-select.is-collected{background:#2f9e44!important}')
    expect(EBAY_CSS).toContain('.cross-border-ebay-card-active{outline:3px solid #e79500!important')
    expect(EBAY_CSS).toContain('.cross-border-ebay-card-collected{outline:3px solid #2f9e44!important')
  })

  it('货源与 eBay 的三态色值完全一致，不会各改各的', () => {
    const colorOf = (css: string, cls: string) => css.match(new RegExp(`\\.${cls}\\{background:(#\\w+)!important\\}`))?.[1]
    for (const cls of ['is-uncollected', 'is-selected', 'is-collected']) {
      expect(colorOf(EBAY_CSS, cls)).toBeTruthy()
      expect(colorOf(EBAY_CSS, cls)).toBe(colorOf(COLLECTOR_BADGE_CSS, cls))
    }
  })

  it('详情页常驻按钮与列表标识互不干扰', () => {
    expect(EBAY_CSS).toContain('.cross-border-ebay-select.cross-border-ebay-current{')
    expect(EBAY_CSS).toContain('#cross-border-ebay-plugin-overlay{position:fixed!important;')
  })
})

describe('采集插件注入脚本接线', () => {
  const workspace = require('node:fs').readFileSync(require('node:path').resolve(__dirname, '../../main/browser/BrowserWorkspace.ts'), 'utf8') as string
  const adapters = require('node:fs').readFileSync(require('node:path').resolve(__dirname, '../collectorAdapters.ts'), 'utf8') as string
  const gigaStart = workspace.indexOf('private async injectBuiltInCollector')
  const gigaEnd = workspace.indexOf('private async loadEbayWithDirectFallback', gigaStart)
  const gigaScript = workspace.slice(gigaStart, gigaEnd)
  const ebayStart = workspace.indexOf('private async injectEbayPlugin')
  const ebayEnd = workspace.indexOf('async startEbayPlugin', ebayStart)
  const ebayScript = workspace.slice(ebayStart, ebayEnd)

  it('大健云仓注入脚本改用共享三态与锚点口径', () => {
    expect(gigaScript).toContain('collectorBadgeState')
    expect(gigaScript).toContain('collectorBadgeView')
    expect(gigaScript).toContain('collectorBadgeAnchor')
    expect(adapters).toContain('collectorBadgeState')
    expect(adapters).toContain('collectorBadgeView')
    expect(adapters).toContain('collectorBadgeAnchor')
  })

  it('eBay 注入脚本改用共享三态与锚点口径', () => {
    expect(ebayScript).toContain('collectorBadgeState')
    expect(ebayScript).toContain('collectorBadgeView')
    expect(ebayScript).toContain('collectorBadgeAnchor')
    expect(ebayScript).toContain('collectorEffectiveCollected')
  })

  it('eBay 标识不再把已选与已入库合并成同一个文案', () => {
    expect(ebayScript).not.toContain('\\u5df2\\u9009')
    expect(ebayScript).not.toContain("classList.toggle('is-selected',chosen)")
  })

  it('三处注入脚本都不再把标识夹到视口边缘（旧错位根因）', () => {
    expect(gigaScript).not.toContain('Math.max(6,rect.top+8)')
    expect(gigaScript).not.toContain('Math.min(innerWidth-8')
    expect(adapters).not.toContain('Math.max(6, rect.top + 8)')
    expect(adapters).not.toContain('Math.min(innerWidth - 8')
    expect(ebayScript).not.toContain('Math.max(6,rect.top+8)')
    expect(ebayScript).not.toContain('Math.min(innerWidth-8')
  })

  it('三处注入脚本共用同一份标识样式，不会各改各的', () => {
    expect(gigaScript).toContain('COLLECTOR_BADGE_CSS')
    expect(adapters).toContain('COLLECTOR_BADGE_CSS')
    expect(ebayScript).toContain('collectorBadgeCss')
  })

  it('已选择与已入库使用不同配色，两态不再同色', () => {
    const selectedRule = COLLECTOR_BADGE_CSS.match(/\.cross-border-collector-select\.is-selected\{[^}]*\}/)?.[0] || ''
    const collectedRule = COLLECTOR_BADGE_CSS.match(/\.cross-border-collector-select\.is-collected\{[^}]*\}/)?.[0] || ''
    expect(selectedRule).toBeTruthy()
    expect(collectedRule).toBeTruthy()
    expect(selectedRule).not.toBe(collectedRule)
    expect(collectedRule).toContain('#2f9e44')
    expect(selectedRule).not.toContain('#2f9e44')
  })

  it('已入库商品用独立卡片描边区分于待采集商品', () => {
    expect(COLLECTOR_BADGE_CSS).toContain('cross-border-collector-card-collected')
  })
})
