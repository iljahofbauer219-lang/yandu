import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 线上产品标题抓取点守卫：物品页会按会话语言机器翻译（h1 与 JSON-LD Product.name 都是译文），
 * 原文只取原文浮层 .x-item-title__infoOverlay_content 与 document.title（剥 " | eBay" 后缀），
 * JSON-LD 与 DOM 文本只作最后回落；非物品页（无标题节点）一律不认标题；落库前按 80 字符上限校验。
 */
const read = (...parts: string[]) => readFileSync(path.join(__dirname, '..', '..', '..', ...parts), 'utf8')
const main = read('main', 'main.ts')
const ws = read('main', 'browser', 'BrowserWorkspace.ts')

describe('readEbayProductDetails · 标题只取原文', () => {
  const start = ws.indexOf('async readEbayProductDetails(')
  const body = ws.slice(start, ws.indexOf('async readEbayRevisionCore(', start))
  it('脚本分别回传原文浮层、页面标题、结构化名与 DOM 文本', () => {
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain("const domTitle=clean((document.querySelector('.x-item-title__mainTitle')||document.querySelector('h1')||document.querySelector('[data-testid=\"x-item-title\"]'))?.textContent||'');")
    expect(body).toContain("const structuredName=clean(structuredProduct?.name||'');")
    expect(body).toContain("const originalOverlayText=clean(document.querySelector('.x-item-title__infoOverlay_content')?.textContent||'');")
    expect(body).toContain("const titleNodePresent=Boolean(document.querySelector('[data-testid=\"x-item-title\"],.x-item-title__mainTitle'));")
    expect(body).toContain('originalOverlayText,titleNodePresent,')
    expect(body).not.toContain("?.textContent||structuredProduct?.name")
    expect(body).not.toContain("||structuredProduct?.name)")
  })
  it('主进程侧用共享纯函数定标题：原文浮层与页面标题优先于结构化名', () => {
    expect(body).toContain('details.title=pickEbayOriginalTitle({titleNodePresent:details.titleNodePresent,documentTitle:details.pageTitle,originalOverlayText:details.originalOverlayText,structuredName:details.structuredName,domText:details.domTitle})')
    expect(body).not.toContain('details.title=pickEbayOriginalTitle({structuredName:details.structuredName,domText:details.domTitle})')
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
  it('物品页回落同样先取原文浮层与页面标题，结构化名与 DOM 文本只作回落', () => {
    expect(body).toContain("const domTitle=clean((document.querySelector('.x-item-title__mainTitle')||document.querySelector('h1')||document.querySelector('[data-testid=\"x-item-title\"]')||{}).textContent||'');")
    expect(body).toContain("const structuredName=clean((structured&&structured.name)||'');")
    expect(body).toContain("const originalOverlayText=clean((document.querySelector('.x-item-title__infoOverlay_content')||{}).textContent||'');")
    expect(body).toContain("const titleNodePresent=Boolean(document.querySelector('[data-testid=\"x-item-title\"],.x-item-title__mainTitle'));")
    expect(body).toContain('const pageTitle=clean(document.title);')
    expect(body).toContain('originalOverlayText:originalOverlayText,titleNodePresent:titleNodePresent,pageTitle:pageTitle,')
    expect(body).toContain('parsed.title=pickEbayOriginalTitle({titleNodePresent:parsed.titleNodePresent,documentTitle:parsed.pageTitle,originalOverlayText:parsed.originalOverlayText,structuredName:parsed.structuredName,domText:parsed.domTitle})')
    expect(body).not.toContain('parsed.title=pickEbayOriginalTitle({structuredName:parsed.structuredName,domText:parsed.domTitle})')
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
