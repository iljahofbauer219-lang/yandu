/**
 * 本地缓存物化外键根治复现（梁宇皓 Windows 1.0.39 图1「FOREIGN KEY constraint failed」）：
 * 服务端 selection id 不在本地 selection_records 缓存时，物化仓行不得抛 FK/NOT NULL；
 * 本地为缓存表，跨缓存引用完整性由服务端真值保证。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { SupplyWarehouseProduct } from '../../../shared/contracts'

const ctx = vi.hoisted(() => ({ dir: '' }))
vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))

let AppDatabase: typeof import('../AppDatabase').AppDatabase
let SqliteDatabase: typeof import('node:sqlite').DatabaseSync

function remoteProduct(id: string, selectionId: string): SupplyWarehouseProduct {
  return {
    id, warehouseCode: 'GIGACLOUD', selectionId, sourceUrl: `https://giga.test/${id}`,
    productId: `P-${id}`, title: `手摇绞盘 ${id}`, imageUrl: '', priceText: '$13.24',
    supplierName: '', category: '汽车配件与运输', subcategory: '绞盘', tertiaryCategory: '绞盘',
    status: 'ACTIVE', region: '美国货盘', delistedReason: '', delistedAt: null,
    collectedAt: '2026-12-25T00:00:00.000Z', collectedBy: '梁宇皓', updatedAt: '2026-12-25T00:00:00.000Z'
  }
}

function seedQueueRow(db: import('../AppDatabase').AppDatabase, id: string, warehouseProductId: string, selectionId: string) {
  const raw = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
  raw.prepare(`INSERT INTO inbound_processing_items (id, origin, source_id, selection_id, warehouse_product_id, region, status, snapshot_json, created_at, updated_at)
    VALUES (?, 'WAREHOUSE', ?, ?, ?, '美国货盘', 'PENDING', ?, '2026-12-25T00:00:00.000Z', '2026-12-25T00:00:00.000Z')`)
    .run(id, `warehouse:${warehouseProductId}`, selectionId, warehouseProductId, JSON.stringify({
      platformCode: 'GIGACLOUD', warehouseCode: 'GIGACLOUD', itemCode: `P-${warehouseProductId}`,
      title: '手摇绞盘', imageUrl: '', priceText: '$13.24', category: '汽车配件与运输', subcategory: '绞盘', tertiaryCategory: '绞盘',
      sourceUrl: `https://giga.test/${warehouseProductId}`, tags: [], collectedAt: '2026-12-25T00:00:00.000Z'
    }))
  raw.close()
}

beforeAll(async () => {
  ctx.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdb-warehouse-cache-fk-'))
  SqliteDatabase = (await import('node:sqlite')).DatabaseSync
  AppDatabase = (await import('../AppDatabase.js')).AppDatabase
})

describe('本地仓行缓存物化跨缓存引用净化', () => {
  it('服务端 selection id 本地缺失时物化不抛 FK，净化为 NULL', () => {
    const db = new AppDatabase()
    expect(() => db.upsertWarehouseProductFromServer(remoteProduct('wh-remote', 'sel-server-only'))).not.toThrow()
    const raw = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
    const row = raw.prepare(`SELECT selection_id FROM supply_warehouse_products WHERE id = 'wh-remote'`).get() as { selection_id: string | null }
    raw.close()
    expect(row.selection_id).toBeNull()
  })

  it('本地存在的 selection id 物化保留原值（解绑语义不受影响）', () => {
    const db = new AppDatabase()
    const raw = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
    raw.prepare(`INSERT INTO selection_tasks (id, payload, stage, created_at) VALUES ('task-local', '{}', 'MIGRATED', '2026-12-25T00:00:00.000Z')`).run()
    raw.prepare(`INSERT INTO selection_records (id, task_id, ozon_url, decision, payload, updated_at) VALUES ('sel-local', 'task-local', 'https://giga.test/wh-local', 'APPROVED', '{}', '2026-12-25T00:00:00.000Z')`).run()
    raw.close()
    db.upsertWarehouseProductFromServer(remoteProduct('wh-local', 'sel-local'))
    const check = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
    const row = check.prepare(`SELECT selection_id FROM supply_warehouse_products WHERE id = 'wh-local'`).get() as { selection_id: string | null }
    check.close()
    expect(row.selection_id).toBe('sel-local')
  })

  it('空 selectionId 物化为 NULL 不抛 NOT NULL', () => {
    const db = new AppDatabase()
    expect(() => db.upsertWarehouseProductFromServer(remoteProduct('wh-nosel', ''))).not.toThrow()
    const raw = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
    const row = raw.prepare(`SELECT selection_id FROM supply_warehouse_products WHERE id = 'wh-nosel'`).get() as { selection_id: string | null }
    raw.close()
    expect(row.selection_id).toBeNull()
  })

  it('缺 selection 的共享队列行确认入库全链成功（物化→本地双写→货盘落行）', () => {
    const db = new AppDatabase()
    seedQueueRow(db, 'q-remote', 'wh-remote2', 'sel-server-only-2')
    db.upsertWarehouseProductFromServer(remoteProduct('wh-remote2', 'sel-server-only-2'))
    const items = db.confirmInbound('q-remote')
    expect(items.find(item => item.id === 'q-remote')?.status).toBe('CONFIRMED')
    const raw = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
    const pallet = raw.prepare(`SELECT COUNT(*) AS n FROM pallet_warehouse_items WHERE warehouse_product_id = 'wh-remote2'`).get() as { n: number }
    raw.close()
    expect(pallet.n).toBe(1)
  })

  it('重开库幂等：数据不丢、FK 解绑语义保留', () => {
    const db = new AppDatabase()
    db.upsertWarehouseProductFromServer(remoteProduct('wh-reopen', 'sel-x'))
    const reopened = new AppDatabase()
    expect(reopened.getSupplyWarehouseProductById('wh-reopen')?.title).toContain('手摇绞盘')
    const raw = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
    const sql = (raw.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'supply_warehouse_products'`).get() as { sql: string }).sql
    raw.close()
    expect(sql).toContain('REFERENCES selection_records')
  })
})