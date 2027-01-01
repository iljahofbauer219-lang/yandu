import type { InboundProcessingItem, SupplyWarehouseProduct } from './contracts'

/** 正式入库共享池视图行：正式仓 ACTIVE 行原样复用；队列行额外携带 pendingInboundItem 作为分层标识与按钮隔离依据 */
export type SupplyReviewProduct = SupplyWarehouseProduct & { pendingInboundItem?: InboundProcessingItem }

const normalizeUrl = (url: string | null | undefined): string => (url || '').trim()

const targetWarehouseOf = (item: InboundProcessingItem): string => (item.snapshot?.warehouseCode || item.snapshot?.platformCode || '').trim()

/** 队列行是否属于指定目标仓的待确认共享池：只看 status==='PENDING' 与目标仓码，不限 origin（SELECTION/ERP/WAREHOUSE 均计入） */
export function isPendingInboundForWarehouse(item: InboundProcessingItem, warehouseCode: string): boolean {
  return item.status === 'PENDING' && targetWarehouseOf(item) === warehouseCode
}

/** 队列行是否属于指定目标仓的已退回共享池：只看 status==='REJECTED' 与目标仓码，不限 origin */
export function isRejectedInboundForWarehouse(item: InboundProcessingItem, warehouseCode: string): boolean {
  return item.status === 'REJECTED' && targetWarehouseOf(item) === warehouseCode
}

function mapInboundToReviewRow(item: InboundProcessingItem, warehouseCode: SupplyWarehouseProduct['warehouseCode']): SupplyReviewProduct {
  const snap = item.snapshot
  return {
    id: item.id,
    warehouseCode,
    selectionId: item.selectionId || '',
    sourceUrl: normalizeUrl(snap?.sourceUrl),
    productId: snap?.itemCode || '',
    title: snap?.title || '未命名商品',
    imageUrl: snap?.imageUrl || '',
    priceText: snap?.priceText || '',
    supplierName: '',
    category: snap?.category || '未分类',
    subcategory: snap?.subcategory || '',
    tertiaryCategory: snap?.tertiaryCategory || '',
    status: 'ACTIVE',
    region: item.region || '',
    delistedReason: '',
    delistedAt: null,
    collectedAt: snap?.collectedAt || item.createdAt || '',
    collectedBy: '',
    updatedAt: item.updatedAt || '',
    shippingFeeText: snap?.shippingFeeText,
    gigaIndex: snap?.gigaIndex ?? null,
    gigaIndexText: snap?.gigaIndexText,
    sellableInventory: snap?.sellableInventory ?? null,
    salesText: snap?.salesText,
    pendingInboundItem: item
  }
}

/**
 * 合并指定仓正式仓 ACTIVE、共享入库队列 PENDING 与队列 REJECTED 为去重并集（当前数量随数据实时变化，禁止写死常数）。
 * 排列顺序：正式仓 ACTIVE → 队列 PENDING → 队列 REJECTED；
 * 去重优先级：①非空 sourceUrl（trim 后相等视为同一商品，ACTIVE 优先于 PENDING、PENDING 优先于 REJECTED）；②非空 selectionId 辅助去重。
 */
export function mergeSharedPoolReviewRows(
  warehouseCode: SupplyWarehouseProduct['warehouseCode'] | string,
  warehouseProducts: SupplyWarehouseProduct[],
  inboundItems: InboundProcessingItem[]
): SupplyReviewProduct[] {
  const merged: SupplyReviewProduct[] = []
  const seenUrls = new Set<string>()
  const seenSelectionIds = new Set<string>()

  for (const item of warehouseProducts) {
    if (item.warehouseCode !== warehouseCode) continue
    const url = normalizeUrl(item.sourceUrl)
    merged.push(item)
    if (url) seenUrls.add(url)
    if (item.selectionId) seenSelectionIds.add(item.selectionId)
  }

  for (const status of ['PENDING', 'REJECTED'] as const) {
    for (const item of inboundItems) {
      if (item.status !== status || targetWarehouseOf(item) !== warehouseCode) continue
      const url = normalizeUrl(item.snapshot?.sourceUrl)
      const selectionId = item.selectionId || ''
      if (url && seenUrls.has(url)) continue
      if (selectionId && seenSelectionIds.has(selectionId)) continue
      merged.push(mapInboundToReviewRow(item, warehouseCode as SupplyWarehouseProduct['warehouseCode']))
      if (url) seenUrls.add(url)
      if (selectionId) seenSelectionIds.add(selectionId)
    }
  }

  return merged
}

/** 指定平台共享池已占用的 sourceUrl 全集（正式仓 ACTIVE ∪ 共享队列 PENDING ∪ 队列 REJECTED），供采集候选按 sourceUrl 去重 */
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
    if (item.status !== 'PENDING' && item.status !== 'REJECTED') continue
    if (targetWarehouseOf(item) !== warehouseCode) continue
    const url = normalizeUrl(item.snapshot?.sourceUrl)
    if (url) urls.add(url)
  }
  return urls
}
