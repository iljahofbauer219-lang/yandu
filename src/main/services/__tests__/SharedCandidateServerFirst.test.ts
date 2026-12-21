import { beforeEach, describe, expect, it } from 'vitest'
import { fingerprintSharedCandidateImport } from '@sourcing/candidate-domain'
import type { CandidateWorkspace, CollectedSupplyProduct, SelectionTask, SharedCandidateOutboxItem } from '@sourcing/candidate-domain/workspace'
import { SharedCandidateCoordinator, type SharedCandidateFetch, type SharedCandidateStore, type ServerWriteOperation } from '../SharedCandidateCoordinator'

const now = '2026-12-20T00:00:00.000Z'
const task = { id: 'task-a', stage: 'SUPPLY_LIST_COMPLETED', createdAt: now } as SelectionTask
const product = { platformCode: 'GIGACLOUD', productId: '1', url: 'https://a', title: '甲', imageUrl: '', priceText: '$1', supplierName: '供', selected: true } as CollectedSupplyProduct
const workspace: CandidateWorkspace = { products: [], supplyProducts: [product], runs: [], records: [] }

function ok(data: unknown, status = 200) { return { ok: status >= 200 && status < 300, status, json: async () => data } }

class FakeStore implements SharedCandidateStore {
  items: SharedCandidateOutboxItem[] = []
  snapshot: { workspace: CandidateWorkspace; fetchedAt: string } | null = null
  getCandidateWorkspace(): CandidateWorkspace { return { products: [], supplyProducts: [], runs: [], records: [] } }
  readSharedCandidateSnapshot(_orgId: string) { return this.snapshot }
  replaceSharedCandidateSnapshot(_orgId: string, value: CandidateWorkspace, fetchedAt: string) { this.snapshot = { workspace: value, fetchedAt } }
  completeSharedCandidateImport(orgId: string, id: string, value: CandidateWorkspace, fetchedAt: string) { this.replaceSharedCandidateSnapshot(orgId, value, fetchedAt); this.deleteSharedCandidateOutbox(id, orgId) }
  enqueueSharedCandidate(item: SharedCandidateOutboxItem) { this.items.push(item) }
  listSharedCandidateOutbox(orgId: string) { return this.items.filter(item => item.orgId === orgId) }
  markSharedCandidateOutbox(id: string, orgId: string, status: SharedCandidateOutboxItem['status'], message: string) { const item = this.items.find(row => row.orgId === orgId && row.id === id); if (item) Object.assign(item, { status, lastError: message, attemptCount: item.attemptCount + 1 }) }
  deleteSharedCandidateOutbox(id: string, orgId: string) { this.items = this.items.filter(item => item.orgId !== orgId || item.id !== id) }
  snapshotBytes(orgId: string) { const snap = this.readSharedCandidateSnapshot(orgId); return snap ? JSON.stringify(snap) : '' }
  outbox(orgId: string) { return this.listSharedCandidateOutbox(orgId) }
}

let store: FakeStore
beforeEach(() => {
  store = new FakeStore()
  store.replaceSharedCandidateSnapshot('org-a', workspace, now)
  store.enqueueSharedCandidate({
    id: 'op-a', orgId: 'org-a', task, products: [product],
    requestFingerprint: fingerprintSharedCandidateImport({ operationId: 'op-a', task, products: [product] }),
    status: 'PENDING', attemptCount: 0, lastError: '', createdAt: now, updatedAt: now
  })
})

const server500: SharedCandidateFetch = async () => ok({ error: 'INTERNAL', message: '服务器内部错误' }, 500)
const coordinatorWith = (fetch: SharedCandidateFetch) => new SharedCandidateCoordinator({ store, fetch, createId: () => 'op-a', now: () => now })

const eliminateRequest = { origin: 'CANDIDATE', url: 'https://a', platformCode: 'GIGACLOUD', productId: '1', title: '甲', imageUrl: '', priceText: '', reason: '测试淘汰', operator: '测试员' }
const requestFor = (operation: string): ServerWriteOperation => operation === 'reenable'
  ? { method: 'POST', path: '/api/collection/eliminations/elim-1/reenable' }
  : operation === 'delete-elimination'
    ? { method: 'DELETE', path: '/api/collection/eliminations/elim-1' }
    : operation === 'eliminate'
      ? { method: 'POST', path: '/api/collection/eliminations', body: eliminateRequest }
      : { method: 'POST', path: `/api/collection/candidates/${operation}`, body: { candidateArea: 'SUPPLY', candidateKeys: ['GIGACLOUD:https://a'] } }

describe('服务端先写：失败保留操作前缓存与 outbox', () => {
  for (const operation of ['delete', 'restore', 'purge', 'eliminate', 'reenable', 'delete-elimination'] as const) {
    it(`${operation} 服务端失败时缓存和 outbox 不变`, async () => {
      const before = store.snapshotBytes('org-a')
      const outboxBefore = store.outbox('org-a')
      const coordinator = coordinatorWith(server500)
      const promise = operation === 'eliminate' || operation === 'reenable' || operation === 'delete-elimination'
        ? coordinator.serverRequest('org-a', 'token-a', requestFor(operation))
        : coordinator.writeServerFirst('org-a', 'token-a', requestFor(operation))
      await expect(promise).rejects.toThrow()
      expect(store.snapshotBytes('org-a')).toBe(before)
      expect(store.outbox('org-a')).toEqual(outboxBefore)
    })
  }

  it('候选删除成功后原子替换快照并清空对应 outbox', async () => {
    const empty = { ...workspace, supplyProducts: [] }
    const coordinator = coordinatorWith(async url => url.endsWith('/tasks/import-plugin-candidates')
      ? ok({ imported: 0, updated: 0, total: 0, blocked: 0, duplicates: [], decisions: [], workspace: empty })
      : ok(empty))
    const view = await coordinator.writeServerFirst('org-a', 'token-a', requestFor('delete'))
    expect(store.snapshot?.workspace).toEqual(empty)
    expect(store.outbox('org-a')).toEqual([])
    expect(view.supplyProducts).toEqual([])
  })
})
