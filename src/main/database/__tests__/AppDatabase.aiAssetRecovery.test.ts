import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'

const ctx = vi.hoisted(() => ({ dir: '' }))
vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))
const source = 'https://provider.example/temporary.png?signature=private'
const permanent = 'https://assets.example/ai-assets/recovered/image.png'
const unresolved = 'https://provider.example/other.png'
let database: AppDatabaseType
let sql: DatabaseSync
let storeId: string

beforeEach(async () => {
  ctx.dir = mkdtempSync(path.join(os.tmpdir(), 'appdb-recovery-'))
  const { AppDatabase } = await import('../AppDatabase.js')
  database = new AppDatabase()
  sql = (database as unknown as { database: DatabaseSync }).database
  storeId = database.createEbayStore('Recovery', 'seller', 'encrypted', 'EBAY_US').id
})
afterEach(() => { sql?.close(); rmSync(ctx.dir, { recursive: true, force: true }) })

function listing() {
  return { id: 'listing', storeId, marketplaceId: 'EBAY_US', listingId: 'listing', categoryId: 'cat', categoryName: 'Category', title: 'Latest user title', price: '17', currency: 'USD', sku: 'sku', quantity: 1, status: 'ACTIVE' as const, viewUrl: 'https://ebay.example/listing', updatedAt: '2020-01-01T00:00:00.000Z', imageUrl: source, imageUrls: [source, unresolved] }
}
function seedDraft() {
  const draft = database.saveEbayOptimizationDraft({ listing: listing(), storeId, listingId: 'listing', selectedTitle: 'User edited premium title', titleVariants: [], itemSpecifics: [], description: `Keep literal ${source} in user text`, imageUrl: source, imageUrls: [unresolved, source], salePrice: '29.99', scoreBefore: 60, scoreAfter: 90, aiAssetRehostWarnings: ['2 张资产转存失败，已保留原地址'] } as never)
  // Recovery must not silently reset persisted state, even for legacy/non-premium rows.
  const payload = JSON.stringify({ ...draft, status: 'PUBLISHED', customUserField: { keep: true } })
  sql.prepare('UPDATE ebay_optimization_drafts SET status=?,payload=? WHERE id=?').run('PUBLISHED', payload, draft.id)
  return { draft, payload }
}

describe('recovered AI asset reference persistence', () => {
  it('patches only exact draft image refs, preserves user edits/state and keeps the original backup', () => {
    const { draft, payload } = seedDraft()
    database.replaceRecoveredAiAssetReferences({ [source]: permanent })
    const row = sql.prepare('SELECT * FROM ebay_optimization_drafts WHERE id=?').get(draft.id)!
    expect(row.status).toBe('PUBLISHED')
    expect(row.created_at).toBe(draft.createdAt)
    expect(JSON.parse(String(row.payload))).toEqual({ ...JSON.parse(payload), imageUrl: permanent, imageUrls: [unresolved, permanent], listing: { ...listing(), imageUrl: permanent, imageUrls: [permanent, unresolved] } })
    const backups = sql.prepare('SELECT payload FROM ebay_ai_asset_recovery_backups WHERE draft_id=?').all(draft.id)
    expect(backups).toEqual([{ payload }])
    database.replaceRecoveredAiAssetReferences({ [source]: permanent })
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_ai_asset_recovery_backups').get()?.n).toBe(1)
  })

  it('appends only one latest snapshot, retaining all ten good media rows and the failed row state', () => {
    const good = Array.from({ length: 10 }, (_, i) => ({ id: `good-${i}`, mediaType: 'IMAGE', sortOrder: 10-i, remoteUrl: `https://assets.example/${i}.png`, localPath: `/saved/${i}.png`, mimeType: 'image/png', width: 800, height: 600, fileSize: 100+i, sha256: `sha-${i}`, downloadStatus: 'DOWNLOADED' }))
    const failed = { ...good[0], id: 'failed', sortOrder: 15, remoteUrl: source, localPath: '', sha256: '', downloadStatus: 'FAILED' }
    const initial = database.saveEbayLocalProductSnapshot({ listing: listing(), details: { title: 'Original', descriptionText: 'User description', imageUrls: [source, unresolved], price: '17', currency: 'USD' }, media: [...good, failed], completeness: 75, missingFields: ['description'], contentHash: 'old-hash', capturedAt: '2020-01-01T00:00:00.000Z' } as never)
    const latest = database.saveEbayLocalProductSnapshot({ listing: { ...listing(), title: 'Newer user edit' }, details: { ...initial.snapshot.details, title: 'Newer details edit' }, media: initial.snapshot.media, completeness: 75, missingFields: ['description'], contentHash: 'latest-hash', capturedAt: '2021-01-01T00:00:00.000Z' })
    sql.prepare('UPDATE ebay_local_products SET title=?,status=?,core_term_en=? WHERE id=?').run('Independent user title', 'INCOMPLETE', 'user core', latest.id)
    const before = sql.prepare('SELECT * FROM ebay_local_products WHERE id=?').get(latest.id)!
    const snapshots = sql.prepare('SELECT * FROM ebay_local_product_snapshots ORDER BY version').all()
    const mediaRows = sql.prepare('SELECT * FROM ebay_local_product_media WHERE snapshot_id=? ORDER BY sort_order').all(latest.snapshot.id)
    database.replaceRecoveredAiAssetReferences({ [source]: permanent })
    const product = database.getEbayLocalProducts(storeId)[0]
    const snapshot = product.snapshot
    expect(snapshot.version).toBe(3)
    expect(snapshot.media.slice(0, 10)).toEqual(good)
    expect(snapshot.media[10]).toEqual({ ...failed, remoteUrl: permanent })
    expect(snapshot.sourceListing).toEqual({ ...latest.snapshot.sourceListing, imageUrl: permanent, imageUrls: [permanent, unresolved] })
    expect(snapshot.details).toEqual({ ...latest.snapshot.details, imageUrls: [permanent, unresolved] })
    expect(snapshot.completeness).toBe(75)
    expect(snapshot.missingFields).toEqual(['description'])
    expect(snapshot.capturedAt > latest.snapshot.capturedAt).toBe(true)
    expect(snapshot.contentHash).toBe(createHash('sha256').update(JSON.stringify({ listing: snapshot.sourceListing, details: snapshot.details, media: snapshot.media.map(m => ({ remoteUrl: m.remoteUrl, localPath: m.localPath, fileSize: m.fileSize, sha256: m.sha256, downloadStatus: m.downloadStatus })) })).digest('hex'))
    const after = sql.prepare('SELECT * FROM ebay_local_products WHERE id=?').get(latest.id)!
    expect(after).toEqual({ ...before, latest_snapshot_id: snapshot.id, version_count: 3, updated_at: snapshot.capturedAt })
    expect(sql.prepare('SELECT * FROM ebay_local_product_snapshots WHERE version<3 ORDER BY version').all()).toEqual(snapshots)
    expect(sql.prepare('SELECT * FROM ebay_local_product_media WHERE snapshot_id=? ORDER BY sort_order').all(latest.snapshot.id)).toEqual(mediaRows)
    const newMedia = sql.prepare('SELECT * FROM ebay_local_product_media WHERE snapshot_id=? ORDER BY sort_order').all(snapshot.id)
    expect(newMedia.map(({ id, snapshot_id, ...rest }) => rest)).toEqual(mediaRows.map(({ id, snapshot_id, ...rest }) => ({ ...rest, remote_url: rest.remote_url === source ? permanent : rest.remote_url })))
    database.replaceRecoveredAiAssetReferences({ [source]: permanent })
    database.replaceRecoveredAiAssetReferences({})
    expect(database.getEbayLocalProducts(storeId)[0].snapshot.id).toBe(snapshot.id)
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_product_snapshots').get()?.n).toBe(3)
  })
})
