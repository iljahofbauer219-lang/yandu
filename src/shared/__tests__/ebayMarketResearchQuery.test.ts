/**
 * 核心商品词归一与长度上限守卫：
 * 翻译服务对单次输入有 8192 字符上限，核心商品词若不受限会稳定触发超长拒绝，
 * 因此请求侧一律走归一：折叠空白、去首尾、截到上限。
 */
import { describe, expect, it } from 'vitest'
import { EBAY_MARKET_QUERY_MAX_LENGTH, normalizeEbayMarketQuery } from '../ebayMarketResearchQuery'

describe('核心商品词归一与长度上限', () => {
  it('折叠空白并去首尾', () => {
    expect(normalizeEbayMarketQuery('  running   boards ')).toBe('running boards')
  })

  it('超长文本截到上限，且上限远低于翻译服务单次输入上限', () => {
    const value = normalizeEbayMarketQuery('a'.repeat(5000))
    expect(value.length).toBe(EBAY_MARKET_QUERY_MAX_LENGTH)
    expect(EBAY_MARKET_QUERY_MAX_LENGTH).toBeLessThan(8192)
  })

  it('截断保留前缀，不改写开头内容', () => {
    const value = normalizeEbayMarketQuery('running boards ' + 'x'.repeat(5000))
    expect(value.startsWith('running boards')).toBe(true)
  })

  it('空白输入归一为空串', () => {
    expect(normalizeEbayMarketQuery('   ')).toBe('')
    expect(normalizeEbayMarketQuery('')).toBe('')
  })
})
