import { describe, expect, it } from 'vitest'
import type { EbayListing, EbayLocalProduct, EbayOptimizationDraft } from '../contracts'
import {
  EBAY_OFFLINE_WRITE_MESSAGE,
  EBAY_SESSION_EXPIRED_CODE,
  EBAY_STORE_FORBIDDEN_MESSAGE,
  EBAY_STORE_KEY_MISSING_MESSAGE,
  EBAY_VERSION_CONFLICT_MESSAGE,
  buildEbayCloudVersionKey,
  buildEbayListingSyncStatePatch,
  buildEbayProductVersionKey,
  formatEbayCloudImageDownloadError,
  formatEbayOfflineBanner,
  formatEbayOfflineCacheMessage,
  isEbayVersionConflictError,
  isPublicCrossMachineUrl,
  remapEbayDraftStoreId,
  remapEbayListingStoreId,
  remapEbayLocalProductStoreId,
  sanitizeEbayImageSimplified,
  shouldOverwriteLocalListingsWithCloud,
  shouldSkipScheduledPublishOnCloud
} from '../ebayCloudSyncState'

describe('eBay 云同步共享口径与纯函数', () => {
  it('固定中文文案与规则总纲逐字一致', () => {
    expect(EBAY_OFFLINE_WRITE_MESSAGE).toBe('暂时连不上服务器，本次修改未保存；请检查网络连接，联网恢复后重试。')
    expect(EBAY_VERSION_CONFLICT_MESSAGE).toBe('该商品已在另一台设备被更新，本次未覆盖对方修改；请点击「载入最新」核对后重试。')
    expect(EBAY_STORE_KEY_MISSING_MESSAGE).toBe('该店铺缺少 eBay 登录帐号或卖家 ID，暂不能跨机同步；请在店铺设置补全登录信息后重试。')
    expect(EBAY_STORE_FORBIDDEN_MESSAGE).toBe('当前帐号未被授权操作该店铺，请联系主帐号在成员管理中开通店铺权限。')
    expect(EBAY_SESSION_EXPIRED_CODE).toBe('SERVER_SESSION_EXPIRED')
    expect(formatEbayOfflineBanner('2026-12-27T08:00:00.000Z')).toBe('当前离线，展示本机缓存数据（最后同步时间 2026-12-27T08:00:00.000Z），修改已暂停，联网后自动恢复')
    expect(formatEbayOfflineBanner()).toBe('当前离线，展示本机缓存数据（最后同步时间 尚未同步），修改已暂停，联网后自动恢复')
    expect(formatEbayOfflineCacheMessage('2026-12-27T08:00:00.000Z')).toBe('暂时连不上服务器，当前展示本机缓存数据（最后同步：2026-12-27T08:00:00.000Z）；联网后将自动刷新。')
    expect(formatEbayCloudImageDownloadError(2)).toBe('第 2 张云端商品图片下载失败，本地尚未就绪；请联网后点击重试下载，或手动选择本地图片。')
  })

  it('storeId 重映射覆盖 listing 与 snapshot.sourceListing', () => {
    const listing: EbayListing = {
      id: 'old-store:EBAY_US:L1', storeId: 'old-store', marketplaceId: 'EBAY_US', listingId: 'L1',
      sku: '', title: 'Chair', price: '10', currency: 'USD', quantity: 1, imageUrl: '', categoryId: '', categoryName: '',
      status: 'ACTIVE', viewUrl: '', updatedAt: '2026-12-27T00:00:00.000Z'
    } as EbayListing
    const remappedListing = remapEbayListingStoreId(listing, 'new-store')
    expect(remappedListing.storeId).toBe('new-store')
    expect(remappedListing.id).not.toBe('old-store:EBAY_US:L1')

    const product = {
      id: 'p1', storeId: 'old-store', listingId: 'L1', marketplaceId: 'EBAY_US',
      snapshot: { sourceListing: listing, media: [] }
    } as unknown as EbayLocalProduct
    const rp = remapEbayLocalProductStoreId(product, 'new-store', 'local-p1')
    expect(rp.id).toBe('local-p1')
    expect(rp.storeId).toBe('new-store')
    expect(rp.snapshot.sourceListing.storeId).toBe('new-store')

    const draft = { storeId: 'old-store', listing } as unknown as EbayOptimizationDraft
    const rd = remapEbayDraftStoreId(draft, 'new-store')
    expect(rd.storeId).toBe('new-store')
    expect(rd.listing.storeId).toBe('new-store')
  })

  it('图片采纳同步清洗掉检查门禁字段，绝不伪造 finalImageInspectionPassed', () => {
    const raw = {
      version: 1,
      selected: ['a', 'b'],
      keptByCategory: { cat1: ['a'] },
      preConfirmKept: ['a'],
      finalImageInspectionPassed: true,
      imageAdoptionComplete: true,
      finalImageInspection: { status: 'PASSED' },
      inspectionPassed: true
    }
    const clean = sanitizeEbayImageSimplified(raw)
    expect(clean).toEqual({ version: 1, selected: ['a', 'b'], keptByCategory: { cat1: ['a'] }, preConfirmKept: ['a'] })
    expect(sanitizeEbayImageSimplified(null)).toBeNull()
    expect(sanitizeEbayImageSimplified('bad')).toBeNull()

    const patch = buildEbayListingSyncStatePatch({ imageSimplified: raw, profitAssumptions: { shipping: 12 } })
    expect(patch.profitAssumptions).toEqual({ shipping: 12 })
    expect((patch.imageSimplified as Record<string, unknown>).finalImageInspectionPassed).toBeUndefined()
    expect(Object.keys(buildEbayListingSyncStatePatch({ profitAssumptions: { margin: 0.2 } }))).toEqual(['profitAssumptions'])
  })

  it('跨机可访问 URL 判定排除 file://、localhost 与环回地址', () => {
    expect(isPublicCrossMachineUrl('https://i.ebayimg.com/a.jpg')).toBe(true)
    expect(isPublicCrossMachineUrl('http://114.55.149.192:47823/media/x?signature=1')).toBe(true)
    expect(isPublicCrossMachineUrl('file:///Users/a/x.jpg')).toBe(false)
    expect(isPublicCrossMachineUrl('http://localhost:47823/media/x')).toBe(false)
    expect(isPublicCrossMachineUrl('http://127.0.0.1:47823/media/x')).toBe(false)
    expect(isPublicCrossMachineUrl('data:image/jpeg;base64,xxx')).toBe(false)
    expect(isPublicCrossMachineUrl('')).toBe(false)
  })

  it('版本键含组织维度防串组织，冲突错误识别兼容 kind/code/message', () => {
    expect(buildEbayProductVersionKey('org1', 'cs1', 'EBAY_US', 'L1')).not.toBe(buildEbayProductVersionKey('org2', 'cs1', 'EBAY_US', 'L1'))
    expect(buildEbayCloudVersionKey('org1', 'cs1', 'draft', 'L1')).toBe('org1|cs1|draft|L1')
    expect(isEbayVersionConflictError({ kind: 'CONFLICT' })).toBe(true)
    expect(isEbayVersionConflictError(new Error(EBAY_VERSION_CONFLICT_MESSAGE))).toBe(true)
    expect(isEbayVersionConflictError(new Error('other'))).toBe(false)
  })

  it('定时发布云端复核：不可达、云端缺失/已上架/草稿打回均保守跳过', () => {
    const base = { listingId: 'L1', remoteProducts: [{ listingId: 'L1', publishRef: null }], remoteDrafts: [{ listingId: 'L1', returnedAt: null }] }
    expect(shouldSkipScheduledPublishOnCloud({ ...base, cloudReachable: false })).toBe(true)
    expect(shouldSkipScheduledPublishOnCloud({ ...base, cloudReachable: true })).toBe(false)
    expect(shouldSkipScheduledPublishOnCloud({ ...base, cloudReachable: true, remoteProducts: [] })).toBe(true)
    expect(shouldSkipScheduledPublishOnCloud({ ...base, cloudReachable: true, remoteProducts: [{ listingId: 'L1', publishRef: { kind: 'listing', id: '12345678', at: 'x' } }] })).toBe(true)
    expect(shouldSkipScheduledPublishOnCloud({ ...base, cloudReachable: true, remoteDrafts: [{ listingId: 'L1', returnedAt: '2026-12-27T01:00:00.000Z' }] })).toBe(true)
  })

  it('线上产品缓存新鲜度：本机更新或云端为空不覆盖本机，云端更新或本机为空才覆盖', () => {
    const older = { ...({} as EbayListing), listingId: 'A', updatedAt: '2026-07-28T00:00:00.000Z' }
    const mid = { ...({} as EbayListing), listingId: 'B', updatedAt: '2026-08-01T13:44:45.068Z' }
    const newer = { ...({} as EbayListing), listingId: 'C', updatedAt: '2026-12-27T09:00:00.000Z' }
    expect(shouldOverwriteLocalListingsWithCloud([newer], [older, mid])).toBe(false)
    expect(shouldOverwriteLocalListingsWithCloud([newer], [])).toBe(false)
    expect(shouldOverwriteLocalListingsWithCloud([], [])).toBe(true)
    expect(shouldOverwriteLocalListingsWithCloud([], [older])).toBe(true)
    expect(shouldOverwriteLocalListingsWithCloud([older], [newer])).toBe(true)
    expect(shouldOverwriteLocalListingsWithCloud([mid], [mid])).toBe(true)
  })
})
