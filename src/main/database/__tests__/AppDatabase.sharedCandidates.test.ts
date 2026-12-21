import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fingerprintSharedCandidateImport } from '@sourcing/candidate-domain'
import type { CandidateWorkspace, CollectedSupplyProduct, SelectionTask, SharedCandidateOutboxItem } from '@sourcing/candidate-domain/workspace'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'

const ctx = vi.hoisted(() => ({ dir: '' }))
vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))
let database: AppDatabaseType
let sql: DatabaseSync

const fetchedAt = '2026-12-20T00:00:00.000Z'
const task = { id: 'task-a', stage: 'SUPPLY_LIST_COMPLETED', createdAt: fetchedAt } as SelectionTask
const product = {
  platformCode: 'GIGACLOUD', productId: 'giga-a', url: 'https://giga.example/a', title: '共享商品 A',
  imageUrl: 'https://giga.example/a.jpg', priceText: '$10', supplierName: '供应商 A', selected: true
} as CollectedSupplyProduct
const sharedWorkspace: CandidateWorkspace = { products: [], supplyProducts: [product], runs: [], records: [] }
const sharedWorkspaceForB: CandidateWorkspace = {
  products: [], supplyProducts: [{ ...product, productId: 'giga-b', url: 'https://giga.example/b', title: '共享商品 B' }], runs: [], records: []
}

function outboxItem(orgId: string, id: string): SharedCandidateOutboxItem {
  return {
    id, orgId, task, products: [product],
    requestFingerprint: fingerprintSharedCandidateImport({ operationId: id, task, products: [product] }),
    status: 'PENDING', attemptCount: 0, lastError: '', createdAt: fetchedAt, updatedAt: fetchedAt
  }
}

beforeEach(async () => {
  ctx.dir = mkdtempSync(path.join(os.tmpdir(), 'appdb-shared-candidates-'))
  const { AppDatabase } = await import('../AppDatabase.js')
  database = new AppDatabase()
  sql = (database as unknown as { database: DatabaseSync }).database
})

afterEach(() => {
  sql.close()
  rmSync(ctx.dir, { recursive: true, force: true })
})

describe('共享候选 SQLite 缓存与 outbox', () => {
  it('缓存和 outbox 按组织隔离并跨实例保留', async () => {
    database.replaceSharedCandidateSnapshot('org-a', sharedWorkspace, fetchedAt)
    database.replaceSharedCandidateSnapshot('org-b', sharedWorkspaceForB, fetchedAt)
    database.enqueueSharedCandidate(outboxItem('org-a', 'op-a'))
    database.enqueueSharedCandidate(outboxItem('org-b', 'op-b'))
    sql.close()

    const { AppDatabase } = await import('../AppDatabase.js')
    database = new AppDatabase()
    sql = (database as unknown as { database: DatabaseSync }).database
    expect(database.readSharedCandidateSnapshot('org-a')).toEqual({ workspace: sharedWorkspace, fetchedAt })
    expect(database.readSharedCandidateSnapshot('org-a')?.workspace).not.toEqual(sharedWorkspaceForB)
    expect(database.listSharedCandidateOutbox('org-a').map(item => item.id)).toEqual(['op-a'])
    expect(database.listSharedCandidateOutbox('org-b').map(item => item.id)).toEqual(['op-b'])
  })

  it('outbox 不含凭据且错误状态可恢复', () => {
    database.enqueueSharedCandidate(outboxItem('org-a', 'op-a'))
    database.markSharedCandidateOutbox('op-a', 'org-a', 'RETRY', '网络连接失败，本地结果已保存，可重试同步')
    const raw = new DatabaseSync(path.join(ctx.dir, 'sourcing-data.sqlite'), { readOnly: true })
    const row = raw.prepare('SELECT task_json, products_json, last_error, status, attempt_count FROM shared_candidate_outbox WHERE org_id = ? AND id = ?').get('org-a', 'op-a') as Record<string, unknown>
    raw.close()
    expect(JSON.stringify(row)).not.toMatch(/accessToken|refreshToken|cookie|authorization/i)
    expect(row.status).toBe('RETRY')
    expect(row.attempt_count).toBe(1)
    expect(database.listSharedCandidateOutbox('org-a')[0]).toMatchObject({ status: 'RETRY', attemptCount: 1, lastError: '网络连接失败，本地结果已保存，可重试同步' })
  })

  it('替换快照失败时保留旧快照且不改旧候选表', () => {
    const before = database.getCandidateWorkspace()
    database.replaceSharedCandidateSnapshot('org-a', sharedWorkspace, fetchedAt)
    expect(() => database.replaceSharedCandidateSnapshot('org-a', { ...sharedWorkspace, supplyProducts: {} } as unknown as CandidateWorkspace, fetchedAt)).toThrow()
    expect(database.readSharedCandidateSnapshot('org-a')?.workspace).toEqual(sharedWorkspace)
    expect(database.getCandidateWorkspace()).toEqual(before)
  })

  it('终局快照替换和 outbox 删除是一个原子事务', () => {
    database.enqueueSharedCandidate(outboxItem('org-a', 'op-a'))
    database.completeSharedCandidateImport('org-a', 'op-a', sharedWorkspace, fetchedAt)
    expect(database.readSharedCandidateSnapshot('org-a')?.workspace).toEqual(sharedWorkspace)
    expect(database.listSharedCandidateOutbox('org-a')).toEqual([])
  })

  it('相同操作指纹重复入队无操作，不同指纹中文冲突', () => {
    const item = outboxItem('org-a', 'op-a')
    database.enqueueSharedCandidate(item)
    database.enqueueSharedCandidate(item)
    expect(database.listSharedCandidateOutbox('org-a')).toHaveLength(1)
    expect(() => database.enqueueSharedCandidate({ ...item, requestFingerprint: 'different' })).toThrow('共享导入操作编号已用于其他内容')
    expect(() => database.listSharedCandidateOutbox('')).toThrow('共享候选组织标识不能为空')
  })
})
