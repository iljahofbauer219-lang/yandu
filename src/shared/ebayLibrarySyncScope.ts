export interface EbayUploadLedgerRecord {
  id?: string
  storeId?: string
  itemId: string
  sku: string
  localProductId?: string
  draftId?: string
  loginUsername?: string
  sourceUserId?: string
  createdAt?: string
  updatedAt?: string
}

export interface EbayUploadLedgerEntryInput {
  itemId: string
  sku?: string
  localProductId?: string
  draftId?: string
  loginUsername?: string
}

export interface EbayAppScope {
  itemIds: string[]
  skus: string[]
}

export function normalizeEbayScopeItemId(value: unknown): string {
  const id = String(value ?? '').trim()
  return /^\d{6,}$/.test(id) ? id : ''
}

export function normalizeEbayScopeSku(value: unknown): string {
  const sku = String(value ?? '').trim()
  return sku === '-' || sku === '—' ? '' : sku
}

export function buildEbayAppScope(ledger: ReadonlyArray<{ itemId?: unknown; sku?: unknown }>): EbayAppScope {
  const itemIds = new Set<string>()
  const skus = new Set<string>()
  for (const entry of ledger || []) {
    const itemId = normalizeEbayScopeItemId(entry?.itemId)
    const sku = normalizeEbayScopeSku(entry?.sku)
    if (itemId) itemIds.add(itemId)
    if (sku) skus.add(sku)
  }
  return { itemIds: [...itemIds].sort(), skus: [...skus].sort() }
}

export function isEbayListingInAppScope(listing: { listingId?: unknown; sku?: unknown }, scope: EbayAppScope): boolean {
  const itemId = normalizeEbayScopeItemId(listing?.listingId)
  const sku = normalizeEbayScopeSku(listing?.sku)
  if (itemId && scope.itemIds.includes(itemId)) return true
  if (sku && scope.skus.includes(sku)) return true
  return false
}

export function filterEbayListingsByAppScope<T extends { listingId?: unknown; sku?: unknown }>(listings: readonly T[], scope: EbayAppScope): T[] {
  return (listings || []).filter(item => isEbayListingInAppScope(item, scope))
}

export function computeEbayNonAppListingCleanupDiff(input: {
  listings: ReadonlyArray<{ listingId?: unknown; sku?: unknown; title?: string }>
  ledger: ReadonlyArray<{ itemId?: unknown; sku?: unknown }>
  activeSkuRows?: ReadonlyArray<{ listingId?: unknown; sku?: unknown }>
  skuScanComplete?: boolean
}): { keepIds: string[]; removeIds: string[]; keepReasons: Record<string, 'LEDGER_ITEM' | 'LEDGER_SKU'> } {
  if (input.activeSkuRows !== undefined && input.skuScanComplete !== true) {
    throw new Error('SKU 补抓未完整完成，拒绝生成清理待删 diff；请重新完整补抓 Seller Hub SKU 后再试')
  }
  const scope = buildEbayAppScope(input.ledger || [])
  const activeSkuMap = new Map<string, string>()
  for (const row of input.activeSkuRows || []) {
    const id = normalizeEbayScopeItemId(row?.listingId)
    const sku = normalizeEbayScopeSku(row?.sku)
    if (id && sku) activeSkuMap.set(id, sku)
  }
  const keepIds: string[] = []
  const removeIds: string[] = []
  const keepReasons: Record<string, 'LEDGER_ITEM' | 'LEDGER_SKU'> = {}
  const seen = new Set<string>()
  for (const row of input.listings || []) {
    const listingId = normalizeEbayScopeItemId(row?.listingId)
    if (!listingId || seen.has(listingId)) continue
    seen.add(listingId)
    if (scope.itemIds.includes(listingId)) {
      keepIds.push(listingId)
      keepReasons[listingId] = 'LEDGER_ITEM'
      continue
    }
    const listingSku = normalizeEbayScopeSku(row?.sku)
    const activeSku = activeSkuMap.get(listingId) || ''
    if ((listingSku && scope.skus.includes(listingSku)) || (activeSku && scope.skus.includes(activeSku))) {
      keepIds.push(listingId)
      keepReasons[listingId] = 'LEDGER_SKU'
      continue
    }
    removeIds.push(listingId)
  }
  return { keepIds, removeIds, keepReasons }
}

export function chunkEbaySyncItems<T>(items: readonly T[], chunkSize = 300): T[][] {
  if (!Number.isInteger(chunkSize) || chunkSize < 1 || chunkSize > 300) {
    throw new Error('同步分块大小必须在 1 到 300 之间')
  }
  const out: T[][] = []
  for (let i = 0; i < items.length; i += chunkSize) out.push(items.slice(i, i + chunkSize))
  return out
}

export function buildEbayLibraryApiSyncConfirmMessage(input: { storeName: string; ledgerCount: number }): string {
  return [
    '【API同步确认】',
    `店铺：${input.storeName}`,
    '方向：eBay → APP（只下载到 APP，不会上传、结束或删除任何 eBay 线上刊登）。',
    `收录口径：只收录本 APP 上架台账（当前 ${input.ledgerCount} 条记录）内的商品（按 Item ID 或台账 SKU 匹配，不按标题猜测）。`,
    '非本 APP 上传的商品不会写入“线上产品”库；库内已有的本 APP 商品也不会因本次同步被误标为下架。',
    '确定继续执行 API 同步吗？（点击“取消”不做任何改动）'
  ].join('\n')
}

export function buildEbayLibraryCategorySyncConfirmMessage(input: { storeName: string }): string {
  return [
    '【同步目录确认】',
    `店铺：${input.storeName}`,
    '方向：仅 eBay → APP（只下载店铺目录分类结构，不上传目录，也不修改或下架任何 eBay 线上刊登）。',
    '本次只同步目录分类，不因此收录非本 APP 上传的商品。',
    '确定继续同步店铺目录吗？（点击“取消”不做任何改动）'
  ].join('\n')
}

export function buildEbayLibraryProductSyncConfirmMessage(input: { storeName: string; direction: 'DOWNLOAD' | 'UPLOAD'; categoryCount: number; ledgerCount: number }): string {
  if (input.direction === 'UPLOAD') {
    return [
      '【同步产品确认 · 上传】',
      `店铺：${input.storeName}`,
      '方向：APP → eBay（从 APP 上传到 eBay）。',
      '上传必须走“线上发布”页的既有发布门禁（后台草稿核实、合规校验与手动确认），本弹窗不会直接批量上架或修改 eBay 线上商品。',
      '确定关闭本弹窗并切换到“线上发布”页吗？（点击“取消”留在当前页）'
    ].join('\n')
  }
  return [
    '【同步产品确认 · 下载】',
    `店铺：${input.storeName}`,
    '方向：eBay → APP（只下载到 APP，不上传、不修改任何 eBay 线上刊登）。',
    `目录范围：本次已选 ${input.categoryCount} 个目录。`,
    `本 APP 认定范围：只收录本 APP 上架台账（当前 ${input.ledgerCount} 条记录）命中的商品；非本 APP 上传的商品不收录、不标记下架。`,
    '下架核对只针对台账内商品，且仅对完整读取的目录生效；读取不完整的目录绝不错判下架。',
    '确定继续下载本 APP 商品吗？（点击“取消”不做任何改动）'
  ].join('\n')
}
