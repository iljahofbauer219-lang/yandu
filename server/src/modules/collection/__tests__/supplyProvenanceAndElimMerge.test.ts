import { describe, expect, it, vi } from 'vitest'
import { backfillSupplyCollectedAt, planEliminationHistoryMerge } from '../utils.js'
import { CollectionRepository } from '../repository.js'

const ORIG_OPERATOR = '朱云初（13426964913）'

describe('服务端采集时间回退与淘汰历史幂等合并', () => {
  it('backfillSupplyCollectedAt：仅补缺 collectedAt，取该 candidateKey 最早真实记录时间，不改已有值', () => {
    const products = [
      { platformCode: 'GIGACLOUD', url: 'https://g/1', collectedAt: '' },
      { platformCode: 'GIGACLOUD', url: 'https://g/2', collectedAt: '2026-12-01T00:00:00.000Z' },
      { platformCode: 'GIGACLOUD', url: 'https://g/3' }
    ]
    const records = [
      { candidateKey: 'GIGACLOUD:https://g/1', collectedAt: '2026-11-10T02:00:00.000Z' },
      { candidateKey: 'GIGACLOUD:https://g/1', collectedAt: '2026-09-05T01:00:00.000Z' },
      { candidateKey: 'GIGACLOUD:https://g/2', collectedAt: '2026-08-01T00:00:00.000Z' }
    ]
    const out = backfillSupplyCollectedAt(products, records)
    expect(out[0]!.collectedAt).toBe('2026-09-05T01:00:00.000Z')
    expect(out[1]!.collectedAt).toBe('2026-12-01T00:00:00.000Z')
    expect(out[2]!.collectedAt).toBeUndefined()
    expect(products[0]!.collectedAt).toBe('')
  })

  it('planEliminationHistoryMerge：按 identityKey 或 sourceUrl 幂等跳过，批内也去重，不改状态/操作人', () => {
    const row = (identityKey: string, sourceUrl: string, status = 'ACTIVE') => ({
      identityKey, platformCode: 'GIGACLOUD', sourceUrl, status, operator: ORIG_OPERATOR, eliminatedAt: '2026-09-27T09:00:00.000Z'
    })
    const plan = planEliminationHistoryMerge(
      [{ identityKey: 'GIGACLOUD:1', sourceUrl: 'https://g/a' }, { identityKey: 'OTHER', sourceUrl: 'https://g/b' }],
      [row('GIGACLOUD:1', 'https://g/a'), row('NEW1', 'https://g/b'), row('NEW2', 'https://g/c', 'REENABLED'), row('NEW2', 'https://g/c', 'REENABLED'), row('NEW3', 'https://g/d')]
    )
    expect(plan.toCreate.map(r => r.identityKey)).toEqual(['NEW2', 'NEW3'])
    expect(plan.skipped).toBe(3)
    expect(plan.toCreate[0]!.status).toBe('REENABLED')
    expect(plan.toCreate[0]!.operator).toBe(ORIG_OPERATOR)
  })

  it('getCandidateWorkspace 对缺 collectedAt 的候选从采集记录回退真实时间', async () => {
    const db = {
      marketCandidate: { findMany: vi.fn().mockResolvedValue([]) },
      supplyCandidate: { findMany: vi.fn().mockResolvedValue([
        { payload: { platformCode: 'GIGACLOUD', url: 'https://g/1', productId: '632721', collectedAt: '' }, deletedAt: null, selected: 0, score: 90, sortOrder: 1, task: { createdAt: '2026-09-01T00:00:00.000Z' } }
      ]) },
      candidateCollectionRun: { findMany: vi.fn().mockResolvedValue([]) },
      candidateCollectionRecord: { findMany: vi.fn().mockResolvedValue([
        { candidateArea: 'SUPPLY', candidateKey: 'GIGACLOUD:https://g/1', collectionRunId: 'r1', platformCode: 'GIGACLOUD', collectionMethod: 'CATEGORY_URL', sourceEntry: 'e', sourceRank: 1, collectedAt: '2026-09-05T01:00:00.000Z' }
      ]) }
    }
    const repo = new CollectionRepository('org-a', db as never)
    const ws = await repo.getCandidateWorkspace()
    expect(ws.supplyProducts[0]!.collectedAt).toBe('2026-09-05T01:00:00.000Z')
  })

  it('rereadCandidateFacts 只合窄事实 patch，不改写候选与仓库已有 collectedAt/collectedBy', async () => {
    const candOld = { platformCode: 'GIGACLOUD', url: 'https://g/9', productId: '1125049', title: '旧', collectedAt: '2026-09-10T00:00:00.000Z', collectedBy: '朱云初', shippingFeeText: '' }
    const whOld = { platformCode: 'GIGACLOUD', url: 'https://g/9', productId: '1125049', title: '旧', collectedAt: '2026-09-09T00:00:00.000Z', collectedBy: '原采集人', shippingFeeText: '$20' }
    const candidateUpdates: Record<string, unknown>[] = []
    const warehouseUpdates: Record<string, unknown>[] = []
    const db: Record<string, unknown> = {
      $queryRaw: vi.fn().mockResolvedValue([{ taskId: 't1', url: 'https://g/9', payload: candOld }]),
      $transaction: vi.fn(async (fn: (tx: unknown) => unknown) => fn(db)),
      supplyCandidate: {
        update: vi.fn(async ({ data }: { data: { payload: Record<string, unknown> } }) => { candidateUpdates.push(data.payload); return {} }),
        findMany: vi.fn().mockResolvedValue([{ payload: candOld, deletedAt: null, selected: 0, score: 90, sortOrder: 1, task: { createdAt: '2026-09-01T00:00:00.000Z' } }])
      },
      supplyWarehouseProduct: {
        findMany: vi.fn().mockResolvedValue([{ id: 'w1', warehouseCode: 'GIGACLOUD', sourceUrl: 'https://g/9', productId: '1125049', title: '旧', imageUrl: '', priceText: '$10', supplierName: '', category: '家具', subcategory: '床', tertiaryCategory: '床架', status: 'ACTIVE', payload: whOld, updatedAt: '2026-09-01T00:00:00.000Z' }]),
        update: vi.fn(async ({ data }: { data: { payload: Record<string, unknown> } }) => { warehouseUpdates.push(data.payload); return {} })
      },
      marketCandidate: { findMany: vi.fn().mockResolvedValue([]) },
      candidateCollectionRun: { findMany: vi.fn().mockResolvedValue([]) },
      candidateCollectionRecord: { findMany: vi.fn().mockResolvedValue([]) }
    }
    const repo = new CollectionRepository('org-a', db as never)
    await repo.rereadCandidateFacts({ platformCode: 'GIGACLOUD', url: 'https://g/9', facts: { shippingFeeText: '$5', gigaIndex: 90 } })
    expect(candidateUpdates[0]!.shippingFeeText).toBe('$5')
    expect(candidateUpdates[0]!.collectedAt).toBe('2026-09-10T00:00:00.000Z')
    expect(candidateUpdates[0]!.collectedBy).toBe('朱云初')
    expect(warehouseUpdates[0]!.shippingFeeText).toBe('$5')
    expect(warehouseUpdates[0]!.collectedAt).toBe('2026-09-09T00:00:00.000Z')
    expect(warehouseUpdates[0]!.collectedBy).toBe('原采集人')
  })

  it('migrateWorkflowHistory 合并 eliminations：幂等只新增淘汰行、保留原状态/操作人/时间且不触碰优选/候选状态', async () => {
    const elimCreated: Record<string, unknown>[] = []
    const db: Record<string, unknown> = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      $transaction: vi.fn(async (fn: (tx: unknown) => unknown) => fn(db)),
      selectionRecord: { findMany: vi.fn().mockResolvedValue([]) },
      supplyWarehouseProduct: { findMany: vi.fn().mockResolvedValue([]) },
      inboundQueueItem: { findMany: vi.fn().mockResolvedValue([]) },
      eliminatedProduct: {
        findMany: vi.fn().mockResolvedValue([{ identityKey: 'GIGACLOUD:existing', sourceUrl: 'https://g/existing' }]),
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => { elimCreated.push(data); return data })
      }
    }
    const repo = new CollectionRepository('org-a', db as never)
    const input = {
      dryRun: false,
      selections: [], warehouse: [], inbound: [],
      eliminations: [
        { id: 'local-1', identityKey: 'GIGACLOUD:632721', platformCode: 'GIGACLOUD', productId: '632721', sourceUrl: 'https://g/new', title: '甲', imageUrl: '', priceText: '', origin: 'CANDIDATE' as const, originRecordId: 'GIGACLOUD:https://g/new', reason: '', operator: ORIG_OPERATOR, status: 'ACTIVE' as const, eliminatedAt: '2026-09-27T09:00:00.000Z', reenabledAt: null },
        { id: 'local-2', identityKey: 'GIGACLOUD:1125049', platformCode: 'GIGACLOUD', productId: '1125049', sourceUrl: 'https://g/reenabled', title: '乙', imageUrl: '', priceText: '', origin: 'SELECTION' as const, originRecordId: 'sel-x', reason: '', operator: ORIG_OPERATOR, status: 'REENABLED' as const, eliminatedAt: '2026-10-02T10:00:00.000Z', reenabledAt: '2026-10-03T11:00:00.000Z' }
      ]
    }
    const result = await repo.migrateWorkflowHistory(input as never)
    expect(result.elimCreated).toBe(2)
    expect(elimCreated).toHaveLength(2)
    expect(elimCreated[0]).toMatchObject({ orgId: 'org-a', status: 'ACTIVE', operator: ORIG_OPERATOR, eliminatedAt: '2026-09-27T09:00:00.000Z' })
    expect(elimCreated[1]).toMatchObject({ orgId: 'org-a', status: 'REENABLED', operator: ORIG_OPERATOR, reenabledAt: '2026-10-03T11:00:00.000Z' })

    // dryRun 不写入且预览数准确
    const preview = await repo.migrateWorkflowHistory({ ...input, dryRun: true } as never)
    expect(preview.elimToCreate).toBe(2)
    expect(elimCreated).toHaveLength(2)
  })
})
