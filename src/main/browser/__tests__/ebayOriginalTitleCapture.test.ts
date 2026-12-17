import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 线上产品标题抓取点守卫：物品页与在售行两处读取都不得再把整块容器的 textContent 直接当标题，
 * 必须先取 eBay 结构化数据（JSON-LD Product.name），DOM 只作回落；落库前按 80 字符上限校验。
 */
const read = (...parts: string[]) => readFileSync(path.join(__dirname, '..', '..', '..', ...parts), 'utf8')
const main = read('main', 'main.ts')
const ws = read('main', 'browser', 'BrowserWorkspace.ts')

describe('readEbayProductDetails · 标题只取原文', () => {
  const start = ws.indexOf('async readEbayProductDetails(')
  const body = ws.slice(start, ws.indexOf('async readEbayRevisionCore(', start))
  it('脚本分别回传结构化名与 DOM 文本，不再拼接成 title', () => {
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain("const domTitle=clean(document.querySelector('h1,[data-testid=\"x-item-title\"]')?.textContent||'');")
    expect(body).toContain("const structuredName=clean(structuredProduct?.name||'');")
    expect(body).not.toContain("?.textContent||structuredProduct?.name")
    expect(body).not.toContain("||structuredProduct?.name)")
  })
  it('主进程侧用共享纯函数定标题', () => {
    expect(body).toContain('details.title=pickEbayOriginalTitle({structuredName:details.structuredName,domText:details.domTitle})')
  })
})

describe('readEbayActiveListingRow · 在售行标题不可信时回落物品页', () => {
  const start = ws.indexOf('async readEbayActiveListingRow(')
  const body = ws.slice(start, ws.indexOf('ensureEbayScopeViewBounds(', start))
  it('在售行标题须过 80 字符校验才直接采用', () => {
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain('if(row&&isPlausibleEbayTitle(row.title))return row')
    expect(body).not.toContain('if(row)return row')
  })
  it('物品页回落同样先取结构化名再定标题', () => {
    expect(body).toContain("const domTitle=clean(decode(clean((document.querySelector('h1,[data-testid=\"x-item-title\"]')||{}).textContent||'')));")
    expect(body).toContain("const structuredName=clean(decode(clean((structured&&structured.name)||'')));")
    expect(body).toContain('parsed.title=pickEbayOriginalTitle({structuredName:parsed.structuredName,domText:parsed.domTitle})')
  })
})

describe('落库前校验 · 超上限标题不得进线上产品', () => {
  it('网址读取建行处拒绝并给完整中文提示', () => {
    expect(main).toContain("if(!isPlausibleEbayTitle(title))throw new Error('从 eBay 商品页读到的标题超出 80 字符上限，疑似混入译文或页面提示文字，已拒绝入库，请稍后重试')")
  })
  it('已上架落位处拒绝并记录中文告警', () => {
    const start = main.indexOf('async function landEbayPublishedListing(')
    const body = main.slice(start, start + 1200)
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain('if(!isPlausibleEbayTitle(row.title))')
    expect(body).toContain('已拒绝落线上产品')
  })
})
