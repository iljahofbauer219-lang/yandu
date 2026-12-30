/** 入库队列服务端闸门纯函数（与本地 AppDatabase.confirmInbound/returnToInbound 同口径；服务端为共享真值）。 */

export interface ConfirmTargetInput {
  warehouseProductId: string | null
  origin: string
  selectionId: string
  snapshot: { warehouseCode?: string; sourceUrl?: string }
}

export interface WarehouseCandidate { id: string; status: string }

export function defaultWarehouseRegion(warehouseCode: string): string {
  return warehouseCode === 'GIGACLOUD' ? '美国货盘' : ''
}

export function resolveWarehouseRegion(warehouseCode: string, ...candidates: unknown[]): string {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim()
  }
  return defaultWarehouseRegion(warehouseCode)
}

export function resolveConfirmTarget(
  input: ConfirmTargetInput,
  candidates: { byId?: WarehouseCandidate; byCodeUrl?: WarehouseCandidate; bySelection: WarehouseCandidate[] }
): WarehouseCandidate | null {
  let existing: WarehouseCandidate | undefined
  if (input.warehouseProductId) {
    if (!candidates.byId) throw new Error('关联的正式仓商品不存在，请人工处理')
    existing = candidates.byId
  } else {
    existing = candidates.byCodeUrl
    if (!existing && input.origin === 'SELECTION' && input.selectionId) {
      if (candidates.bySelection.length > 1) throw new Error('历史入库记录关联到多个正式仓商品，请人工处理')
      existing = candidates.bySelection[0]
    }
  }
  if (existing?.status === 'DELISTED') throw new Error('已下架商品请先恢复后再确认入库')
  return existing ?? null
}

export function planReturnTarget(
  warehouse: { id: string; status: string; selectionId: string | null } | undefined,
  linkedCount: number
): { origin: 'SELECTION' | 'ERP'; sourceId: string } {
  if (!warehouse || warehouse.status !== 'ACTIVE') throw new Error('正式入库商品不存在或已归档')
  if (linkedCount > 1) throw new Error('正式仓商品关联到多个入库队列，请人工处理')
  const selectionId = warehouse.selectionId || ''
  return { origin: selectionId ? 'SELECTION' : 'ERP', sourceId: selectionId || warehouse.id }
}

export function returnSnapshotFromWarehouse(
  warehouse: {
    warehouseCode: string; productId: string; title: string; imageUrl: string; priceText: string
    category: string; subcategory: string; tertiaryCategory: string; sourceUrl: string
  },
  inheritTags: unknown[],
  now: string
): Record<string, unknown> {
  return {
    platformCode: warehouse.warehouseCode, warehouseCode: warehouse.warehouseCode, itemCode: warehouse.productId,
    title: warehouse.title, imageUrl: warehouse.imageUrl, priceText: warehouse.priceText,
    category: warehouse.category, subcategory: warehouse.subcategory, tertiaryCategory: warehouse.tertiaryCategory,
    sourceUrl: warehouse.sourceUrl, tags: inheritTags, collectedAt: now
  }
}