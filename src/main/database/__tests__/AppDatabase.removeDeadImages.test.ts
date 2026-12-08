import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'

const ctx = vi.hoisted(() => ({ dir: '' }))
vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))
const dead = 'https://provider.example/expired.png?Expires=1&Signature=private'
const alive = 'https://assets.example/product-pages/page/assets/01.jpg'
let database: AppDatabaseType
let sql: DatabaseSync
let storeId: string

beforeEach(async () => {
  ctx.dir = mkdtempSync(path.join(os.tmpdir(), 'appdb-dead-'))
  const { AppDatabase } = await import('../AppDatabase.js')
  database = new AppDatabase()
  sql = (database as unknown as { database: DatabaseSync }).database
  storeId = database.createEbayStore('Dead', 'seller', 'encrypted', 'EBAY_US').id
})
afterEach(() => { sql?.close(); rmSync(ctx.dir, { recursive: true, force: true }) })

function listing() {
  return { id: 'listing', storeId, marketplaceId: 'EBAY_US', listingId: 'listing', categoryId: 'cat', categoryName: 'Category', title: 'Latest user title', price: '17', currency: 'USD', sku: 'sku', quantity: 1, status: 'ACTIVE' as const, viewUrl: 'https://ebay.example/listing', updatedAt: '2020-01-01T00:00:00.000Z', imageUrl: dead, imageUrls: [dead, alive] }
}
const media = (id: string, remoteUrl: string, sortOrder: number, downloadStatus: 'DOWNLOADED' | 'FAILED') => ({ id, mediaType: 'IMAGE', sortOrder, remoteUrl, localPath: downloadStatus === 'DOWNLOADED' ? `/saved/${id}.png` : '', mimeType: 'image/png', width: 800, height: 600, fileSize: downloadStatus === 'DOWNLOADED' ? 100 : 0, sha256: downloadStatus === 'DOWNLOADED' ? `sha-${id}` : '', downloadStatus })

describe('dead image reference removal', () => {
  it('drops dead refs from drafts and the latest snapshot while keeping backups and history', () => {
    const draft = database.saveEbayOptimizationDraft({ listing: listing(), storeId, listingId: 'listing', selectedTitle: 'User edited premium title', titleVariants: [], itemSpecifics: [], description: `Keep literal ${dead} in user text`, imageUrl: alive, imageUrls: [alive, dead], salePrice: '29.99', scoreBefore: 60, scoreAfter: 90 } as never)
    const before = sql.prepare('SELECT payload FROM ebay_optimization_drafts WHERE id=?').get(draft.id) as { payload: string }
    const initial = database.saveEbayLocalProductSnapshot({ listing: listing(), details: { title: 'Original', descriptionText: 'User description', imageUrls: [dead, alive], price: '17', currency: 'USD' }, media: [media('m-dead', dead, 0, 'FAILED'), media('m-alive', alive, 1, 'DOWNLOADED')], completeness: 75, missingFields: ['description'], contentHash: 'old-hash', capturedAt: '2020-01-01T00:00:00.000Z' } as never)

    expect(database.removeEbayImageReferences([dead])).toEqual({ drafts: 1, products: 1 })

    const saved = JSON.parse(String((sql.prepare('SELECT payload FROM ebay_optimization_drafts WHERE id=?').get(draft.id) as { payload: string }).payload))
    expect(saved.imageUrl).toBe(alive)
    expect(saved.imageUrls).toEqual([alive])
    expect(saved.listing.imageUrl).toBe(alive)
    expect(saved.listing.imageUrls).toEqual([alive])
    expect(saved.description).toBe(`Keep literal ${dead} in user text`)
    expect(saved.selectedTitle).toBe('User edited premium title')
    expect(sql.prepare('SELECT payload FROM ebay_ai_asset_recovery_backups WHERE draft_id=?').all(draft.id)).toEqual([{ payload: before.payload }])

    const product = database.getEbayLocalProducts(storeId)[0]
    expect(product.snapshot.version).toBe(initial.snapshot.version + 1)
    expect(product.snapshot.sourceListing.imageUrl).toBe(alive)
    expect(product.snapshot.sourceListing.imageUrls).toEqual([alive])
    expect(product.snapshot.details.imageUrls).toEqual([alive])
    expect(product.snapshot.media).toEqual([media('m-alive', alive, 0, 'DOWNLOADED')])
    expect(product.snapshot.completeness).toBe(75)
    expect(product.snapshot.missingFields).toEqual(['description'])
    expect(product.snapshot.contentHash).toBe(createHash('sha256').update(JSON.stringify({ listing: product.snapshot.sourceListing, details: product.snapshot.details, media: product.snapshot.media.map(item => ({ remoteUrl: item.remoteUrl, localPath: item.localPath, fileSize: item.fileSize, sha256: item.sha256, downloadStatus: item.downloadStatus })) })).digest('hex'))
    // 历史快照与旧媒体行保留为回滚证据
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_product_snapshots').get()?.n).toBe(2)
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_product_media WHERE snapshot_id=?').get(initial.snapshot.id)?.n).toBe(2)
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_product_media WHERE snapshot_id=?').get(product.snapshot.id)?.n).toBe(1)

    expect(database.removeEbayImageReferences([dead])).toEqual({ drafts: 0, products: 0 })
    expect(database.removeEbayImageReferences([])).toEqual({ drafts: 0, products: 0 })
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_product_snapshots').get()?.n).toBe(2)
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_ai_asset_recovery_backups').get()?.n).toBe(1)
  })

  it('leaves every draft and snapshot untouched when no stored reference matches', () => {
    const clean = { ...listing(), imageUrl: alive, imageUrls: [alive] }
    database.saveEbayOptimizationDraft({ listing: clean, storeId, listingId: 'listing', selectedTitle: 'User edited premium title', titleVariants: [], itemSpecifics: [], description: 'Body', imageUrl: alive, imageUrls: [alive], salePrice: '29.99', scoreBefore: 60, scoreAfter: 90 } as never)
    const initial = database.saveEbayLocalProductSnapshot({ listing: clean, details: { title: 'Original', descriptionText: 'User description', imageUrls: [alive], price: '17', currency: 'USD' }, media: [media('m-alive', alive, 0, 'DOWNLOADED')], completeness: 75, missingFields: [], contentHash: 'old-hash', capturedAt: '2020-01-01T00:00:00.000Z' } as never)
    expect(database.removeEbayImageReferences([dead])).toEqual({ drafts: 0, products: 0 })
    expect(database.getEbayLocalProducts(storeId)[0].snapshot.id).toBe(initial.snapshot.id)
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_ai_asset_recovery_backups').get()?.n).toBe(0)
  })
})
