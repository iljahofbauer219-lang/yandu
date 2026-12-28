// eBay 跨机云同步共享常量与纯函数（零 Node/Electron 依赖，渲染层与主进程共用）。
import type { EbayListing, EbayListingSyncState, EbayLocalProduct, EbayOptimizationDraft } from './contracts'
import { EBAY_VERSION_CONFLICT_MESSAGE } from './ebayStoreIdentity'

export { EBAY_VERSION_CONFLICT_MESSAGE }

export const EBAY_OFFLINE_WRITE_MESSAGE = '暂时连不上服务器，本次修改未保存；请检查网络连接，联网恢复后重试。'
export const EBAY_STORE_KEY_MISSING_MESSAGE = '该店铺缺少 eBay 登录帐号或卖家 ID，暂不能跨机同步；请在店铺设置补全登录信息后重试。'
export const EBAY_STORE_FORBIDDEN_MESSAGE = '当前帐号未被授权操作该店铺，请联系主帐号在成员管理中开通店铺权限。'
export const EBAY_SESSION_EXPIRED_CODE = 'SERVER_SESSION_EXPIRED'

export function formatEbayOfflineBanner(lastSyncAt?: string | null): string {
  return `当前离线，展示本机缓存数据（最后同步时间 ${lastSyncAt || '尚未同步'}），修改已暂停，联网后自动恢复`
}

export function formatEbayOfflineCacheMessage(lastSyncAt?: string | null): string {
  return `暂时连不上服务器，当前展示本机缓存数据（最后同步：${lastSyncAt || '尚未同步'}）；联网后将自动刷新。`
}

export function formatEbayCloudImageDownloadError(index: number): string {
  return `第 ${index} 张云端商品图片下载失败，本地尚未就绪；请联网后点击重试下载，或手动选择本地图片。`
}

export function remapEbayListingStoreId(listing: EbayListing, targetStoreId: string): EbayListing {
  return {
    ...listing,
    storeId: targetStoreId,
    id: `${targetStoreId}:${listing.marketplaceId || 'EBAY_US'}:${listing.listingId}`
  }
}

export function remapEbayLocalProductStoreId(product: EbayLocalProduct, targetStoreId: string, targetLocalId?: string): EbayLocalProduct {
  const localId = targetLocalId || product.id
  return {
    ...product,
    id: localId,
    storeId: targetStoreId,
    snapshot: {
      ...product.snapshot,
      localProductId: localId,
      sourceListing: remapEbayListingStoreId(product.snapshot.sourceListing, targetStoreId)
    }
  }
}

export function remapEbayDraftStoreId<T extends { storeId: string; listing: EbayListing }>(draft: T, targetStoreId: string): T {
  return {
    ...draft,
    storeId: targetStoreId,
    listing: remapEbayListingStoreId(draft.listing, targetStoreId)
  }
}

const IMAGE_GATE_KEYS = ['finalImageInspectionPassed', 'imageAdoptionComplete', 'finalImageInspection', 'inspectionPassed'] as const

export function sanitizeEbayImageSimplified(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const copy: Record<string, unknown> = { ...(raw as Record<string, unknown>) }
  for (const key of IMAGE_GATE_KEYS) delete copy[key]
  return copy
}

export function buildEbayListingSyncStatePatch(input: { imageSimplified?: unknown; profitAssumptions?: unknown }): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  if (input.imageSimplified !== undefined) out.imageSimplified = sanitizeEbayImageSimplified(input.imageSimplified)
  if (input.profitAssumptions !== undefined) out.profitAssumptions = input.profitAssumptions
  return out
}

export function isPublicCrossMachineUrl(value?: string | null): boolean {
  const text = String(value || '').trim()
  if (!text) return false
  try {
    const url = new URL(text)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
    const host = url.hostname.toLowerCase()
    if (host === 'localhost' || host.endsWith('.localhost') || host === '::1' || host === '[::1]' || host === '0.0.0.0') return false
    if (host.startsWith('127.')) return false
    return true
  } catch {
    return false
  }
}

export function buildEbayCloudVersionKey(orgId: string, cloudStoreId: string, kind: string, key: string): string {
  return `${orgId || 'no-org'}|${cloudStoreId}|${kind}|${key}`
}

export function buildEbayProductVersionKey(orgId: string, cloudStoreId: string, marketplaceId: string, listingId: string): string {
  return buildEbayCloudVersionKey(orgId, cloudStoreId, 'product', `${marketplaceId || 'EBAY_US'}:${listingId}`)
}

export function isEbayVersionConflictError(error: unknown): boolean {
  if (!error) return false
  const e = error as { kind?: string; code?: string; message?: string }
  return e.kind === 'CONFLICT' || e.code === 'VERSION_CONFLICT' || e.message === EBAY_VERSION_CONFLICT_MESSAGE
}

export function isNewerCloudSyncTimestamp(remoteAt: string | undefined | null, lastAt: string | undefined | null): boolean {
  const remoteText = String(remoteAt || '').trim()
  if (!remoteText) return false
  const lastText = String(lastAt || '').trim()
  if (!lastText || remoteText === lastText) return remoteText !== lastText && !lastText
  const rt = Date.parse(remoteText)
  const lt = Date.parse(lastText)
  if (Number.isNaN(rt) || Number.isNaN(lt)) return remoteText !== lastText
  return rt >= lt
}

function parsePlainObject(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

export function mergeEbayListingSyncStateToLocal(input: {
  remote: EbayListingSyncState
  localImageRaw: string | null
  localProfitRaw: string | null
  lastImageAt?: string
  lastProfitAt?: string
}): { applyImage: boolean; imageNext: Record<string, unknown> | null; applyProfit: boolean; profitNext: Record<string, unknown> | null } {
  const applyImage = isNewerCloudSyncTimestamp(input.remote.updatedAt, input.lastImageAt) && input.remote.imageSimplified != null
  const imageBase = sanitizeEbayImageSimplified(input.remote.imageSimplified) || {}
  const localImage = parsePlainObject(input.localImageRaw)
  const imageNext: Record<string, unknown> = { ...localImage, ...imageBase }
  for (const key of IMAGE_GATE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(localImage, key)) imageNext[key] = localImage[key]
  }
  const applyProfit = isNewerCloudSyncTimestamp(input.remote.updatedAt, input.lastProfitAt)
    && !!input.remote.profitAssumptions && typeof input.remote.profitAssumptions === 'object' && !Array.isArray(input.remote.profitAssumptions)
  const profitNext = applyProfit
    ? { ...parsePlainObject(input.localProfitRaw), ...(input.remote.profitAssumptions as Record<string, unknown>) }
    : null
  return { applyImage, imageNext, applyProfit, profitNext }
}

function maxListingUpdatedAtMs(rows: EbayListing[]): number {
  return rows.reduce((max, row) => {
    const ms = Date.parse(String(row?.updatedAt || ''))
    return Number.isFinite(ms) && ms > max ? ms : max
  }, 0)
}

export function shouldOverwriteLocalListingsWithCloud(localRows: EbayListing[], remoteRows: EbayListing[]): boolean {
  if (!localRows.length) return true
  if (!remoteRows.length) return false
  return maxListingUpdatedAtMs(localRows) <= maxListingUpdatedAtMs(remoteRows)
}

export function shouldSkipScheduledPublishOnCloud(input: {
  cloudReachable: boolean
  listingId: string
  remoteProducts: Array<{ listingId: string; publishRef?: { kind?: string; id?: string; at?: string } | null }>
  remoteDrafts: Array<{ listingId: string; returnedAt?: string | null }>
}): boolean {
  if (!input.cloudReachable) return true
  const product = input.remoteProducts.find(p => p.listingId === input.listingId)
  if (!product) return true
  if (product.publishRef?.kind === 'listing') return true
  const draft = input.remoteDrafts.find(d => d.listingId === input.listingId)
  if (draft?.returnedAt) return true
  return false
}
