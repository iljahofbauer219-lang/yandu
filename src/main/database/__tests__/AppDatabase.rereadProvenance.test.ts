import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'

const ctx = vi.hoisted(() => ({ dir: '' }))
vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))

let SqliteDatabase: typeof import('node:sqlite').DatabaseSync
const instances: AppDatabaseType[] = []
const NOW = '2026-10-01T00:00:00.000Z'
const ORIG_COLLECTED = '2026-09-27T08:00:00.000Z'
const ORIG_OPERATOR = '朱云初（13426964913）'

async function freshDatabase(): Promise<AppDatabaseType> {
  ctx.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdb-reread-prov-'))
  SqliteDatabase = (await import('node:sqlite')).DatabaseSync
  const module = await import('../AppDatabase.js')
  const db = new module.AppDatabase()
  instances.push(db)
  return db
}

function closeRaw(raw: InstanceType<typeof SqliteDatabase>): void {
  raw.close()
}

afterEach(() => {
  for (const inst of instances.splice(0)) { try { (inst as unknown as { database?: { close(): void } }).database?.close() } catch { /* ignore */ } }
  if (ctx.dir) fs.rmSync(ctx.dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 })
})

describe('重读回写不改写原始采集时间/采集人，导出历史含淘汰', () => {
  it('updateSupplyWarehouseFacts 保留已有非空 collectedAt/collectedBy，不被 reread 盖章覆盖', async () => {
    const db = await freshDatabase()
    const raw = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
    raw.prepare(`INSERT OR IGNORE INTO selection_tasks (id, payload, stage, created_at) VALUES ('task-1', '{}', 'DONE', ?)`).run(NOW)
    raw.prepare(`INSERT OR IGNORE INTO selection_records (id, task_id, ozon_url, decision, payload, updated_at) VALUES ('sel-1', 'task-1', 'https://giga/prov-1', 'APPROVED', '{}', ?)`).run(NOW)
    const payload = JSON.stringify({ platformCode: 'GIGACLOUD', collectedAt: ORIG_COLLECTED, collectedBy: ORIG_OPERATOR, shippingFeeText: '$10' })
    raw.prepare(`INSERT INTO supply_warehouse_products (id, warehouse_code, selection_id, source_url, product_id, title, image_url, price_text, supplier_name, category, subcategory, tertiary_category, status, payload, collected_at, collected_by, created_at, updated_at)
      VALUES ('wh-prov-1', 'GIGACLOUD', 'sel-1', 'https://giga/prov-1', '632721', '商品', '', '$10', '', '家具', '卧室', '床', 'ACTIVE', ?, ?, ?, ?, ?)`)
      .run(payload, ORIG_COLLECTED, ORIG_OPERATOR, NOW, NOW)
    closeRaw(raw)

    db.announceCollector('张三')
    db.updateSupplyWarehouseFacts('GIGACLOUD', 'https://giga/prov-1', { shippingFeeText: '$5', gigaIndex: 91 })
    const row = db.getSupplyWarehouseProducts().find(item => item.id === 'wh-prov-1')!
    expect(row.shippingFeeText ?? row.sourceFacts?.shippingFeeText).toBe('$5')
    expect(row.collectedAt).toBe(ORIG_COLLECTED)
    expect(row.collectedBy).toBe(ORIG_OPERATOR)
    expect(row.sourceFacts?.collectedAt).toBe(ORIG_COLLECTED)
    expect(row.sourceFacts?.collectedBy).toBe(ORIG_OPERATOR)
  })

  it('exportWorkflowHistory 导出本机全部状态淘汰记录并保留 status/operator/eliminatedAt/reenabledAt', async () => {
    const db = await freshDatabase()
    const raw = new SqliteDatabase(path.join(ctx.dir, 'sourcing-data.sqlite'))
    const ins = raw.prepare(`INSERT INTO eliminated_products (id, identity_key, platform_code, product_id, source_url, title, image_url, price_text, origin, origin_record_id, reason, operator, status, eliminated_at, reenabled_at)
      VALUES (?, ?, 'GIGACLOUD', ?, ?, ?, '', '', ?, ?, '', ?, ?, ?, ?)`)
    ins.run('e1', 'GIGACLOUD:632721', '632721', 'https://giga/a', '甲', 'CANDIDATE', 'GIGACLOUD:https://giga/a', ORIG_OPERATOR, 'ACTIVE', '2026-09-27T09:00:00.000Z', null)
    ins.run('e2', 'GIGACLOUD:1125049', '1125049', 'https://giga/b', '乙', 'SELECTION', 'sel-9', ORIG_OPERATOR, 'REENABLED', '2026-10-02T10:00:00.000Z', '2026-10-03T11:00:00.000Z')
    closeRaw(raw)

    const history = db.exportWorkflowHistory()
    expect(history.eliminations).toHaveLength(2)
    const active = history.eliminations!.find(item => item.id === 'e1')!
    const reenabled = history.eliminations!.find(item => item.id === 'e2')!
    expect(active.status).toBe('ACTIVE')
    expect(active.operator).toBe(ORIG_OPERATOR)
    expect(active.eliminatedAt).toBe('2026-09-27T09:00:00.000Z')
    expect(reenabled.status).toBe('REENABLED')
    expect(reenabled.reenabledAt).toBe('2026-10-03T11:00:00.000Z')
    expect(reenabled.identityKey).toBe('GIGACLOUD:1125049')
  })
})
