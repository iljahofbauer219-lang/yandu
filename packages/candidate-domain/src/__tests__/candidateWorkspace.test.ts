import { expect, it } from 'vitest'
import type { CandidateWorkspace, CollectedSupplyProduct, SharedCandidateOutboxItem, SharedCandidateSyncStatus } from '../types'
import { mergeSharedCandidateWorkspace, sharedCollectedUrls } from '../candidateWorkspace'

const product = (url: string, extra: Partial<CollectedSupplyProduct> = {}) => ({ platformCode: 'GIGACLOUD', productId: url, url, title: url, selected: false, ...extra } as CollectedSupplyProduct)
const emptyWorkspace: CandidateWorkspace = { products: [], supplyProducts: [], runs: [], records: [] }
const local: CandidateWorkspace = { ...emptyWorkspace }
const localWithMarket: CandidateWorkspace = { ...emptyWorkspace, products: [{ productId: 'm', url: 'https://market' } as CandidateWorkspace['products'][number]] }
const sharedWithSupply: CandidateWorkspace = { ...emptyWorkspace, supplyProducts: [product('https://server')] }
const pendingSupply = product('https://pending')
const outbox = (products: CollectedSupplyProduct[]): SharedCandidateOutboxItem[] => [{ id: 'op', orgId: 'org-a', task: {} as SharedCandidateOutboxItem['task'], products, requestFingerprint: 'f', status: 'PENDING', attemptCount: 0, lastError: '', createdAt: 'now', updatedAt: 'now' }]
const sync = (status: SharedCandidateSyncStatus) => ({ status, pendingCount: status === 'PENDING' ? 1 : 0, lastSyncedAt: null, message: '' })

it('服务端同 URL 行优先，软删不会被 outbox 覆盖', () => {
  const server = product('https://a/1', { productId: '1', title: '服务端', candidateDeletedAt: '2026-12-20T00:00:00Z' })
  const pending = product('https://a/1', { productId: '1', title: '本地待同步' })
  const view = mergeSharedCandidateWorkspace(local, { ...emptyWorkspace, supplyProducts: [server] }, outbox([pending]), 'org-a', sync('PENDING'))
  expect(view.supplyProducts).toHaveLength(1)
  expect(view.supplyProducts[0]).toMatchObject({ title: '服务端', candidateDeletedAt: '2026-12-20T00:00:00Z' })
})

it('保留本地 MARKET，叠加真正待同步 SUPPLY，并统一派生红勾', () => {
  const view = mergeSharedCandidateWorkspace(localWithMarket, sharedWithSupply, outbox([pendingSupply]), 'org-a', sync('PENDING'))
  expect(view.products).toEqual(localWithMarket.products)
  expect(view.supplyProducts.map(item => item.url)).toEqual(['https://server', 'https://pending'])
  expect(view.runs.filter(item => item.candidateArea === 'MARKET')).toEqual(localWithMarket.runs.filter(item => item.candidateArea === 'MARKET'))
  expect(sharedCollectedUrls(view, 'GIGACLOUD')).toEqual(expect.arrayContaining(['https://server', 'https://pending']))
})

it('无快照且不伪造同步成功', () => {
  const view = mergeSharedCandidateWorkspace(localWithMarket, null, [], 'org-b', sync('UNAVAILABLE'))
  expect(view.supplyProducts).toEqual([])
  expect(view.sync.status).toBe('UNAVAILABLE')
})
