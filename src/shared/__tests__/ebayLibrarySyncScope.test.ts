import { describe, expect, it } from 'vitest'
import {
  buildEbayAppScope,
  buildEbayLibraryApiSyncConfirmMessage,
  buildEbayLibraryCategorySyncConfirmMessage,
  buildEbayLibraryProductSyncConfirmMessage,
  chunkEbaySyncItems,
  computeEbayNonAppListingCleanupDiff,
  filterEbayListingsByAppScope,
  isEbayListingInAppScope,
  normalizeEbayScopeSku
} from '../ebayLibrarySyncScope'

describe('ebayLibrarySyncScope · 本 APP 商品范围认定', () => {
  it('SKU 归一化去除首尾空白并剔除占位符', () => {
    expect(normalizeEbayScopeSku(' 1601724 ')).toBe('1601724')
    expect(normalizeEbayScopeSku('')).toBe('')
    expect(normalizeEbayScopeSku('—')).toBe('')
    expect(normalizeEbayScopeSku('-')).toBe('')
    expect(normalizeEbayScopeSku(null)).toBe('')
    expect(normalizeEbayScopeSku(undefined)).toBe('')
  })

  it('台账集合去重排序，判定仅按 Item ID 或台账 SKU，绝不按标题模糊匹配', () => {
    const scope = buildEbayAppScope([
      { itemId: '123456789', sku: ' 1601724 ' },
      { itemId: '123456789', sku: '' },
      { itemId: '987654321', sku: '1091290' }
    ])
    expect(scope.itemIds).toEqual(['123456789', '987654321'])
    expect(scope.skus).toEqual(['1091290', '1601724'])

    expect(isEbayListingInAppScope({ listingId: '123456789', sku: '' }, scope)).toBe(true)
    expect(isEbayListingInAppScope({ listingId: '999999999', sku: '1091290' }, scope)).toBe(true)
    expect(isEbayListingInAppScope({ listingId: '999999999', sku: ' 1601724 ' }, scope)).toBe(true)
    expect(isEbayListingInAppScope({ listingId: '999999999', sku: '' }, scope)).toBe(false)
    expect(isEbayListingInAppScope({ listingId: '999999999', sku: '45692106' }, scope)).toBe(false)

    const listings = [
      { listingId: '123456789', sku: '', title: 'Alpha Brake Kit' },
      { listingId: '888888888', sku: '1601724', title: 'Beta Mirror' },
      { listingId: '777777777', sku: '999', title: 'Gamma Bumper' }
    ]
    expect(filterEbayListingsByAppScope(listings, scope).map(item => item.listingId)).toEqual(['123456789', '888888888'])
  })

  it('清理 diff 同时核对 listing.sku 与补抓 activeSkuRows，未完整补抓拒绝出 diff', () => {
    const ledger = [{ itemId: '111111111', sku: '1601724' }, { itemId: '222222222', sku: '1091290' }]
    const listings = [
      { listingId: '111111111', sku: '', title: 'A' },
      { listingId: '333333333', sku: '1091290', title: 'B' },
      { listingId: '444444444', sku: '', title: 'C' },
      { listingId: '555555555', sku: '45692106', title: 'D' }
    ]
    expect(() => computeEbayNonAppListingCleanupDiff({ listings, ledger, activeSkuRows: [{ listingId: '444444444', sku: '1318085' }], skuScanComplete: false })).toThrow(/SKU 补抓未完整/)

    const diff = computeEbayNonAppListingCleanupDiff({
      listings,
      ledger,
      activeSkuRows: [{ listingId: '444444444', sku: '1091290' }],
      skuScanComplete: true
    })
    expect(diff.keepIds.sort()).toEqual(['111111111', '333333333', '444444444'])
    expect(diff.keepReasons['111111111']).toBe('LEDGER_ITEM')
    expect(diff.keepReasons['333333333']).toBe('LEDGER_SKU')
    expect(diff.keepReasons['444444444']).toBe('LEDGER_SKU')
    expect(diff.removeIds).toEqual(['555555555'])
  })

  it('空台账且完整补抓时保留集为空、待删集等于全部有效 listingId', () => {
    const listings = Array.from({ length: 10 }, (_, i) => ({ listingId: String(1000000 + i), sku: '' }))
    const diff = computeEbayNonAppListingCleanupDiff({ listings, ledger: [], activeSkuRows: [], skuScanComplete: true })
    expect(diff.keepIds).toEqual([])
    expect(diff.removeIds).toHaveLength(10)
  })

  it('分块工具限制单块 1..300 条', () => {
    const items = Array.from({ length: 5113 }, (_, i) => i)
    const chunks = chunkEbaySyncItems(items)
    expect(chunks).toHaveLength(18)
    expect(chunks[0]).toHaveLength(300)
    expect(chunks[17]).toHaveLength(13)
    expect(() => chunkEbaySyncItems(items, 301)).toThrow()
    expect(() => chunkEbaySyncItems(items, 0)).toThrow()
  })
})

describe('ebayLibrarySyncScope · 事前中文确认文案', () => {
  it('API 同步确认写明下载方向、店铺在售全集口径、不影响非本 APP 与线上刊登', () => {
    const text = buildEbayLibraryApiSyncConfirmMessage({ storeName: 'AutoGear Pro Parts', ledgerCount: 12 })
    expect(text).toContain('API同步')
    expect(text).toContain('eBay → APP')
    expect(text).toContain('AutoGear Pro Parts')
    expect(text).toContain('12')
    expect(text).toContain('非本 APP')
    expect(text).toContain('不会')
    expect(text).not.toContain('只收录本 APP')
  })

  it('同步目录确认写明仅 eBay→APP 单向下行', () => {
    const text = buildEbayLibraryCategorySyncConfirmMessage({ storeName: 'AutoGear Pro Parts' })
    expect(text).toContain('同步目录')
    expect(text).toContain('eBay → APP')
    expect(text).toContain('AutoGear Pro Parts')
    expect(text).toContain('线上')
  })

  it('同步产品确认区分下载与上传两个方向', () => {
    const down = buildEbayLibraryProductSyncConfirmMessage({ storeName: 'AutoGear Pro Parts', direction: 'DOWNLOAD', categoryCount: 5, ledgerCount: 3 })
    expect(down).toContain('eBay → APP')
    expect(down).toContain('5')
    expect(down).toContain('完整读取')
    expect(down).toContain('非本 APP')
    expect(down).not.toContain('只收录本 APP')

    const up = buildEbayLibraryProductSyncConfirmMessage({ storeName: 'AutoGear Pro Parts', direction: 'UPLOAD', categoryCount: 0, ledgerCount: 3 })
    expect(up).toContain('APP → eBay')
    expect(up).toContain('线上发布')
  })
})
