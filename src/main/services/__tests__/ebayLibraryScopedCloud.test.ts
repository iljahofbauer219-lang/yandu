import { describe, expect, it, vi } from 'vitest'
import type { EbayListing } from '../../../shared/contracts'
import type { EbayCloudClient } from '../EbayCloudClient'
import { EbayCloudSyncService, type EbayCloudDbPort } from '../EbayCloudSyncService'

function listing(storeId: string, listingId: string, overrides: Partial<EbayListing> = {}): EbayListing {
  return {
    id: `${storeId}:EBAY_US:${listingId}`,
    storeId,
    marketplaceId: 'EBAY_US',
    listingId,
    sku: '',
    title: `Item ${listingId}`,
    price: '10.00',
    currency: 'USD',
    quantity: 1,
    imageUrl: '',
    categoryId: 'C1',
    categoryName: 'Parts',
    status: 'ACTIVE',
    viewUrl: `https://www.ebay.com/itm/${listingId}`,
    updatedAt: '2026-12-28T01:00:00.000Z',
    ...overrides
  }
}

function setup(cloudListings: EbayListing[] = []) {
  const calls: Array<{ method: string; path: string; body: unknown }> = []
  const request = vi.fn(async (method: string, path: string, body?: unknown) => {
    calls.push({ method, path, body })
    if (method === 'GET' && path.endsWith('/upload-ledger')) {
      return [{ itemId: '111111111', sku: '1601724' }]
    }
    if (method === 'POST' && path.endsWith('/listings/batch-delete')) {
      const ids = (body as { listingIds: string[] }).listingIds
      if (ids.includes('FAIL-CHUNK')) throw new Error('云端批量删除失败')
      return { deleted: ids.length, requested: ids.length }
    }
    if (method === 'POST' && path.endsWith('/upload-ledger')) return { ok: true, recorded: (body as { entries: unknown[] }).entries.length }
    if (method === 'POST' && path.endsWith('/listings/scoped-sync')) return { ok: true, upserted: (body as { listings: unknown[] }).listings.length }
    if (method === 'POST' && path.endsWith('/directory-sync')) return { runId: 'r1' }
    throw new Error(`Unexpected request: ${method} ${path}`)
  })
  const localPartial: EbayListing[] = []
  const localRemoved: string[][] = []
  const db = {
    getEbayListings: () => localPartial,
    upsertEbayListingsPartial: (_storeId: string, rows: EbayListing[]) => { localPartial.push(...rows); return { upserted: rows.length } },
    upsertEbayListing: (_storeId: string, row: EbayListing) => { localPartial.push(row) },
    removeEbayListingsBatchLocal: (_storeId: string, ids: string[]) => { localRemoved.push(ids); return { deleted: ids.length, requested: ids.length } },
    removeEbayListingLocal: (_storeId: string, id: string) => { localRemoved.push([id]); return true }
  } as unknown as EbayCloudDbPort

  const svc = new EbayCloudSyncService({ db, client: { request } as unknown as EbayCloudClient, mediaRootDir: 'D:/tmp/ebay-media-test' })
  ;(svc as unknown as { resolveCloudStore: (id: string) => Promise<unknown> }).resolveCloudStore = async (id: string) => ({ mode: 'cloud', localStoreId: id, cloudStoreId: 'cs-1' })
  return { svc, calls, request, localPartial, localRemoved, cloudListings }
}

describe('EbayCloudSyncService · 上架台账与范围 listings 同步/清理', () => {
  it('listUploadLedger 读云端台账，recordUploadLedger 按 ≤300 分块写入', async () => {
    const { svc, calls } = setup()
    const ledger = await svc.listUploadLedger('local-1')
    expect(ledger).toHaveLength(1)
    expect(calls[0]).toMatchObject({ method: 'GET', path: '/ebay/stores/cs-1/upload-ledger' })

    const entries = Array.from({ length: 305 }, (_, i) => ({ itemId: String(100000000 + i), sku: `S${i}` }))
    await svc.recordUploadLedger('local-1', entries)
    const posts = calls.filter(c => c.method === 'POST')
    expect(posts.map(p => (p.body as { entries: unknown[] }).entries.length)).toEqual([300, 5])
  })

  it('syncListingsScopedFromEbay 收录店铺全部在线商品（含台账外）并走 scoped-sync 局部写入', async () => {
    const { svc, calls, localPartial } = setup()
    const res = await svc.syncListingsScopedFromEbay('local-1', [
      listing('local-1', '111111111', { sku: '' }),
      listing('local-1', '222222222', { sku: '1601724' }),
      listing('local-1', '333333333', { sku: '9999999' })
    ])
    expect(res).toEqual({ scopedCount: 3, fetchedTotal: 3, skippedNonApp: 0, ledgerCount: 1 })
    const post = calls.find(c => c.method === 'POST')!
    expect(post.path).toBe('/ebay/stores/cs-1/listings/scoped-sync')
    const bodyListings = (post.body as { listings: EbayListing[] }).listings
    expect(bodyListings.map(l => l.listingId)).toEqual(['111111111', '222222222', '333333333'])
    expect(bodyListings.every(l => l.storeId === 'cs-1')).toBe(true)
    expect(localPartial.map(l => l.listingId)).toEqual(['111111111', '222222222', '333333333'])
    expect(calls.some(c => c.path.includes('/listings/sync'))).toBe(false)
  })

  it('cleanupNonAppListings 先分块清云端全部成功后清本机；云端中途失败绝不清本机', async () => {
    const ok = setup()
    const ids = Array.from({ length: 305 }, (_, i) => String(100000000 + i))
    const res = await ok.svc.cleanupNonAppListings('local-1', ids)
    expect(res).toEqual({ cloudDeleted: 305, localDeleted: 305 })
    const cloudPosts = ok.calls.filter(c => c.path.endsWith('/batch-delete'))
    expect(cloudPosts).toHaveLength(2)
    expect(ok.localRemoved).toHaveLength(2)

    const bad = setup()
    const badIds = [...Array.from({ length: 300 }, (_, i) => String(200000000 + i)), 'FAIL-CHUNK']
    await expect(bad.svc.cleanupNonAppListings('local-1', badIds)).rejects.toThrow('云端批量删除失败')
    expect(bad.localRemoved).toHaveLength(0)
  })

  it('upsertListingScopedToCloud 只发单次局部 upsert（不 GET 全量、不 POST /listings/sync）', async () => {
    const { svc, calls } = setup()
    await svc.upsertListingScopedToCloud('local-1', listing('local-1', '111111111', { sku: '1601724' }))
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({ method: 'POST', path: '/ebay/stores/cs-1/listings/scoped-sync' })
  })

  it('saveDirectorySyncToCloud 透传 scopeListingIds 限定下架核对范围', async () => {
    const { svc, calls } = setup()
    await svc.saveDirectorySyncToCloud('local-1', {
      marketplaceId: 'EBAY_US',
      products: [],
      scans: [{ categoryId: 'C1', categoryName: 'Parts', expected: 0, found: 0, complete: true, listingIds: [], error: '' }],
      errors: [],
      scopeListingIds: ['111111111']
    })
    const post = calls.find(c => c.path.endsWith('/directory-sync'))!
    expect((post.body as { scopeListingIds?: string[] }).scopeListingIds).toEqual(['111111111'])
  })
})
