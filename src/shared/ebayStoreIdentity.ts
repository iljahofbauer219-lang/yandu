// eBay 跨机云同步纯函数与稳定店铺身份计算。
// 注意：server 端受 rootDir 限制不能 import 本文件，镜像实现在 server/src/modules/ebay/cloudSync.ts；
// 两侧一致性由 src/shared/__tests__/ebayStoreIdentity.test.ts 双重守卫（运行时输出 + 编译期类型赋值）。

export const EBAY_VERSION_CONFLICT_MESSAGE = '该商品已在另一台设备被更新，本次未覆盖对方修改；请点击「载入最新」核对后重试。'

export interface EbayExternalStoreKeyInput {
  loginUsername?: string | null
  sellerId?: string | null
  marketplaceId?: string | null
}

export interface EbayPublishRef {
  kind: 'draft' | 'listing'
  id: string
  at: string
  url?: string
}

export interface EbayLocalProductExtrasData {
  platformCategoryId: string
  platformCategoryName: string
  coreTermZh: string
  coreTermEn: string
  publishRef: EbayPublishRef | null
  draftSavedAt: string | null
  titleZh: string | undefined
  titleZhAt: string | undefined
  draftQuantity: number | null | undefined
  draftQuantityAt: string | undefined
  ownerUserId: string
}

export type EbayLocalProductRowExtras = Partial<EbayLocalProductExtrasData>

const EXTRAS_KEYS = [
  'platformCategoryId', 'platformCategoryName', 'coreTermZh', 'coreTermEn', 'publishRef',
  'draftSavedAt', 'titleZh', 'titleZhAt', 'draftQuantity', 'draftQuantityAt', 'ownerUserId'
] as const

export function normalizeEbayMarketplaceId(value?: string | null): string {
  const normalized = String(value ?? '').trim().toUpperCase()
  return normalized || 'EBAY_US'
}

function isValidSellerId(value?: string | null): value is string {
  const text = String(value ?? '').trim()
  return Boolean(text) && text !== '待同步' && text.toLowerCase() !== 'pending'
}

export function computeEbayExternalStoreKey(input: EbayExternalStoreKeyInput): string | null {
  const login = String(input.loginUsername ?? '').trim().toLowerCase()
  const marketplaceId = normalizeEbayMarketplaceId(input.marketplaceId)
  if (login) return `login:${login}|${marketplaceId}`
  const sellerId = String(input.sellerId ?? '').trim().toLowerCase()
  if (isValidSellerId(input.sellerId) && sellerId) return `seller:${sellerId}|${marketplaceId}`
  return null
}

function compareTimeOrText(current: string, base: string): number {
  const currentMs = Date.parse(current)
  const baseMs = Date.parse(base)
  if (!Number.isNaN(currentMs) && !Number.isNaN(baseMs)) return currentMs - baseMs
  return current < base ? -1 : current > base ? 1 : 0
}

export function isEbayOptimisticConflict(currentUpdatedAt: string, baseUpdatedAt?: string | null): boolean {
  if (!baseUpdatedAt) return false
  return compareTimeOrText(currentUpdatedAt, baseUpdatedAt) > 0
}

/** 首次同步新者胜：无云端记录或本机更新时接受；相等或更旧留云端（相等不覆盖，保证幂等） */
export function shouldAcceptFirstSyncSnapshot(remoteUpdatedAt: string | null | undefined, incomingUpdatedAt: string): boolean {
  if (!remoteUpdatedAt) return true
  return compareTimeOrText(incomingUpdatedAt, remoteUpdatedAt) > 0
}

export function stripEbayMediaLocalPaths<T extends { localPath: string }>(media: readonly T[]): T[] {
  return media.map(item => ({ ...item, localPath: '' }))
}

function normalizePublishRef(value: unknown): EbayPublishRef | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const raw = value as Record<string, unknown>
  if (raw.kind !== 'draft' && raw.kind !== 'listing') return null
  const id = String(raw.id || '')
  const url = String(raw.url || '')
  if (!id && !url) return null
  return { kind: raw.kind, id, at: String(raw.at || ''), ...(url ? { url } : {}) }
}

export function normalizeEbayLocalProductExtras(input?: Partial<EbayLocalProductExtrasData> | null): EbayLocalProductExtrasData {
  const raw = (input || {}) as Record<string, unknown>
  return {
    platformCategoryId: String(raw.platformCategoryId ?? ''),
    platformCategoryName: String(raw.platformCategoryName ?? ''),
    coreTermZh: String(raw.coreTermZh ?? ''),
    coreTermEn: String(raw.coreTermEn ?? ''),
    publishRef: normalizePublishRef(raw.publishRef),
    draftSavedAt: raw.draftSavedAt ? String(raw.draftSavedAt) : null,
    titleZh: raw.titleZh ? String(raw.titleZh) : undefined,
    titleZhAt: raw.titleZhAt ? String(raw.titleZhAt) : undefined,
    draftQuantity: raw.draftQuantity === undefined || raw.draftQuantity === null ? (raw.draftQuantity === null ? null : undefined) : (Number.isFinite(Number(raw.draftQuantity)) ? Number(raw.draftQuantity) : null),
    draftQuantityAt: raw.draftQuantityAt ? String(raw.draftQuantityAt) : undefined,
    ownerUserId: String(raw.ownerUserId ?? '')
  }
}

export function pickEbayLocalProductExtras(source: object): EbayLocalProductRowExtras {
  const raw = source as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const key of EXTRAS_KEYS) {
    if (key in raw) out[key] = raw[key]
  }
  return out as EbayLocalProductRowExtras
}
