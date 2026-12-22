import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'

const ctx = vi.hoisted(() => ({ dir: '' }))
vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))

let SqliteDatabase: typeof import('node:sqlite').DatabaseSync
const NOW = '2026-09-01T00:00:00.000Z'

async function freshDatabase(): Promise<AppDatabaseType> {
  ctx.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdb-wf-export-'))
  const sqlite = await import('node:sqlite')
  SqliteDatabase = sqlite.DatabaseSync
  const module = await import('../AppDatabase.js')
  return new module.AppDatabase()
}

function seed(): void {
  const database = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
  database.prepare(`INSERT OR IGNORE INTO selection_tasks (id, payload, stage, created_at) VALUES ('task-1', '{}', 'DONE', ?)`).run(NOW)
  database.prepare(`INSERT INTO selection_records (id, task_id, ozon_url, comparison_id, decision, reason, payload, updated_at) VALUES ('sel-1', 'task-1', 'https://giga.example/a', NULL, 'APPROVED', '历史优选', ?, ?)`)
    .run(JSON.stringify({ sourceArea: 'SUPPLY', platformCode: 'GIGACLOUD', productId: '1', title: '甲', collectedAt: NOW, collectedBy: '梁宇皓' }), NOW)
  database.prepare(`INSERT INTO selection_records (id, task_id, ozon_url, decision, payload, updated_at) VALUES ('sel-2', 'task-1', 'https://giga.example/b', 'PENDING', ?, ?)`)
    .run(JSON.stringify({ sourceArea: 'SUPPLY', platformCode: 'GIGACLOUD', productId: '2', title: '乙' }), NOW)
  const wh = (id: string, selectionId: string, url: string, status: string) => database.prepare(`INSERT INTO supply_warehouse_products (id, warehouse_code, selection_id, source_url, product_id, title, image_url, price_text, supplier_name, category, subcategory, tertiary_category, status, payload, created_at, updated_at) VALUES (?, 'GIGACLOUD', ?, ?, 'SKU', '商品', '', '$1', '', '家具', '卧室', '床', ?, '{}', ?, ?)`)
    .run(id, selectionId, url, status, NOW, NOW)
  wh('wh-1', 'sel-1', 'https://giga.example/a', 'ACTIVE')
  wh('wh-2', 'sel-2', 'https://giga.example/c', 'ARCHIVED')
  wh('wh-3', 'sel-1', 'https://giga.example/d', 'DELISTED')
  database.close()
}

describe('AppDatabase 历史工作流导出', () => {
  it('导出全部优选与全状态入库（含 ARCHIVED/DELISTED），保真决策/采集人/链接', async () => {
    const db = await freshDatabase()
    seed()
    const history = db.exportWorkflowHistory()
    expect(history.selections).toHaveLength(2)
    expect(history.warehouse).toHaveLength(3)
    const sel1 = history.selections.find(item => item.id === 'sel-1')!
    expect(sel1.decision).toBe('APPROVED')
    expect(sel1.taskId).toBe('task-1')
    expect(sel1.collectedBy).toBe('梁宇皓')
    expect(sel1.sourceArea).toBe('SUPPLY')
    expect(history.warehouse.map(item => item.status).sort()).toEqual(['ACTIVE', 'ARCHIVED', 'DELISTED'])
    expect(history.warehouse.find(item => item.id === 'wh-1')!.selectionId).toBe('sel-1')
  })

  it('空库导出为空数组', async () => {
    const db = await freshDatabase()
    const history = db.exportWorkflowHistory()
    expect(history.selections).toEqual([])
    expect(history.warehouse).toEqual([])
  })
})