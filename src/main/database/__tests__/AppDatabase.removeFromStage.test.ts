import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'

const ctx = vi.hoisted(() => ({ dir: '' }))
vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))
let database: AppDatabaseType
let sql: DatabaseSync
let storeId: string

beforeEach(async () => {
  ctx.dir = mkdtempSync(path.join(os.tmpdir(), 'appdb-stage-'))
  const { AppDatabase } = await import('../AppDatabase.js')
  database = new AppDatabase()
  sql = (database as unknown as { database: DatabaseSync }).database
  storeId = database.createEbayStore('Stage', 'seller', 'encrypted', 'EBAY_US').id
})
afterEach(() => { sql?.close(); rmSync(ctx.dir, { recursive: true, force: true }) })

function save(title: string) {
  const listing = { id: 'listing', storeId, marketplaceId: 'EBAY_US', listingId: 'PALLET-p', categoryId: 'cat', categoryName: 'Category', title, price: '17', currency: 'USD', sku: 'sku', quantity: 1, status: 'ACTIVE' as const, viewUrl: 'https://ebay.example/listing', updatedAt: '2020-01-01T00:00:00.000Z', imageUrl: 'https://assets.example/01.jpg', imageUrls: ['https://assets.example/01.jpg'] }
  const media = [{ id: 'm-1', mediaType: 'IMAGE', sortOrder: 0, remoteUrl: 'https://assets.example/01.jpg', localPath: '/saved/01.jpg', mimeType: 'image/jpeg', width: 800, height: 600, fileSize: 100, sha256: 'sha-1', downloadStatus: 'DOWNLOADED' }]
  return database.saveEbayLocalProductSnapshot({ listing, details: { title, descriptionText: '描述', imageUrls: ['https://assets.example/01.jpg'], price: '17', currency: 'USD' }, media, completeness: 80, missingFields: [], contentHash: `hash-${title}`, capturedAt: '2020-01-01T00:00:00.000Z' } as never)
}

describe('本地产品移出环节（不删快照与本地图片）', () => {
  it('移出后本地产品不再列示，快照与媒体行原样保留', () => {
    const product = save('初版')
    const snapshotsBefore = sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_product_snapshots').get()?.n
    const mediaBefore = sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_product_media').get()?.n

    expect(database.removeEbayLocalProductFromStage(product.id)).toBe(true)

    expect(database.getEbayLocalProducts(storeId)).toEqual([])
    expect(database.getEbayLocalProducts()).toEqual([])
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_product_snapshots').get()?.n).toBe(snapshotsBefore)
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_product_media').get()?.n).toBe(mediaBefore)
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_products').get()?.n).toBe(1)
  })

  it('再次送入同一产品时回到本地产品并沿用既有行与版本号', () => {
    const first = save('初版')
    database.removeEbayLocalProductFromStage(first.id)
    const again = save('再送')

    expect(again.id).toBe(first.id)
    expect(again.snapshot.version).toBe(first.snapshot.version + 1)
    expect(database.getEbayLocalProducts(storeId).map(item => item.id)).toEqual([first.id])
  })

  it('重复移出或不存在的产品给中文原因，不动任何数据', () => {
    const product = save('初版')
    database.removeEbayLocalProductFromStage(product.id)
    expect(() => database.removeEbayLocalProductFromStage(product.id)).toThrow('本地产品不存在或已移出')
    expect(() => database.removeEbayLocalProductFromStage('missing')).toThrow('本地产品不存在或已移出')
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_product_snapshots').get()?.n).toBe(1)
  })

  it('破坏性删除链路保持原样：打回优品等既有流程仍按原路径删除本地行', () => {
    const product = save('初版')
    database.removeEbayLocalProduct(product.id)
    expect(database.getEbayLocalProducts(storeId)).toEqual([])
    expect(sql.prepare('SELECT COUNT(*) AS n FROM ebay_local_products').get()?.n).toBe(0)
  })
})
