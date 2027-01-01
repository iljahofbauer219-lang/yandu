import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'
import type { SupplyWarehouseProduct } from '../../../shared/contracts'

const appDbInstances: AppDatabaseType[] = []
const ctx = vi.hoisted(() => ({ dir: '' }))

vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))

function serverProduct(id: string, overrides: Record<string, unknown> = {}): SupplyWarehouseProduct {
  return {
    id, warehouseCode: 'GIGACLOUD', selectionId: '', sourceUrl: `https://www.gigacloudtech.com/item/${id}`,
    productId: `ITEM-${id}`, title: `Title ${id}`, imageUrl: `https://img.test/${id}.jpg`, priceText: '$34.50',
    supplierName: 'Giga', category: '汽车用品', subcategory: '摩托车配附件', tertiaryCategory: '车身附件',
    status: 'ACTIVE', delistedReason: '', delistedAt: null, region: '美国货盘', collectedAt: '2026-11-20T00:00:00.000Z',
    collectedBy: 'tester', updatedAt: '2026-12-20T00:00:00.000Z',
    ...(overrides as Partial<SupplyWarehouseProduct>)
  }
}

async function freshDatabase(): Promise<AppDatabaseType> {
  ctx.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdb-srv-sync-'))
  const module = await import('../AppDatabase.js')
  const createdDb = new module.AppDatabase()
  appDbInstances.push(createdDb)
  return createdDb
}

function rawExec(db: AppDatabaseType, sql: string, ...params: unknown[]): void {
  (db as unknown as { database: { prepare(s: string): { run(...p: unknown[]): unknown } } }).database.prepare(sql).run(...params)
}

describe('AppDatabase 服务端正式仓回源物化与本机缓存一致性', () => {
  afterEach(() => {
    for (const inst of appDbInstances.splice(0)) { try { (inst as unknown as { database?: { close(): void } }).database?.close() } catch {} }
    if (ctx.dir) fs.rmSync(ctx.dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 })
  })

  it('全新空库回源物化 ACTIVE 商品及货架要素，跳过非 ACTIVE，个人入选关联可正常写入', async () => {
    const db = await freshDatabase()
    expect(db.listPalletItems()).toHaveLength(0)
    db.syncWarehousePalletFromServer([
      { ...serverProduct('wp-1'), promotionText: '促销价', gigaIndex: 81.9, score: 82, sellableInventory: 26 } as SupplyWarehouseProduct,
      serverProduct('wp-arch', { status: 'ARCHIVED' })
    ])
    const list = db.listPalletItems()
    expect(list.map(item => item.warehouseProductId)).toEqual(['wp-1'])
    expect(list[0]).toMatchObject({ itemCode: 'ITEM-wp-1', score: 82, gigaIndex: 81.9, sellableInventory: 26, promotionText: '促销价', region: '美国货盘' })
    expect(db.addMyPalletItems(['wp-1']).map(item => item.warehouseProductId)).toEqual(['wp-1'])
  })

  it('重复回源保留本机核心词与 storedAt，服务端 ACTIVE 全集回源清除本机软删漂移与非 ACTIVE 残留（组织共享一致）', async () => {
    const db = await freshDatabase()
    db.syncWarehousePalletFromServer([serverProduct('wp-1'), serverProduct('wp-2')])
    const firstStoredAt = db.listPalletItems().find(i => i.warehouseProductId === 'wp-1')!.storedAt
    db.setPalletItemCoreTerms('wp-1', '电动车配件', 'scooter parts')
    db.syncWarehousePalletFromServer([serverProduct('wp-1', { title: 'Title updated', updatedAt: '2026-12-26T00:00:00.000Z' })])
    expect(db.listPalletItems()).toHaveLength(1)
    expect(db.listPalletItems()[0]).toMatchObject({ warehouseProductId: 'wp-1', title: 'Title updated', storedAt: firstStoredAt, coreTermZh: '电动车配件', coreTermEn: 'scooter parts' })

    // 甲本机软删墓碑 + 服务端已 ARCHIVED 的 wp-1 移出列表，重新回源后与服务端 ACTIVE 完全一致
    const palletId = db.listPalletItems()[0]!.id
    db.removePalletItems([palletId])
    expect(db.listPalletItems()).toHaveLength(0)
    db.syncWarehousePalletFromServer([serverProduct('wp-1')])
    expect(db.listPalletItems().map(item => item.warehouseProductId)).toEqual(['wp-1'])

    // 服务端正式仓清空时本机存放列表同步清空，不误删个人入选关系
    db.addMyPalletItems(['wp-1'])
    db.syncWarehousePalletFromServer([])
    expect(db.listPalletItems()).toHaveLength(0)
    expect(db.listMyPalletWarehouseIds()).toEqual(['wp-1'])
  })

  it('materializeMissingSupplyDownloads 只补缺漏/非完整记录，不覆盖本机已 DOWNLOADED 档案', async () => {
    const db = await freshDatabase()
    db.upsertSupplyDownload({ warehouseProductId: 'wp-keep', pageId: 'KeepP', pageUrl: 'https://114.55.149.192/product-pages/KeepP', imageCount: 3, failedCount: 0, status: 'DOWNLOADED', error: '', estimatedTotal: '100', downloadedAt: '2026-12-01T00:00:00.000Z' })
    db.upsertSupplyDownload({ warehouseProductId: 'wp-fail', pageId: '', pageUrl: '', imageCount: 0, failedCount: 2, status: 'FAILED', error: '抓取失败', estimatedTotal: '', downloadedAt: '2026-12-02T00:00:00.000Z' })
    const written = db.materializeMissingSupplyDownloads([
      { warehouseProductId: 'wp-keep', pageId: 'OtherP', pageUrl: 'https://114.55.149.192/product-pages/OtherP', imageCount: 9, failedCount: 0, status: 'DOWNLOADED', error: '', estimatedTotal: '999', downloadedAt: '2026-12-27T00:00:00.000Z' },
      { warehouseProductId: 'wp-fail', pageId: 'FixP', pageUrl: 'https://114.55.149.192/product-pages/FixP', imageCount: 8, failedCount: 0, status: 'DOWNLOADED', error: '', estimatedTotal: '200', downloadedAt: '2026-12-27T00:00:00.000Z' },
      { warehouseProductId: 'wp-new', pageId: 'NewP', pageUrl: 'https://114.55.149.192/product-pages/NewP', imageCount: 6, failedCount: 0, status: 'DOWNLOADED', error: '', estimatedTotal: '300', downloadedAt: '2026-12-27T00:00:00.000Z' }
    ])
    expect(written).toBe(2)
    const list = db.listSupplyDownloads()
    expect(list.find(item => item.warehouseProductId === 'wp-keep')).toMatchObject({ pageId: 'KeepP', estimatedTotal: '100' })
    expect(list.find(item => item.warehouseProductId === 'wp-fail')).toMatchObject({ pageId: 'FixP', status: 'DOWNLOADED' })
    expect(list.find(item => item.warehouseProductId === 'wp-new')).toMatchObject({ pageId: 'NewP', status: 'DOWNLOADED' })
  })
})
