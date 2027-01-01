import { describe, expect, it } from 'vitest'
import type { InboundOrigin, InboundProcessingItem, InboundStatus, SupplyWarehouseProduct } from '../contracts'
import { collectSharedPoolSourceUrls, mergeSharedPoolReviewRows } from '../sharedPoolMerge'

const makeActive = (id: string, sourceUrl: string, overrides: Partial<SupplyWarehouseProduct> = {}): SupplyWarehouseProduct => ({
  id,
  warehouseCode: 'GIGACLOUD',
  selectionId: `sel-${id}`,
  sourceUrl,
  productId: `sku-${id}`,
  title: `ACTIVE ${id}`,
  imageUrl: `https://img.example/${id}.jpg`,
  priceText: '$10',
  supplierName: '供应商',
  category: '家具',
  subcategory: '椅类',
  tertiaryCategory: '餐椅',
  status: 'ACTIVE',
  region: '美国货盘',
  delistedReason: '',
  delistedAt: null,
  collectedAt: '2026-12-01T00:00:00.000Z',
  collectedBy: '张三',
  updatedAt: '2026-12-01T00:00:00.000Z',
  ...overrides
})

const makeQueue = (id: string, sourceUrl: string, overrides: Partial<InboundProcessingItem> = {}): InboundProcessingItem => ({
  id,
  origin: 'SELECTION' as InboundOrigin,
  sourceId: `src-${id}`,
  selectionId: `qsel-${id}`,
  warehouseProductId: null,
  region: '',
  status: 'PENDING' as InboundStatus,
  snapshot: {
    platformCode: 'GIGACLOUD',
    warehouseCode: 'GIGACLOUD',
    itemCode: `sku-q-${id}`,
    title: `PENDING ${id}`,
    imageUrl: `https://img.example/q-${id}.jpg`,
    priceText: '$20',
    category: '收纳',
    subcategory: '收纳箱',
    tertiaryCategory: '塑料箱',
    sourceUrl,
    tags: [],
    collectedAt: '2026-12-02T00:00:00.000Z',
    shippingFeeText: '$3',
    gigaIndex: 82
  },
  createdAt: '2026-12-02T00:00:00.000Z',
  updatedAt: '2026-12-03T00:00:00.000Z',
  confirmedAt: null,
  ...overrides
})

describe('mergeSharedPoolReviewRows 大健云仓共享池合并', () => {
  it('合并 ACTIVE 与全部 origin 的 PENDING 队列项（SELECTION/ERP/WAREHOUSE 均纳入），并集动态计数', () => {
    const active = [makeActive('a1', 'https://www.gigab2b.com/p/a1'), makeActive('a2', 'https://www.gigab2b.com/p/a2')]
    const queue = [
      makeQueue('q1', 'https://www.gigab2b.com/p/q1', { origin: 'SELECTION' }),
      makeQueue('q2', 'https://www.gigab2b.com/p/q2', { origin: 'ERP' }),
      makeQueue('q3', 'https://www.gigab2b.com/p/q3', { origin: 'WAREHOUSE' })
    ]
    const merged = mergeSharedPoolReviewRows('GIGACLOUD', active, queue)
    expect(merged).toHaveLength(5)
    expect(merged.filter(item => item.pendingInboundItem)).toHaveLength(3)
    expect(merged.filter(item => !item.pendingInboundItem)).toHaveLength(2)
  })

  it('按 sourceUrl（trim 归一）去重且正式仓 ACTIVE 优先，同 URL 不同 origin 队列行也只出现一次', () => {
    const active = [makeActive('a1', 'https://www.gigab2b.com/p/dup')]
    const queue = [
      makeQueue('q1', ' https://www.gigab2b.com/p/dup ', { origin: 'SELECTION' }),
      makeQueue('q2', 'https://www.gigab2b.com/p/dup', { origin: 'ERP' }),
      makeQueue('q3', 'https://www.gigab2b.com/p/fresh')
    ]
    const merged = mergeSharedPoolReviewRows('GIGACLOUD', active, queue)
    expect(merged).toHaveLength(2)
    const kept = merged.find(item => item.sourceUrl === 'https://www.gigab2b.com/p/dup')
    expect(kept?.id).toBe('a1')
    expect(kept?.pendingInboundItem).toBeUndefined()
  })

  it('辅助 selectionId 去重：正式仓已有同 selectionId 商品时不再重复纳入队列行', () => {
    const active = [makeActive('a1', 'https://www.gigab2b.com/p/old-url', { selectionId: 'sel-shared' })]
    const queue = [makeQueue('q1', 'https://www.gigab2b.com/p/variant-url', { selectionId: 'sel-shared' })]
    expect(mergeSharedPoolReviewRows('GIGACLOUD', active, queue)).toHaveLength(1)
  })

  it('纳入目标仓码匹配的 PENDING 队列项（顺序 ACTIVE→PENDING），REJECTED 已打回候选不入并集，排除 CONFIRMED 与其它仓队列行', () => {
    const queue = [
      makeQueue('r1', 'https://www.gigab2b.com/p/r1', { status: 'REJECTED' }),
      makeQueue('c1', 'https://www.gigab2b.com/p/c1', { status: 'CONFIRMED' }),
      makeQueue('p1', 'https://www.gigab2b.com/p/p1'),
      makeQueue('w1', 'https://1688.example/p/w1', { snapshot: { ...makeQueue('w1', '').snapshot, warehouseCode: '1688', platformCode: '1688' } })
    ]
    const active = [makeActive('a1', 'https://www.gigab2b.com/p/a1')]
    const merged = mergeSharedPoolReviewRows('GIGACLOUD', active, queue)
    expect(merged.map(item => item.id)).toEqual(['a1', 'p1'])
    expect(merged.every(item => item.pendingInboundItem?.status !== 'REJECTED')).toBe(true)
  })

  it('同 sourceUrl 或 selectionId 冲突时去重优先级 ACTIVE > PENDING，REJECTED 行始终不入并集', () => {
    const url = 'https://www.gigab2b.com/p/dup-priority'
    const merged1 = mergeSharedPoolReviewRows('GIGACLOUD', [], [
      makeQueue('r1', url, { status: 'REJECTED' }),
      makeQueue('p1', url)
    ])
    expect(merged1).toHaveLength(1)
    expect(merged1[0]?.id).toBe('p1')

    const merged2 = mergeSharedPoolReviewRows('GIGACLOUD', [makeActive('a1', url)], [
      makeQueue('r2', url, { status: 'REJECTED' }),
      makeQueue('p2', url)
    ])
    expect(merged2).toHaveLength(1)
    expect(merged2[0]?.id).toBe('a1')
    expect(merged2[0]?.pendingInboundItem).toBeUndefined()

    const merged3 = mergeSharedPoolReviewRows('GIGACLOUD', [], [makeQueue('r3', url, { status: 'REJECTED' })])
    expect(merged3).toHaveLength(0)
  })

  it('队列快照字段映射到卡片视图模型并保留 pendingInboundItem 标记与原引用', () => {
    const q = makeQueue('q9', 'https://www.gigab2b.com/p/q9')
    const [row] = mergeSharedPoolReviewRows('GIGACLOUD', [], [q])
    expect(row.pendingInboundItem).toBe(q)
    expect(row).toMatchObject({
      productId: 'sku-q-q9',
      title: 'PENDING q9',
      priceText: '$20',
      category: '收纳',
      subcategory: '收纳箱',
      tertiaryCategory: '塑料箱',
      warehouseCode: 'GIGACLOUD',
      shippingFeeText: '$3',
      gigaIndex: 82
    })
  })

  it('1688 仓不受大健合并口径影响（1688 正式仓产品不并入大健，1688 队列不并入大健）', () => {
    const giga = [makeActive('g1', 'https://www.gigab2b.com/p/g1')]
    const ali = [makeActive('l1', 'https://detail.1688.com/l1', { warehouseCode: '1688' })]
    expect(mergeSharedPoolReviewRows('GIGACLOUD', [...giga, ...ali], [])).toHaveLength(1)
    expect(mergeSharedPoolReviewRows('1688', [...giga, ...ali], [])).toHaveLength(1)
  })
})

describe('collectSharedPoolSourceUrls 候选共享池去重集合', () => {
  it('收录目标仓 ACTIVE 与 PENDING 队列 sourceUrl（trim 归一），REJECTED 已打回候选不再占用，不含 CONFIRMED 或其它仓', () => {
    const active = [
      makeActive('a1', 'https://www.gigab2b.com/p/a1'),
      makeActive('l1', 'https://detail.1688.com/l1', { warehouseCode: '1688' })
    ]
    const queue = [
      makeQueue('q1', ' https://www.gigab2b.com/p/q1 ', { origin: 'ERP' }),
      makeQueue('r1', ' https://www.gigab2b.com/p/rejected ', { status: 'REJECTED' }),
      makeQueue('c1', 'https://www.gigab2b.com/p/confirmed', { status: 'CONFIRMED' })
    ]
    const urls = collectSharedPoolSourceUrls('GIGACLOUD', active, queue)
    expect(urls.has('https://www.gigab2b.com/p/a1')).toBe(true)
    expect(urls.has('https://www.gigab2b.com/p/q1')).toBe(true)
    expect(urls.has('https://www.gigab2b.com/p/rejected')).toBe(false)
    expect(urls.has('https://www.gigab2b.com/p/confirmed')).toBe(false)
    expect(urls.has('https://detail.1688.com/l1')).toBe(false)
    expect(urls.size).toBe(2)
  })
})
