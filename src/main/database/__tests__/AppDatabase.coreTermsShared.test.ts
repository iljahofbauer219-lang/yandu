import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'

const ctx = vi.hoisted(() => ({ dir: '' }))
vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))

async function freshDatabase(): Promise<AppDatabaseType> {
  ctx.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdb-coreterms-'))
  const module = await import('../AppDatabase.js')
  return new module.AppDatabase()
}

describe('setCoreTerms 共享行（本地无行）不抛错', () => {
  it('本地无该货盘行时静默返回（服务端为真值，不抛货盘商品不存在）', async () => {
    const db = await freshDatabase()
    expect(() => db.setCoreTerms('server-only-row-id', '车顶行李架', 'Roof Rack')).not.toThrow()
  })
})