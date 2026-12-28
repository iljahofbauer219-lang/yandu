import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'

const appDbInstances: AppDatabaseType[] = []
const ctx = vi.hoisted(() => ({ dir: '' }))

vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))

const NOW = '2026-12-20T00:00:00.000Z'

async function freshDatabaseWithSeeds(ids: string[]): Promise<AppDatabaseType> {
  ctx.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdb-mypallet-sync-'))
  const sqlite = await import('node:sqlite')
  const SqliteDatabase = sqlite.DatabaseSync
  const module = await import('../AppDatabase.js')
  const created = new module.AppDatabase()
  appDbInstances.push(created)
  const raw = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
  raw.prepare(`INSERT OR IGNORE INTO selection_tasks (id, payload, stage, created_at) VALUES ('task-1', '{}', 'DONE', ?)`).run(NOW)
  raw.prepare(`INSERT OR IGNORE INTO selection_records (id, task_id, ozon_url, decision, payload, updated_at) VALUES ('sel-1', 'task-1', '', 'APPROVED', '{}', ?)`).run(NOW)
  for (const id of ids) {
    raw.prepare(`INSERT OR IGNORE INTO supply_warehouse_products (id, warehouse_code, selection_id, source_url, product_id, title, image_url, price_text, supplier_name, category, subcategory, tertiary_category, status, payload, created_at, updated_at)
      VALUES (?, 'GIGACLOUD', 'sel-1', ?, 'SKU-1', ?, '', '$10', '', '家具', '卧室家具', '床架', 'ACTIVE', '{}', ?, ?)`)
      .run(id, `https://example.test/${id}`, `商品${id}`, NOW, NOW)
    raw.prepare(`INSERT OR IGNORE INTO pallet_warehouse_items (id, warehouse_product_id, warehouse_code, item_code, title, image_url, price_text, category, subcategory, tertiary_category, source_url, stored_at)
      VALUES (?, ?, 'GIGACLOUD', 'SKU-1', ?, '', '$10', '家具', '卧室家具', '床架', ?, ?)`)
      .run(`pallet-${id}`, id, `商品${id}`, `https://example.test/${id}`, NOW)
  }
  raw.close()
  return created
}

describe('AppDatabase 我的货盘云端对账缓存', () => {
  afterEach(() => {
    for (const inst of appDbInstances.splice(0)) { try { (inst as unknown as { database?: { close(): void } }).database?.close() } catch {} }
    if (ctx.dir) fs.rmSync(ctx.dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 })
  })

  it('syncMyPalletFromServer 删除远端移除项、补入新增项且保留既有 added_at', async () => {
    const db = await freshDatabaseWithSeeds(['p1', 'p2', 'p3'])
    db.addMyPalletItems(['p1'])
    db.addMyPalletItems(['p3'])
    const p1AddedAt = db.listMyPalletAddedAtMap().p1
    expect(p1AddedAt).toBeTruthy()

    db.syncMyPalletFromServer([
      { warehouseProductId: 'p2', addedAt: '2026-12-21T02:00:00.000Z' },
      { warehouseProductId: 'p1', addedAt: '2026-12-01T00:00:00.000Z' }
    ])

    expect(db.listMyPalletWarehouseIds()).toEqual(['p1', 'p2'])
    expect(db.listMyPalletAddedAtMap()).toEqual({ p1: p1AddedAt, p2: '2026-12-21T02:00:00.000Z' })
    expect(db.listMyPalletItems().map(item => item.warehouseProductId).sort()).toEqual(['p1', 'p2'])

    db.syncMyPalletFromServer([
      { warehouseProductId: 'p2', addedAt: '2026-12-21T02:00:00.000Z' },
      { warehouseProductId: 'p1', addedAt: '2026-12-01T00:00:00.000Z' }
    ])
    expect(db.listMyPalletAddedAtMap()).toEqual({ p1: p1AddedAt, p2: '2026-12-21T02:00:00.000Z' })
  })
})
