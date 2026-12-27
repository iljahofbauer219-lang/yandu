import { describe, expect, it } from 'vitest'
import type { EbayListingSyncState } from '../contracts'
import { isNewerCloudSyncTimestamp, mergeEbayListingSyncStateToLocal } from '../ebayCloudSyncState'

function remote(patch: Partial<EbayListingSyncState>): EbayListingSyncState {
  return { storeId: 's1', listingId: 'L1', updatedAt: '2026-12-27T10:00:00.000Z', ...patch }
}

describe('listing-sync-states 本地合并纯函数（更新者为准且不伪造检查门禁）', () => {
  it('isNewerCloudSyncTimestamp 仅在远端更新且不同于已应用时间时返回 true', () => {
    expect(isNewerCloudSyncTimestamp('2026-12-27T10:00:00.000Z', undefined)).toBe(true)
    expect(isNewerCloudSyncTimestamp('2026-12-27T10:00:00.000Z', '2026-12-27T10:00:00.000Z')).toBe(false)
    expect(isNewerCloudSyncTimestamp('2026-12-27T09:00:00.000Z', '2026-12-27T10:00:00.000Z')).toBe(false)
    expect(isNewerCloudSyncTimestamp('2026-12-27T11:00:00.000Z', '2026-12-27T10:00:00.000Z')).toBe(true)
  })

  it('合并 imageSimplified 时保留本机已有 finalImageInspectionPassed，绝不伪造门禁通过', () => {
    const localRaw = JSON.stringify({ adoptedUrls: ['https://old/1.jpg'], finalImageInspectionPassed: true, finalImageInspection: { passed: true, at: '2026-12-26T00:00:00.000Z' } })
    const merged = mergeEbayListingSyncStateToLocal({
      remote: remote({ imageSimplified: { adoptedUrls: ['https://new/2.jpg'], finalImageInspectionPassed: true, inspectionPassed: true } }),
      localImageRaw: localRaw,
      localProfitRaw: null,
      lastImageAt: '2026-12-27T09:00:00.000Z',
      lastProfitAt: undefined
    })
    expect(merged.applyImage).toBe(true)
    expect(merged.imageNext).toMatchObject({ adoptedUrls: ['https://new/2.jpg'], finalImageInspectionPassed: true })
    expect(merged.imageNext).not.toHaveProperty('inspectionPassed')
    expect(merged.applyProfit).toBe(false)
  })

  it('本机未曾通过检查时，即使远端携带门禁字段也不得写入通过标记；已应用过的旧时间戳不覆盖', () => {
    const merged = mergeEbayListingSyncStateToLocal({
      remote: remote({ imageSimplified: { adoptedUrls: ['https://new/2.jpg'], finalImageInspectionPassed: true }, profitAssumptions: { salePrice: 25 } }),
      localImageRaw: null,
      localProfitRaw: JSON.stringify({ shippingCost: 5 }),
      lastImageAt: '2026-12-27T10:00:00.000Z'
    })
    expect(merged.applyImage).toBe(false)
    expect(merged.imageNext).not.toHaveProperty('finalImageInspectionPassed')
    expect(merged.applyProfit).toBe(true)
    expect(merged.profitNext).toEqual({ shippingCost: 5, salePrice: 25 })
  })
})
