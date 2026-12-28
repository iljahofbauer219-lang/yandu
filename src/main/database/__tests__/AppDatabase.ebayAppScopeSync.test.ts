import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'
import type { EbayListing } from '../../../shared/contracts'

const ctx = vi.hoisted(() => ({ dir: '' }))

vi.mock('electron', async () => {
  const os = await import('node:os')
  const nodePath = await import('node:path')
  const fs = await import('node:fs')
  ctx.dir = fs.mkdtempSync(nodePath.join(os.tmpdir(), 'appdb-ebay-scope-'))
  return { app: { getPath: () => ctx.dir } }
})

function item(storeId: string, listingId: string, overrides: Partial<EbayListing> = {}): EbayListing {
  return {
    id: `${storeId}:EBAY_US:${listingId}`,
    storeId,
    marketplaceId: 'EBAY_US',
    listingId,
    sku: '',
    title: `Brake Kit ${listingId}`,
    price: '19.99',
    currency: 'USD',
    quantity: 2,
    imageUrl: '',
    categoryId: 'C1',
    categoryName: 'Brakes',
    status: 'ACTIVE',
    viewUrl: `https://www.ebay.com/itm/${listingId}`,
    updatedAt: '2026-12-28T01:00:00.000Z',
    ...overrides
  }
}

describe('AppDatabase · 本 APP 范围 listings 局部写入与物理清理', () => {
  let database: AppDatabaseType
  let storeId = ''
  let otherStoreId = ''

  beforeAll(async () => {
    const { AppDatabase } = await import('../AppDatabase.js')
    database = new AppDatabase()
    storeId = database.createEbayStore('本 APP 范围店', 'seller-a@example.test', 'enc', 'EBAY_US').id
    otherStoreId = database.createEbayStore('他店', 'seller-b@example.test', 'enc', 'EBAY_US').id
  })

  afterAll(() => {
    ;(database as unknown as { database: { close(): void } }).database.close()
    if (ctx.dir && ctx.dir.startsWith(path.join(os.tmpdir(), 'appdb-ebay-scope-'))) fs.rmSync(ctx.dir, { recursive: true, force: true })
  })

  it('upsertEbayListingsPartial 只增改给定行、空 SKU 不抹掉旧 SKU、绝不把未涉及 ACTIVE 行标 ENDED', () => {
    database.saveEbayListings(storeId, [
      item(storeId, '100000001', { sku: '1601724' }),
      item(storeId, '100000002', { sku: '2099000' })
    ])
    database.upsertEbayListingsPartial(storeId, [
      item(storeId, '100000001', { sku: '', title: 'Updated Brake Kit 100000001' }),
      item(storeId, '100000003', { sku: '1091290' })
    ])

    const rows = database.getEbayListings(storeId)
    expect(rows).toHaveLength(3)
    const byId = new Map(rows.map(r => [r.listingId, r]))
    expect(byId.get('100000002')?.status).toBe('ACTIVE')
    expect(byId.get('100000001')?.title).toBe('Updated Brake Kit 100000001')
    expect(byId.get('100000001')?.sku).toBe('1601724')
    expect(byId.get('100000003')?.sku).toBe('1091290')
  })

  it('syncEbayDirectoryProducts 第 6 参 scopeListingIds 限定后，范围外行不被标 ENDED', () => {
    database.upsertEbayListingsPartial(storeId, [item(storeId, '100000002', { categoryId: 'C2', categoryName: 'Filters' })])
    database.saveEbayListings(otherStoreId, [item(otherStoreId, '100000001', { categoryId: 'C1' })])
    const scan = { categoryId: 'C1', categoryName: 'Brakes', expected: 2, found: 0, complete: true, listingIds: [], error: '' }
    database.syncEbayDirectoryProducts(storeId, 'EBAY_US', [], [scan], [], ['100000001'])
    database.syncEbayDirectoryProducts(storeId, 'EBAY_US', [], [scan], [], ['100000001'])

    const raw = (database as unknown as { database: { prepare(sql: string): { all(...a: unknown[]): unknown[] } } }).database
    const all = raw.prepare('SELECT listing_id,status FROM ebay_listings WHERE store_id=?').all(storeId) as Array<{ listing_id: string; status: string }>
    const byId = new Map(all.map(r => [r.listing_id, r.status]))
    expect(byId.get('100000001')).toBe('ENDED')
    expect(byId.get('100000002')).toBe('ACTIVE')
    expect(byId.get('100000003')).toBe('ACTIVE')
  })

  it('removeEbayListingsBatchLocal 物理删除 ACTIVE 与 ENDED 行且幂等，绝不动 ebay_local_products 与他店', () => {
    database.saveEbayLocalProductSnapshot({
      listing: item(storeId, '100000001'),
      details: { url: 'https://www.ebay.com/itm/100000001', itemSpecifics: [], condition: 'New', imageUrls: [], descriptionText: 'brake pads' } as never,
      media: [],
      completeness: 85,
      missingFields: [],
      contentHash: 'hash-1',
      capturedAt: '2026-12-28T01:00:00.000Z'
    })
    database.saveEbayListings(otherStoreId, [item(otherStoreId, '100000002')])

    const first = database.removeEbayListingsBatchLocal(storeId, ['100000001', '100000002', '199999999'])
    expect(first).toEqual({ deleted: 2, requested: 3 })
    const second = database.removeEbayListingsBatchLocal(storeId, ['100000001', '100000002'])
    expect(second).toEqual({ deleted: 0, requested: 2 })

    const raw = (database as unknown as { database: { prepare(sql: string): { get(...a: unknown[]): unknown; all(...a: unknown[]): unknown[] } } }).database
    expect(Number((raw.prepare('SELECT COUNT(*) c FROM ebay_listings WHERE store_id=?').get(storeId) as { c: number }).c)).toBe(1)
    expect(Number((raw.prepare('SELECT COUNT(*) c FROM ebay_listings WHERE store_id=?').get(otherStoreId) as { c: number }).c)).toBe(2)
    expect(database.getEbayLocalProducts(storeId).length).toBeGreaterThan(0)
  })
})
