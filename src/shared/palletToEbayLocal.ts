import type { EbayListing, EbayProductDetails, PalletWarehouseItem, SupplyProductDownload } from './contracts'

export function parsePalletPrice(priceText: string): { price: string; currency: string } {
  const currency = /\$|USD|US\s?/i.test(priceText) ? 'USD' : ''
  const match = priceText.replace(/,/g, '').match(/\d+(?:\.\d+)?/)
  return { price: match ? match[0] : '', currency }
}

/** 本地产品 listingId → 货盘 warehouseProductId；非货盘来源返回空串 */
export function palletWarehouseIdFromListingId(listingId: string): string {
  return listingId.startsWith('PALLET-') ? listingId.slice('PALLET-'.length).split('~')[0] : ''
}

/** 货盘「已抄送」判定的草稿事实源：只取决定环节归属的字段 */
export type PalletSentDraftSource = { listingId: string; returnedAt?: string | null; publishRef?: unknown; draftSavedAt?: string | null }

/**
 * 我的货盘「已抄送」判定：产品在任一 eBay 环节存在同源记录（PALLET-<货盘编号>）即算已抄送。
 * 本地产品行＝本地产品/线上发布；未打回草稿＝优品仓库；带 publishRef/draftSavedAt＝线上发布/已上架。
 * 已打回且未进过 eBay 后台、本地行又不存在的草稿＝产品不在任何环节，货盘须允许重送。
 */
export function collectSentPalletIds(localLists: ReadonlyArray<ReadonlyArray<{ listingId: string }>>, draftLists: ReadonlyArray<ReadonlyArray<PalletSentDraftSource>>): Set<string> {
  const ids = new Set<string>()
  for (const list of localLists) for (const entry of list) {
    const warehouseProductId = palletWarehouseIdFromListingId(entry.listingId)
    if (warehouseProductId) ids.add(warehouseProductId)
  }
  for (const list of draftLists) for (const entry of list) {
    if (entry.returnedAt && !entry.publishRef && !entry.draftSavedAt) continue
    const warehouseProductId = palletWarehouseIdFromListingId(entry.listingId)
    if (warehouseProductId) ids.add(warehouseProductId)
  }
  return ids
}

type PalletCoreTermsSource = Record<string, { coreTermZh?: string; coreTermEn?: string } | undefined>

/** 货盘「中文产品/英文产品」是核心产品词唯一真值源；非货盘来源或货盘缺词返回 null */
export function palletCoreTermsForListing(listingId: string, palletByWp: PalletCoreTermsSource): { zh: string; en: string } | null {
  const wp = palletWarehouseIdFromListingId(listingId)
  const item = wp ? palletByWp[wp] : undefined
  const zh = (item?.coreTermZh || '').trim()
  const en = (item?.coreTermEn || '').trim()
  return zh || en ? { zh, en } : null
}

/** 展示/平台类目读取用：货盘有核心词时覆盖本地行旧词，货盘缺词保留本地原值 */
export function withPalletCoreTerms<T extends { listingId: string; coreTermZh?: string; coreTermEn?: string }>(product: T, palletByWp: PalletCoreTermsSource): T {
  const core = palletCoreTermsForListing(product.listingId, palletByWp)
  if (!core) return product
  return { ...product, coreTermZh: core.zh || product.coreTermZh || '', coreTermEn: core.en || product.coreTermEn || '' }
}

/** 下载图文页可打开口径：档案已下载且有服务器详情页地址（本地产品卡与「02 选择原图」的「查看页面」共用） */
export function isSupplyDownloadOpenable(record?: Pick<SupplyProductDownload, 'status' | 'pageUrl'> | null): boolean {
  return Boolean(record && record.status === 'DOWNLOADED' && record.pageUrl)
}

/** 我的货盘商品 → eBay 本地产品合成 listing/详情（listingId 带 PALLET- 前缀标来源） */
export function palletItemToEbayLocalInput(item: PalletWarehouseItem, storeId: string, marketplaceId: string, capturedAt: string, ownerUserId?: string): { listing: EbayListing; details: EbayProductDetails } {
  const { price, currency } = parsePalletPrice(item.priceText || '')
  const listingId = ownerUserId ? `PALLET-${item.warehouseProductId}~${ownerUserId}` : `PALLET-${item.warehouseProductId}`
  const imageUrls = [item.imageUrl].filter(Boolean)
  const money = currency || 'USD'
  const listing: EbayListing = {
    id: `${storeId}:${marketplaceId}:${listingId}`,
    storeId,
    marketplaceId,
    listingId,
    sku: item.itemCode || '',
    title: item.title,
    price,
    currency: money,
    quantity: Math.max(1, item.sellableInventory ?? 1),
    imageUrl: imageUrls[0] || '',
    imageUrls,
    categoryId: '',
    categoryName: item.category || '未分类',
    status: 'ACTIVE',
    viewUrl: item.sourceUrl || '',
    updatedAt: capturedAt
  }
  const details: EbayProductDetails = {
    url: item.sourceUrl || '',
    itemSpecifics: [],
    condition: '',
    imageUrls,
    title: item.title,
    price,
    currency: money
  }
  return { listing, details }
}
