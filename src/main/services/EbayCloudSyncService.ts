// eBay 跨机云同步编排服务（主进程）：服务端为真源先写，本机 SQLite 仅作缓存；媒体跨机上传下载与 localPath 回填。
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type {
  EbayCategoryWorkspace, EbayCollectedProduct, EbayContentOptimizationRecord, EbayContentOptimizationRecordInput, EbayDirectoryProductScanCategory, EbayDirectoryProductSyncResult, EbayListing, EbayListingSyncState,
  EbayLocalProduct, EbayLocalProductMedia, EbayLocalProductSnapshotInput, EbayLocalProductUpdateInput, EbayOptimizationDraft,
  EbayOptimizationDraftInput, EbayProductDetails, EbayStore, EbayStoreCategory, EbayTitleAudit, EbayTitleDecision,
  EbayTitleDecisionInput, EbayTitleStageDraft, EbayTitleStageDraftInput
} from '../../shared/contracts'
import {
  EBAY_OFFLINE_WRITE_MESSAGE, EBAY_STORE_KEY_MISSING_MESSAGE, buildEbayCloudVersionKey, buildEbayListingSyncStatePatch,
  buildEbayProductVersionKey, formatEbayCloudImageDownloadError, formatEbayOfflineBanner, formatEbayOfflineCacheMessage,
  isPublicCrossMachineUrl, remapEbayDraftStoreId, remapEbayListingStoreId, remapEbayLocalProductStoreId, sanitizeEbayImageSimplified,
  shouldOverwriteLocalListingsWithCloud, shouldSkipScheduledPublishOnCloud
} from '../../shared/ebayCloudSyncState'
import { pickEbayLocalProductExtras, stripEbayMediaLocalPaths, type EbayLocalProductRowExtras } from '../../shared/ebayStoreIdentity'
import { mergeEbayLocalDetailsEdit } from '../../shared/ebayListingForm'
import { ebayImageRuleRows, mergeEbaySavedMedia } from '../../shared/ebayLocalMedia'
import { EBAY_IMAGE_LIMIT } from '../../shared/ebayUploadMediaPlan'
import { pruneSemanticFallbackMark } from '../../shared/semanticFallback'
import { chunkEbaySyncItems, type EbayUploadLedgerEntryInput, type EbayUploadLedgerRecord } from '../../shared/ebayLibrarySyncScope'
import { ebayImageFormat } from '../ebayLocalMediaFiles'
import { EbayCloudApiError, EbayCloudClient } from './EbayCloudClient'

export interface EbayCloudDbPort {
  getEbayStores(): EbayStore[]
  getEbayLocalProducts(storeId?: string): EbayLocalProduct[]
  saveEbayLocalProductSnapshot(input: EbayLocalProductSnapshotInput): EbayLocalProduct
  setEbayLocalProductCategory(id: string, categoryId: string, categoryName: string): EbayLocalProduct
  setEbayLocalProductPlatformCategory(id: string, categoryId: string, categoryName: string): EbayLocalProduct
  setEbayLocalProductCoreTerms(id: string, zh: string, en: string): EbayLocalProduct
  setEbayLocalProductMeta(id: string, meta: { titleZh?: string; titleZhAt?: string; draftQuantity?: number | null; draftQuantityAt?: string }): EbayLocalProduct
  setEbayLocalProductOwner?(localId: string, ownerUserId: string): void
  setEbayLocalProductPublishRef(id: string, ref: EbayLocalProduct['publishRef']): unknown
  setEbayLocalProductDraftSaved(id: string, at: string | null): unknown
  removeEbayLocalProduct(id: string): unknown
  removeEbayLocalProductFromStage(id: string): unknown
  getEbayListings(storeId?: string): EbayListing[]
  saveEbayListings(storeId: string, listings: EbayListing[]): unknown
  upsertEbayListing(storeId: string, listing: EbayListing): unknown
  upsertEbayListingsPartial?(storeId: string, listings: EbayListing[]): unknown
  removeEbayListingsBatchLocal?(storeId: string, listingIds: string[]): { deleted: number; requested: number }
  removeEbayListingLocal(storeId: string, listingId: string): boolean
  updateEbayListingCategory(storeId: string, listingId: string, categoryId: string): EbayListing
  getEbayCategoryWorkspace(storeId: string): EbayCategoryWorkspace
  saveEbayStoreCategories(storeId: string, categories: EbayStoreCategory[]): { categories: EbayStoreCategory[] }
  getEbayOptimizationDrafts(storeId?: string): EbayOptimizationDraft[]
  saveEbayOptimizationDraft(input: EbayOptimizationDraftInput): EbayOptimizationDraft
  getEbayTitleStageDrafts(storeId: string, listingId: string): EbayTitleStageDraft[]
  saveEbayTitleStageDraft(input: EbayTitleStageDraftInput): EbayTitleStageDraft
  getEbayTitleDecision(storeId: string, listingId: string): EbayTitleDecision | undefined | null
  saveEbayTitleDecision(input: EbayTitleDecisionInput, audit: EbayTitleAudit): EbayTitleDecision
  getEbayContentOptimizationRecord(storeId: string, listingId: string): EbayContentOptimizationRecord | undefined | null
  saveEbayContentOptimizationRecord(input: EbayContentOptimizationRecordInput): EbayContentOptimizationRecord
}

export interface EbayCloudSyncStatus {
  online: boolean
  lastSyncAt: string | null
  message: string
  offlineCacheMessage: string
  warnings: string[]
}

export interface EbayCloudSyncServiceOptions {
  db: EbayCloudDbPort
  client: EbayCloudClient
  mediaRootDir: string
  stateFilePath?: string
  completeSnapshot?: (input: { listing: EbayListing; details: EbayProductDetails; media: EbayLocalProductMedia[]; capturedAt: string }) => EbayLocalProductSnapshotInput
  removeLocalCacheRow?: (localProductId: string) => unknown
  stageRemoveLocalCacheRow?: (localProductId: string) => unknown
}

type ResolvedStore = { mode: 'cloud'; localStoreId: string; cloudStoreId: string } | { mode: 'local-only'; localStoreId: string; message: string }

interface CloudLocalProductDto {
  id: string
  storeId: string
  marketplaceId: string
  listingId: string
  categoryId?: string
  categoryName?: string
  title?: string
  updatedAt: string
  snapshot?: {
    sourceListing?: EbayListing
    details?: EbayProductDetails
    media?: EbayLocalProductMedia[]
    completeness?: number
    missingFields?: string[]
    capturedAt?: string
  }
  [key: string]: unknown
}

function safeSegment(value: string): string {
  return String(value || '').replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 100) || 'unknown'
}

function stripDraftTimestamps(input: Partial<EbayOptimizationDraft> & { baseUpdatedAt?: string }): EbayOptimizationDraftInput {
  const { id: _id, status: _s, createdAt: _c, updatedAt: _u, baseUpdatedAt: _b, accessToken: _at, ...rest } = input as Record<string, unknown>
  return rest as unknown as EbayOptimizationDraftInput
}

export class EbayCloudSyncService {
  private readonly db: EbayCloudDbPort
  private readonly client: EbayCloudClient
  private readonly mediaRootDir: string
  private readonly stateFilePath?: string
  private readonly completeSnapshot?: EbayCloudSyncServiceOptions['completeSnapshot']
  private readonly removeLocalCacheRow?: (id: string) => unknown
  private readonly stageRemoveLocalCacheRow?: (id: string) => unknown

  private session = { accessToken: '', orgId: '', scopeKey: '', isOwner: false, userId: '' }
  private readonly storeResolveCache = new Map<string, ResolvedStore>()
  private readonly versions = new Map<string, string>()
  private readonly cloudIdByLocalId = new Map<string, string>()
  private readonly localIdByCloudId = new Map<string, string>()
  private knownSynced = new Set<string>()
  private status: EbayCloudSyncStatus = { online: true, lastSyncAt: null, message: '', offlineCacheMessage: '', warnings: [] }

  constructor(options: EbayCloudSyncServiceOptions) {
    this.db = options.db
    this.client = options.client
    this.mediaRootDir = options.mediaRootDir
    this.stateFilePath = options.stateFilePath
    this.completeSnapshot = options.completeSnapshot
    this.removeLocalCacheRow = options.removeLocalCacheRow
    this.stageRemoveLocalCacheRow = options.stageRemoveLocalCacheRow
    this.knownSynced = this.loadKnownSyncedFromDisk()
  }

  setSession(patch: { accessToken?: string; orgId?: string; scopeKey?: string; isOwner?: boolean; userId?: string }): void {
    const nextOrg = patch.orgId !== undefined ? String(patch.orgId || '') : this.session.orgId
    const nextScope = patch.scopeKey !== undefined ? String(patch.scopeKey || '') : this.session.scopeKey
    const nextUserId = patch.userId !== undefined ? String(patch.userId || '') : this.session.userId
    const changedIdentity = nextOrg !== this.session.orgId || nextScope !== this.session.scopeKey || nextUserId !== this.session.userId
    this.session = {
      accessToken: patch.accessToken !== undefined ? String(patch.accessToken || '') : this.session.accessToken,
      orgId: nextOrg,
      scopeKey: nextScope,
      isOwner: patch.isOwner !== undefined ? Boolean(patch.isOwner) : this.session.isOwner,
      userId: nextUserId
    }
    if (patch.accessToken !== undefined) this.client.setAccessToken(this.session.accessToken || null)
    if (changedIdentity) {
      this.storeResolveCache.clear()
      this.versions.clear()
      this.cloudIdByLocalId.clear()
      this.localIdByCloudId.clear()
      this.knownSynced = this.loadKnownSyncedFromDisk()
      this.status = { online: true, lastSyncAt: null, message: '', offlineCacheMessage: '', warnings: [] }
    }
  }

  getAccessToken(): string {
    return this.session.accessToken
  }

  getStatus(): EbayCloudSyncStatus {
    return { ...this.status, warnings: [...this.status.warnings] }
  }

  private loadKnownSyncedFromDisk(): Set<string> {
    if (!this.stateFilePath) return new Set()
    try {
      if (!fs.existsSync(this.stateFilePath)) return new Set()
      const parsed = JSON.parse(fs.readFileSync(this.stateFilePath, 'utf8')) as { knownSynced?: string[] }
      return new Set(Array.isArray(parsed.knownSynced) ? parsed.knownSynced : [])
    } catch {
      return new Set()
    }
  }

  private persistKnownSynced(): void {
    if (!this.stateFilePath) return
    try {
      fs.mkdirSync(path.dirname(this.stateFilePath), { recursive: true })
      fs.writeFileSync(this.stateFilePath, JSON.stringify({ knownSynced: [...this.knownSynced] }), 'utf8')
    } catch { /* 持久化失败不阻断在线读取，内存集合仍防本次会话复活 */ }
  }

  private productKey(orgId: string, cloudStoreId: string, marketplaceId: string, listingId: string): string {
    return `${orgId}|${cloudStoreId}|${marketplaceId || 'EBAY_US'}|${listingId}`
  }

  private markOnline(warnings: string[] = []): void {
    this.status.online = true
    this.status.lastSyncAt = new Date().toISOString()
    this.status.message = ''
    this.status.offlineCacheMessage = ''
    this.status.warnings = [...warnings]
  }

  private markOffline(warnings: string[] = []): void {
    this.status.online = false
    this.status.message = formatEbayOfflineBanner(this.status.lastSyncAt)
    this.status.offlineCacheMessage = formatEbayOfflineCacheMessage(this.status.lastSyncAt)
    this.status.warnings = [...warnings]
  }

  private isNetworkError(error: unknown): boolean {
    return error instanceof EbayCloudApiError && error.kind === 'NETWORK'
  }

  private findLocalStore(localStoreId: string): EbayStore | undefined {
    return this.db.getEbayStores().find(s => s.id === localStoreId)
  }

  async resolveCloudStore(localStoreId: string): Promise<ResolvedStore> {
    const store = this.findLocalStore(localStoreId)
    if (!store) throw new Error('eBay 店铺不存在或已删除')
    const marketplaceId = (store.marketplaceId || 'EBAY_US').trim() || 'EBAY_US'
    const loginUsername = String(store.loginUsername || '').trim()
    const rawSellerId = String(store.sellerId || '').trim()
    const sellerId = rawSellerId && rawSellerId !== '待同步' && rawSellerId.toLowerCase() !== 'pending' ? rawSellerId : ''
    const cacheKey = `${this.session.orgId}|${localStoreId}|${loginUsername}|${sellerId}`
    if (!loginUsername && !sellerId) {
      const localOnly: ResolvedStore = { mode: 'local-only', localStoreId, message: EBAY_STORE_KEY_MISSING_MESSAGE }
      this.storeResolveCache.set(cacheKey, localOnly)
      return localOnly
    }
    const cloudStore = await this.client.request<{ id: string }>('POST', '/ebay/stores/cloud-resolve', {
      name: store.name,
      ...(loginUsername ? { loginUsername } : {}),
      ...(sellerId ? { sellerId } : {}),
      marketplaceId
    })
    const resolved: ResolvedStore = { mode: 'cloud', localStoreId, cloudStoreId: cloudStore.id }
    this.storeResolveCache.set(cacheKey, resolved)
    return resolved
  }

  private versionKeyFor(localProduct: EbayLocalProduct, cloudStoreId: string): string {
    return buildEbayProductVersionKey(this.session.orgId, cloudStoreId, localProduct.marketplaceId, localProduct.listingId)
  }

  private baseVersion(vk: string): string | undefined {
    return this.versions.get(vk)
  }

  private nextTimestamp(after?: string): string {
    const now = Date.now()
    const prev = after ? Date.parse(after) : 0
    return new Date(Number.isNaN(prev) ? now : Math.max(now, prev + 1)).toISOString()
  }

  private computeCompleteness(details: EbayProductDetails, media: EbayLocalProductMedia[], listing: EbayListing) {
    const checks = [
      { label: '图片', ok: media.some(m => m.downloadStatus === 'DOWNLOADED' && m.localPath), weight: 25 },
      { label: '标题', ok: Boolean(details.title || listing.title), weight: 25 },
      { label: '描述', ok: Boolean(details.descriptionText || details.descriptionHtml), weight: 30 },
      { label: '价格', ok: Boolean(details.price || listing.price), weight: 20 }
    ]
    return {
      completeness: checks.reduce((sum, c) => sum + (c.ok ? c.weight : 0), 0),
      missingFields: checks.filter(c => !c.ok).map(c => c.label)
    }
  }

  private async ensureMediaUploaded(media: EbayLocalProductMedia[]): Promise<EbayLocalProductMedia[]> {
    const out: EbayLocalProductMedia[] = []
    for (const item of media) {
      if (item.storageKey || item.mediaType === 'VIDEO') {
        out.push({ ...item })
        continue
      }
      if (item.localPath && fs.existsSync(item.localPath)) {
        const data = fs.readFileSync(item.localPath)
        if (data.length) {
          const res = await this.client.uploadMedia({
            fileName: path.basename(item.localPath) || 'image.jpg',
            contentType: item.mimeType || 'image/jpeg',
            data,
            prefix: 'ebay'
          })
          out.push({ ...item, storageKey: res.key })
          continue
        }
      }
      out.push({ ...item })
    }
    return out
  }

  private mediaExtension(mimeType?: string): string {
    const mime = String(mimeType || '').toLowerCase()
    if (mime.includes('png')) return '.png'
    if (mime.includes('webp')) return '.webp'
    if (mime.includes('gif')) return '.gif'
    if (mime.includes('mp4')) return '.mp4'
    return '.jpg'
  }

  private async syncCloudMedia(
    localStoreId: string,
    listingId: string,
    cloudMedia: EbayLocalProductMedia[],
    warnings: string[],
    preferredLocalMedia?: EbayLocalProductMedia[]
  ): Promise<EbayLocalProductMedia[]> {
    const cachedRow = this.db.getEbayLocalProducts(localStoreId).find(r => r.listingId === listingId)
    const localPool = [...(preferredLocalMedia || []), ...(cachedRow?.snapshot.media || [])]
    const result: EbayLocalProductMedia[] = []

    for (let i = 0; i < cloudMedia.length; i++) {
      const item = cloudMedia[i]
      const reusable = localPool.find(local => {
        if (!local.localPath || local.downloadStatus !== 'DOWNLOADED' || !fs.existsSync(local.localPath)) return false
        if (item.storageKey) return local.storageKey === item.storageKey
        return local.id === item.id
      })
      if (reusable) {
        result.push({ ...item, localPath: reusable.localPath, fileSize: reusable.fileSize || item.fileSize, downloadStatus: 'DOWNLOADED' })
        continue
      }

      let downloaded: Buffer | null = null
      if (item.storageKey) {
        try {
          const url = await this.client.signMediaDownload(item.storageKey)
          downloaded = await this.client.fetchBinary(url)
        } catch {
          downloaded = null
        }
      }
      if (!downloaded && isPublicCrossMachineUrl(item.remoteUrl)) {
        try {
          downloaded = await this.client.fetchBinary(item.remoteUrl)
        } catch {
          downloaded = null
        }
      }
      if (downloaded && downloaded.length) {
        const dir = path.join(this.mediaRootDir, safeSegment(localStoreId), safeSegment(listingId), 'cloud')
        fs.mkdirSync(dir, { recursive: true })
        const hash = createHash('sha256').update(item.storageKey || `${item.id}-${i}`).digest('hex').slice(0, 24)
        const filePath = path.join(dir, `${hash}${this.mediaExtension(item.mimeType)}`)
        fs.writeFileSync(filePath, downloaded)
        result.push({
          ...item,
          localPath: filePath,
          fileSize: downloaded.length,
          sha256: item.sha256 || createHash('sha256').update(downloaded).digest('hex'),
          downloadStatus: 'DOWNLOADED'
        })
        continue
      }
      warnings.push(formatEbayCloudImageDownloadError(i + 1))
      result.push({ ...item, localPath: '', downloadStatus: 'FAILED' })
    }
    return result
  }

  private applyExtrasToLocalCache(localId: string, row: Record<string, unknown>): void {
    try {
      if (row.platformCategoryId !== undefined || row.platformCategoryName !== undefined) {
        this.db.setEbayLocalProductPlatformCategory(localId, String(row.platformCategoryId || ''), String(row.platformCategoryName || ''))
      }
    } catch { /* 单项缓存字段失败不影响整体 */ }
    try {
      if (row.coreTermZh !== undefined || row.coreTermEn !== undefined) {
        this.db.setEbayLocalProductCoreTerms(localId, String(row.coreTermZh || ''), String(row.coreTermEn || ''))
      }
    } catch { /* ignore */ }
    try {
      if ('publishRef' in row) this.db.setEbayLocalProductPublishRef(localId, (row.publishRef as EbayLocalProduct['publishRef']) || null)
      if ('draftSavedAt' in row) this.db.setEbayLocalProductDraftSaved(localId, row.draftSavedAt ? String(row.draftSavedAt) : null)
    } catch { /* ignore */ }
    try {
      this.db.setEbayLocalProductMeta(localId, {
        ...(row.titleZh !== undefined ? { titleZh: String(row.titleZh || '') } : {}),
        ...(row.titleZhAt !== undefined ? { titleZhAt: String(row.titleZhAt || '') } : {}),
        ...(row.draftQuantity !== undefined ? { draftQuantity: row.draftQuantity === null ? null : Number(row.draftQuantity) } : {}),
        ...(row.draftQuantityAt !== undefined ? { draftQuantityAt: String(row.draftQuantityAt || '') } : {})
      })
    } catch { /* ignore */ }
    try {
      if (typeof row.ownerUserId === 'string' && row.ownerUserId) this.db.setEbayLocalProductOwner?.(localId, row.ownerUserId)
    } catch { /* ignore */ }
  }

  private isVisibleToSession(row: { ownerUserId?: string | null }): boolean {
    return !this.session.userId || !row.ownerUserId || row.ownerUserId === this.session.userId
  }

  private async writeCloudProductToLocalCache(
    localStoreId: string,
    cloudRow: CloudLocalProductDto,
    cloudStoreId: string,
    warnings: string[],
    preferredLocalMedia?: EbayLocalProductMedia[]
  ): Promise<EbayLocalProduct> {
    const snap = cloudRow.snapshot || {}
    const rawListing: EbayListing = {
      ...(snap.sourceListing || ({} as EbayListing)),
      ...(cloudRow.title !== undefined ? { title: cloudRow.title } : {}),
      ...(cloudRow.categoryId !== undefined ? { categoryId: cloudRow.categoryId } : {}),
      ...(cloudRow.categoryName !== undefined ? { categoryName: cloudRow.categoryName } : {}),
      marketplaceId: cloudRow.marketplaceId || snap.sourceListing?.marketplaceId || 'EBAY_US',
      listingId: cloudRow.listingId,
      storeId: localStoreId
    } as EbayListing
    const listing = remapEbayListingStoreId(rawListing, localStoreId)
    const details: EbayProductDetails = { ...(snap.details || ({ url: listing.viewUrl || '', itemSpecifics: [], imageUrls: [] } as unknown as EbayProductDetails)) }
    const media = await this.syncCloudMedia(localStoreId, cloudRow.listingId, snap.media || [], warnings, preferredLocalMedia)
    const baseInput = { listing, details, media, capturedAt: cloudRow.updatedAt }
    const snapshotInput: EbayLocalProductSnapshotInput = this.completeSnapshot
      ? this.completeSnapshot(baseInput)
      : { ...baseInput, ...this.computeCompleteness(details, media, listing), contentHash: createHash('sha256').update(JSON.stringify({ listing, details, media: stripEbayMediaLocalPaths(media) })).digest('hex') }
    const savedLocal = this.db.saveEbayLocalProductSnapshot(snapshotInput)
    this.applyExtrasToLocalCache(savedLocal.id, cloudRow)

    const vk = buildEbayProductVersionKey(this.session.orgId, cloudStoreId, cloudRow.marketplaceId, cloudRow.listingId)
    this.versions.set(vk, cloudRow.updatedAt)
    this.cloudIdByLocalId.set(savedLocal.id, cloudRow.id)
    this.localIdByCloudId.set(cloudRow.id, savedLocal.id)
    this.knownSynced.add(this.productKey(this.session.orgId, cloudStoreId, cloudRow.marketplaceId, cloudRow.listingId))

    const freshLocal = this.db.getEbayLocalProducts(localStoreId).find(r => r.id === savedLocal.id) || savedLocal
    return remapEbayLocalProductStoreId({ ...freshLocal, updatedAt: cloudRow.updatedAt }, localStoreId, savedLocal.id)
  }

  private async pushLocalRowToCloud(
    localRow: EbayLocalProduct,
    cloudStoreId: string,
    opts: { firstSync?: boolean; baseUpdatedAt?: string; capturedAt?: string; preserveStageRemoved?: boolean; extras?: EbayLocalProductRowExtras } = {}
  ): Promise<{ outcome: string; product: CloudLocalProductDto }> {
    const uploaded = await this.ensureMediaUploaded(localRow.snapshot.media)
    const cloudMedia = stripEbayMediaLocalPaths(uploaded)
    const capturedAt = opts.capturedAt || this.nextTimestamp(opts.baseUpdatedAt || this.baseVersion(this.versionKeyFor(localRow, cloudStoreId)))
    const listing = remapEbayListingStoreId(localRow.snapshot.sourceListing, cloudStoreId)
    const details = localRow.snapshot.details
    const contentHash = createHash('sha256').update(JSON.stringify({
      listing, details, media: cloudMedia.map(m => ({ id: m.id, remoteUrl: m.remoteUrl, storageKey: m.storageKey, sha256: m.sha256 })),
      extras: opts.extras || {}
    })).digest('hex')
    const res = await this.client.request<{ outcome: string; product: CloudLocalProductDto }>('POST', '/ebay/local-products/sync-snapshots', {
      listing,
      details,
      media: cloudMedia,
      completeness: localRow.snapshot.completeness ?? this.computeCompleteness(details, localRow.snapshot.media, listing).completeness,
      missingFields: localRow.snapshot.missingFields || this.computeCompleteness(details, localRow.snapshot.media, listing).missingFields,
      contentHash,
      capturedAt,
      ...(opts.extras ? { extras: opts.extras } : {}),
      ...(opts.firstSync ? { firstSync: true } : {}),
      ...(opts.baseUpdatedAt ? { baseUpdatedAt: opts.baseUpdatedAt } : {}),
      ...(opts.preserveStageRemoved !== undefined ? { preserveStageRemoved: opts.preserveStageRemoved } : {})
    })
    if (res.outcome !== 'stage-removed' && res.product?.updatedAt) this.versions.set(this.versionKeyFor(localRow, cloudStoreId), res.product.updatedAt)
    return res
  }

  private async resolveCloudProductRef(localRow: EbayLocalProduct, cloudStoreId: string): Promise<{ cloudId: string; updatedAt: string }> {
    const cachedCloudId = this.cloudIdByLocalId.get(localRow.id)
    if (cachedCloudId) {
      const updatedAt = this.baseVersion(this.versionKeyFor(localRow, cloudStoreId)) || localRow.updatedAt
      return { cloudId: cachedCloudId, updatedAt }
    }
    const remote = await this.client.request<CloudLocalProductDto[]>('GET', '/ebay/local-products', undefined, { storeId: cloudStoreId })
    const found = remote.find(r => r.listingId === localRow.listingId && (r.marketplaceId || 'EBAY_US') === (localRow.marketplaceId || 'EBAY_US'))
    if (!found) throw new Error('云端尚未收录该本地产品，请刷新列表后重试')
    this.versions.set(this.versionKeyFor(localRow, cloudStoreId), found.updatedAt)
    this.cloudIdByLocalId.set(localRow.id, found.id)
    return { cloudId: found.id, updatedAt: found.updatedAt }
  }

  async listLocalProducts(localStoreId?: string): Promise<EbayLocalProduct[]> {
    const warnings: string[] = []
    if (!localStoreId || localStoreId === 'all') {
      const stores = this.db.getEbayStores()
      const all: EbayLocalProduct[] = []
      const seen = new Set<string>()
      for (const s of stores) {
        try {
          for (const row of await this.listLocalProducts(s.id)) {
            const key = `${row.marketplaceId || 'EBAY_US'}:${row.listingId}`
            if (!seen.has(key)) { seen.add(key); all.push(row) }
          }
        } catch (error) {
          if (this.isNetworkError(error)) {
            for (const row of this.db.getEbayLocalProducts(s.id)) {
              if (!this.isVisibleToSession(row)) continue
              const key = `${row.marketplaceId || 'EBAY_US'}:${row.listingId}`
              if (!seen.has(key)) { seen.add(key); all.push(row) }
            }
          } else throw error
        }
      }
      return all
    }

    const store = this.findLocalStore(localStoreId)
    if (!store) return []

    try {
      const resolved = await this.resolveCloudStore(localStoreId)
      if (resolved.mode === 'local-only') {
        this.markOnline([resolved.message])
        return this.db.getEbayLocalProducts(localStoreId).filter(row => this.isVisibleToSession(row))
      }
      const initialLocalRows = this.db.getEbayLocalProducts(localStoreId)
      for (const localRow of initialLocalRows) {
        if (this.session.userId && localRow.ownerUserId && localRow.ownerUserId !== this.session.userId) continue
        const needsOwnerClaim = Boolean(this.session.userId && !localRow.ownerUserId)
        const pkey = this.productKey(this.session.orgId, resolved.cloudStoreId, localRow.marketplaceId, localRow.listingId)
        if (this.knownSynced.has(pkey) && !needsOwnerClaim) continue
        const pushed = await this.pushLocalRowToCloud(localRow, resolved.cloudStoreId, {
          firstSync: true,
          preserveStageRemoved: true,
          capturedAt: localRow.updatedAt || new Date().toISOString(),
          extras: { ...pickEbayLocalProductExtras(localRow), ...(needsOwnerClaim ? { ownerUserId: this.session.userId } : {}) }
        })
        if (pushed.outcome === 'stage-removed') {
          try {
            if (this.stageRemoveLocalCacheRow) this.stageRemoveLocalCacheRow(localRow.id)
            else this.db.removeEbayLocalProductFromStage(localRow.id)
          } catch { /* 已移出则忽略 */ }
          continue
        }
        if (needsOwnerClaim) {
          try { this.db.setEbayLocalProductOwner?.(localRow.id, this.session.userId) } catch { /* ignore */ }
        }
        this.knownSynced.add(pkey)
      }

      const remote = await this.client.request<CloudLocalProductDto[]>('GET', '/ebay/local-products', undefined, { storeId: resolved.cloudStoreId })
      const remoteListingIds = new Set(remote.map(r => r.listingId))
      for (const r of remote) this.knownSynced.add(this.productKey(this.session.orgId, resolved.cloudStoreId, r.marketplaceId, r.listingId))
      this.persistKnownSynced()

      // 已同步过但云端列表已不存在的本地行：他机已移出或删除，本机同步移出，绝不 firstSync 复活
      const latestLocalRows = this.db.getEbayLocalProducts(localStoreId)
      for (const localRow of latestLocalRows) {
        const pkey = this.productKey(this.session.orgId, resolved.cloudStoreId, localRow.marketplaceId, localRow.listingId)
        if (this.knownSynced.has(pkey) && !remoteListingIds.has(localRow.listingId)) {
          try {
            if (this.stageRemoveLocalCacheRow) this.stageRemoveLocalCacheRow(localRow.id)
            else this.db.removeEbayLocalProductFromStage(localRow.id)
          } catch { /* 已移出则忽略 */ }
        }
      }

      const result: EbayLocalProduct[] = []
      for (const cloudRow of remote) {
        const written = await this.writeCloudProductToLocalCache(localStoreId, cloudRow, resolved.cloudStoreId, warnings)
        if (this.isVisibleToSession(written)) result.push(written)
      }
      this.markOnline(warnings)
      return result
    } catch (error) {
      if (this.isNetworkError(error)) {
        this.markOffline(warnings)
        return this.db.getEbayLocalProducts(localStoreId).filter(row => this.isVisibleToSession(row))
      }
      throw error
    }
  }

  private buildEditedSnapshot(product: EbayLocalProduct, changes: EbayLocalProductUpdateInput, capturedAt: string, targetStoreId: string) {
    const media = mergeEbaySavedMedia(product.snapshot.media, changes.media)
    const title = changes.title.trim()
    const errors: string[] = []
    if (!title) errors.push('物品标题不能为空')
    if (title.length > 80) errors.push('物品标题不能超过 80 个字符')
    if (!changes.descriptionText.trim() && !changes.descriptionHtml.trim()) errors.push('商品描述不能为空')
    if (!Number.isFinite(Number(changes.price)) || Number(changes.price) <= 0) errors.push('价格必须是大于 0 的数字')
    if (!/^[A-Z]{3}$/.test(changes.currency.trim())) errors.push('币种必须使用 3 位大写代码')
    const downloadedImages = ebayImageRuleRows(media.filter(item => item.downloadStatus === 'DOWNLOADED' && item.localPath))
    if (!downloadedImages.length) errors.push('至少需要 1 张已保存到本地的商品图片')
    if (changes.media.length > EBAY_IMAGE_LIMIT) errors.push(`商品图片与视频不能超过 ${EBAY_IMAGE_LIMIT} 项`)
    if (downloadedImages.some(item => item.width > 0 && item.height > 0 && Math.max(item.width, item.height) < 500)) errors.push('存在最长边不足 500px 的商品图片')
    if (downloadedImages.some(item => (item.fileSize || 0) > 12 * 1024 * 1024)) errors.push('存在单张超过 12MB 的商品图片')
    if (downloadedImages.some(item => !ebayImageFormat(item.mimeType))) errors.push('存在 eBay 不支持的商品图片格式')
    if (errors.length) throw new Error(`本地刊登资料未通过校验：${errors.join('；')}`)

    const listing = remapEbayListingStoreId({
      ...product.snapshot.sourceListing,
      title,
      price: changes.price.trim(),
      currency: changes.currency.trim(),
      updatedAt: capturedAt
    }, targetStoreId)
    const details = mergeEbayLocalDetailsEdit(product.snapshot.details, { ...changes, title, price: listing.price, currency: listing.currency })
    details.semanticFallback = pruneSemanticFallbackMark(product.snapshot.details.semanticFallback, details, product.snapshot.details)
    return { listing, details, media }
  }

  async updateLocalProduct(localProductId: string, changes: EbayLocalProductUpdateInput): Promise<EbayLocalProduct> {
    const product = this.db.getEbayLocalProducts().find(item => item.id === localProductId)
    if (!product) throw new Error('本地产品不存在或已删除')
    const resolved = await this.resolveCloudStore(product.storeId)
    if (resolved.mode === 'local-only') {
      const { listing, details, media } = this.buildEditedSnapshot(product, changes, new Date().toISOString(), product.storeId)
      const input: EbayLocalProductSnapshotInput = this.completeSnapshot
        ? this.completeSnapshot({ listing, details, media, capturedAt: new Date().toISOString() })
        : { listing, details, media, capturedAt: new Date().toISOString(), ...this.computeCompleteness(details, media, listing), contentHash: createHash('sha256').update(JSON.stringify({ listing, details })).digest('hex') }
      return this.db.saveEbayLocalProductSnapshot(input)
    }

    // 先本地预校验（不触碰 DB），再推服务端，成功后落本机缓存
    const localPre = this.buildEditedSnapshot(product, changes, new Date().toISOString(), resolved.cloudStoreId)
    const uploadedMedia = await this.ensureMediaUploaded(localPre.media)
    const cloudMedia = stripEbayMediaLocalPaths(uploadedMedia)
    const vk = this.versionKeyFor(product, resolved.cloudStoreId)
    const baseUpdatedAt = changes.baseUpdatedAt || this.baseVersion(vk)
    const capturedAt = this.nextTimestamp(baseUpdatedAt)
    const cloudListing = { ...localPre.listing, updatedAt: capturedAt }
    const contentHash = createHash('sha256').update(JSON.stringify({
      listing: cloudListing, details: localPre.details,
      media: cloudMedia.map(m => ({ id: m.id, remoteUrl: m.remoteUrl, storageKey: m.storageKey, sha256: m.sha256 }))
    })).digest('hex')
    const comp = this.computeCompleteness(localPre.details, uploadedMedia, cloudListing)
    const res = await this.client.request<{ outcome: string; product: CloudLocalProductDto }>('POST', '/ebay/local-products/sync-snapshots', {
      listing: cloudListing,
      details: localPre.details,
      media: cloudMedia,
      completeness: comp.completeness,
      missingFields: comp.missingFields,
      contentHash,
      capturedAt,
      extras: pickEbayLocalProductExtras(product) as Record<string, unknown>,
      ...(baseUpdatedAt ? { baseUpdatedAt } : {})
    })
    this.markOnline([])
    const warnings: string[] = []
    const cached = await this.writeCloudProductToLocalCache(product.storeId, res.product, resolved.cloudStoreId, warnings, uploadedMedia)
    return { ...cached, updatedAt: res.product.updatedAt }
  }

  private async patchSyncMeta(
    localProductId: string,
    meta: Record<string, unknown>,
    applyLocal: (localId: string) => EbayLocalProduct
  ): Promise<EbayLocalProduct> {
    const product = this.db.getEbayLocalProducts().find(item => item.id === localProductId)
    if (!product) throw new Error('本地产品不存在或已移出')
    const resolved = await this.resolveCloudStore(product.storeId)
    if (resolved.mode === 'local-only') {
      const local = applyLocal(product.id)
      return local
    }
    const ref = await this.resolveCloudProductRef(product, resolved.cloudStoreId)
    const res = await this.client.request<{ product: CloudLocalProductDto }>('PATCH', `/ebay/local-products/${ref.cloudId}/sync-meta`, {
      ...meta,
      ...(ref.updatedAt ? { baseUpdatedAt: ref.updatedAt } : {})
    })
    const cloudUpdatedAt = res.product?.updatedAt || ref.updatedAt
    this.versions.set(this.versionKeyFor(product, resolved.cloudStoreId), cloudUpdatedAt)
    this.markOnline([])
    const local = applyLocal(product.id)
    return { ...local, updatedAt: cloudUpdatedAt }
  }

  async setLocalCategory(localProductId: string, categoryId: string, categoryName: string): Promise<EbayLocalProduct> {
    return this.patchSyncMeta(localProductId, { categoryId, categoryName }, id => this.db.setEbayLocalProductCategory(id, categoryId, categoryName))
  }

  async setLocalPlatformCategory(localProductId: string, categoryId: string, categoryName: string): Promise<EbayLocalProduct> {
    return this.patchSyncMeta(localProductId, { platformCategoryId: categoryId, platformCategoryName: categoryName }, id => this.db.setEbayLocalProductPlatformCategory(id, categoryId, categoryName))
  }

  async setLocalCoreTerms(localProductId: string, coreTermZh: string, coreTermEn: string): Promise<EbayLocalProduct> {
    return this.patchSyncMeta(localProductId, { coreTermZh, coreTermEn }, id => this.db.setEbayLocalProductCoreTerms(id, coreTermZh, coreTermEn))
  }

  async setLocalMeta(localProductId: string, meta: { titleZh?: string; titleZhAt?: string; draftQuantity?: number | null; draftQuantityAt?: string }): Promise<EbayLocalProduct> {
    return this.patchSyncMeta(localProductId, meta as Record<string, unknown>, id => this.db.setEbayLocalProductMeta(id, meta))
  }

  async setLocalPublishRef(localProductId: string, publishRef: EbayLocalProduct['publishRef'], draftSavedAt?: string | null): Promise<EbayLocalProduct> {
    return this.patchSyncMeta(
      localProductId,
      { publishRef: publishRef || null, ...(draftSavedAt !== undefined ? { draftSavedAt } : {}) },
      id => {
        this.db.setEbayLocalProductPublishRef(id, publishRef || null)
        if (draftSavedAt !== undefined) this.db.setEbayLocalProductDraftSaved(id, draftSavedAt)
        return this.db.getEbayLocalProducts().find(r => r.id === id)!
      }
    )
  }

  async stageRemoveLocalProduct(localProductId: string): Promise<boolean> {
    await this.patchSyncMeta(localProductId, { stageRemovedAt: new Date().toISOString() }, id => {
      if (this.stageRemoveLocalCacheRow) this.stageRemoveLocalCacheRow(id)
      else this.db.removeEbayLocalProductFromStage(id)
      return this.db.getEbayLocalProducts().find(r => r.id === id) || ({ id } as EbayLocalProduct)
    })
    return true
  }

  async removeLocalProduct(localProductId: string): Promise<boolean> {
    const product = this.db.getEbayLocalProducts().find(item => item.id === localProductId)
    if (!product) throw new Error('本地产品不存在或已删除')
    const resolved = await this.resolveCloudStore(product.storeId)
    if (resolved.mode === 'cloud') {
      try {
        const ref = await this.resolveCloudProductRef(product, resolved.cloudStoreId)
        await this.client.request('DELETE', `/ebay/local-products/${ref.cloudId}`, undefined, ref.updatedAt ? { baseUpdatedAt: ref.updatedAt } : undefined)
      } catch (error) {
        const alreadyGone = (error instanceof EbayCloudApiError && error.status === 404)
          || (error instanceof Error && error.message === '云端尚未收录该本地产品，请刷新列表后重试')
        if (!alreadyGone) throw error
      }
      this.knownSynced.delete(this.productKey(this.session.orgId, resolved.cloudStoreId, product.marketplaceId, product.listingId))
      this.persistKnownSynced()
    }
    if (this.removeLocalCacheRow) this.removeLocalCacheRow(product.id)
    else this.db.removeEbayLocalProduct(product.id)
    const dir = path.join(this.mediaRootDir, safeSegment(product.storeId), safeSegment(product.listingId))
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true })
    this.cloudIdByLocalId.delete(product.id)
    this.markOnline([])
    return true
  }

  async retryCloudMedia(localProductId: string): Promise<EbayLocalProduct> {
    const product = this.db.getEbayLocalProducts().find(item => item.id === localProductId)
    if (!product) throw new Error('本地产品不存在或已删除')
    const list = await this.listLocalProducts(product.storeId)
    const found = list.find(item => item.listingId === product.listingId)
    if (!found) throw new Error('云端未找到该商品，无法重试下载')
    return found
  }

  async syncLocalProductToCloud(localProductId: string, opts?: { preserveStageRemoved?: boolean }): Promise<EbayLocalProduct> {
    const localRow = this.db.getEbayLocalProducts().find(item => item.id === localProductId)
    if (!localRow) throw new Error('本地产品不存在或已移出')
    if (this.session.userId) {
      if (localRow.ownerUserId && localRow.ownerUserId !== this.session.userId) throw new Error('该产品属于其他成员账号，请切换回所属账号操作')
      if (!localRow.ownerUserId) {
        try { this.db.setEbayLocalProductOwner?.(localRow.id, this.session.userId) } catch { /* ignore */ }
        localRow.ownerUserId = this.session.userId
      }
    }
    const resolved = await this.resolveCloudStore(localRow.storeId)
    if (resolved.mode === 'local-only') {
      this.markOnline([resolved.message])
      return localRow
    }
    const pkey = this.productKey(this.session.orgId, resolved.cloudStoreId, localRow.marketplaceId, localRow.listingId)
    const firstSync = !this.knownSynced.has(pkey)
    const pushed = await this.pushLocalRowToCloud(localRow, resolved.cloudStoreId, {
      ...(firstSync ? { firstSync: true } : { baseUpdatedAt: this.baseVersion(this.versionKeyFor(localRow, resolved.cloudStoreId)) }),
      ...(opts?.preserveStageRemoved !== undefined ? { preserveStageRemoved: opts.preserveStageRemoved } : {}),
      extras: { ...pickEbayLocalProductExtras(localRow), ...(localRow.ownerUserId ? { ownerUserId: localRow.ownerUserId } : {}) }
    })
    if (pushed.outcome === 'stage-removed') {
      try {
        if (this.stageRemoveLocalCacheRow) this.stageRemoveLocalCacheRow(localRow.id)
        else this.db.removeEbayLocalProductFromStage(localRow.id)
      } catch { /* 已移出则忽略 */ }
      return localRow
    }
    const cloudRow = pushed.product
    this.knownSynced.add(pkey)
    this.persistKnownSynced()
    const cached = await this.writeCloudProductToLocalCache(localRow.storeId, cloudRow, resolved.cloudStoreId, [])
    this.markOnline([])
    return cached
  }

  // ---------------- listings & categories ----------------

  async listListings(localStoreId?: string): Promise<EbayListing[]> {
    if (!localStoreId || localStoreId === 'all') {
      const out: EbayListing[] = []
      const seen = new Set<string>()
      for (const s of this.db.getEbayStores()) {
        for (const row of await this.listListings(s.id)) {
          const key = `${row.marketplaceId || 'EBAY_US'}:${row.listingId}`
          if (!seen.has(key)) { seen.add(key); out.push(row) }
        }
      }
      return out
    }
    try {
      const resolved = await this.resolveCloudStore(localStoreId)
      if (resolved.mode === 'local-only') {
        this.markOnline([resolved.message])
        return this.db.getEbayListings(localStoreId)
      }
      const remote = await this.client.request<EbayListing[]>('GET', '/ebay/listings', undefined, { storeId: resolved.cloudStoreId })
      const localBefore = this.db.getEbayListings(localStoreId)
      if (shouldOverwriteLocalListingsWithCloud(localBefore, remote)) {
        const remapped = remote.map(l => remapEbayListingStoreId(l, localStoreId))
        this.db.saveEbayListings(localStoreId, remapped)
      }
      this.markOnline([])
      return this.db.getEbayListings(localStoreId)
    } catch (error) {
      if (this.isNetworkError(error)) {
        this.markOffline([])
        return this.db.getEbayListings(localStoreId)
      }
      throw error
    }
  }

  async saveListingsFromEbay(localStoreId: string, listings: EbayListing[]): Promise<EbayListing[]> {
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode === 'cloud') {
      const cloudListings = listings.map(l => remapEbayListingStoreId(l, resolved.cloudStoreId))
      await this.client.request('POST', `/ebay/stores/${resolved.cloudStoreId}/listings/sync`, { listings: cloudListings })
      this.markOnline([])
    } else {
      this.markOnline([resolved.message])
    }
    this.db.saveEbayListings(localStoreId, listings)
    return this.db.getEbayListings(localStoreId)
  }

  async saveDirectorySyncToCloud(
    localStoreId: string,
    input: { marketplaceId: string; products: EbayCollectedProduct[]; scans: EbayDirectoryProductScanCategory[]; errors: string[]; scopeListingIds?: string[] }
  ): Promise<{ result: Omit<EbayDirectoryProductSyncResult, 'publicStoreUrl' | 'failedCategoryIds'> | null; cloudWritten: boolean }> {
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode !== 'cloud') {
      this.markOnline([resolved.message])
      return { result: null, cloudWritten: false }
    }
    const result = await this.client.request<Omit<EbayDirectoryProductSyncResult, 'publicStoreUrl' | 'failedCategoryIds'>>(
      'POST',
      `/ebay/stores/${resolved.cloudStoreId}/directory-sync`,
      {
        marketplaceId: (input.marketplaceId || 'EBAY_US').trim() || 'EBAY_US',
        products: input.products,
        scans: input.scans,
        errors: input.errors,
        scopeListingIds: input.scopeListingIds
      },
      undefined,
      { timeoutMs: 120000 }
    )
    this.markOnline([])
    return { result, cloudWritten: true }
  }

  async listUploadLedger(localStoreId: string): Promise<EbayUploadLedgerRecord[]> {
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode !== 'cloud') return []
    const rows = await this.client.request<EbayUploadLedgerRecord[]>('GET', `/ebay/stores/${resolved.cloudStoreId}/upload-ledger`)
    return Array.isArray(rows) ? rows : []
  }

  async recordUploadLedger(localStoreId: string, entries: EbayUploadLedgerEntryInput[]): Promise<{ recorded: number }> {
    const clean = (entries || []).filter(e => String(e?.itemId || '').trim())
    if (!clean.length) return { recorded: 0 }
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode !== 'cloud') return { recorded: 0 }
    let recorded = 0
    for (const chunk of chunkEbaySyncItems(clean, 300)) {
      const res = await this.client.request<{ recorded?: number }>('POST', `/ebay/stores/${resolved.cloudStoreId}/upload-ledger`, { entries: chunk })
      recorded += Number(res?.recorded ?? chunk.length)
    }
    this.markOnline([])
    return { recorded }
  }

  async listListingsDirectFromCloud(localStoreId: string): Promise<EbayListing[]> {
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode !== 'cloud') throw new Error('清理线上产品缓存需连接云端读取真源，当前店铺未连接云端，已停止操作')
    return this.client.request<EbayListing[]>('GET', '/ebay/listings', undefined, { storeId: resolved.cloudStoreId })
  }

  async syncListingsScopedFromEbay(localStoreId: string, listings: EbayListing[]): Promise<{ scopedCount: number; fetchedTotal: number; skippedNonApp: number; ledgerCount: number }> {
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode !== 'cloud') throw new Error('同步线上产品需连接云端写入服务端真源，当前未连接，已停止同步')
    const ledger = await this.listUploadLedger(localStoreId)
    const scoped = (listings || []).filter(l => Boolean(l && String(l.listingId || '').trim()))
    for (const chunk of chunkEbaySyncItems(scoped, 300)) {
      const cloudRows = chunk.map(l => remapEbayListingStoreId(l, resolved.cloudStoreId))
      await this.client.request('POST', `/ebay/stores/${resolved.cloudStoreId}/listings/scoped-sync`, { listings: cloudRows })
    }
    const localRows = scoped.map(l => remapEbayListingStoreId(l, localStoreId))
    if (localRows.length) {
      if (this.db.upsertEbayListingsPartial) this.db.upsertEbayListingsPartial(localStoreId, localRows)
      else localRows.forEach(l => this.db.upsertEbayListing(localStoreId, l))
    }
    this.markOnline([])
    return { scopedCount: scoped.length, fetchedTotal: listings.length, skippedNonApp: 0, ledgerCount: ledger.length }
  }

  async upsertListingScopedToCloud(localStoreId: string, listing: EbayListing): Promise<EbayListing> {
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode === 'cloud') {
      await this.client.request('POST', `/ebay/stores/${resolved.cloudStoreId}/listings/scoped-sync`, { listings: [remapEbayListingStoreId(listing, resolved.cloudStoreId)] })
      this.markOnline([])
    }
    if (this.db.upsertEbayListingsPartial) this.db.upsertEbayListingsPartial(localStoreId, [listing])
    else this.db.upsertEbayListing(localStoreId, listing)
    return listing
  }

  async cleanupNonAppListings(localStoreId: string, listingIds: string[]): Promise<{ cloudDeleted: number; localDeleted: number }> {
    const ids = [...new Set((listingIds || []).map(id => String(id || '').trim()).filter(Boolean))]
    if (!ids.length) return { cloudDeleted: 0, localDeleted: 0 }
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode !== 'cloud') throw new Error('清理非本 APP 商品需连接云端先删真源，当前未连接，已停止清理（本机缓存未改动）')
    let cloudDeleted = 0
    for (const chunk of chunkEbaySyncItems(ids, 300)) {
      const res = await this.client.request<{ deleted?: number }>('POST', `/ebay/stores/${resolved.cloudStoreId}/listings/batch-delete`, { listingIds: chunk })
      cloudDeleted += Number(res?.deleted ?? 0)
    }
    let localDeleted = 0
    for (const chunk of chunkEbaySyncItems(ids, 300)) {
      if (this.db.removeEbayListingsBatchLocal) localDeleted += this.db.removeEbayListingsBatchLocal(localStoreId, chunk).deleted
      else for (const id of chunk) { try { if (this.db.removeEbayListingLocal(localStoreId, id)) localDeleted += 1 } catch { /* 本机已无该行 */ } }
    }
    this.markOnline([])
    return { cloudDeleted, localDeleted }
  }

  async upsertListingToCloud(localStoreId: string, listing: EbayListing): Promise<EbayListing> {
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode === 'cloud') {
      const remote = await this.client.request<EbayListing[]>('GET', '/ebay/listings', undefined, { storeId: resolved.cloudStoreId })
      const others = remote.filter(l => l.listingId !== listing.listingId).map(l => remapEbayListingStoreId(l, resolved.cloudStoreId))
      const cloudListings = [...others, remapEbayListingStoreId(listing, resolved.cloudStoreId)]
      await this.client.request('POST', `/ebay/stores/${resolved.cloudStoreId}/listings/sync`, { listings: cloudListings })
      this.markOnline([])
    }
    this.db.upsertEbayListing(localStoreId, listing)
    return listing
  }

  removeListingLocalCache(storeId: string, listingId: string): boolean {
    return this.db.removeEbayListingLocal(storeId, listingId)
  }

  async updateListingCategory(localStoreId: string, listingId: string, categoryId: string): Promise<EbayListing> {
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode === 'cloud' && categoryId) {
      await this.client.request('PATCH', `/ebay/stores/${resolved.cloudStoreId}/listings/${listingId}/category`, { categoryId })
      this.markOnline([])
    }
    return this.db.updateEbayListingCategory(localStoreId, listingId, categoryId)
  }

  async getCategoryWorkspace(localStoreId: string): Promise<EbayCategoryWorkspace> {
    try {
      const resolved = await this.resolveCloudStore(localStoreId)
      if (resolved.mode === 'local-only') {
        this.markOnline([resolved.message])
        return this.db.getEbayCategoryWorkspace(localStoreId)
      }
      const ws = await this.client.request<EbayCategoryWorkspace>('GET', `/ebay/stores/${resolved.cloudStoreId}/categories/workspace`)
      const categories = (ws.categories || []).map(c => ({ ...c, storeId: localStoreId }))
      if (categories.length) this.db.saveEbayStoreCategories(localStoreId, categories)
      this.markOnline([])
      return { ...ws, categories }
    } catch (error) {
      if (this.isNetworkError(error)) {
        this.markOffline([])
        return this.db.getEbayCategoryWorkspace(localStoreId)
      }
      throw error
    }
  }

  async syncCategoriesToCloud(localStoreId: string, categories: EbayStoreCategory[]): Promise<EbayCategoryWorkspace> {
    const resolved = await this.resolveCloudStore(localStoreId)
    if (resolved.mode === 'cloud' && categories.length) {
      const cloudCats = categories.map(c => ({ ...c, storeId: resolved.cloudStoreId }))
      await this.client.request('PUT', `/ebay/stores/${resolved.cloudStoreId}/categories`, { categories: cloudCats })
      this.markOnline([])
    }
    return this.db.saveEbayStoreCategories(localStoreId, categories)
  }

  // ---------------- 优品/发布草稿 ----------------

  async listOptimizationDrafts(localStoreId?: string): Promise<EbayOptimizationDraft[]> {
    if (!localStoreId || localStoreId === 'all') {
      const out: EbayOptimizationDraft[] = []
      const seen = new Set<string>()
      for (const s of this.db.getEbayStores()) {
        for (const row of await this.listOptimizationDrafts(s.id)) {
          if (!seen.has(row.listingId)) { seen.add(row.listingId); out.push(row) }
        }
      }
      return out
    }
    try {
      const resolved = await this.resolveCloudStore(localStoreId)
      if (resolved.mode === 'local-only') {
        this.markOnline([resolved.message])
        return this.db.getEbayOptimizationDrafts(localStoreId)
      }
      const remote = await this.client.request<Array<EbayOptimizationDraft & { baseUpdatedAt?: string }>>('GET', '/ebay/drafts', undefined, { storeId: resolved.cloudStoreId })
      const result: EbayOptimizationDraft[] = []
      for (const d of remote) {
        const vk = buildEbayCloudVersionKey(this.session.orgId, resolved.cloudStoreId, 'draft', d.listingId)
        this.versions.set(vk, d.updatedAt)
        const remapped = remapEbayDraftStoreId(d, localStoreId)
        const localSaved = this.db.saveEbayOptimizationDraft(stripDraftTimestamps(remapped))
        result.push({ ...remapped, id: localSaved.id, updatedAt: d.updatedAt })
      }
      this.markOnline([])
      return result
    } catch (error) {
      if (this.isNetworkError(error)) {
        this.markOffline([])
        return this.db.getEbayOptimizationDrafts(localStoreId)
      }
      throw error
    }
  }

  async saveOptimizationDraft(input: EbayOptimizationDraftInput & { baseUpdatedAt?: string; accessToken?: string }): Promise<EbayOptimizationDraft> {
    if (input.accessToken) this.setSession({ accessToken: input.accessToken })
    const resolved = await this.resolveCloudStore(input.storeId)
    if (resolved.mode === 'local-only') return this.db.saveEbayOptimizationDraft(stripDraftTimestamps(input))
    const vk = buildEbayCloudVersionKey(this.session.orgId, resolved.cloudStoreId, 'draft', input.listingId)
    const baseUpdatedAt = input.baseUpdatedAt || this.baseVersion(vk)
    const body = {
      ...stripDraftTimestamps(input),
      storeId: resolved.cloudStoreId,
      listing: remapEbayListingStoreId(input.listing, resolved.cloudStoreId),
      ...(baseUpdatedAt ? { baseUpdatedAt } : {})
    }
    const savedCloud = await this.client.request<EbayOptimizationDraft>('PUT', '/ebay/drafts', body)
    this.versions.set(vk, savedCloud.updatedAt)
    this.markOnline([])
    const localSaved = this.db.saveEbayOptimizationDraft(stripDraftTimestamps(input))
    return { ...localSaved, updatedAt: savedCloud.updatedAt }
  }

  async listTitleStageDrafts(localStoreId: string, listingId: string): Promise<EbayTitleStageDraft[]> {
    try {
      const resolved = await this.resolveCloudStore(localStoreId)
      if (resolved.mode === 'local-only') {
        this.markOnline([resolved.message])
        return this.db.getEbayTitleStageDrafts(localStoreId, listingId)
      }
      const remote = await this.client.request<EbayTitleStageDraft[]>('GET', `/ebay/stores/${resolved.cloudStoreId}/listings/${listingId}/title-stage-drafts`)
      const out: EbayTitleStageDraft[] = []
      for (const d of remote) {
        const vk = buildEbayCloudVersionKey(this.session.orgId, resolved.cloudStoreId, 'tsd', `${listingId}|${d.source}`)
        this.versions.set(vk, d.updatedAt)
        this.db.saveEbayTitleStageDraft({ storeId: localStoreId, listingId, source: d.source, fingerprint: d.fingerprint, selectedTitle: d.selectedTitle, result: d.result, translations: d.translations })
        out.push({ ...d, storeId: localStoreId })
      }
      this.markOnline([])
      return out
    } catch (error) {
      if (this.isNetworkError(error)) {
        this.markOffline([])
        return this.db.getEbayTitleStageDrafts(localStoreId, listingId)
      }
      throw error
    }
  }

  async saveTitleStageDraft(input: EbayTitleStageDraftInput): Promise<EbayTitleStageDraft> {
    const resolved = await this.resolveCloudStore(input.storeId)
    if (resolved.mode === 'local-only') return this.db.saveEbayTitleStageDraft(input)
    const vk = buildEbayCloudVersionKey(this.session.orgId, resolved.cloudStoreId, 'tsd', `${input.listingId}|${input.source}`)
    const baseUpdatedAt = this.baseVersion(vk)
    const res = await this.client.request<{ outcome: string; draft: EbayTitleStageDraft }>('PUT', '/ebay/title-stage-drafts', {
      ...input,
      storeId: resolved.cloudStoreId,
      ...(baseUpdatedAt ? { baseUpdatedAt } : {})
    })
    this.versions.set(vk, res.draft.updatedAt)
    this.markOnline([])
    return this.db.saveEbayTitleStageDraft(input)
  }

  async getTitleDecision(localStoreId: string, listingId: string): Promise<EbayTitleDecision | undefined> {
    try {
      const resolved = await this.resolveCloudStore(localStoreId)
      if (resolved.mode === 'local-only') {
        this.markOnline([resolved.message])
        return this.db.getEbayTitleDecision(localStoreId, listingId) || undefined
      }
      const cloud = await this.client.request<EbayTitleDecision | null>('GET', `/ebay/stores/${resolved.cloudStoreId}/listings/${listingId}/title-decision`)
      this.markOnline([])
      if (!cloud || !cloud.listingId) return this.db.getEbayTitleDecision(localStoreId, listingId) || undefined
      const local = this.db.saveEbayTitleDecision({
        storeId: localStoreId, listingId: cloud.listingId || listingId, researchSnapshotId: cloud.researchSnapshotId || '',
        originalTitle: cloud.originalTitle, selectedTitle: cloud.selectedTitle, selectedVariantId: cloud.selectedVariantId,
        variants: cloud.variants, verifiedFacts: cloud.verifiedFacts, manuallyVerifiedTerms: cloud.manuallyVerifiedTerms,
        source: cloud.source, factsKey: cloud.factsKey
      }, cloud.audit)
      return { ...local, confirmedAt: cloud.confirmedAt }
    } catch (error) {
      if (this.isNetworkError(error)) {
        this.markOffline([])
        return this.db.getEbayTitleDecision(localStoreId, listingId) || undefined
      }
      throw error
    }
  }

  async saveTitleDecision(input: EbayTitleDecisionInput, audit: EbayTitleAudit, accessToken?: string): Promise<EbayTitleDecision> {
    if (accessToken) this.setSession({ accessToken })
    const resolved = await this.resolveCloudStore(input.storeId)
    if (resolved.mode === 'local-only') return this.db.saveEbayTitleDecision(input, audit)
    const cloudDecision = await this.client.request<EbayTitleDecision>('PUT', '/ebay/title-decisions', {
      input: { ...input, storeId: resolved.cloudStoreId },
      audit
    })
    this.markOnline([])
    const local = this.db.saveEbayTitleDecision(input, audit)
    return { ...local, confirmedAt: cloudDecision?.confirmedAt || local.confirmedAt }
  }

  async getContentOptimization(localStoreId: string, listingId: string): Promise<EbayContentOptimizationRecord | undefined> {
    try {
      const resolved = await this.resolveCloudStore(localStoreId)
      if (resolved.mode === 'local-only') {
        this.markOnline([resolved.message])
        return this.db.getEbayContentOptimizationRecord(localStoreId, listingId) || undefined
      }
      const cloud = await this.client.request<EbayContentOptimizationRecord | null>('GET', `/ebay/stores/${resolved.cloudStoreId}/listings/${listingId}/content-optimization`)
      this.markOnline([])
      if (!cloud || !cloud.listingId) return this.db.getEbayContentOptimizationRecord(localStoreId, listingId) || undefined
      this.db.saveEbayContentOptimizationRecord({ storeId: localStoreId, listingId: cloud.listingId, selectedTitle: cloud.selectedTitle, result: cloud.result })
      return { ...cloud, storeId: localStoreId }
    } catch (error) {
      if (this.isNetworkError(error)) {
        this.markOffline([])
        return this.db.getEbayContentOptimizationRecord(localStoreId, listingId) || undefined
      }
      throw error
    }
  }

  async saveContentOptimization(input: EbayContentOptimizationRecordInput): Promise<EbayContentOptimizationRecord> {
    const resolved = await this.resolveCloudStore(input.storeId)
    if (resolved.mode === 'local-only') return this.db.saveEbayContentOptimizationRecord(input)
    const cloudRecord = await this.client.request<EbayContentOptimizationRecord>('PUT', '/ebay/content-optimizations', {
      ...input,
      storeId: resolved.cloudStoreId
    })
    this.markOnline([])
    const local = this.db.saveEbayContentOptimizationRecord(input)
    return { ...local, updatedAt: cloudRecord?.updatedAt || local.updatedAt }
  }

  // ---------------- 商品级图片采纳与利润假设 ----------------

  async listListingSyncStates(localStoreId: string): Promise<EbayListingSyncState[]> {
    try {
      const resolved = await this.resolveCloudStore(localStoreId)
      if (resolved.mode === 'local-only') {
        this.markOnline([resolved.message])
        return []
      }
      const remote = await this.client.request<Array<Record<string, unknown> & { listingId: string; updatedAt: string }>>('GET', '/ebay/listing-sync-states', undefined, { storeId: resolved.cloudStoreId })
      this.markOnline([])
      return remote.map(row => ({
        storeId: localStoreId,
        listingId: row.listingId,
        ...(row.imageSimplified !== undefined ? { imageSimplified: sanitizeEbayImageSimplified(row.imageSimplified) || undefined } : {}),
        ...(row.profitAssumptions !== undefined ? { profitAssumptions: row.profitAssumptions } : {}),
        updatedAt: row.updatedAt
      }))
    } catch (error) {
      if (this.isNetworkError(error)) {
        this.markOffline([])
        return []
      }
      throw error
    }
  }

  async saveListingSyncState(input: { storeId: string; listingId: string; imageSimplified?: unknown; profitAssumptions?: unknown; baseUpdatedAt?: string }): Promise<EbayListingSyncState> {
    const resolved = await this.resolveCloudStore(input.storeId)
    const patch = buildEbayListingSyncStatePatch(input)
    if (resolved.mode === 'local-only') {
      return { storeId: input.storeId, listingId: input.listingId, ...patch, updatedAt: new Date().toISOString() }
    }
    const res = await this.client.request<{ outcome: string; state: Record<string, unknown> & { updatedAt: string } }>('PUT', '/ebay/listing-sync-states', {
      storeId: resolved.cloudStoreId,
      listingId: input.listingId,
      ...patch,
      ...(input.baseUpdatedAt ? { baseUpdatedAt: input.baseUpdatedAt } : {})
    })
    this.markOnline([])
    return {
      storeId: input.storeId,
      listingId: input.listingId,
      ...(res.state?.imageSimplified !== undefined ? { imageSimplified: sanitizeEbayImageSimplified(res.state.imageSimplified) || undefined } : {}),
      ...(res.state?.profitAssumptions !== undefined ? { profitAssumptions: res.state.profitAssumptions } : {}),
      updatedAt: res.state?.updatedAt || new Date().toISOString()
    }
  }

  // ---------------- 定时发布云端复核 ----------------

  async shouldSkipScheduledPublish(localProduct: EbayLocalProduct): Promise<boolean> {
    try {
      const resolved = await this.resolveCloudStore(localProduct.storeId)
      if (resolved.mode === 'local-only') return false
      const [remoteProducts, remoteDrafts] = await Promise.all([
        this.client.request<Array<{ listingId: string; publishRef?: { kind?: string } | null }>>('GET', '/ebay/local-products', undefined, { storeId: resolved.cloudStoreId }),
        this.client.request<Array<{ listingId: string; returnedAt?: string | null }>>('GET', '/ebay/drafts', undefined, { storeId: resolved.cloudStoreId })
      ])
      return shouldSkipScheduledPublishOnCloud({
        cloudReachable: true,
        listingId: localProduct.listingId,
        remoteProducts: remoteProducts || [],
        remoteDrafts: remoteDrafts || []
      })
    } catch {
      return true
    }
  }
}
