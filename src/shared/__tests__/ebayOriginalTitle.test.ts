import { describe, expect, it } from 'vitest'
import { EBAY_TITLE_MAX_LENGTH, isPlausibleEbayTitle, pickEbayOriginalTitle } from '../ebayOriginalTitle'

/**
 * 用户口径（2026-12-17）：「线上产品」显示的标题必须与 eBay 实际刊登的标题一致。
 * 实证污染样本：listing 840223543484 落库标题 124 字符 = 中文译文 + 页面提示文字 + 英文原文三段拼接，
 * 来源是物品页 DOM 抓取把整块容器的 textContent 当标题（2026-10-12 备份库的本地快照里已有同样形态）。
 */
const CONTAMINATED = '重型折叠备用轮胎托架房车拖车安装 4 英寸方形保险杠 15" 16"-显示原刊登标题原文Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4" Square Bumpers 15" 16"'
const ORIGINAL = 'Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4" Square Bumpers 15" 16"'

describe('pickEbayOriginalTitle', () => {
  it('结构化数据优先：DOM 文本被译文污染时只返回 eBay 原文', () => {
    expect(pickEbayOriginalTitle({ structuredName: ORIGINAL, domText: CONTAMINATED })).toBe(ORIGINAL)
  })

  it('结构化数据缺失时回落 DOM 文本，并归一空白', () => {
    expect(pickEbayOriginalTitle({ structuredName: '   ', domText: '  Heavy   Duty \n Carrier  ' })).toBe('Heavy Duty Carrier')
    expect(pickEbayOriginalTitle({ structuredName: null, domText: ORIGINAL })).toBe(ORIGINAL)
  })

  it('两个候选都为空时返回空串', () => {
    expect(pickEbayOriginalTitle({})).toBe('')
    expect(pickEbayOriginalTitle({ structuredName: null, domText: null })).toBe('')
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
