/**
 * 市场研究快照需要能整表列举：启动补齐中文释义要一次性扫全部快照，
 * 不能只靠用户逐个打开 AI优化 触发。
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EbayMarketResearchSnapshot } from '../../../shared/contracts'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'

const ctx = vi.hoisted(() => ({ dir: '' }))

vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))

let db: AppDatabaseType

async function freshDatabase(): Promise<AppDatabaseType> {
  ctx.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdb-market-list-'))
  const module = await import('../AppDatabase.js')
  return new module.AppDatabase()
}

const snapshot = (listingId: string, storeId: string, source: EbayMarketResearchSnapshot['source'] = 'EBAY_PRODUCT_RESEARCH'): EbayMarketResearchSnapshot => ({
  id: `snap-${listingId}`,
  storeId,
  listingId,
  marketplaceId: 'EBAY_US',
  categoryId: '33650',
  categoryName: 'Automobile parts',
  condition: 'New',
  query: 'Running Boards',
  periodDays: 90,
  source,
  sourceUrl: 'https://mock.invalid/research',
  fetchedAt: '2026-12-10T00:00:00.000Z',
  sampleCount: 1,
  metrics: [],
  samples: [{ title: 'Running Boards For Jeep', price: '199.00', currency: 'USD', soldDate: '2026-12-01', url: 'https://mock.invalid/itm/1', imageUrl: '' }],
  keywords: [{ term: 'running', count: 10, coverage: 1, factStatus: 'CONFIRMED', factSource: '人工确认：与当前商品事实一致' }],
  combinations: []
})

describe('列举全部市场研究快照', () => {
  afterEach(() => {
    if (ctx.dir) fs.rmSync(ctx.dir, { recursive: true, force: true })
  })

  it('返回库里所有快照，并跳过来源不合法的脏数据', async () => {
    db = await freshDatabase()
    const store = db.createEbayStore('测试店', 'tester', 'encrypted')
    db.saveEbayMarketResearch(snapshot('list-a', store.id))
    db.saveEbayMarketResearch(snapshot('list-b', store.id))
    db.saveEbayMarketResearch(snapshot('list-broken', store.id, 'UNKNOWN_SOURCE' as EbayMarketResearchSnapshot['source']))

    const all = db.listEbayMarketResearch()

    expect(all.map(item => item.listingId).sort()).toEqual(['list-a', 'list-b'])
    expect(all.every(item => item.source === 'EBAY_PRODUCT_RESEARCH')).toBe(true)
  })

  it('库里没有快照时返回空数组', async () => {
    db = await freshDatabase()
    expect(db.listEbayMarketResearch()).toEqual([])
  })
})
