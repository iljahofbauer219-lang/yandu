import { describe, expect, it } from 'vitest'
import { collectorDisplayText, firstNonEmptyText, mergeSupplyDisplayFacts } from '../supplyCardFacts'

describe('三卡事实字段非空合并与采集人展示口径', () => {
  it('mergeSupplyDisplayFacts 按优先级取首个非空值、后者补缺，空串/null/undefined 不覆盖已有值', () => {
    const merged = mergeSupplyDisplayFacts(
      { shippingFeeText: '$6.50', gigaIndexText: '' },
      { shippingFeeText: '$99', gigaIndexText: '新Seller', sellableInventory: 0 },
      { shippingFeeText: '$1', gigaIndex: 88, sellableInventory: 42 }
    )
    expect(merged.shippingFeeText).toBe('$6.50')
    expect(merged.gigaIndexText).toBe('新Seller')
    expect(merged.sellableInventory).toBe(0)
    expect(merged.gigaIndex).toBe(88)
  })

  it('首选源整体缺失或字段为空时可由次选源回退补齐', () => {
    expect(mergeSupplyDisplayFacts(undefined, { shippingFeeText: '$12' }).shippingFeeText).toBe('$12')
    expect(mergeSupplyDisplayFacts({}, { gigaIndex: 89.18 }).gigaIndex).toBe(89.18)
  })

  it('firstNonEmptyText 跳过空白字符串与非字符串', () => {
    expect(firstNonEmptyText('', '   ', null, undefined, 12, ' 2026-09-27T01:00:00Z ')).toBe('2026-09-27T01:00:00Z')
  })

  it('collectorDisplayText 无据时恒显示「未记录」而不编造也不回退「—」', () => {
    expect(collectorDisplayText(undefined, '')).toBe('未记录')
    expect(collectorDisplayText('  ', undefined)).toBe('未记录')
    expect(collectorDisplayText('朱云初（13426964913）')).toBe('朱云初（13426964913）')
    expect(collectorDisplayText('', '梁宇皓')).toBe('梁宇皓')
  })
})
