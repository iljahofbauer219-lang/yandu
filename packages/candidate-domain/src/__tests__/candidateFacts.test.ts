import { describe, expect, it } from 'vitest'
import { deriveSupplyCandidateFacts, mergeCandidateFacts, candidateFactsPatchFromRead } from '../candidateFacts'

const EXACT = { platformCode: 'GIGACLOUD', status: 'EXACT', pathNames: ['汽车配件与运输', '电动代步车', '电动代步车'], pathIds: ['1', '2', '3'], level1: { id: '1', name: '汽车配件与运输' }, level2: { id: '2', name: '电动代步车' }, level3: { id: '3', name: '电动代步车' }, catalogVersion: 'v1', capturedFrom: 'BREADCRUMB', capturedAt: '2026-01-01T00:00:00.000Z' }
const DEGRADED = { platformCode: 'GIGACLOUD', status: 'NEEDS_REVIEW', pathNames: [], pathIds: [], catalogVersion: 'v1', capturedFrom: 'PAGE_CONTEXT', capturedAt: '2026-01-02T00:00:00.000Z' }

describe('mergeCandidateFacts', () => {
  it('空串/null/undefined 不覆盖既有值', () => {
    const merged = mergeCandidateFacts({ salesText: '可售库存 60', sellableInventory: 60, shippingFeeText: '$43.05 /件' }, { salesText: '', sellableInventory: null, shippingFeeText: undefined, priceText: '$99' })
    expect(merged).toMatchObject({ salesText: '可售库存 60', sellableInventory: 60, shippingFeeText: '$43.05 /件', priceText: '$99' })
  })

  it('0 库存是合法新值，覆盖旧值', () => {
    expect(mergeCandidateFacts({ sellableInventory: 60, salesText: '可售库存 60' }, { sellableInventory: 0, salesText: '可售库存 0' })).toMatchObject({ sellableInventory: 0, salesText: '可售库存 0' })
  })

  it('降级 sourceCategory 不覆盖 EXACT 旧值', () => {
    const merged = mergeCandidateFacts({ sourceCategory: EXACT }, { sourceCategory: DEGRADED })
    expect(merged.sourceCategory).toEqual(EXACT)
  })

  it('EXACT 新值覆盖 PARTIAL 旧值', () => {
    const merged = mergeCandidateFacts({ sourceCategory: { ...DEGRADED, status: 'PARTIAL' } }, { sourceCategory: EXACT })
    expect(merged.sourceCategory).toEqual(EXACT)
  })

  it('旧值缺失时降级新值也写入', () => {
    const merged = mergeCandidateFacts({}, { sourceCategory: DEGRADED })
    expect(merged.sourceCategory).toEqual(DEGRADED)
  })

  it('非保护字段按新值覆盖', () => {
    expect(mergeCandidateFacts({ gigaIndex: 64.1 }, { gigaIndex: 70.5 })).toMatchObject({ gigaIndex: 70.5 })
  })

  it('重读覆盖 gigaIndexText，空文本不覆盖既有值', () => {
    expect(mergeCandidateFacts({ gigaIndexText: '94.31' }, { gigaIndexText: '<60' })).toMatchObject({ gigaIndexText: '<60' })
    expect(mergeCandidateFacts({ gigaIndexText: '<60' }, { gigaIndexText: '' })).toMatchObject({ gigaIndexText: '<60' })
  })

  it('采集留痕字段按新值覆盖', () => {
    expect(mergeCandidateFacts({ collectedAt: '2026-10-01T00:00:00.000Z', collectedBy: '张三' }, { collectedAt: '2026-10-10T00:00:00.000Z', collectedBy: '李四' }))
      .toMatchObject({ collectedAt: '2026-10-10T00:00:00.000Z', collectedBy: '李四' })
  })
})

describe('deriveSupplyCandidateFacts', () => {
  it('派生规则与现有主进程一致', () => {
    expect(deriveSupplyCandidateFacts({ gigaIndex: 82, imageUrl: 'a.jpg', priceText: '10', shippingFeeText: '0', sellableInventory: 0, supplierName: '供应商', sourceCategory: { status: 'EXACT', pathIds: ['1'] } })).toMatchObject({ score: 82, grade: 'A', supplierBadges: ['GIGA_INDEX'], dataCompleteness: 100, riskFlags: [] })
    expect(deriveSupplyCandidateFacts({ gigaIndex: null, gigaIndexText: '待补', priceText: '', supplierName: '' })).toMatchObject({ score: 0, grade: 'REJECTED', recommendation: 'GIGA Index 待补 · 非数值不评分' })
  })
})

describe('candidateFactsPatchFromRead（重读上行窄 patch 投影）', () => {
  it('只保留 schema 窄字段，丢弃浏览器读多余键', () => {
    const patch = candidateFactsPatchFromRead({
      url: 'https://gigab2b.com/x', productId: '1', platformCode: 'GIGACLOUD', score: 82, grade: 'A', salesText: '可售 60', supplierBadges: ['GIGA_INDEX'],
      title: '甲', imageUrl: 'a.jpg', priceText: '$1', shippingFeeText: '$2', sellableInventory: 60, gigaIndex: 82.5, gigaIndexText: '82.5', supplierName: '供应商',
      sourceCategory: { platformCode: 'GIGACLOUD', status: 'EXACT', pathNames: ['a'], catalogVersion: 'v1' }
    })
    expect(Object.keys(patch).sort()).toEqual(['gigaIndex', 'gigaIndexText', 'imageUrl', 'priceText', 'sellableInventory', 'shippingFeeText', 'sourceCategory', 'supplierName', 'title'])
    expect(patch.gigaIndex).toBe(82.5)
    expect(patch.sellableInventory).toBe(60)
  })

  it('类型不符的字段省略而非上行脏数据', () => {
    const patch = candidateFactsPatchFromRead({ gigaIndex: '82.5', sellableInventory: 60.5, title: 123, priceText: '$1' })
    expect(patch.gigaIndex).toBeUndefined()
    expect(patch.sellableInventory).toBeUndefined()
    expect(patch.title).toBeUndefined()
    expect(patch.priceText).toBe('$1')
  })

  it('null 库存/指数合法保留；sourceCategory 归一 GIGACLOUD 且非法 status 省略', () => {
    const patch = candidateFactsPatchFromRead({ sellableInventory: null, gigaIndex: null, sourceCategory: { status: 'EXACT', pathNames: ['a'] } })
    expect(patch.sellableInventory).toBeNull()
    expect(patch.gigaIndex).toBeNull()
    expect(patch.sourceCategory).toMatchObject({ platformCode: 'GIGACLOUD', status: 'EXACT' })
    const bad = candidateFactsPatchFromRead({ sourceCategory: { status: 'BOGUS' } })
    expect(bad.sourceCategory).toBeUndefined()
  })
})
