import { describe, expect, it } from 'vitest'
import type { InboundOrigin, InboundProcessingItem, InboundStatus, SupplyWarehouseProduct } from '../contracts'
import { collectSharedPoolSourceUrls } from '../sharedPoolMerge'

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
  origin: 'WAREHOUSE' as InboundOrigin,
  sourceId: `src-${id}`,
  selectionId: `qsel-${id}`,
  warehouseProductId: `wh-${id}`,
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
    collectedAt: '2026-12-02T00:00:00.000Z'
  },
  createdAt: '2026-12-02T00:00:00.000Z',
  updatedAt: '2026-12-03T00:00:00.000Z',
  confirmedAt: null,
  ...overrides
})

describe('collectSharedPoolSourceUrls 候选共享池去重集合', () => {
  it('收录目标仓 ACTIVE 与 PENDING 队列 sourceUrl（trim 归一），REJECTED 已打回候选不再占用，不含 CONFIRMED 或其它仓', () => {
    const active = [
      makeActive('a1', 'https://www.gigab2b.com/p/a1'),
      makeActive('l1', 'https://detail.1688.com/l1', { warehouseCode: '1688' })
    ]
    const queue = [
      makeQueue('q1', ' https://www.gigab2b.com/p/q1 ', { origin: 'WAREHOUSE' }),
      makeQueue('r1', ' https://www.gigab2b.com/p/rejected ', { status: 'REJECTED' }),
      makeQueue('c1', 'https://www.gigab2b.com/p/confirmed', { status: 'CONFIRMED' }),
      makeQueue('w1', 'https://1688.example/w1', { snapshot: { ...makeQueue('w1', '').snapshot, warehouseCode: '1688', platformCode: '1688' } })
    ]
    const urls = collectSharedPoolSourceUrls('GIGACLOUD', active, queue)
    expect(urls.has('https://www.gigab2b.com/p/a1')).toBe(true)
    expect(urls.has('https://www.gigab2b.com/p/q1')).toBe(true)
    expect(urls.has('https://www.gigab2b.com/p/rejected')).toBe(false)
    expect(urls.has('https://www.gigab2b.com/p/confirmed')).toBe(false)
    expect(urls.has('https://detail.1688.com/l1')).toBe(false)
    expect(urls.has('https://1688.example/w1')).toBe(false)
    expect(urls.size).toBe(2)
  })

  it('正式入库队列 PENDING 行只用于候选去重，不反推为正式仓商品', () => {
    const urls = collectSharedPoolSourceUrls('GIGACLOUD', [], [makeQueue('q9', 'https://www.gigab2b.com/p/q9')])
    expect(urls.size).toBe(1)
    expect(urls.has('https://www.gigab2b.com/p/q9')).toBe(true)
  })
})
