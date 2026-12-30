import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { defaultWarehouseRegion, resolveWarehouseRegion } from '../inboundQueue.js'
import { CollectionRepository } from '../repository.js'

function makeSelectionItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sel-1', platformCode: 'GIGACLOUD', sourceUrl: 'https://www.gigab2b.com/index.php?route=product/product&product_id=1453488',
    sourceArea: 'SUPPLY', productId: '1453488', title: 'Test Sofa', imageUrl: 'https://img.test/1.jpg', priceText: '$100',
    category: '家具', subcategory: '沙发', tertiaryCategory: '布艺沙发', collectedAt: '2026-12-01T00:00:00.000Z', collectedBy: 'tester',
    ...overrides
  } as never
}

function makeUpsertRepo(existing: { id: string; payload: unknown } | null) {
  const upsertMock = vi.fn().mockResolvedValue({})
  const fakeDb = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    supplyWarehouseProduct: {
      findFirst: vi.fn().mockResolvedValue(existing),
      upsert: upsertMock
    }
  }
  const repo = new CollectionRepository('org-1', fakeDb as never)
  ;(repo as unknown as { registerProductIntake: unknown }).registerProductIntake = vi.fn().mockResolvedValue(undefined)
  return { repo, upsertMock }
}

function makeConfirmRepo(options: { queueRegion: string; existingPayload?: Record<string, unknown>; snapshotExtra?: Record<string, unknown> }) {
  const warehouseRow = { id: 'wh-1', status: 'PENDING', warehouseProductId: 'wh-1', selectionId: '', origin: 'SELECTION', region: options.queueRegion, snapshotJson: JSON.stringify({ warehouseCode: 'GIGACLOUD', sourceUrl: 'https://giga.test/1', itemCode: '1453488', title: 'Sofa', ...options.snapshotExtra }) }
  const targetRow = { id: 'wh-1', payload: options.existingPayload || {} }
  const updateWarehouse = vi.fn()
  let updatedWhRow: Record<string, unknown> | null = targetRow
  updateWarehouse.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => { updatedWhRow = { id: 'wh-1', ...(updatedWhRow || {}), ...data }; return updatedWhRow })
  const fakeDb = {
    inboundQueueItem: {
      findFirst: vi.fn().mockResolvedValue(warehouseRow),
      update: vi.fn().mockResolvedValue({})
    },
    supplyWarehouseProduct: {
      findFirst: vi.fn(async ({ select }: { select?: unknown }) => select ? { id: 'wh-1', status: 'ACTIVE' } : updatedWhRow),
      update: updateWarehouse,
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => { updatedWhRow = { ...data }; return updatedWhRow })
    }
  }
  const repo = new CollectionRepository('org-1', fakeDb as never)
  ;(repo as unknown as { withCollectorFallback: unknown }).withCollectorFallback = async (rows: unknown[]) => rows
  ;(repo as unknown as { listInboundQueue: unknown }).listInboundQueue = vi.fn().mockResolvedValue([])
  return { repo, updateWarehouse }
}

describe('地区货盘默认映射与解析纯函数', () => {
  it('大健云仓默认地区为美国货盘，其它平台不伪造默认地区', () => {
    expect(defaultWarehouseRegion('GIGACLOUD')).toBe('美国货盘')
    expect(defaultWarehouseRegion('1688')).toBe('')
    expect(defaultWarehouseRegion('')).toBe('')
  })

  it('resolveWarehouseRegion 按顺序取首个非空字符串，全空回落平台默认', () => {
    expect(resolveWarehouseRegion('GIGACLOUD', '', undefined, ' 美国货盘 ')).toBe('美国货盘')
    expect(resolveWarehouseRegion('GIGACLOUD', '欧洲货盘', '美国货盘')).toBe('欧洲货盘')
    expect(resolveWarehouseRegion('GIGACLOUD', '', null)).toBe('美国货盘')
    expect(resolveWarehouseRegion('1688', '', null)).toBe('')
  })
})

describe('upsertSupplyWarehouseProduct 地区带出与 payload 防抹除', () => {
  it('大健云仓新商品优选 APPROVED 直落正式仓自动写 region=美国货盘', async () => {
    const { repo, upsertMock } = makeUpsertRepo(null)
    await (repo as unknown as { upsertSupplyWarehouseProduct(item: unknown): Promise<{ region?: string }> }).upsertSupplyWarehouseProduct(makeSelectionItem())
    const payload = upsertMock.mock.calls[0]![0].create.payload
    expect(payload.region).toBe('美国货盘')
  })

  it('已有仓行重审 APPROVED 保留手动 region、coreTermZh/coreTermEn 不被抹除', async () => {
    const { repo, upsertMock } = makeUpsertRepo({ id: 'wh-9', payload: { id: 'wh-9', region: '欧洲货盘', coreTermZh: '沙发', coreTermEn: 'Sofa' } })
    await (repo as unknown as { upsertSupplyWarehouseProduct(item: unknown): Promise<unknown> }).upsertSupplyWarehouseProduct(makeSelectionItem())
    const payload = upsertMock.mock.calls[0]![0].update.payload
    expect(payload.id).toBe('wh-9')
    expect(payload.region).toBe('欧洲货盘')
    expect(payload.coreTermZh).toBe('沙发')
    expect(payload.coreTermEn).toBe('Sofa')
  })

  it('非大健云仓商品无既有 region 时不写美国货盘', async () => {
    const { repo, upsertMock } = makeUpsertRepo(null)
    await (repo as unknown as { upsertSupplyWarehouseProduct(item: unknown): Promise<unknown> }).upsertSupplyWarehouseProduct(makeSelectionItem({ platformCode: '1688' }))
    const payload = upsertMock.mock.calls[0]![0].create.payload
    expect(payload.region || '').toBe('')
  })
})

describe('confirmInboundQueue 队列地区带入正式仓 payload', () => {
  it('队列行 region 写入正式仓 payload.region', async () => {
    const { repo, updateWarehouse } = makeConfirmRepo({ queueRegion: '美国货盘' })
    await repo.confirmInboundQueue('q-1')
    expect(updateWarehouse.mock.calls[0]![0].data.payload.region).toBe('美国货盘')
  })

  it('队列 region 为空时大健云仓回落默认美国货盘', async () => {
    const { repo, updateWarehouse } = makeConfirmRepo({ queueRegion: '' })
    await repo.confirmInboundQueue('q-1')
    expect(updateWarehouse.mock.calls[0]![0].data.payload.region).toBe('美国货盘')
  })

  it('已有仓行 region 不被空 snapshot.region 覆盖', async () => {
    const { repo, updateWarehouse } = makeConfirmRepo({ queueRegion: '', existingPayload: { region: '欧洲货盘' }, snapshotExtra: { region: '' } })
    await repo.confirmInboundQueue('q-1')
    expect(updateWarehouse.mock.calls[0]![0].data.payload.region).toBe('欧洲货盘')
  })
})

describe('退回新建队列行继承仓库地区', () => {
  it('源码守卫：returnInboundQueue 新建分支不再硬编码 region 空串', () => {
    const source = readFileSync(path.resolve(__dirname, '../repository.ts'), 'utf8')
    const fnStart = source.indexOf('async returnInboundQueue(')
    const fnBody = source.slice(fnStart, fnStart + 4200)
    expect(fnBody).not.toContain("warehouseProductId, region: '', snapshot")
  })
})
