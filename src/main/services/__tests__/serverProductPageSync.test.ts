import { describe, expect, it } from 'vitest'
import { buildSupplyDownloadBackfill } from '../serverProductPageSync'
import { isSupplyDownloadOpenable } from '../../../shared/palletToEbayLocal'
import type { SupplyProductDownload } from '../../../shared/contracts'

const baseExisting: SupplyProductDownload = {
  warehouseProductId: 'wp-done', pageId: 'OldPage', pageUrl: 'https://srv.test/product-pages/OldPage',
  imageCount: 5, failedCount: 0, status: 'DOWNLOADED', error: '', estimatedTotal: '', downloadedAt: '2026-12-01T00:00:00.000Z'
}

describe('serverProductPageSync 服务端详情页补建本机下载档案', () => {
  it('按服务端真实 pageId 与 meta 生成 DOWNLOADED 档案，URL 与下载服务建档格式一致且满足 openable 门控', () => {
    const result = buildSupplyDownloadBackfill('https://srv.test/', [{
      warehouseProductId: ' wp-a ', pageId: 'AbC_123', capturedAt: '2026-12-20T08:00:00.000Z',
      images: [{ name: '00.jpg' }, { name: '01.jpg' }], videos: [{ name: 'v-00.mp4' }], estimatedTotal: '258.40'
    }], [])
    expect(result).toHaveLength(1)
    expect(result[0]).toEqual({
      warehouseProductId: 'wp-a', pageId: 'AbC_123', pageUrl: 'https://srv.test/product-pages/AbC_123',
      imageCount: 2, failedCount: 0, status: 'DOWNLOADED', error: '', estimatedTotal: '258.40',
      downloadedAt: '2026-12-20T08:00:00.000Z', imageAssets: ['00.jpg', '01.jpg'], videoAssets: ['v-00.mp4']
    })
    expect(isSupplyDownloadOpenable(result[0])).toBe(true)
  })

  it('同商品多条 meta 取 capturedAt 最新一条，跳过非法条目', () => {
    const result = buildSupplyDownloadBackfill('https://srv.test', [
      { warehouseProductId: 'wp-1', pageId: 'Older1', capturedAt: '2026-11-01T00:00:00Z' },
      { warehouseProductId: 'wp-1', pageId: 'Newer1', capturedAt: '2026-12-25T00:00:00Z' },
      null, 'bad', { warehouseProductId: '', pageId: 'OkId1' }, { warehouseProductId: 'wp-bad', pageId: '../escape' }
    ], [])
    expect(result.map(item => item.pageId)).toEqual(['Newer1'])
  })

  it('不覆盖已有 DOWNLOADED 完整记录，但补齐本机缺失或 FAILED/无 pageUrl 的记录', () => {
    const result = buildSupplyDownloadBackfill('https://srv.test', [
      { warehouseProductId: 'wp-done', pageId: 'NewPage', capturedAt: '2026-12-20T00:00:00Z' },
      { warehouseProductId: 'wp-failed', pageId: 'PageF', capturedAt: '2026-12-20T00:00:00Z' }
    ], [baseExisting, { ...baseExisting, warehouseProductId: 'wp-failed', status: 'FAILED', pageUrl: '' }])
    expect(result.map(item => item.warehouseProductId)).toEqual(['wp-failed'])
  })
})
