import { describe, expect, it } from 'vitest'
import { EBAY_TITLE_MAX_LENGTH, isPlausibleEbayTitle, pickEbayOriginalTitle } from '../ebayOriginalTitle'

/**
 * 用户口径（2026-12-17）：「线上产品」显示的标题必须与 eBay 实际刊登的标题一致。
 * 实证（活体 CDP，lang=zh 物品页）：买家页会机器翻译——h1 与 JSON-LD Product.name 都是中文译文，
 * 整块标题容器的 textContent 还会把「译文 + 页面提示文字 + 原文」拼成一串；原文只出现在
 * .x-item-title__infoOverlay_content 与 document.title / og:title（带 " | eBay" 后缀）。
 * 卖家专区在售栏（/sh/lst/active）不翻译，行内标题即原文。
 */
const TRANSLATED = '重型折叠备用轮胎托架房车拖车安装 4 英寸方形保险杠 15" 16"'
const CONTAMINATED = '重型折叠备用轮胎托架房车拖车安装 4 英寸方形保险杠 15" 16"-显示原刊登标题原文Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4" Square Bumpers 15" 16"'
const ORIGINAL = 'Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4" Square Bumpers 15" 16"'

describe('pickEbayOriginalTitle', () => {
  it('中文态物品页：原文浮层优先，译文 JSON-LD 与被污染的 DOM 一律不用', () => {
    expect(pickEbayOriginalTitle({
      titleNodePresent: true,
      originalOverlayText: ORIGINAL,
      documentTitle: `${ORIGINAL} | eBay`,
      structuredName: TRANSLATED,
      domText: CONTAMINATED
    })).toBe(ORIGINAL)
  })

  it('没有原文浮层时取 document.title 并剥掉 " | eBay" 后缀，仍不采用译文 JSON-LD', () => {
    expect(pickEbayOriginalTitle({
      titleNodePresent: true,
      documentTitle: `  ${ORIGINAL}  |  eBay `,
      structuredName: TRANSLATED,
      domText: CONTAMINATED
    })).toBe(ORIGINAL)
  })

  it('非物品页（错误页/验证页）没有标题节点：即使 document.title 有值也返回空串', () => {
    expect(pickEbayOriginalTitle({ titleNodePresent: false, documentTitle: 'Error Page | eBay' })).toBe('')
    expect(pickEbayOriginalTitle({ documentTitle: 'Error Page | eBay' })).toBe('')
    expect(pickEbayOriginalTitle({ titleNodePresent: false, originalOverlayText: '   ', documentTitle: 'Error Page | eBay', structuredName: null, domText: null })).toBe('')
  })

  it('document.title 缺失时回落结构化名（JSON-LD 实体解码），再回落 DOM 文本并归一空白', () => {
    expect(pickEbayOriginalTitle({
      titleNodePresent: true,
      documentTitle: '   ',
      structuredName: 'Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4&#034; Square Bumpers 15&#034; 16&#034;',
      domText: CONTAMINATED
    })).toBe(ORIGINAL)
    expect(pickEbayOriginalTitle({ titleNodePresent: true, structuredName: 'Support &amp; Multi-Functional', domText: '' })).toBe('Support & Multi-Functional')
    expect(pickEbayOriginalTitle({ titleNodePresent: true, structuredName: null, domText: '  Heavy   Duty \n Carrier  ' })).toBe('Heavy Duty Carrier')
  })

  it('全部候选为空时返回空串', () => {
    expect(pickEbayOriginalTitle({})).toBe('')
    expect(pickEbayOriginalTitle({ titleNodePresent: true, documentTitle: null, originalOverlayText: null, structuredName: null, domText: null })).toBe('')
  })
})

describe('isPlausibleEbayTitle', () => {
  it('eBay 标题上限 80 字符：原文通过', () => {
    expect(EBAY_TITLE_MAX_LENGTH).toBe(80)
    expect(isPlausibleEbayTitle(ORIGINAL)).toBe(true)
    expect(isPlausibleEbayTitle('x'.repeat(80))).toBe(true)
  })

  it('超出上限或为空即判不可信（本次污染样本 124 字符）', () => {
    expect(CONTAMINATED.length).toBeGreaterThan(EBAY_TITLE_MAX_LENGTH)
    expect(isPlausibleEbayTitle(CONTAMINATED)).toBe(false)
    expect(isPlausibleEbayTitle('x'.repeat(81))).toBe(false)
    expect(isPlausibleEbayTitle('   ')).toBe(false)
  })
})
