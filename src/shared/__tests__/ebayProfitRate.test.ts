import { describe, expect, it } from 'vitest'
import { resolveUnsavedEbayExchangeRate } from '../ebayProfitRate'

describe('resolveUnsavedEbayExchangeRate 未保存利润假设时的卡片默认汇率', () => {
  it('实时汇率有效时优先用实时汇率（与 Mac 自动填充同源，约 6.69 而非写死 7.2）', () => {
    expect(resolveUnsavedEbayExchangeRate(6.6857, 7.2)).toBe(6.6857)
    expect(resolveUnsavedEbayExchangeRate(7.12, 7.2)).toBe(7.12)
  })

  it('实时汇率缺失/非正数/非有限数时回落默认兜底汇率', () => {
    for (const bad of [0, -1, NaN, Infinity, undefined, null, 'abc']) {
      expect(resolveUnsavedEbayExchangeRate(bad, 7.2)).toBe(7.2)
    }
  })
})
