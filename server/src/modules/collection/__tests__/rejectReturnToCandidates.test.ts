import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { CollectionRepository } from '../repository.js'

const URL1 = 'https://www.gigab2b.com/p/1'

function makeQueueRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'iq-1',
    orgId: 'org-1',
    origin: 'SELECTION',
    sourceId: 'sel-1',
    selectionId: 'sel-1',
    warehouseProductId: null,
    region: '美国货盘',
    status: 'REJECTED',
    snapshotJson: JSON.stringify({ warehouseCode: 'GIGACLOUD', itemCode: 'SKU-1', title: 'Rejected Sofa', sourceUrl: URL1 }),
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-30T00:00:00.000Z',
    confirmedAt: null,
    ...overrides
  }
}

type QueueRow = ReturnType<typeof makeQueueRow>

function makeHarness(opts: {
  queue?: QueueRow[]
  warehouse?: Array<{ id: string; status: string; warehouseCode?: string; sourceUrl?: string }>
  selections?: Array<{ id: string; taskId: string }>
  candidates?: Array<{ taskId: string; url: string; deletedAt: string | null; selected: number }>
  tasks?: Array<{ id: string; createdAt: string }>
  intake?: Array<{ identityKey: string; lastStage: string }>
} = {}) {
  const queue = opts.queue ?? [makeQueueRow(), makeQueueRow({ id: 'iq-2', status: 'PENDING', sourceId: 'sel-2', selectionId: 'sel-2', snapshotJson: JSON.stringify({ warehouseCode: 'GIGACLOUD', sourceUrl: 'https://www.gigab2b.com/p/2' }) })]
  const warehouse = opts.warehouse ?? []
  const selections = opts.selections ?? [{ id: 'sel-1', taskId: 'task-1' }]
  const candidates = opts.candidates ?? [{ taskId: 'task-1', url: URL1, deletedAt: '2026-12-01T00:00:00.000Z', selected: 1 }]
  const tasks = opts.tasks ?? [{ id: 'task-1', createdAt: '2026-12-01T00:00:00.000Z' }]
  const intake = opts.intake ?? [{ identityKey: 'k1', lastStage: 'SELECTION' }]

  const queueDelete = vi.fn(async ({ where }: { where: { id: string } }) => {
    const index = queue.findIndex(row => row.id === where.id)
    if (index < 0) throw new Error('row not found')
    return queue.splice(index, 1)[0]
  })
  const selectionDeleteMany = vi.fn(async ({ where }: { where: { id: string; orgId: string } }) => {
    const index = selections.findIndex(row => row.id === where.id)
    if (index >= 0) selections.splice(index, 1)
    return { count: index >= 0 ? 1 : 0 }
  })
  const candidateUpdateMany = vi.fn(async ({ where, data }: { where: { orgId: string; url: string }; data: Record<string, unknown> }) => {
    let count = 0
    for (const row of candidates) {
      if (row.url === where.url) { Object.assign(row, data); count++ }
    }
    return { count }
  })
  const candidateCreate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
    candidates.push({ taskId: String(data.taskId), url: String(data.url), deletedAt: null, selected: 0 })
    return data
  })
  const intakeUpdate = vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
    Object.assign(intake[0]!, data)
    return intake[0]
  })
  const queueUpdate = vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
    const row = queue.find(item => item.id === where.id)
    if (!row) throw new Error('row not found')
    Object.assign(row, data)
    return row
  })
  const warehouseUpdateMany = vi.fn(async ({ where, data }: { where: { id: string; orgId?: string; status?: string }; data: Record<string, unknown> }) => {
    let count = 0
    for (const row of warehouse) {
      if (row.id === where.id && (!where.status || row.status === where.status)) {
        Object.assign(row, data)
        count++
      }
    }
    return { count }
  })
  const fakeDb = {
    inboundQueueItem: {
      findFirst: vi.fn(async ({ where }: { where: { id: string; orgId: string } }) => queue.find(row => row.id === where.id && row.orgId === where.orgId) ?? null),
      findUnique: vi.fn(async ({ where }: { where: { orgId_origin_sourceId: { orgId: string; origin: string; sourceId: string } } }) => {
        const key = where.orgId_origin_sourceId
        return queue.find(row => row.orgId === key.orgId && row.origin === key.origin && row.sourceId === key.sourceId) ?? null
      }),
      findMany: vi.fn(async ({ where }: { where: { orgId: string; status?: string } }) => queue.filter(row => row.orgId === where.orgId && (!where.status || row.status === where.status))),
      update: queueUpdate,
      create: vi.fn(async ({ data }: { data: QueueRow }) => { queue.push(data); return data }),
      delete: queueDelete
    },
    supplyWarehouseProduct: {
      findFirst: vi.fn(async ({ where }: { where: Record<string, string> }) => warehouse.find(row =>
        (where.id ? row.id === where.id : true) && (where.sourceUrl ? row.sourceUrl === where.sourceUrl : true) && (where.warehouseCode ? row.warehouseCode === where.warehouseCode : true)) ?? null),
      updateMany: warehouseUpdateMany
    },
    selectionRecord: {
      findFirst: vi.fn(async ({ where }: { where: { id: string; orgId: string } }) => selections.find(row => row.id === where.id) ?? null),
      deleteMany: selectionDeleteMany
    },
    supplyCandidate: {
      findMany: vi.fn(async ({ where }: { where: { orgId: string; url: string } }) => candidates.filter(row => row.url === where.url)),
      updateMany: candidateUpdateMany,
      create: candidateCreate
    },
    selectionTask: {
      findFirst: vi.fn(async () => tasks[0] ?? null)
    },
    productIntakeRegistry: {
      findUnique: vi.fn(async () => intake[0] ?? null),
      update: intakeUpdate
    }
  }
  const repo = new CollectionRepository('org-1', fakeDb as never)
  return { repo, queue, warehouse, candidates, selections, intake, queueDelete, queueUpdate, warehouseUpdateMany, selectionDeleteMany, candidateUpdateMany, candidateCreate, intakeUpdate }
}

describe('CollectionRepository.rejectInboundQueue（驳回＝置 REJECTED 保留、不打回采集候选）', () => {
  it('WAREHOUSE 抄送行置 REJECTED 保留在队列，仓品保持 ACTIVE，不动候选/优选回联/intake', async () => {
    const h = makeHarness({
      queue: [makeQueueRow({ origin: 'WAREHOUSE', sourceId: 'warehouse:wh-1', selectionId: '', warehouseProductId: 'wh-1', status: 'PENDING' }), makeQueueRow({ id: 'iq-2', status: 'PENDING' })],
      warehouse: [{ id: 'wh-1', status: 'ACTIVE' }]
    })
    const list = await h.repo.rejectInboundQueue('iq-1')
    expect(h.queueUpdate).toHaveBeenCalledWith({ where: { id: 'iq-1' }, data: expect.objectContaining({ status: 'REJECTED', confirmedAt: null }) })
    expect(h.queueDelete).not.toHaveBeenCalled()
    expect(h.warehouseUpdateMany).not.toHaveBeenCalled()
    expect(h.warehouse[0]!.status).toBe('ACTIVE')
    expect(h.selectionDeleteMany).not.toHaveBeenCalled()
    expect(h.candidateUpdateMany).not.toHaveBeenCalled()
    expect(h.candidateCreate).not.toHaveBeenCalled()
    expect(h.intakeUpdate).not.toHaveBeenCalled()
    expect(list.find(item => item.id === 'iq-1')?.status).toBe('REJECTED')
    expect(list).toHaveLength(2)
  })

  it('人工退回行（SELECTION/ERP）置 REJECTED 并将 ARCHIVED 仓品恢复 ACTIVE 回原仓，不回候选', async () => {
    const h = makeHarness({
      queue: [makeQueueRow({ origin: 'SELECTION', warehouseProductId: 'wh-1', status: 'PENDING' })],
      warehouse: [{ id: 'wh-1', status: 'ARCHIVED' }]
    })
    await h.repo.rejectInboundQueue('iq-1')
    expect(h.warehouseUpdateMany).toHaveBeenCalledWith({ where: { id: 'wh-1', orgId: 'org-1', status: 'ARCHIVED' }, data: expect.objectContaining({ status: 'ACTIVE' }) })
    expect(h.warehouse[0]!.status).toBe('ACTIVE')
    expect(h.queue[0]!.status).toBe('REJECTED')
    expect(h.candidateUpdateMany).not.toHaveBeenCalled()
    expect(h.selectionDeleteMany).not.toHaveBeenCalled()
  })

  it('被驳回抄送行重新 copyPallet（intake resetConfirmed:true）时同一队列行重置回 PENDING', async () => {
    const h = makeHarness({
      queue: [makeQueueRow({ id: 'iq-9', origin: 'WAREHOUSE', sourceId: 'warehouse:wh-1', selectionId: '', warehouseProductId: 'wh-1', status: 'PENDING' })],
      warehouse: [{ id: 'wh-1', status: 'ACTIVE' }]
    })
    await h.repo.rejectInboundQueue('iq-9')
    await h.repo.intakeInboundQueue([{
      origin: 'WAREHOUSE', sourceId: 'warehouse:wh-1', selectionId: '', warehouseProductId: 'wh-1', region: '美国货盘',
      status: 'PENDING', snapshot: { warehouseCode: 'GIGACLOUD', sourceUrl: URL1 }, resetConfirmed: true
    }])
    expect(h.queue).toHaveLength(1)
    expect(h.queue[0]!.id).toBe('iq-9')
    expect(h.queue[0]!.status).toBe('PENDING')
  })

  it('CONFIRMED 行拒绝驳回（409 INBOUND_REJECT_GATE），不改任何行', async () => {
    const h = makeHarness({ queue: [makeQueueRow({ status: 'CONFIRMED' })] })
    await expect(h.repo.rejectInboundQueue('iq-1')).rejects.toMatchObject({ statusCode: 409 })
    expect(h.queueUpdate).not.toHaveBeenCalled()
    expect(h.queueDelete).not.toHaveBeenCalled()
    expect(h.selectionDeleteMany).not.toHaveBeenCalled()
  })

  it('队列行不存在或非本组织返回 404 INBOUND_NOT_FOUND', async () => {
    const h = makeHarness({ queue: [] })
    await expect(h.repo.rejectInboundQueue('missing')).rejects.toMatchObject({ statusCode: 404 })
    expect(h.queueUpdate).not.toHaveBeenCalled()
    expect(h.queueDelete).not.toHaveBeenCalled()
  })
})

describe('CollectionRepository.returnRejectedInboundToCandidates（存量一次性打回）', () => {
  it('只处理 REJECTED 行，单行失败跳过并返回原因，不阻断其余行', async () => {
    const h = makeHarness({
      queue: [
        makeQueueRow(),
        makeQueueRow({ id: 'iq-3', snapshotJson: JSON.stringify({ warehouseCode: 'GIGACLOUD', title: '无链接' }) }),
        makeQueueRow({ id: 'iq-2', status: 'PENDING', snapshotJson: JSON.stringify({ warehouseCode: 'GIGACLOUD', sourceUrl: 'https://www.gigab2b.com/p/2' }) })
      ]
    })
    const result = await h.repo.returnRejectedInboundToCandidates()
    expect(result.returned).toEqual(['iq-1'])
    expect(result.skipped).toHaveLength(1)
    expect(result.skipped[0]!.id).toBe('iq-3')
    expect(result.skipped[0]!.reason).toContain('来源链接')
    expect(result.items.map(item => item.id)).toEqual(['iq-3', 'iq-2'])
  })
})

describe('驳回打回候选 · 服务端路由接线守卫', () => {
  const routes = readFileSync(path.resolve(process.cwd(), 'server/src/modules/collection/routes.ts'), 'utf8')
  const repository = readFileSync(path.resolve(process.cwd(), 'server/src/modules/collection/repository.ts'), 'utf8')

  it('reject 路由挂 erp.warehouse.edit 并审计 returnedToCandidates:false；reopen 路由与仓储方法已撤除', () => {
    const seg = routes.slice(routes.indexOf("app.post('/inbound/:id/reject'"), routes.indexOf("app.post('/inbound/rejected/return-to-candidates'"))
    expect(seg).toContain("app.requirePermission('erp.warehouse.edit')")
    expect(seg).toContain('rejectInboundQueue(id)')
    expect(seg).toContain("audit(request, 'collection.inbound.reject', 'INBOUND', id, { returnedToCandidates: false })")
    expect(routes).not.toContain('/inbound/:id/reopen')
    expect(routes).not.toContain('collection.inbound.reopen')
    expect(repository).not.toContain('reopenInboundQueue')
  })

  it('存量批量打回路由挂 erp.warehouse.edit 并写 collection.inbound.returnRejected 审计', () => {
    const seg = routes.slice(routes.indexOf("app.post('/inbound/rejected/return-to-candidates'"), routes.indexOf("app.post('/inbound/return'"))
    expect(seg).toContain("app.requirePermission('erp.warehouse.edit')")
    expect(seg).toContain('returnRejectedInboundToCandidates()')
    expect(seg).toContain("audit(request, 'collection.inbound.returnRejected', 'INBOUND', request.currentUser.orgId")
  })
})