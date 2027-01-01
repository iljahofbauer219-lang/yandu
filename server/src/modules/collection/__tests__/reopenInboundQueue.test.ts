import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { CollectionRepository } from '../repository.js'

function makeQueueRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'iq-rej-1',
    orgId: 'org-1',
    origin: 'SELECTION',
    sourceId: 'sel-123',
    selectionId: 'sel-123',
    warehouseProductId: null,
    region: '美国货盘',
    status: 'REJECTED',
    snapshotJson: JSON.stringify({ warehouseCode: 'GIGACLOUD', itemCode: 'SKU-1', title: 'Rejected Sofa', sourceUrl: 'https://www.gigab2b.com/p/1' }),
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-30T00:00:00.000Z',
    confirmedAt: null,
    ...overrides
  }
}

function makeRepo(row: ReturnType<typeof makeQueueRow> | null) {
  const store = row ? { ...row } : null
  const findFirst = vi.fn(async ({ where }: { where: { id: string; orgId: string } }) =>
    store && store.id === where.id && store.orgId === where.orgId ? { id: store.id, status: store.status } : null)
  const update = vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
    if (!store || store.id !== where.id) throw new Error('row not found')
    Object.assign(store, data)
    return { ...store }
  })
  const findMany = vi.fn(async () => (store ? [{ ...store }] : []))
  const create = vi.fn()
  const fakeDb = { inboundQueueItem: { findFirst, findMany, update, create } }
  const repo = new CollectionRepository('org-1', fakeDb as never)
  return { repo, store, findFirst, update, findMany, create }
}

describe('CollectionRepository.reopenInboundQueue（已驳回重新送入确认）', () => {
  it('REJECTED 行按原 id UPDATE 回 PENDING，保留 origin/sourceId/selectionId，不新插行，返回最新队列全量', async () => {
    const { repo, store, update, create } = makeRepo(makeQueueRow())
    const list = await repo.reopenInboundQueue('iq-rej-1')
    expect(update).toHaveBeenCalledTimes(1)
    expect(update.mock.calls[0]![0].where).toEqual({ id: 'iq-rej-1' })
    expect(update.mock.calls[0]![0].data).toMatchObject({ status: 'PENDING' })
    expect(update.mock.calls[0]![0].data).not.toHaveProperty('origin')
    expect(update.mock.calls[0]![0].data).not.toHaveProperty('sourceId')
    expect(update.mock.calls[0]![0].data).not.toHaveProperty('selectionId')
    expect(create).not.toHaveBeenCalled()
    expect(store?.status).toBe('PENDING')
    expect(store?.origin).toBe('SELECTION')
    expect(store?.sourceId).toBe('sel-123')
    expect(list).toHaveLength(1)
  })

  it('PENDING 行幂等直返列表，不重复执行 UPDATE', async () => {
    const { repo, update, create } = makeRepo(makeQueueRow({ status: 'PENDING' }))
    const list = await repo.reopenInboundQueue('iq-rej-1')
    expect(update).not.toHaveBeenCalled()
    expect(create).not.toHaveBeenCalled()
    expect(list).toHaveLength(1)
  })

  it('CONFIRMED 行拒绝重开（409 INBOUND_REOPEN_GATE）', async () => {
    const { repo, update } = makeRepo(makeQueueRow({ status: 'CONFIRMED' }))
    await expect(repo.reopenInboundQueue('iq-rej-1')).rejects.toMatchObject({ statusCode: 409 })
    expect(update).not.toHaveBeenCalled()
  })

  it('队列行不存在或非本组织返回 404 INBOUND_NOT_FOUND', async () => {
    const { repo, update } = makeRepo(null)
    await expect(repo.reopenInboundQueue('missing')).rejects.toMatchObject({ statusCode: 404 })
    expect(update).not.toHaveBeenCalled()
  })

  it('服务端路由接线：POST /inbound/:id/reopen 挂 erp.warehouse.edit 权限并写 collection.inbound.reopen 审计', () => {
    const routes = readFileSync(path.resolve(process.cwd(), 'server/src/modules/collection/routes.ts'), 'utf8')
    const seg = routes.slice(routes.indexOf("app.post('/inbound/:id/reopen'"), routes.indexOf("app.post('/inbound/return'"))
    expect(seg).toContain("app.requirePermission('erp.warehouse.edit')")
    expect(seg).toContain('reopenInboundQueue(id)')
    expect(seg).toContain("audit(request, 'collection.inbound.reopen', 'INBOUND', id, {})")
  })
})
