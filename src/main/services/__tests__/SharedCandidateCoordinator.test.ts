import { beforeEach, describe, expect, it } from 'vitest'
import { fingerprintSharedCandidateImport } from '@sourcing/candidate-domain'
import type { CandidateWorkspace, CollectedSupplyProduct, SelectionTask, SharedCandidateOutboxItem } from '@sourcing/candidate-domain/workspace'
import { SharedCandidateCoordinator, type SharedCandidateFetch, type SharedCandidateStore } from '../SharedCandidateCoordinator'

const now = '2026-12-20T00:00:00.000Z'
const task = { id: 'task-a', stage: 'SUPPLY_LIST_COMPLETED', createdAt: now } as SelectionTask
const product = {
  platformCode: 'GIGACLOUD', productId: 'giga-a', url: 'https://giga.example/a', title: '共享商品 A',
  imageUrl: 'https://giga.example/a.jpg', priceText: '$10', supplierName: '供应商 A', selected: true
} as CollectedSupplyProduct
const workspace: CandidateWorkspace = { products: [], supplyProducts: [product], runs: [], records: [] }
const importResponse = {
  imported: 1, updated: 0, total: 1, blocked: 0, duplicates: [],
  decisions: [{ operationId: 'op-stable', candidateKey: product.url, identityKey: product.productId, disposition: 'INSERTED', message: '已导入' }],
  workspace
}

function ok(data: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => data }
}
function outboxItem(id = 'op-stable'): SharedCandidateOutboxItem {
  return {
    id, orgId: 'org-a', task, products: [product],
    requestFingerprint: fingerprintSharedCandidateImport({ operationId: id, task, products: [product] }),
    status: 'PENDING', attemptCount: 0, lastError: '', createdAt: now, updatedAt: now
  }
}

class FakeStore implements SharedCandidateStore {
  items: SharedCandidateOutboxItem[] = []
  snapshot: { workspace: CandidateWorkspace; fetchedAt: string } | null = null
  getCandidateWorkspace(): CandidateWorkspace { return { products: [], supplyProducts: [], runs: [], records: [] } }
  readSharedCandidateSnapshot() { return this.snapshot }
  replaceSharedCandidateSnapshot(_orgId: string, value: CandidateWorkspace, fetchedAt: string) { this.snapshot = { workspace: value, fetchedAt } }
  completeSharedCandidateImport(orgId: string, id: string, value: CandidateWorkspace, fetchedAt: string) {
    this.replaceSharedCandidateSnapshot(orgId, value, fetchedAt)
    this.deleteSharedCandidateOutbox(id, orgId)
  }
  enqueueSharedCandidate(item: SharedCandidateOutboxItem) { this.items.push(item) }
  listSharedCandidateOutbox(orgId: string) { return this.items.filter(item => item.orgId === orgId) }
  markSharedCandidateOutbox(id: string, orgId: string, status: SharedCandidateOutboxItem['status'], message: string) {
    const item = this.items.find(row => row.orgId === orgId && row.id === id)
    if (item) Object.assign(item, { status, lastError: message, attemptCount: item.attemptCount + 1 })
  }
  deleteSharedCandidateOutbox(id: string, orgId: string) { this.items = this.items.filter(item => item.orgId !== orgId || item.id !== id) }
  outbox(orgId: string) { return this.listSharedCandidateOutbox(orgId) }
}

let store: FakeStore
let importCalls = 0
beforeEach(() => { store = new FakeStore(); importCalls = 0 })

function coordinatorWith(fetch: SharedCandidateFetch) {
  return new SharedCandidateCoordinator({ store, fetch, createId: () => 'op-stable', now: () => now })
}
function importingFetch(data: unknown, status = 200): SharedCandidateFetch {
  return async (url, init) => {
    if (init?.method === 'POST' && url.endsWith('/tasks/import-plugin-candidates')) importCalls += 1
    if (init?.method === 'POST') return ok(data, status)
    return ok(workspace)
  }
}

describe('共享候选主进程协调器', () => {
  it('先持久化 outbox，再调用带 operationId 的幂等导入', async () => {
    const events: string[] = []
    const coordinator = coordinatorWith(async (url, init) => {
      if (init?.method === 'POST') {
        events.push(JSON.parse(String(init.body)).operationId)
        expect(store.outbox('org-a')).toHaveLength(1)
        return ok(importResponse)
      }
      return ok(workspace)
    })
    const view = await coordinator.enqueue('org-a', task, [product], 'token-a')
    expect(store.outbox('org-a')).toHaveLength(0)
    expect(events).toEqual(['op-stable'])
    expect(view.sync.status).toBe('SYNCED')
  })

  it('断网保留 RETRY，403 为 BLOCKED，409 不换 payload 重用操作', async () => {
    const offline = await coordinatorWith(async () => { throw new TypeError('fetch failed') }).enqueue('org-a', task, [product], 'token-a')
    expect(offline.sync.message).toContain('本地结果已保存，但尚未同步')
    expect(store.outbox('org-a')[0].status).toBe('RETRY')
    expect(store.outbox('org-a')[0].lastError).not.toMatch(/fetch failed|Authorization|token-a/i)

    const denied = await coordinatorWith(importingFetch({ error: 'FORBIDDEN', message: '无权限' }, 403)).sync('org-a', 'token-a')
    expect(denied.sync.message).toContain('缺少 collection.run')
    expect(store.outbox('org-a')[0].status).toBe('BLOCKED')

    store.items[0].status = 'RETRY'
    const conflicted = await coordinatorWith(importingFetch({ error: 'SHARED_IMPORT_OPERATION_CONFLICT', message: '冲突' }, 409)).sync('org-a', 'token-a')
    expect(conflicted.sync.message).toContain('同步冲突')
    expect(store.outbox('org-a')[0].status).toBe('BLOCKED')
  })

  it('BLOCKED 不被轮询自动重试，手动 retry 才恢复同步', async () => {
    store.enqueueSharedCandidate(outboxItem())
    await coordinatorWith(importingFetch({ error: 'FORBIDDEN' }, 403)).sync('org-a', 'token-a')
    importCalls = 0
    const automatic = await coordinatorWith(importingFetch(importResponse)).sync('org-a', 'token-a')
    expect(automatic.sync.status).toBe('BLOCKED')
    expect(importCalls).toBe(0)
    await coordinatorWith(importingFetch(importResponse)).retry('org-a', 'token-a')
    expect(importCalls).toBe(1)
  })

  it('401 标记会话过期但不删除 outbox，无缓存返回 UNAVAILABLE', async () => {
    store.enqueueSharedCandidate(outboxItem())
    await expect(coordinatorWith(async () => ok({ error: 'UNAUTHORIZED' }, 401)).list('org-a', 'expired')).rejects.toThrow('SERVER_SESSION_EXPIRED')
    expect(store.outbox('org-a')).toHaveLength(1)
    const view = await coordinatorWith(async () => { throw new TypeError('fetch failed') }).list('org-b', 'token-b')
    expect(view.sync.status).toBe('UNAVAILABLE')
  })

  it('不完整旧响应不清 outbox，完整终局响应才删除', async () => {
    store.enqueueSharedCandidate(outboxItem())
    const incomplete = await coordinatorWith(async (_url, init) => init?.method === 'POST'
      ? ok({ imported: 1, workspace })
      : ok({ ...workspace, supplyProducts: [] })).sync('org-a', 'token-a')
    expect(incomplete.sync.status).toBe('RETRY')
    expect(store.outbox('org-a')).toHaveLength(1)
    await coordinatorWith(importingFetch(importResponse)).sync('org-a', 'token-a')
    expect(store.outbox('org-a')).toHaveLength(0)
  })

  it('快照明确活动身份可结束对应批次，软删或历史缺失不会清 outbox', async () => {
    store.enqueueSharedCandidate(outboxItem())
    await coordinatorWith(async () => ok(workspace)).list('org-a', 'token-a')
    expect(store.outbox('org-a')).toHaveLength(0)

    store.enqueueSharedCandidate(outboxItem())
    const deletedWorkspace = { ...workspace, supplyProducts: [{ ...product, candidateDeletedAt: now }] }
    await coordinatorWith(async () => ok(deletedWorkspace)).list('org-a', 'token-a')
    expect(store.outbox('org-a')).toHaveLength(1)
    await coordinatorWith(async () => ok({ ...workspace, supplyProducts: [] })).list('org-a', 'token-a')
    expect(store.outbox('org-a')).toHaveLength(1)
  })

  it('serverRequest 透传服务端响应，失败抛中文错误且不动缓存', async () => {
    store.replaceSharedCandidateSnapshot('org-a', workspace, now)
    const before = JSON.stringify(store.snapshot)
    const records = [{ id: 'elim-1' }]
    const coordinator = coordinatorWith(async (url, init) => {
      expect(url.endsWith('/api/collection/eliminations')).toBe(true)
      expect(init?.method).toBe('POST')
      return ok(records)
    })
    await expect(coordinator.serverRequest('org-a', 'token-a', { path: '/api/collection/eliminations', method: 'POST', body: { origin: 'CANDIDATE' } })).resolves.toEqual(records)
    const failing = coordinatorWith(async () => ok({ error: 'INTERNAL', message: '服务器内部错误' }, 500))
    await expect(failing.serverRequest('org-a', 'token-a', { path: '/api/collection/eliminations', method: 'GET' })).rejects.toThrow('服务器内部错误')
    expect(JSON.stringify(store.snapshot)).toBe(before)
  })

  it('writeServerFirst 失败保留缓存与 outbox，成功原子替换快照', async () => {
    store.enqueueSharedCandidate(outboxItem())
    store.replaceSharedCandidateSnapshot('org-a', workspace, now)
    const before = JSON.stringify(store.snapshot)
    const outboxBefore = store.outbox('org-a')
    const failing = coordinatorWith(async () => ok({ error: 'INTERNAL', message: '服务器内部错误' }, 500))
    await expect(failing.writeServerFirst('org-a', 'token-a', { path: '/api/collection/candidates/delete', method: 'POST', body: { candidateArea: 'SUPPLY', candidateKeys: ['GIGACLOUD:https://giga.example/a'] } })).rejects.toThrow()
    expect(JSON.stringify(store.snapshot)).toBe(before)
    expect(store.outbox('org-a')).toEqual(outboxBefore)

    const nextWorkspace = { ...workspace, supplyProducts: [] }
    const succeeding = coordinatorWith(async url => url.endsWith('/tasks/import-plugin-candidates')
      ? ok({ ...importResponse, imported: 0, workspace: nextWorkspace })
      : ok(nextWorkspace))
    const view = await succeeding.writeServerFirst('org-a', 'token-a', { path: '/api/collection/candidates/delete', method: 'POST', body: { candidateArea: 'SUPPLY', candidateKeys: ['GIGACLOUD:https://giga.example/a'] } })
    expect(store.snapshot?.workspace).toEqual(nextWorkspace)
    expect(view.supplyProducts).toEqual([])
  })

  it('同组织并发刷新共享同一执行，不同组织互不阻塞', async () => {
    let snapshotCalls = 0
    let release: (() => void) | undefined
    const gate = new Promise<void>(resolve => { release = resolve })
    const coordinator = coordinatorWith(async () => {
      snapshotCalls += 1
      await gate
      return ok(workspace)
    })
    const first = coordinator.sync('org-a', 'token-a')
    const second = coordinator.sync('org-a', 'token-a')
    const other = coordinator.sync('org-b', 'token-b')
    release!()
    const [a, b] = await Promise.all([first, second])
    await other
    expect(snapshotCalls).toBe(2)
    expect(a).toEqual(b)
  })
})
