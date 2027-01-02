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

function makeRepo(options: { queueRow?: { id: string; status: string } | null; selectionExists?: boolean } = {}) {
  const queueRow = options.queueRow ?? null
  const queueCreate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => data)
  const queueUpdate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => data)
  const queueDeleteMany = vi.fn().mockResolvedValue({ count: 1 })
  const whUpsert = vi.fn(async ({ create }: { create: Record<string, unknown> }) => create)
  const whUpdateMany = vi.fn().mockResolvedValue({ count: 1 })
  const whFindFirst = vi.fn().mockResolvedValue(null)
  const fakeDb = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    selectionRecord: {
      findFirst: vi.fn().mockResolvedValue({ payload: makeItem() }),
      update: vi.fn().mockResolvedValue({}),
      deleteMany: vi.fn().mockResolvedValue({ count: options.selectionExists === false ? 0 : 1 })
    },
    supplyWarehouseProduct: {
      findFirst: whFindFirst,
      upsert: whUpsert,
      updateMany: whUpdateMany
    },
    inboundQueueItem: {
      findUnique: vi.fn(async () => queueRow),
      findFirst: vi.fn(async () => queueRow),
      create: queueCreate,
      update: queueUpdate,
      deleteMany: queueDeleteMany,
      findMany: vi.fn(async () => [])
    }
  }
  const repo = new CollectionRepository('org-1', fakeDb as never)
  ;(repo as unknown as { registerProductIntake: unknown }).registerProductIntake = vi.fn().mockResolvedValue(undefined)
  ;(repo as unknown as { getSelectionCatalog: unknown }).getSelectionCatalog = vi.fn(async () => [makeItem({ decision: 'APPROVED' })])
  return { repo, queueCreate, queueUpdate, queueDeleteMany, whUpsert, whUpdateMany }
}

const queueSnapshot = {
  platformCode: 'GIGACLOUD', warehouseCode: 'GIGACLOUD', itemCode: '1453488', title: 'Test Sofa',
  imageUrl: '', priceText: '$100', category: '家具', subcategory: '沙发', tertiaryCategory: '布艺沙发',
  sourceUrl: 'https://www.gigab2b.com/p/1453488', tags: []
}

describe('优选决策服务端流程：通过直入正式仓 ACTIVE，不经入库处理队列', () => {
  it('供应链优选 APPROVED 直写正式仓 ACTIVE（带地区默认值），不写入库队列', async () => {
    const h = makeRepo()
    await h.repo.updateSelectionDecision('sel-1', 'APPROVED')
    expect(h.whUpsert).toHaveBeenCalledTimes(1)
    const call = h.whUpsert.mock.calls[0]![0] as { create: Record<string, unknown>; update: Record<string, unknown> }
    expect(call.create).toMatchObject({
      orgId: 'org-1', warehouseCode: 'GIGACLOUD', selectionId: 'sel-1', status: 'ACTIVE',
      sourceUrl: 'https://www.gigab2b.com/p/1453488', productId: '1453488'
    })
    expect((call.create.payload as Record<string, unknown>).region).toBe('美国货盘')
    expect(call.update).toMatchObject({ status: 'ACTIVE' })
    expect(h.queueCreate).not.toHaveBeenCalled()
    expect(h.queueUpdate).not.toHaveBeenCalled()
  })

  it('优选 APPROVED 不触碰既有队列行（即便存在历史 CONFIRMED/SELECTION 行也不改队列状态）', async () => {
    const h = makeRepo({ queueRow: { id: 'iq-1', status: 'CONFIRMED' } })
    await h.repo.updateSelectionDecision('sel-1', 'APPROVED')
    expect(h.whUpsert).toHaveBeenCalledTimes(1)
    expect(h.queueCreate).not.toHaveBeenCalled()
    expect(h.queueUpdate).not.toHaveBeenCalled()
  })

  it('淘汰/打回不直写正式仓 ACTIVE，归档既有仓行并物理删除该优选 PENDING SELECTION 队列残留', async () => {
    const h = makeRepo()
    await h.repo.updateSelectionDecision('sel-1', 'REJECTED')
    expect(h.whUpsert).not.toHaveBeenCalled()
    expect(h.whUpdateMany).toHaveBeenCalledTimes(1)
    expect(h.queueDeleteMany).toHaveBeenCalledWith({
      where: { orgId: 'org-1', origin: 'SELECTION', sourceId: 'sel-1', status: 'PENDING' }
    })
  })

  it('「候选」打回候选（returnSelectionToCandidates）删除优选记录并顺带清理残留 PENDING SELECTION 队列行', async () => {
    const h = makeRepo()
    await h.repo.returnSelectionToCandidates('sel-1')
    expect(h.queueDeleteMany).toHaveBeenCalledWith({
      where: { orgId: 'org-1', origin: 'SELECTION', sourceId: 'sel-1', status: 'PENDING' }
    })
  })

  it('returnSelectionToCandidates 记录不存在时抛 404 且不清理队列', async () => {
    const h = makeRepo({ selectionExists: false })
    await expect(h.repo.returnSelectionToCandidates('sel-missing')).rejects.toMatchObject({ statusCode: 404 })
    expect(h.queueDeleteMany).not.toHaveBeenCalled()
  })

  it('intakeInboundQueue 仅放行 WAREHOUSE 抄送货盘行，忽略 SELECTION 与 ERP 自动入队且不抛错', async () => {
    const h = makeRepo()
    await h.repo.intakeInboundQueue([
      { origin: 'WAREHOUSE', sourceId: 'wh-1', warehouseProductId: 'wh-1', snapshot: queueSnapshot },
      { origin: 'SELECTION', sourceId: 'sel-1', selectionId: 'sel-1', snapshot: queueSnapshot },
      { origin: 'ERP', sourceId: 'erp-1', snapshot: queueSnapshot }
    ] as never)
    expect(h.queueCreate).toHaveBeenCalledTimes(1)
    expect(h.queueCreate.mock.calls[0]![0].data).toMatchObject({ origin: 'WAREHOUSE', sourceId: 'wh-1', warehouseProductId: 'wh-1', status: 'PENDING' })
  })

  it('intakeInboundQueue 纯 SELECTION/ERP 批次为空操作并正常返回队列列表', async () => {
    const h = makeRepo()
    const result = await h.repo.intakeInboundQueue([
      { origin: 'ERP', sourceId: 'erp-1', snapshot: queueSnapshot },
      { origin: 'SELECTION', sourceId: 'sel-1', selectionId: 'sel-1', snapshot: queueSnapshot }
    ] as never)
    expect(h.queueCreate).not.toHaveBeenCalled()
    expect(h.queueUpdate).not.toHaveBeenCalled()
    expect(Array.isArray(result)).toBe(true)
  })
})
