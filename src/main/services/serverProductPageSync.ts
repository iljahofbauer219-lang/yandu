import type { SupplyProductDownload } from '../../shared/contracts'

const PAGE_ID_PATTERN = /^[A-Za-z0-9._-]{1,120}$/

const fileNames = (value: unknown): string[] => Array.isArray(value)
  ? value.map(item => (item && typeof item === 'object' ? String((item as { name?: unknown }).name ?? '') : '')).filter(Boolean)
  : []

/** 由服务端 GET /api/product-pages 的真实页面 meta 构建本机缺失下载档案；pageUrl 格式与下载服务建档一致 */
export function buildSupplyDownloadBackfill(serverUrl: string, metas: unknown[], existing: SupplyProductDownload[]): SupplyProductDownload[] {
  const base = serverUrl.replace(/\/+$/, '')
  const existingByWp = new Map(existing.map(record => [record.warehouseProductId, record]))
  const byWp = new Map<string, Record<string, unknown>>()
  for (const entry of Array.isArray(metas) ? metas : []) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const meta = entry as Record<string, unknown>
    const warehouseProductId = typeof meta.warehouseProductId === 'string' ? meta.warehouseProductId.trim() : ''
    const pageId = typeof meta.pageId === 'string' ? meta.pageId : ''
    if (!warehouseProductId || !PAGE_ID_PATTERN.test(pageId)) continue
    const prior = byWp.get(warehouseProductId)
    const capturedAt = typeof meta.capturedAt === 'string' ? meta.capturedAt : ''
    const priorCaptured = prior && typeof prior.capturedAt === 'string' ? prior.capturedAt : ''
    if (!prior || capturedAt >= priorCaptured) byWp.set(warehouseProductId, meta)
  }
  const result: SupplyProductDownload[] = []
  for (const [warehouseProductId, meta] of byWp) {
    const current = existingByWp.get(warehouseProductId)
    if (current && current.status === 'DOWNLOADED' && current.pageUrl) continue
    const pageId = String(meta.pageId)
    result.push({
      warehouseProductId,
      pageId,
      pageUrl: `${base}/product-pages/${pageId}`,
      imageCount: Array.isArray(meta.images) ? meta.images.length : 0,
      failedCount: 0,
      status: 'DOWNLOADED',
      error: '',
      estimatedTotal: typeof meta.estimatedTotal === 'string' ? meta.estimatedTotal : '',
      downloadedAt: typeof meta.capturedAt === 'string' && meta.capturedAt ? meta.capturedAt : new Date().toISOString(),
      imageAssets: fileNames(meta.images),
      videoAssets: fileNames(meta.videos)
    })
  }
  return result
}
