import type { InboundProcessingItem, SupplyWarehouseProduct } from './contracts'

const normalizeUrl = (url: string | null | undefined): string => (url || '').trim()

const targetWarehouseOf = (item: InboundProcessingItem): string => (item.snapshot?.warehouseCode || item.snapshot?.platformCode || '').trim()

/** 指定平台共享池已占用的 sourceUrl 全集（正式仓 ACTIVE ∪ 共享队列 PENDING），供采集候选按 sourceUrl 去重；驳回已打回候选故不含 REJECTED */
export function collectSharedPoolSourceUrls(
  warehouseCode: string,
  warehouseProducts: SupplyWarehouseProduct[],
  inboundItems: InboundProcessingItem[]
): Set<string> {
  const urls = new Set<string>()
  for (const item of warehouseProducts) {
    if (item.warehouseCode !== warehouseCode) continue
    const url = normalizeUrl(item.sourceUrl)
    if (url) urls.add(url)
  }
  for (const item of inboundItems) {
    if (item.status !== 'PENDING') continue
    if (targetWarehouseOf(item) !== warehouseCode) continue
    const url = normalizeUrl(item.snapshot?.sourceUrl)
    if (url) urls.add(url)
  }
  return urls
}
