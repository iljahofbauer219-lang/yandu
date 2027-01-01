import { describe, expect, it, vi } from 'vitest'
import { CollectionRepository } from '../repository.js'

function makeItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sel-1', platformCode: 'GIGACLOUD', sourceUrl: 'https://www.gigab2b.com/p/1453488',
    sourceArea: 'SUPPLY', productId: '1453488', title: 'Test Sofa', imageUrl: 'https://img.test/1.jpg', priceText: '$100',
    category: '家具', subcategory: '沙发', tertiaryCategory: '布艺沙发', decision: 'PENDING',
    collectedAt: '2026-12-01T00:00:00.000Z', collectedBy: 'tester',
    ...overrides
  } as never
}

function makeRepo(options: { queueRow?: { id: string; status: string } | null } = {}) {
  const queueRow = options.queueRow ?? null
  const queueCreate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => data)
  const queueUpdate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => data)
  const queueUpdateMany = vi.fn().mockResolvedValue({ count: 1 })
  const whUpsert = vi.fn().mockResolvedValue({})
  const whUpdateMany = vi.fn().mockResolvedValue({ count: 1 })
  const whFindFirst = vi.fn().mockResolvedValue(null)
  const fakeDb = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    selectionRecord: {
      findFirst: vi.fn().mockResolvedValue({ payload: makeItem() }),
      update: vi.fn().mockResolvedValue({})
    },
    supplyWarehouseProduct: {
      findFirst: whFindFirst,
      upsert: whUpsert,
      updateMany: whUpdateMany
    },
    inboundQueueItem: {
      findUnique: vi.fn(async () => queueRow),
      create: queueCreate,
      update: queueUpdate,
      updateMany: queueUpdateMany,
      findMany: vi.fn(async () => [])
    }
  }
  const repo = new CollectionRepository('org-1', fakeDb as never)
  ;(repo as unknown as { registerProductIntake: unknown }).registerProductIntake = vi.fn().mockResolvedValue(undefined)
  ;(repo as unknown as { getSelectionCatalog: unknown }).getSelectionCatalog = vi.fn(async () => [makeItem({ decision: 'APPROVED' })])
  return { repo, queueCreate, queueUpdate, queueUpdateMany, whUpsert, whUpdateMany }
}

describe('优选 APPROVED 统一进入货盘仓库入库队列（服务端先写）', () => {
  it('供应链优选 APPROVED 不直写正式仓 ACTIVE，写 SELECTION PENDING 共享队列并携带地区与快照', async () => {
    const h = makeRepo()
    await h.repo.updateSelectionDecision('sel-1', 'APPROVED')
    expect(h.whUpsert).not.toHaveBeenCalled()
    expect(h.queueCreate).toHaveBeenCalledTimes(1)
    const data = h.queueCreate.mock.calls[0]![0].data as Record<string, unknown>
    expect(data).toMatchObject({ orgId: 'org-1', origin: 'SELECTION', sourceId: 'sel-1', selectionId: 'sel-1', status: 'PENDING', region: '美国货盘', warehouseProductId: null })
    const snapshot = JSON.parse(String(data.snapshotJson)) as Record<string, unknown>
    expect(snapshot).toMatchObject({ warehouseCode: 'GIGACLOUD', itemCode: '1453488', sourceUrl: 'https://www.gigab2b.com/p/1453488', title: 'Test Sofa', region: '美国货盘' })
  })

  it('已 CONFIRMED 的 SELECTION 队列行重审 APPROVED 不被重置回 PENDING', async () => {
    const h = makeRepo({ queueRow: { id: 'iq-1', status: 'CONFIRMED' } })
    await h.repo.updateSelectionDecision('sel-1', 'APPROVED')
    expect(h.queueCreate).not.toHaveBeenCalled()
    expect(h.queueUpdate).not.toHaveBeenCalled()
  })

  it('淘汰/打回不写正式仓，保留既有 ARCHIVED 归档并把该优选 PENDING 队列行置 REJECTED', async () => {
    const h = makeRepo()
    await h.repo.updateSelectionDecision('sel-1', 'REJECTED')
    expect(h.whUpsert).not.toHaveBeenCalled()
    expect(h.whUpdateMany).toHaveBeenCalledTimes(1)
    expect(h.queueUpdateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { orgId: 'org-1', origin: 'SELECTION', sourceId: 'sel-1', status: 'PENDING' },
      data: expect.objectContaining({ status: 'REJECTED' })
    }))
  })
})
