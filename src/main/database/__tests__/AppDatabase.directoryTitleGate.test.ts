import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { AppDatabase as AppDatabaseType } from '../AppDatabase'
import type { EbayCollectedProduct } from '../../../shared/contracts'

/**
 * 目录同步落库闸口：标题必须与 eBay 刊登标题逐字一致且不超过 80 字符。
 * 旧实现对目录同步来的商品无条件写 originalTitleVerified=true，不做任何长度校验，
 * 断点续传带回来的旧污染标题会直接覆盖线上产品。
 */
const ctx = vi.hoisted(() => ({ dir: '' }))

vi.mock('electron', () => ({ app: { getPath: () => ctx.dir } }))

let db: AppDatabaseType
let storeId = ''

const product = (listingId: string, title: string): EbayCollectedProduct => ({
  url: `https://www.ebay.com/itm/${listingId}`,
  listingId,
  title,
  originalTitle: title,
  translatedTitle: '',
  originalTitleVerified: true,
  titleSource: 'EBAY_STORE_LINK',
  imageUrl: '',
  price: '10.00',
  currency: 'USD',
  categoryId: '42344395010',
  categoryName: 'Automobile parts'
})

beforeAll(async () => {
  ctx.dir = fs.mkdtempSync(path.join(os.tmpdir(), 'appdb-directory-title-'))
  const { AppDatabase } = await import('../AppDatabase.js')
  db = new AppDatabase()
  storeId = db.createEbayStore('目录标题验收店', 'qa@example.test', 'enc', 'EBAY_US').id
})

describe('syncEbayDirectoryProducts · 标题不可信不落库', () => {
  it('超 80 字符或为空的目录商品跳过入库并记完整中文原因，可信商品照常入库', () => {
    const polluted = 'Left Driver Side Power Running Board Motor for Chevy Silverado 1500 GMC Cadillac在新窗口或标签中打开'
    const result = db.syncEbayDirectoryProducts(storeId, 'EBAY_US', [
      product('111', 'Running Boards For 2018-2025 Jeep Wrangler JL 20-26 Gladiator JT 4 Doors'),
      product('222', polluted),
      product('333', '   ')
    ], [], [])
    expect(result.imported).toBe(1)
    expect(db.getEbayListings(storeId).map(item => item.listingId).sort()).toEqual(['111'])
    expect(result.errors).toHaveLength(2)
    expect(result.errors.join('；')).toContain('标题不可信已跳过入库')
    expect(result.errors.join('；')).toContain('222')
    expect(result.errors.join('；')).toContain('333')
    expect(db.getEbayProductSyncRuns(storeId)[0].status).toBe('PARTIAL')
  })
})
