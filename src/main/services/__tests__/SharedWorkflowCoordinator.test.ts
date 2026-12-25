import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SharedWorkflowCoordinator, type WorkflowStore, type WorkflowFetch } from '../SharedWorkflowCoordinator'
import type { SelectionCatalogItem, SupplyWarehouseProduct } from '../../../shared/contracts'

const now = '2026-12-22T00:00:00.000Z'
const selection: SelectionCatalogItem = { id: 'sel-1', taskId: 't', sourceArea: 'SUPPLY', sourceUrl: 'https://giga.example/a', productId: '1', platformCode: 'GIGACLOUD', title: '甲', imageUrl: '', priceText: '$1', score: 80, category: 'c', subcategory: 's', tertiaryCategory: 'x', decision: 'APPROVED', reason: '', recommendation: '', riskFlags: [], updatedAt: now }
const warehouse: SupplyWarehouseProduct = { id: 'wh-1', warehouseCode: 'GIGACLOUD', selectionId: 'sel-1', sourceUrl: 'https://giga.example/b', productId: '2', title: '乙', imageUrl: '', priceText: '$2', supplierName: '', category: 'c', subcategory: 's', tertiaryCategory: 'x', status: 'ACTIVE', region: '', delistedReason: '', delistedAt: null, collectedAt: '', collectedBy: '', updatedAt: now }

function ok(data: unknown, status = 200) { return { ok: status >= 200 && status < 300, status, json: async () => data } }

class FakeStore implements WorkflowStore {
  cache = new Map<string, { data: unknown; fetchedAt: string }>()
  readWorkflowCache(orgId: string, domain: string) { return this.cache.get(`${orgId}:${domain}`) ?? null }
  writeWorkflowCache(orgId: string, domain: string, data: unknown, fetchedAt: string) { this.cache.set(`${orgId}:${domain}`, { data, fetchedAt }) }
}

let store: FakeStore
beforeEach(() => { store = new FakeStore() })

const coordinatorWith = (fetch: WorkflowFetch) => new SharedWorkflowCoordinator({ store, fetch, now: () => now })

describe('共享工作流协调器', () => {
  it('读取优选/入库自服务端并落组织缓存', async () => {
    const coordinator = coordinatorWith(async url => {
      if (url.endsWith('/selections')) return ok([selection])
      if (url.endsWith('/warehouse/products')) return ok([warehouse])
      return ok([])
    })
    const sel = await coordinator.listSelections('org-a', 'token-a')
    const wh = await coordinator.listWarehouse('org-a', 'token-a')
    expect(sel).toEqual([selection])
    expect(wh).toEqual([warehouse])
    expect(store.readWorkflowCache('org-a', 'selections')?.data).toEqual([selection])
    expect(store.readWorkflowCache('org-a', 'warehouse')?.data).toEqual([warehouse])
  })

  it('排除身份集来自服务端优选(APPROVED)+入库(ACTIVE)，按平台:URL', async () => {
    const coordinator = coordinatorWith(async url => {
      if (url.endsWith('/selections')) return ok([selection])
      if (url.endsWith('/warehouse/products')) return ok([warehouse])
      return ok([])
    })
    await coordinator.listSelections('org-a', 'token-a')
    await coordinator.listWarehouse('org-a', 'token-a')
    const keys = await coordinator.excludedSupplyKeys('org-a', 'token-a')
    expect(keys.has('GIGACLOUD:https://giga.example/a')).toBe(true)
    expect(keys.has('GIGACLOUD:https://giga.example/b')).toBe(true)
  })

  it('优选决策服务端先写，成功后刷新缓存', async () => {
    const decided = { ...selection, decision: 'REJECTED' }
    const calls: string[] = []
    const coordinator = coordinatorWith(async (url, init) => {
      calls.push(`${init?.method} ${url.split('/api/collection')[1]}`)
      if (url.endsWith('/selections/sel-1/decision')) return ok(decided)
      if (url.endsWith('/selections')) return ok([decided])
      return ok([])
    })
    const result = await coordinator.decideSelection('org-a', 'token-a', 'sel-1', 'REJECTED')
    expect(result.decision).toBe('REJECTED')
    expect(calls[0]).toBe('POST /selections/sel-1/decision')
    expect(store.readWorkflowCache('org-a', 'selections')?.data).toEqual([decided])
  })

  it('服务端先写失败保留缓存并抛中文错误', async () => {
    store.writeWorkflowCache('org-a', 'selections', [selection], now)
    const before = JSON.stringify(store.readWorkflowCache('org-a', 'selections'))
    const coordinator = coordinatorWith(async () => ok({ error: 'INTERNAL', message: '服务器内部错误' }, 500))
    await expect(coordinator.decideSelection('org-a', 'token-a', 'sel-1', 'REJECTED')).rejects.toThrow()
    expect(JSON.stringify(store.readWorkflowCache('org-a', 'selections'))).toBe(before)
  })

  it('读取失败回退组织缓存（离线只读）', async () => {
    store.writeWorkflowCache('org-a', 'selections', [selection], now)
    const coordinator = coordinatorWith(async () => { throw new TypeError('fetch failed') })
    const sel = await coordinator.listSelections('org-a', 'token-a')
    expect(sel).toEqual([selection])
  })

  it('组织隔离：org-b 读不到 org-a 缓存', async () => {
    const coordinator = coordinatorWith(async url => url.endsWith('/selections') ? ok([selection]) : ok([]))
    await coordinator.listSelections('org-a', 'token-a')
    expect(store.readWorkflowCache('org-b', 'selections')).toBeNull()
  })

  it('历史迁移 dryRun 仅预览不刷新缓存', async () => {
    const calls: string[] = []
    const preview = { dryRun: true, selToCreate: 2, selSkipped: 0, whToCreate: 1, whSkipped: 0, selCreated: 0, whCreated: 0 }
    const coordinator = coordinatorWith(async (url, init) => {
      calls.push(`${init?.method} ${url.split('/api/collection')[1]}`)
      if (url.endsWith('/workflow/migrate-history')) return ok(preview)
      return ok([])
    })
    const result = await coordinator.migrateHistory('org-a', 'token-a', { selections: [selection], warehouse: [warehouse], inbound: [] }, true)
    expect(result.selToCreate).toBe(2)
    expect(calls).toEqual(['POST /workflow/migrate-history'])
    expect(store.readWorkflowCache('org-a', 'selections')).toBeNull()
  })

  it('历史迁移 commit 服务端先写成功后刷新优选/入库缓存', async () => {
    const committed = { dryRun: false, selToCreate: 0, selSkipped: 0, whToCreate: 0, whSkipped: 0, selCreated: 1, whCreated: 1 }
    const calls: string[] = []
    const coordinator = coordinatorWith(async (url, init) => {
      calls.push(`${init?.method} ${url.split('/api/collection')[1]}`)
      if (url.endsWith('/workflow/migrate-history')) return ok(committed)
      if (url.endsWith('/selections')) return ok([selection])
      if (url.endsWith('/warehouse/products')) return ok([warehouse])
      return ok([])
    })
    const result = await coordinator.migrateHistory('org-a', 'token-a', { selections: [selection], warehouse: [warehouse], inbound: [] }, false)
    expect(result.selCreated).toBe(1)
    expect(calls[0]).toBe('POST /workflow/migrate-history')
    expect(store.readWorkflowCache('org-a', 'selections')?.data).toEqual([selection])
    expect(store.readWorkflowCache('org-a', 'warehouse')?.data).toEqual([warehouse])
  })
})
