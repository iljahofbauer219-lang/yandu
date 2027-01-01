import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type {
  EbayCategoryWorkspace, EbayContentOptimizationRecord, EbayContentOptimizationRecordInput,
  EbayListing, EbayLocalProduct, EbayLocalProductMedia, EbayLocalProductSnapshotInput, EbayLocalProductUpdateInput,
  EbayOptimizationDraft, EbayOptimizationDraftInput, EbayStore, EbayStoreCategory, EbayTitleAudit,
  EbayTitleDecision, EbayTitleDecisionInput, EbayTitleStageDraft, EbayTitleStageDraftInput
} from '../../../shared/contracts'
import {
  EBAY_OFFLINE_WRITE_MESSAGE, EBAY_STORE_FORBIDDEN_MESSAGE, EBAY_STORE_KEY_MISSING_MESSAGE,
  EBAY_VERSION_CONFLICT_MESSAGE, formatEbayOfflineBanner
} from '../../../shared/ebayCloudSyncState'
import { EbayCloudClient } from '../EbayCloudClient'
import { EbayCloudSyncService, type EbayCloudDbPort } from '../EbayCloudSyncService'

type Row = Record<string, unknown>

const BASE_MS = Date.parse('2026-12-27T10:00:00.000Z')

function makeListing(storeId: string, listingId: string, overrides: Partial<EbayListing> = {}): EbayListing {
  return {
    id: `${storeId}:EBAY_US:${listingId}`, storeId, marketplaceId: 'EBAY_US', listingId, sku: `SKU-${listingId}`,
    title: `Chair ${listingId}`, price: '39.99', currency: 'USD', quantity: 2,
    imageUrl: `https://i.ebayimg.com/${listingId}.jpg`, categoryId: '11450', categoryName: 'Chairs',
    status: 'ACTIVE', viewUrl: `https://www.ebay.com/itm/${listingId}`, updatedAt: '2026-12-27T09:00:00.000Z',
    ...overrides
  } as EbayListing
}

function makeSnapshotInput(storeId: string, listingId: string, media?: EbayLocalProductMedia[]): EbayLocalProductSnapshotInput {
  const listing = makeListing(storeId, listingId)
  return {
    listing,
    details: { url: listing.viewUrl, itemSpecifics: [], condition: 'New', imageUrls: [listing.imageUrl], descriptionText: 'Nice chair' } as never,
    media: media || [{
      id: `m-${listingId}`, mediaType: 'IMAGE', sortOrder: 0, remoteUrl: listing.imageUrl,
      localPath: '/local/dummy.jpg', mimeType: 'image/jpeg', width: 1200, height: 1200, fileSize: 100, sha256: 'h1',
      downloadStatus: 'DOWNLOADED'
    }],
    completeness: 95, missingFields: [], contentHash: `hash-${listingId}`, capturedAt: '2026-12-27T09:00:00.000Z'
  }
}

function draftInput(storeId: string, listingId: string, title: string, extra: Partial<EbayOptimizationDraft> = {}): EbayOptimizationDraftInput {
  return {
    storeId, listingId, listing: makeListing(storeId, listingId), selectedTitle: title,
    titleVariants: [], itemSpecifics: [], description: '<p>desc</p>', imageUrl: `https://i.ebayimg.com/${listingId}.jpg`,
    scoreBefore: 50, scoreAfter: 85, ...extra
  } as EbayOptimizationDraftInput
}

class FakeDb implements EbayCloudDbPort {
  stores: EbayStore[]
  products: Array<EbayLocalProduct & { __removed?: boolean }> = []
  listings: EbayListing[] = []
  categories: Record<string, EbayStoreCategory[]> = {}
  drafts: EbayOptimizationDraft[] = []
  stageDrafts: EbayTitleStageDraft[] = []
  decisions: EbayTitleDecision[] = []
  contents: EbayContentOptimizationRecord[] = []
  seq = 0

  constructor(stores: EbayStore[]) { this.stores = stores }

  private id(prefix: string) { this.seq += 1; return `${prefix}-${this.seq}` }

  getEbayStores() { return this.stores.map(s => ({ ...s })) }
  getEbayLocalProducts(storeId?: string) {
    return this.products.filter(p => !p.__removed && (!storeId || storeId === 'all' || p.storeId === storeId)).map(p => structuredClone(p))
  }
  saveEbayLocalProductSnapshot(input: EbayLocalProductSnapshotInput): EbayLocalProduct {
    const { listing } = input
    let row = this.products.find(p => p.storeId === listing.storeId && p.marketplaceId === listing.marketplaceId && p.listingId === listing.listingId)
    const snapshotId = this.id('snap')
    if (!row) {
      row = {
        id: this.id('local-p'), storeId: listing.storeId, marketplaceId: listing.marketplaceId, listingId: listing.listingId,
        categoryId: listing.categoryId, categoryName: listing.categoryName, coreTermZh: '', coreTermEn: '',
        title: listing.title, status: 'READY', versionCount: 0, latestSnapshotId: snapshotId,
        downloadedAt: input.capturedAt, updatedAt: input.capturedAt,
        snapshot: {} as never
      } as EbayLocalProduct & { __removed?: boolean }
      this.products.push(row)
    }
    row.versionCount += 1
    row.latestSnapshotId = snapshotId
    row.title = listing.title
    row.categoryId = listing.categoryId
    row.categoryName = listing.categoryName
    row.updatedAt = input.capturedAt
    row.__removed = false
    row.snapshot = {
      id: snapshotId, localProductId: row.id, version: row.versionCount, sourceListing: structuredClone(listing),
      details: structuredClone(input.details), media: structuredClone(input.media), completeness: input.completeness,
      missingFields: [...input.missingFields], contentHash: input.contentHash, capturedAt: input.capturedAt
    }
    return structuredClone(row)
  }
  private touchProduct(id: string): EbayLocalProduct {
    const row = this.products.find(p => p.id === id)
    if (!row) throw new Error('本地产品不存在')
    return structuredClone(row)
  }
  setEbayLocalProductCategory(id: string, categoryId: string, categoryName: string) {
    const row = this.products.find(p => p.id === id)!; row.categoryId = categoryId; row.categoryName = categoryName; return this.touchProduct(id)
  }
  setEbayLocalProductPlatformCategory(id: string, platformCategoryId: string, platformCategoryName: string) {
    const row = this.products.find(p => p.id === id)!; row.platformCategoryId = platformCategoryId; row.platformCategoryName = platformCategoryName; return this.touchProduct(id)
  }
  setEbayLocalProductCoreTerms(id: string, coreTermZh: string, coreTermEn: string) {
    const row = this.products.find(p => p.id === id)!; row.coreTermZh = coreTermZh; row.coreTermEn = coreTermEn; return this.touchProduct(id)
  }
  setEbayLocalProductMeta(id: string, meta: { titleZh?: string; titleZhAt?: string; draftQuantity?: number | null; draftQuantityAt?: string }) {
    const row = this.products.find(p => p.id === id)!; Object.assign(row, meta); return this.touchProduct(id)
  }
  setEbayLocalProductOwner(id: string, ownerUserId: string) { const row = this.products.find(p => p.id === id); if (row) row.ownerUserId = ownerUserId }
  setEbayLocalProductPublishRef(id: string, ref: EbayLocalProduct['publishRef']) { this.products.find(p => p.id === id)!.publishRef = ref }
  setEbayLocalProductDraftSaved(id: string, at: string | null) { this.products.find(p => p.id === id)!.draftSavedAt = at }
  removeEbayLocalProduct(id: string) {
    const idx = this.products.findIndex(p => p.id === id)
    if (idx < 0) throw new Error('本地产品不存在或已删除')
    this.products.splice(idx, 1)
    return true
  }
  removeEbayLocalProductFromStage(id: string) {
    const row = this.products.find(p => p.id === id && !p.__removed)
    if (!row) throw new Error('本地产品不存在或已移出')
    row.__removed = true
    return true
  }
  getEbayListings(storeId?: string) { return this.listings.filter(l => l.status === 'ACTIVE' && (!storeId || storeId === 'all' || l.storeId === storeId)).map(l => structuredClone(l)) }
  saveEbayListings(storeId: string, listings: EbayListing[]) {
    for (const l of this.listings) if (l.storeId === storeId) l.status = 'ENDED'
    for (const l of listings) {
      const existing = this.listings.find(x => x.storeId === storeId && x.listingId === l.listingId)
      if (existing) Object.assign(existing, structuredClone(l))
      else this.listings.push(structuredClone(l))
    }
  }
  upsertEbayListing(storeId: string, listing: EbayListing) {
    const existing = this.listings.find(x => x.storeId === storeId && x.listingId === listing.listingId)
    if (existing) Object.assign(existing, structuredClone(listing), { status: 'ACTIVE' })
    else this.listings.push(structuredClone(listing))
  }
  removeEbayListingLocal(storeId: string, listingId: string) {
    const before = this.listings.length
    this.listings = this.listings.filter(l => !(l.storeId === storeId && l.listingId === listingId))
    return before !== this.listings.length
  }
  updateEbayListingCategory(storeId: string, listingId: string, categoryId: string) {
    const row = this.listings.find(l => l.storeId === storeId && l.listingId === listingId)
    if (!row) throw new Error('线上产品不存在')
    row.categoryId = categoryId
    return structuredClone(row)
  }
  getEbayCategoryWorkspace(storeId: string): EbayCategoryWorkspace {
    return { categories: structuredClone(this.categories[storeId] || []) }
  }
  saveEbayStoreCategories(storeId: string, categories: EbayStoreCategory[]) {
    if (!categories.length) throw new Error('eBay店铺目录为空，已取消写入')
    this.categories[storeId] = categories.map(c => ({ ...c, storeId }))
    return { categories: structuredClone(this.categories[storeId]) }
  }
  getEbayOptimizationDrafts(storeId?: string) {
    return this.drafts.filter(d => !storeId || storeId === 'all' || d.storeId === storeId).map(d => structuredClone(d))
  }
  saveEbayOptimizationDraft(input: EbayOptimizationDraftInput): EbayOptimizationDraft {
    const existing = this.drafts.find(d => d.storeId === input.storeId && d.listingId === input.listingId)
    const now = '2026-12-27T10:00:00.000Z'
    const row = { ...input, id: existing?.id || this.id('draft'), status: 'PREMIUM' as const, createdAt: existing?.createdAt || now, updatedAt: now } as EbayOptimizationDraft
    if (existing) Object.assign(existing, row)
    else this.drafts.push(row)
    return structuredClone(row)
  }
  getEbayTitleStageDrafts(storeId: string, listingId: string) {
    return this.stageDrafts.filter(d => d.storeId === storeId && d.listingId === listingId).map(d => structuredClone(d))
  }
  saveEbayTitleStageDraft(input: EbayTitleStageDraftInput): EbayTitleStageDraft {
    const existing = this.stageDrafts.find(d => d.storeId === input.storeId && d.listingId === input.listingId && d.source === input.source)
    const row = { ...input, id: existing?.id || this.id('tsd'), createdAt: existing?.createdAt || '2026-12-27T10:00:00.000Z', updatedAt: '2026-12-27T10:00:00.000Z' } as EbayTitleStageDraft
    if (existing) Object.assign(existing, row)
    else this.stageDrafts.push(row)
    return structuredClone(row)
  }
  getEbayTitleDecision(storeId: string, listingId: string) { return this.decisions.find(d => d.storeId === storeId && d.listingId === listingId) }
  saveEbayTitleDecision(input: EbayTitleDecisionInput, audit: EbayTitleAudit) {
    this.decisions = this.decisions.filter(d => !(d.storeId === input.storeId && d.listingId === input.listingId))
    const row: EbayTitleDecision = { ...input, id: this.id('dec'), audit, status: 'CONFIRMED', confirmedAt: '2026-12-27T10:00:00.000Z' }
    this.decisions.push(row)
    return structuredClone(row)
  }
  getEbayContentOptimizationRecord(storeId: string, listingId: string) { return this.contents.find(c => c.storeId === storeId && c.listingId === listingId) }
  saveEbayContentOptimizationRecord(input: EbayContentOptimizationRecordInput) {
    this.contents = this.contents.filter(c => !(c.storeId === input.storeId && c.listingId === input.listingId))
    const row = { ...input, id: this.id('content'), createdAt: '2026-12-27T10:00:00.000Z', updatedAt: '2026-12-27T10:00:00.000Z' } as EbayContentOptimizationRecord
    this.contents.push(row)
    return structuredClone(row)
  }
}

interface FakeServer {
  fetchImpl?: typeof fetch
  calls: Array<{ method: string; path: string; body: unknown }>
  cloudStores: Array<{ id: string; orgId: string; externalStoreKey: string; name: string }>
  products: Map<string, Row & { id: string; storeId: string; marketplaceId: string; listingId: string; updatedAt: string; versionCount: number; extras: Row; snapshot: Row }>
  drafts: Map<string, Row & { storeId: string; listingId: string; updatedAt: string }>
  stageDrafts: Map<string, Row & { storeId: string; listingId: string; source: string; updatedAt: string }>
  syncStates: Map<string, Row & { storeId: string; listingId: string; updatedAt: string }>
  listings: Map<string, Row>
  categories: Map<string, Row[]>
  decisions: Map<string, Row>
  contents: Map<string, Row>
  media: Map<string, Buffer>
  failMode: null | 'NETWORK' | '401' | '403'
  brokenMediaKeys: Set<string>
  tick: () => string
  pkey: (storeId: string, mp: string, listingId: string) => string
}

function createFakeServer(): FakeServer {
  let clock = BASE_MS
  const tick = () => { clock += 1000; return new Date(clock).toISOString() }
  const mediaBytes = Buffer.from('fake-jpeg-binary-0123456789')
  // 预置一张云端媒体对象供跨机下载测试
  const media = new Map<string, Buffer>([['org-1/ebay/preloaded.jpg', mediaBytes]])
  const s: FakeServer = {
    calls: [], media,
    cloudStores: [
      { id: 'cs-org1-main', orgId: 'org-1', externalStoreKey: 'login:seller@example.com|EBAY_US', name: '云端主店' },
      { id: 'cs-org2-main', orgId: 'org-2', externalStoreKey: 'login:seller@example.com|EBAY_US', name: 'org2主店' }
    ],
    products: new Map(), drafts: new Map(), stageDrafts: new Map(), syncStates: new Map(),
    listings: new Map(), categories: new Map(), decisions: new Map(), contents: new Map(), failMode: null, brokenMediaKeys: new Set(),
    tick,
    pkey: (storeId, mp, listingId) => `${storeId}|${mp}|${listingId}`
  }
  let seq = 100
  const nextId = (p: string) => { seq += 1; return `${p}-${seq}` }

  const publicProduct = (row: FakeServer['products'] extends Map<string, infer V> ? V : never) => {
    const { extras, ...rest } = row
    return { ...structuredClone(rest), ...structuredClone(extras), updatedAt: row.updatedAt }
  }

  s.fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const rawUrl = String(input)
    if (s.failMode === 'NETWORK' || rawUrl.includes('net::ERR_')) throw new TypeError('net::ERR_CONNECTION_RESET')
    const url = new URL(rawUrl)
    const path = url.pathname
    const method = (init?.method || 'GET').toUpperCase()
    const auth = (init?.headers as Record<string, string> | undefined)?.Authorization || ''
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    s.calls.push({ method, path: `${path}${url.search}`, body })

    if (path.startsWith('/media/') && method === 'GET') {
      const key = path.slice('/media/'.length)
      if (!media.has(key) || s.brokenMediaKeys.has(key)) return new Response('missing', { status: 404 })
      return new Response(media.get(key)!, { status: 200 })
    }
    if (auth !== 'Bearer tok-1' && auth !== 'Bearer tok-2') return new Response(JSON.stringify({ error: 'UNAUTHORIZED', message: '未登录' }), { status: 401 })
    if (s.failMode === '401') return new Response(JSON.stringify({ error: 'UNAUTHORIZED', message: '过期' }), { status: 401 })
    if (s.failMode === '403') return new Response(JSON.stringify({ error: 'STORE_ACCESS_DENIED', message: '越权' }), { status: 403 })

    const orgId = auth === 'Bearer tok-2' ? 'org-2' : 'org-1'
    const json = (status: number, payload: unknown) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } })

    // ---------------- 媒体接口
    if (path === '/api/media/uploads' && method === 'POST') {
      const key = `${orgId}/ebay/${body.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}-${nextId('m')}.jpg`
      media.set(key, Buffer.from(body.dataBase64, 'base64'))
      return json(200, { key, size: media.get(key)!.length, url: `/media/${key}?expires=999&signature=sig`, driver: 'local' })
    }
    if (path === '/api/media/sign-download' && method === 'POST') {
      return json(200, { url: `/media/${body.key}?expires=999&signature=sig`, expiresIn: 3600, driver: 'local' })
    }

    // ---------------- 店铺解析
    if (path === '/api/ebay/stores/cloud-resolve' && method === 'POST') {
      const key = body.loginUsername ? `login:${String(body.loginUsername).toLowerCase()}|${body.marketplaceId || 'EBAY_US'}` : `seller:${body.sellerId}|${body.marketplaceId || 'EBAY_US'}`
      let st = s.cloudStores.find(c => c.orgId === orgId && c.externalStoreKey === key)
      if (!st) {
        st = { id: nextId('cs'), orgId, externalStoreKey: key, name: body.name }
        s.cloudStores.push(st)
      }
      return json(200, st)
    }

    // ---------------- 本地产品
    if (path === '/api/ebay/local-products' && method === 'GET') {
      const storeId = url.searchParams.get('storeId')
      const list = [...s.products.values()].filter(r => (!storeId || r.storeId === storeId) && !r.stageRemovedAt).map(publicProduct)
      return json(200, list)
    }
    if (path === '/api/ebay/local-products/sync-snapshots' && method === 'POST') {
      const { listing } = body
      const k = s.pkey(listing.storeId, listing.marketplaceId, listing.listingId)
      const existing = s.products.get(k)
      if (existing && existing.stageRemovedAt && body.preserveStageRemoved) {
        return json(200, { outcome: 'stage-removed', product: publicProduct(existing) })
      }
      if (existing && !body.firstSync && body.baseUpdatedAt && existing.updatedAt !== body.baseUpdatedAt) {
        return json(409, { error: 'VERSION_CONFLICT', message: EBAY_VERSION_CONFLICT_MESSAGE, latest: publicProduct(existing) })
      }
      if (existing && body.firstSync && Date.parse(existing.updatedAt) >= Date.parse(body.capturedAt)) {
        return json(200, { outcome: 'skipped-older', product: publicProduct(existing) })
      }
      const cleanMedia = (body.media as Row[]).map(m => ({ ...m, localPath: '' }))
      const contentHash = body.contentHash
      if (existing && existing.contentHash === contentHash && !body.firstSync && JSON.stringify(existing.extras) === JSON.stringify({ ...existing.extras, ...(body.extras || {}) }) && !body.extras) {
        return json(200, { outcome: 'unchanged', product: publicProduct(existing) })
      }
      const updatedAt = body.capturedAt
      const productRow = {
        id: existing?.id || nextId('clp'), storeId: listing.storeId, marketplaceId: listing.marketplaceId, listingId: listing.listingId,
        categoryId: existing?.categoryId || listing.categoryId || '', categoryName: existing?.categoryName || listing.categoryName || '',
        title: listing.title, status: body.completeness >= 80 ? 'READY' : 'INCOMPLETE',
        versionCount: (existing?.versionCount || 0) + 1, latestSnapshotId: nextId('snap'), downloadedAt: updatedAt, updatedAt,
        stageRemovedAt: '',
        extras: { ...(existing?.extras || {}), ...(body.extras || {}) },
        contentHash,
        snapshot: {
          id: nextId('snap'), localProductId: existing?.id || '', version: (existing?.versionCount || 0) + 1,
          sourceListing: { ...listing, storeId: listing.storeId }, details: body.details, media: cleanMedia,
          completeness: body.completeness, missingFields: body.missingFields, contentHash, capturedAt: body.capturedAt
        }
      } as unknown as FakeServer['products'] extends Map<string, infer V> ? V : never
      // snapshot.localProductId 对齐 row.id
      ;(productRow as Row).snapshot = { ...(productRow as unknown as Row).snapshot as Row, localProductId: productRow.id }
      ;(productRow as unknown as Row & { contentHash?: string }).contentHash = contentHash
      s.products.set(k, productRow)
      return json(200, { outcome: existing ? 'updated' : 'created', product: publicProduct(productRow) })
    }
    const metaMatch = path.match(/^\/api\/ebay\/local-products\/([^/]+)\/sync-meta$/)
    if (metaMatch && method === 'PATCH') {
      const entry = [...s.products.entries()].find(([, r]) => r.id === metaMatch[1])
      if (!entry) return json(404, { error: 'NOT_FOUND', message: '不存在' })
      const [k, row] = entry
      if (body.baseUpdatedAt && row.updatedAt !== body.baseUpdatedAt) {
        return json(409, { error: 'VERSION_CONFLICT', message: EBAY_VERSION_CONFLICT_MESSAGE, outcome: 'conflict', latest: publicProduct(row) })
      }
      const { baseUpdatedAt: _b, ...patch } = body
      for (const key of ['categoryId', 'categoryName', 'stageRemovedAt']) if (patch[key] !== undefined) (row as unknown as Row)[key] = patch[key]
      const extrasPatch = { ...patch }
      for (const key of ['categoryId', 'categoryName', 'stageRemovedAt']) delete (extrasPatch as Row)[key]
      row.extras = { ...row.extras, ...extrasPatch }
      row.updatedAt = s.tick()
      return json(200, { outcome: 'updated', product: publicProduct(row) })
    }
    const delMatch = path.match(/^\/api\/ebay\/local-products\/([^/]+)$/)
    if (delMatch && method === 'DELETE') {
      const entry = [...s.products.entries()].find(([, r]) => r.id === delMatch[1])
      if (!entry) return json(404, { error: 'NOT_FOUND', message: '不存在' })
      if (url.searchParams.get('baseUpdatedAt') && entry[1].updatedAt !== url.searchParams.get('baseUpdatedAt')) {
        return json(409, { error: 'VERSION_CONFLICT', message: EBAY_VERSION_CONFLICT_MESSAGE, latest: publicProduct(entry[1]) })
      }
      s.products.delete(entry[0])
      return json(200, { ok: true })
    }

    // ---------------- listings & categories
    if (path === '/api/ebay/listings' && method === 'GET') {
      const storeId = url.searchParams.get('storeId')
      return json(200, [...s.listings.values()].filter(l => !storeId || l.storeId === storeId).map(l => structuredClone(l)))
    }
    const listingSyncMatch = path.match(/^\/api\/ebay\/stores\/([^/]+)\/listings\/sync$/)
    if (listingSyncMatch && method === 'POST') {
      const sid = listingSyncMatch[1]
      for (const [k, l] of s.listings) if (l.storeId === sid) s.listings.set(k, { ...l, status: 'ENDED' })
      for (const l of body.listings as Row[]) s.listings.set(`${sid}|${l.marketplaceId}|${l.listingId}`, { ...l, storeId: sid })
      return json(200, { ok: true })
    }
    const directorySyncMatch = path.match(/^\/api\/ebay\/stores\/([^/]+)\/directory-sync$/)
    if (directorySyncMatch && method === 'POST') {
      const sid = directorySyncMatch[1]
      const products = body.products as Row[]
      const scans = body.scans as Row[]
      const errors = body.errors as string[]
      for (const p of products) {
        s.listings.set(`${sid}|${p.marketplaceId || 'EBAY_US'}|${p.listingId}`, { ...makeListing(sid, String(p.listingId)), ...p, storeId: sid, status: 'ACTIVE', updatedAt: tick() })
      }
      return json(200, {
        runId: 'cloud-dir-run-1', storeId: sid, mode: 'INCREMENTAL', categoryCount: scans.length, scannedCategoryCount: scans.length,
        imported: products.length, updated: 0, unchanged: 0, ended: 0, suspectedEnded: 0, moved: 0, reactivated: 0,
        protectedOptimizations: 0, failed: errors.length, total: products.length, syncedAt: tick(), errors, changes: []
      })
    }
    const listingCatMatch = path.match(/^\/api\/ebay\/stores\/([^/]+)\/listings\/([^/]+)\/category$/)
    if (listingCatMatch && method === 'PATCH') {
      const row = s.listings.get(`${listingCatMatch[1]}|EBAY_US|${listingCatMatch[2]}`)
      if (!row) return json(404, { message: '不存在' })
      row.categoryId = body.categoryId
      return json(200, row)
    }
    const catWsMatch = path.match(/^\/api\/ebay\/stores\/([^/]+)\/categories\/workspace$/)
    if (catWsMatch && method === 'GET') return json(200, { categories: structuredClone(s.categories.get(catWsMatch[1]) || []) })
    const catPutMatch = path.match(/^\/api\/ebay\/stores\/([^/]+)\/categories$/)
    if (catPutMatch && method === 'PUT') {
      s.categories.set(catPutMatch[1], structuredClone(body.categories))
      return json(200, { categories: structuredClone(body.categories) })
    }

    // ---------------- 草稿 / 阶段草稿 / 决策 / 描述 / 同步态
    if (path === '/api/ebay/drafts' && method === 'GET') {
      const storeId = url.searchParams.get('storeId')
      return json(200, [...s.drafts.values()].filter(d => !storeId || d.storeId === storeId).map(d => structuredClone(d)))
    }
    if (path === '/api/ebay/drafts' && method === 'PUT') {
      const k = `${body.storeId}|${body.listingId}`
      const existing = s.drafts.get(k)
      if (existing && body.baseUpdatedAt && existing.updatedAt !== body.baseUpdatedAt) {
        return json(409, { error: 'VERSION_CONFLICT', message: EBAY_VERSION_CONFLICT_MESSAGE, latest: structuredClone(existing) })
      }
      const { baseUpdatedAt: _base, ...rest } = body
      const row = { ...rest, id: existing?.id || nextId('cd'), status: 'PREMIUM', createdAt: existing?.createdAt || s.tick(), updatedAt: s.tick() }
      s.drafts.set(k, row as never)
      return json(200, structuredClone(row))
    }
    const tsdGetMatch = path.match(/^\/api\/ebay\/stores\/([^/]+)\/listings\/([^/]+)\/title-stage-drafts$/)
    if (tsdGetMatch && method === 'GET') {
      return json(200, [...s.stageDrafts.values()].filter(d => d.storeId === tsdGetMatch[1] && d.listingId === tsdGetMatch[2]).map(d => structuredClone(d)))
    }
    if (path === '/api/ebay/title-stage-drafts' && method === 'PUT') {
      const k = `${body.storeId}|${body.listingId}|${body.source}`
      const existing = s.stageDrafts.get(k)
      if (existing && body.baseUpdatedAt && existing.updatedAt !== body.baseUpdatedAt) {
        return json(409, { error: 'VERSION_CONFLICT', message: EBAY_VERSION_CONFLICT_MESSAGE, latest: structuredClone(existing) })
      }
      const { baseUpdatedAt: _b, ...rest } = body
      const row = { ...rest, id: existing?.id || nextId('tsd'), createdAt: existing?.createdAt || s.tick(), updatedAt: s.tick() }
      s.stageDrafts.set(k, row as never)
      return json(200, { outcome: 'saved', draft: structuredClone(row) })
    }
    const decGetMatch = path.match(/^\/api\/ebay\/stores\/([^/]+)\/listings\/([^/]+)\/title-decision$/)
    if (decGetMatch && method === 'GET') {
      const found = s.decisions.get(`${decGetMatch[1]}|${decGetMatch[2]}`)
      return json(200, found ? structuredClone(found) : null)
    }
    if (path === '/api/ebay/title-decisions' && method === 'PUT') {
      const row = { ...body.input, id: nextId('dec'), audit: body.audit, status: 'CONFIRMED', confirmedAt: s.tick() }
      s.decisions.set(`${body.input.storeId}|${body.input.listingId}`, row)
      return json(200, structuredClone(row))
    }
    const conGetMatch = path.match(/^\/api\/ebay\/stores\/([^/]+)\/listings\/([^/]+)\/content-optimization$/)
    if (conGetMatch && method === 'GET') {
      const found = s.contents.get(`${conGetMatch[1]}|${conGetMatch[2]}`)
      return json(200, found ? structuredClone(found) : null)
    }
    if (path === '/api/ebay/content-optimizations' && method === 'PUT') {
      const row = { ...body, id: nextId('con'), createdAt: s.tick(), updatedAt: s.tick() }
      s.contents.set(`${body.storeId}|${body.listingId}`, row)
      return json(200, structuredClone(row))
    }
    if (path === '/api/ebay/listing-sync-states' && method === 'GET') {
      const storeId = url.searchParams.get('storeId')
      return json(200, [...s.syncStates.values()].filter(x => !storeId || x.storeId === storeId).map(x => structuredClone(x)))
    }
    if (path === '/api/ebay/listing-sync-states' && method === 'PUT') {
      const k = `${body.storeId}|${body.listingId}`
      const existing = s.syncStates.get(k)
      if (existing && body.baseUpdatedAt && existing.updatedAt !== body.baseUpdatedAt) {
        return json(409, { error: 'VERSION_CONFLICT', message: EBAY_VERSION_CONFLICT_MESSAGE, latest: structuredClone(existing) })
      }
      const merged: Row = { ...(existing || {}) }
      if (body.imageSimplified !== undefined) merged.imageSimplified = { ...((merged.imageSimplified as Row) || {}), ...(body.imageSimplified as Row) }
      if (body.profitAssumptions !== undefined) merged.profitAssumptions = { ...((merged.profitAssumptions as Row) || {}), ...(body.profitAssumptions as Row) }
      merged.storeId = body.storeId; merged.listingId = body.listingId; merged.updatedAt = s.tick()
      s.syncStates.set(k, merged as never)
      return json(200, { outcome: 'saved', state: structuredClone(merged) })
    }
    return json(404, { error: 'NOT_FOUND', message: `未实现 ${method} ${path}` })
  }) as typeof fetch

  return s
}

let activeScope = 'all'
const seedTempDirs: string[] = []

function makeStore(id: string, name: string, login = 'seller@example.com', sellerId = '待同步'): EbayStore {
  return {
    id, name, sellerId, publicStoreUrl: '', loginUsername: login, passwordSaved: true, marketplaceId: 'EBAY_US',
    status: 'CONNECTED', listingCount: 0, workspace: 'ebay'
  } as EbayStore
}

function seedLocalProduct(db: FakeDb, storeId: string, listingId: string, title?: string, localImageBytes?: Buffer): EbayLocalProduct {
  const input = makeSnapshotInput(storeId, listingId)
  if (title) input.listing.title = title
  const bytes = localImageBytes || Buffer.from(`default-local-image-for-${listingId}`)
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-media-seed-'))
  seedTempDirs.push(dir)
  const file = path.join(dir, `${listingId}.jpg`)
  fs.writeFileSync(file, bytes)
  input.media[0] = { ...input.media[0], remoteUrl: localImageBytes ? '' : input.media[0].remoteUrl, localPath: file, width: 1200, height: 1200, fileSize: bytes.length }
  return db.saveEbayLocalProductSnapshot(input)
}

describe('EbayCloudSyncService 服务端真源与跨机同步编排', () => {
  const tempDirs: string[] = []
  const makeMediaDir = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-media-sync-'))
    tempDirs.push(dir)
    return dir
  }
  afterEach(() => {
    for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true })
    for (const dir of seedTempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true })
  })
  beforeEach(() => { activeScope = 'all' })

  function buildMachine(server: FakeServer, store: EbayStore, mediaDir = makeMediaDir(), orgId = 'org-1') {
    const db = new FakeDb([store])
    const client = new EbayCloudClient({ baseUrl: 'http://server.local:47823', fetchImpl: server.fetchImpl, getAccessToken: () => 'tok-1' })
    const svc = new EbayCloudSyncService({ db, client, mediaRootDir: mediaDir })
    svc.setSession({ accessToken: 'tok-1', orgId, scopeKey: activeScope })
    return { db, client, svc, mediaDir }
  }

  it('两台电脑不同本机店名与本地 id 归并到同一云端店，图片落盘回填 localPath 并可跨机编辑', async () => {
    const server = createFakeServer()
    const localBytes = Buffer.from('local-manual-image-content-1234567890')
    const mac = buildMachine(server, makeStore('mac-local-store', '美国主店'))
    const win = buildMachine(server, makeStore('win-local-store', '砚都汽车店'))

    seedLocalProduct(mac.db, 'mac-local-store', 'L1', 'Mac Chair Title', localBytes)
    const macList = await mac.svc.listLocalProducts('mac-local-store')
    expect(macList).toHaveLength(1)
    expect(macList[0].storeId).toBe('mac-local-store')
    expect(macList[0].title).toBe('Mac Chair Title')
    expect(macList[0].snapshot.media[0].localPath).toBeTruthy()

    // Windows 端同帐号不同本机店名拉取：拿到同一条商品、本机 storeId、图片已下载到 Windows 本地目录
    const winList = await win.svc.listLocalProducts('win-local-store')
    expect(winList).toHaveLength(1)
    expect(winList[0].storeId).toBe('win-local-store')
    expect(winList[0].title).toBe('Mac Chair Title')
    const winMedia = winList[0].snapshot.media[0]
    expect(winMedia.downloadStatus).toBe('DOWNLOADED')
    expect(winMedia.localPath.startsWith(win.mediaDir)).toBe(true)
    expect(fs.readFileSync(winMedia.localPath).equals(localBytes)).toBe(true)
    expect(winMedia.localPath).not.toContain('mac-local-store')

    // Windows 编辑标题先写服务端，Mac 再拉取拿到最新
    await win.svc.updateLocalProduct(winList[0].id, {
      title: 'Windows Edited Chair', descriptionText: 'Nice chair', descriptionHtml: '', price: '45.00', currency: 'USD', media: winList[0].snapshot.media
    })
    const macAgain = await mac.svc.listLocalProducts('mac-local-store')
    expect(macAgain[0].title).toBe('Windows Edited Chair')
    expect(mac.db.getEbayLocalProducts('mac-local-store')[0].title).toBe('Windows Edited Chair')
    // 同一云端商品行而非两台电脑各建一行
    expect(server.products.size).toBe(1)
  })

  it('云端已有 storageKey 的图片经 sign-download 下载且本地哈希复用不重复下载，下载失败如实标 FAILED 并给第 N 张文案', async () => {
    const server = createFakeServer()
    const key = 'org-1/ebay/preloaded.jpg'
    const bytes = server.media.get(key)!
    // 直接种云端商品（不经 A 机）
    server.products.set('cs-org1-main|EBAY_US|L9', {
      id: 'clp-9', storeId: 'cs-org1-main', marketplaceId: 'EBAY_US', listingId: 'L9', categoryId: '', categoryName: '',
      title: 'Cloud Chair', status: 'READY', versionCount: 1, latestSnapshotId: 's9', downloadedAt: server.tick(), updatedAt: server.tick(),
      stageRemovedAt: '', extras: {}, contentHash: 'ch9',
      snapshot: {
        id: 's9', localProductId: 'clp-9', version: 1, sourceListing: makeListing('cs-org1-main', 'L9'),
        details: { imageUrls: [] }, media: [
          { id: 'm1', mediaType: 'IMAGE', sortOrder: 0, remoteUrl: '', storageKey: key, localPath: '', mimeType: 'image/jpeg', width: 1200, height: 1200, fileSize: bytes.length, sha256: 'h', downloadStatus: 'DOWNLOADED' },
          { id: 'm2', mediaType: 'IMAGE', sortOrder: 1, remoteUrl: '', storageKey: 'org-1/ebay/missing.jpg', localPath: '', mimeType: 'image/jpeg', width: 1200, height: 1200, fileSize: 10, sha256: 'h2', downloadStatus: 'DOWNLOADED' }
        ],
        completeness: 90, missingFields: [], contentHash: 'ch9', capturedAt: server.tick()
      }
    } as never)

    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))
    const list = await win.svc.listLocalProducts('win-store')
    expect(list).toHaveLength(1)
    expect(list[0].snapshot.media[0].downloadStatus).toBe('DOWNLOADED')
    expect(fs.existsSync(list[0].snapshot.media[0].localPath)).toBe(true)
    expect(list[0].snapshot.media[1].downloadStatus).toBe('FAILED')
    expect(list[0].snapshot.media[1].localPath).toBe('')
    expect(win.svc.getStatus().warnings.some(w => w.includes('第 2 张云端商品图片下载失败，本地尚未就绪'))).toBe(true)

    // 第二次拉取：第 1 张本地 sha256 相同不重复下载（统计 /media/ GET 次数不增长）
    const mediaGetsBefore = server.calls.filter(c => c.method === 'GET' && c.path.startsWith('/media/')).length
    await win.svc.listLocalProducts('win-store')
    const mediaGetsAfter = server.calls.filter(c => c.method === 'GET' && c.path.startsWith('/media/')).length
    expect(mediaGetsAfter - mediaGetsBefore).toBe(1) // 只有失败的第 2 张重试下载，第 1 张复用缓存
  })

  it('首次迁移后他机移出入选的行不在下次拉取被 firstSync 复活（含服务重启后）', async () => {
    const server = createFakeServer()
    const mediaDirA = makeMediaDir()
    const stateFile = path.join(mediaDirA, 'cloud-keys.json')
    const dbA = new FakeDb([makeStore('store-a', '美国主店')])
    const clientA = new EbayCloudClient({ baseUrl: 'http://server.local:47823', fetchImpl: server.fetchImpl, getAccessToken: () => 'tok-1' })
    const makeSvcA = () => {
      const s = new EbayCloudSyncService({ db: dbA, client: clientA, mediaRootDir: mediaDirA, stateFilePath: stateFile })
      s.setSession({ accessToken: 'tok-1', orgId: 'org-1', scopeKey: 'all' })
      return s
    }
    const svcA1 = makeSvcA()
    seedLocalProduct(dbA, 'store-a', 'L-keep')
    seedLocalProduct(dbA, 'store-a', 'L-remove')
    await svcA1.listLocalProducts('store-a')
    expect(server.products.size).toBe(2)

    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))
    const winRows = await win.svc.listLocalProducts('win-store')
    expect(winRows).toHaveLength(2)
    await win.svc.stageRemoveLocalProduct(winRows.find(r => r.listingId === 'L-remove')!.id)

    // 原实例拉取：L-remove 不复活，本地缓存也标移出
    const after1 = await svcA1.listLocalProducts('store-a')
    expect(after1.map(r => r.listingId)).toEqual(['L-keep'])
    expect(dbA.getEbayLocalProducts('store-a').map(r => r.listingId)).toEqual(['L-keep'])

    // 重启新实例（共享 stateFile）再次拉取也不复活
    const svcA2 = makeSvcA()
    const afterRestart = await svcA2.listLocalProducts('store-a')
    expect(afterRestart.map(r => r.listingId)).toEqual(['L-keep'])
  })

  it('断网写先拒绝且本机 SQLite 缓存完全不变；断网读展示本机缓存并标离线，恢复联网自动回到在线', async () => {
    const server = createFakeServer()
    const mac = buildMachine(server, makeStore('mac-store', '美国主店'))
    seedLocalProduct(mac.db, 'mac-store', 'L1', 'Original Title')
    const online = await mac.svc.listLocalProducts('mac-store')
    expect(mac.svc.getStatus().online).toBe(true)

    server.failMode = 'NETWORK'
    const beforeDb = JSON.stringify(mac.db.getEbayLocalProducts())
    await expect(mac.svc.updateLocalProduct(online[0].id, {
      title: 'Offline Edit', descriptionText: 'desc', descriptionHtml: '', price: '10', currency: 'USD', media: online[0].snapshot.media
    })).rejects.toThrow(EBAY_OFFLINE_WRITE_MESSAGE)
    await expect(mac.svc.saveOptimizationDraft(draftInput('mac-store', 'L1', 'Offline Draft'))).rejects.toThrow(EBAY_OFFLINE_WRITE_MESSAGE)
    expect(JSON.stringify(mac.db.getEbayLocalProducts())).toBe(beforeDb)

    const offlineList = await mac.svc.listLocalProducts('mac-store')
    expect(offlineList.map(p => p.listingId)).toEqual(['L1'])
    const status = mac.svc.getStatus()
    expect(status.online).toBe(false)
    expect(status.message).toBe(formatEbayOfflineBanner(status.lastSyncAt))
    expect(status.message).toContain('当前离线，展示本机缓存数据')
    expect(status.offlineCacheMessage).toContain('暂时连不上服务器，当前展示本机缓存数据')

    server.failMode = null
    const recovered = await mac.svc.listLocalProducts('mac-store')
    expect(recovered).toHaveLength(1)
    expect(mac.svc.getStatus().online).toBe(true)
    expect(mac.svc.getStatus().message).toBe('')
  })

  it('409 乐观锁保留云端对方修改并带固定文案，载入最新可拉到对方版本', async () => {
    const server = createFakeServer()
    const mac = buildMachine(server, makeStore('mac-store', '美国主店'))
    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))
    seedLocalProduct(mac.db, 'mac-store', 'L1')
    await mac.svc.listLocalProducts('mac-store')
    const winList = await win.svc.listLocalProducts('win-store')
    await win.svc.saveOptimizationDraft(draftInput('win-store', 'L1', 'Windows Winner Draft'))

    const macListBefore = await mac.svc.listOptimizationDrafts('mac-store')
    const macDraft = macListBefore[0]
    expect(macDraft.selectedTitle).toBe('Windows Winner Draft')

    // Mac 用陈旧 baseUpdatedAt 写入 → 409
    await expect(mac.svc.saveOptimizationDraft({ ...draftInput('mac-store', 'L1', 'Mac Stale Draft'), baseUpdatedAt: '2020-01-01T00:00:00.000Z' } as never))
      .rejects.toThrow(EBAY_VERSION_CONFLICT_MESSAGE)
    expect([...server.drafts.values()][0].selectedTitle).toBe('Windows Winner Draft')
    expect((await mac.svc.listOptimizationDrafts('mac-store'))[0].selectedTitle).toBe('Windows Winner Draft')
  })

  it('removeListingLocalCache 只清本机缓存、绝不调云端 DELETE；业务移出与草稿打回经云端真源跨机生效', async () => {
    const server = createFakeServer()
    const mac = buildMachine(server, makeStore('mac-store', '美国主店'))
    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))
    seedLocalProduct(mac.db, 'mac-store', 'L1')
    await mac.svc.listLocalProducts('mac-store')
    const winRows = await win.svc.listLocalProducts('win-store')
    expect(winRows).toHaveLength(1)

    mac.db.saveEbayListings('mac-store', [makeListing('mac-store', 'L1')])
    server.calls.length = 0
    mac.svc.removeListingLocalCache('mac-store', 'L1')
    expect(server.calls).toHaveLength(0)
    expect(mac.db.getEbayListings('mac-store')).toHaveLength(0)

    // 云端先写 meta / stageRemoved 再落本机缓存
    await win.svc.setLocalMeta(winRows[0].id, { draftQuantity: 7, draftQuantityAt: '2026-12-27T10:01:00.000Z' })
    const macAgain = await mac.svc.listLocalProducts('mac-store')
    expect(macAgain[0].draftQuantity).toBe(7)

    await win.svc.stageRemoveLocalProduct(winRows[0].id)
    expect((await mac.svc.listLocalProducts('mac-store'))).toHaveLength(0)

    // 打回优品 returnedAt 写云端草稿后另一台电脑拉取可见
    await win.svc.saveOptimizationDraft(draftInput('win-store', 'L1', 'Draft L1', { returnedAt: '2026-12-27T10:05:00.000Z' }))
    const macDrafts = await mac.svc.listOptimizationDrafts('mac-store')
    expect(macDrafts[0].returnedAt).toBe('2026-12-27T10:05:00.000Z')
  })

  it('listing-sync-states 图片采纳不伪造检查通过、利润假设字段级合并互不覆盖', async () => {
    const server = createFakeServer()
    const mac = buildMachine(server, makeStore('mac-store', '美国主店'))
    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))
    await mac.svc.saveListingSyncState({ storeId: 'mac-store', listingId: 'L1', imageSimplified: { selected: ['a'], finalImageInspectionPassed: true } })
    const winStates = await win.svc.listListingSyncStates('win-store')
    expect(winStates).toHaveLength(1)
    expect((winStates[0].imageSimplified as Row).finalImageInspectionPassed).toBeUndefined()

    await win.svc.saveListingSyncState({ storeId: 'win-store', listingId: 'L1', profitAssumptions: { shipping: 15 } })
    const macStates = await mac.svc.listListingSyncStates('mac-store')
    expect(macStates[0].imageSimplified).toMatchObject({ selected: ['a'] })
    expect(macStates[0].profitAssumptions).toEqual({ shipping: 15 })
  })

  it('标题阶段草稿、标题决策、内容优化记录与目录工作区均服务端优先并落本机缓存', async () => {
    const server = createFakeServer()
    const mac = buildMachine(server, makeStore('mac-store', '美国主店'))
    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))
    await mac.svc.listLocalProducts('mac-store')

    const stageInput: EbayTitleStageDraftInput = {
      storeId: 'mac-store', listingId: 'L1', source: 'ORIGINAL_FACTS', fingerprint: 'fp1', selectedTitle: 'Facts Title',
      result: { title: 'Facts Title' } as never, translations: { 'Facts Title': '中文' }
    }
    await mac.svc.saveTitleStageDraft(stageInput)
    const winStage = await win.svc.listTitleStageDrafts('win-store', 'L1')
    expect(winStage).toHaveLength(1)
    expect(winStage[0].selectedTitle).toBe('Facts Title')
    expect(win.db.getEbayTitleStageDrafts('win-store', 'L1')).toHaveLength(1)

    const decInput: EbayTitleDecisionInput = {
      storeId: 'mac-store', listingId: 'L1', researchSnapshotId: '', originalTitle: 'Orig', selectedTitle: 'Decided Title',
      selectedVariantId: 'SEARCH', variants: []
    } as never
    const dec = await mac.svc.saveTitleDecision(decInput, { passed: true } as unknown as EbayTitleAudit)
    expect(dec.storeId).toBe('mac-store')
    const winDec = await win.svc.getTitleDecision('win-store', 'L1')
    expect(winDec?.selectedTitle).toBe('Decided Title')

    const conInput: EbayContentOptimizationRecordInput = { storeId: 'mac-store', listingId: 'L1', selectedTitle: 'Decided Title', result: { descriptionHtml: '<p>x</p>' } as never }
    await mac.svc.saveContentOptimization(conInput)
    expect((await win.svc.getContentOptimization('win-store', 'L1'))?.selectedTitle).toBe('Decided Title')

    const cat: EbayStoreCategory = { storeId: 'mac-store', categoryId: 'c1', name: 'Chairs', parentCategoryId: '', level: 1, childCount: 0, listingCount: 1, sortOrder: 1, status: 'ACTIVE', syncedAt: server.tick() }
    await mac.svc.syncCategoriesToCloud('mac-store', [cat])
    const winCats = await win.svc.getCategoryWorkspace('win-store')
    expect(winCats.categories[0].storeId).toBe('win-store')
    expect(win.db.getEbayCategoryWorkspace('win-store').categories).toHaveLength(1)

    // listings 云端拉取映射本机 storeId
    server.listings.set('cs-org1-main|EBAY_US|L-ON', makeListing('cs-org1-main', 'L-ON') as never)
    const winListings = await win.svc.listListings('win-store')
    expect(winListings[0].storeId).toBe('win-store')
  })

  it('自动首同步 preserveStageRemoved 不复活云端已移除入选行并清理本机残留缓存', async () => {
    const server = createFakeServer()
    const mac = buildMachine(server, makeStore('mac-store', '美国主店'))
    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))

    seedLocalProduct(mac.db, 'mac-store', 'L-old')
    const macRows = await mac.svc.listLocalProducts('mac-store')
    await mac.svc.stageRemoveLocalProduct(macRows.find(r => r.listingId === 'L-old')!.id)
    expect(await mac.svc.listLocalProducts('mac-store')).toHaveLength(0)

    // Windows 本机残留一行时间更新的缓存，且 knownSynced 为空（重启/状态丢失）
    const staleInput = makeSnapshotInput('win-store', 'L-old')
    staleInput.capturedAt = '2026-12-28T09:00:00.000Z'
    staleInput.listing.updatedAt = staleInput.capturedAt
    win.db.saveEbayLocalProductSnapshot(staleInput)

    const winRows = await win.svc.listLocalProducts('win-store')
    expect(winRows).toEqual([])
    expect(win.db.getEbayLocalProducts('win-store')).toHaveLength(0)
    expect(server.products.get(server.pkey('cs-org1-main', 'EBAY_US', 'L-old'))?.stageRemovedAt).toBeTruthy()

    const pushCount = server.calls.filter(c => c.path.startsWith('/api/ebay/local-products/sync-snapshots')).length
    await win.svc.listLocalProducts('win-store')
    expect(server.calls.filter(c => c.path.startsWith('/api/ebay/local-products/sync-snapshots')).length).toBe(pushCount)
  })

  it('removeLocalProduct 遇云端 404（他机已删）仍完成本机缓存与媒体清理并返回成功', async () => {
    const server = createFakeServer()
    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))
    seedLocalProduct(win.db, 'win-store', 'L-del')
    const rows = await win.svc.listLocalProducts('win-store')
    expect(rows).toHaveLength(1)
    const localDir = path.join(win.mediaDir, 'win-store', 'L-del', 'cloud')
    expect(fs.existsSync(localDir)).toBe(true)

    server.products.delete(server.pkey('cs-org1-main', 'EBAY_US', 'L-del'))
    await expect(win.svc.removeLocalProduct(rows[0].id)).resolves.toBe(true)
    expect(win.db.getEbayLocalProducts('win-store')).toHaveLength(0)
    expect(fs.existsSync(path.join(win.mediaDir, 'win-store', 'L-del'))).toBe(false)
  })

  it('listListings 拒绝用更旧的云端缓存覆盖本机较新列表，云端更新时才覆盖', async () => {
    const server = createFakeServer()
    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))
    win.db.saveEbayListings('win-store', [makeListing('win-store', 'L-LOCAL', { updatedAt: '2026-12-28T09:00:00.000Z' })])
    server.listings.set('cs-org1-main|EBAY_US|L-CLOUD', makeListing('cs-org1-main', 'L-CLOUD', { updatedAt: '2026-07-28T00:00:00.000Z' }) as never)

    const first = await win.svc.listListings('win-store')
    expect(first.map(l => l.listingId)).toEqual(['L-LOCAL'])

    server.listings.set('cs-org1-main|EBAY_US|L-CLOUD', makeListing('cs-org1-main', 'L-CLOUD', { updatedAt: '2026-12-29T09:00:00.000Z' }) as never)
    const second = await win.svc.listListings('win-store')
    expect(second.map(l => l.listingId)).toEqual(['L-CLOUD'])
    expect(win.db.getEbayListings('win-store').map(l => l.listingId)).toEqual(['L-CLOUD'])
  })

  it('目录同步结果先写服务端真源（映射云端 storeId），返回云端同步统计', async () => {
    const server = createFakeServer()
    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))
    const product = {
      url: 'https://www.ebay.com/itm/L-DIR-1', listingId: 'L-DIR-1', title: 'Real Chair L-DIR-1', originalTitle: 'Real Chair L-DIR-1',
      originalTitleVerified: true, titleSource: 'EBAY_STORE_LINK' as const, imageUrl: 'https://i.ebayimg.com/L-DIR-1.jpg',
      price: '59.99', currency: 'USD', categoryId: '42344395010', categoryName: 'Automobile parts'
    }
    const scans = [{ categoryId: '42344395010', categoryName: 'Automobile parts', expected: 1, found: 1, complete: true, listingIds: ['L-DIR-1'], error: '' }]

    const res = await win.svc.saveDirectorySyncToCloud('win-store', { marketplaceId: 'EBAY_US', products: [product], scans, errors: [] })

    expect(res.cloudWritten).toBe(true)
    expect(res.result).toMatchObject({ runId: 'cloud-dir-run-1', storeId: 'cs-org1-main', imported: 1, total: 1 })
    const dirCalls = server.calls.filter(c => c.path === '/api/ebay/stores/cs-org1-main/directory-sync' && c.method === 'POST')
    expect(dirCalls).toHaveLength(1)
    expect((dirCalls[0].body as Row).products).toHaveLength(1)
    expect(server.listings.get('cs-org1-main|EBAY_US|L-DIR-1')).toMatchObject({ storeId: 'cs-org1-main', categoryId: '42344395010', status: 'ACTIVE' })
  })

  it('目录同步写服务端网络失败时抛中文拒绝且不写本机 SQLite 缓存', async () => {
    const server = createFakeServer()
    const win = buildMachine(server, makeStore('win-store', '砚都汽车店'))
    server.failMode = 'NETWORK'
    const product = {
      url: 'https://www.ebay.com/itm/L-DIR-2', listingId: 'L-DIR-2', title: 'Real Chair L-DIR-2', originalTitle: 'Real Chair L-DIR-2',
      originalTitleVerified: true, titleSource: 'EBAY_STORE_LINK' as const, imageUrl: '', price: '19.99', currency: 'USD',
      categoryId: '42344395010', categoryName: 'Automobile parts'
    }

    await expect(win.svc.saveDirectorySyncToCloud('win-store', {
      marketplaceId: 'EBAY_US', products: [product],
      scans: [{ categoryId: '42344395010', categoryName: 'Automobile parts', expected: 1, found: 1, complete: true, listingIds: ['L-DIR-2'], error: '' }],
      errors: []
    })).rejects.toThrow(EBAY_OFFLINE_WRITE_MESSAGE)

    expect(win.db.getEbayListings('win-store')).toHaveLength(0)
  })

  it('缺 externalStoreKey 店铺保持本机独立展示且不算断网离线；401 抛会话过期、403 越店给权限指引不回退缓存', async () => {
    const server = createFakeServer()
    const localDb = new FakeDb([makeStore('nk-store', '缺身份店', '', '待同步')])
    seedLocalProduct(localDb, 'nk-store', 'LOCAL-1')
    const client = new EbayCloudClient({ baseUrl: 'http://server.local:47823', fetchImpl: server.fetchImpl, getAccessToken: () => 'tok-1' })
    const svc = new EbayCloudSyncService({ db: localDb, client, mediaRootDir: makeMediaDir() })
    svc.setSession({ accessToken: 'tok-1', orgId: 'org-1', scopeKey: 'all' })
    server.calls.length = 0
    const rows = await svc.listLocalProducts('nk-store')
    expect(rows).toHaveLength(1)
    expect(server.calls).toHaveLength(0)
    expect(svc.getStatus().online).toBe(true)
    expect(svc.getStatus().warnings).toContain(EBAY_STORE_KEY_MISSING_MESSAGE)

    const keyed = buildMachine(server, makeStore('mac-store', '美国主店'))
    seedLocalProduct(keyed.db, 'mac-store', 'L1')
    server.failMode = '401'
    await expect(keyed.svc.listLocalProducts('mac-store')).rejects.toMatchObject({ message: 'SERVER_SESSION_EXPIRED' })
    server.failMode = '403'
    await expect(keyed.svc.listLocalProducts('mac-store')).rejects.toThrow(EBAY_STORE_FORBIDDEN_MESSAGE)
  })

  it('切换组织 orgId / storeScope 清空映射与版本缓存，不串组织数据', async () => {
    const server = createFakeServer()
    const shared = buildMachine(server, makeStore('mac-store', '美国主店'), makeMediaDir(), 'org-1')
    seedLocalProduct(shared.db, 'mac-store', 'L1', 'Org1 Chair')
    await shared.svc.listLocalProducts('mac-store')
    expect([...server.products.keys()].some(k => k.startsWith('cs-org1-main|'))).toBe(true)

    // 切到 org-2：重新 cloud-resolve 得到 cs-org2-main，不得读到 org-1 云端店的数据
    server.products.set('cs-org2-main|EBAY_US|L-ORG2', {
      id: 'clp-org2', storeId: 'cs-org2-main', marketplaceId: 'EBAY_US', listingId: 'L-ORG2', categoryId: '', categoryName: '',
      title: 'Org2 Cloud Chair', status: 'READY', versionCount: 1, latestSnapshotId: 's-org2', downloadedAt: server.tick(), updatedAt: server.tick(),
      stageRemovedAt: '', extras: {}, contentHash: 'ch-org2',
      snapshot: {
        id: 's-org2', localProductId: 'clp-org2', version: 1, sourceListing: makeListing('cs-org2-main', 'L-ORG2'),
        details: { imageUrls: [] }, media: [], completeness: 90, missingFields: [], contentHash: 'ch-org2', capturedAt: server.tick()
      }
    } as never)
    shared.svc.setSession({ accessToken: 'tok-2', orgId: 'org-2', scopeKey: 'all' })
    const org2List = await shared.svc.listLocalProducts('mac-store')
    expect(org2List.map(p => p.title)).toContain('Org2 Cloud Chair')
    expect(org2List.every(p => !p.listingId.startsWith('L-ORG2') || p.id !== '')).toBe(true)
    expect(server.products.get('cs-org1-main|EBAY_US|L1')?.title).toBe('Org1 Chair')
    expect(server.products.get('cs-org2-main|EBAY_US|L-ORG2')?.title).toBe('Org2 Cloud Chair')
  })

  it('定时发布云端复核：云端草稿打回、已上架或网络失败均跳过本次自动发布', async () => {
    const server = createFakeServer()
    const mac = buildMachine(server, makeStore('mac-store', '美国主店'))
    seedLocalProduct(mac.db, 'mac-store', 'L1')
    const rows = await mac.svc.listLocalProducts('mac-store')
    const product = rows[0]

    await mac.svc.saveOptimizationDraft(draftInput('mac-store', 'L1', 'Publish Draft'))
    expect(await mac.svc.shouldSkipScheduledPublish(product)).toBe(false)

    await mac.svc.saveOptimizationDraft(draftInput('mac-store', 'L1', 'Publish Draft', { returnedAt: server.tick() }))
    expect(await mac.svc.shouldSkipScheduledPublish(product)).toBe(true)

    server.failMode = 'NETWORK'
    expect(await mac.svc.shouldSkipScheduledPublish(product)).toBe(true)
  })
})

describe('EbayCloudSyncService 成员归属独享（ownerUserId 过滤与无主认领）', () => {
  function buildOwnerMachine(server: FakeServer, userId: string, dir: string) {
    const store = makeStore('mac-store', '美国主店')
    const db = new FakeDb([store])
    const client = new EbayCloudClient({ baseUrl: 'http://server.local:47823', fetchImpl: server.fetchImpl, getAccessToken: () => 'tok-1' })
    const svc = new EbayCloudSyncService({ db, client, mediaRootDir: dir, stateFilePath: `${dir}/sync-state.json` })
    svc.setSession({ accessToken: 'tok-1', orgId: 'org-1', scopeKey: 'all', userId })
    return { db, client, svc }
  }

  it('传 userId 后只见本人行与无主认领行，远端全集对账不误墓碑他人行；换账号互不可见；空 userId 不过滤', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-owner-a-'))
    const server = createFakeServer()
    const a = buildOwnerMachine(server, 'user-a', dir)
    const own = seedLocalProduct(a.db, 'mac-store', 'PALLET-wp1~user-a', 'Mine A')
    a.db.setEbayLocalProductOwner(own.id, 'user-a')
    const legacy = seedLocalProduct(a.db, 'mac-store', 'LEGACY-UNOWNED', 'Legacy Shared')

    // 云端预置一条属于 user-b 的行
    server.products.set('cs-org1-main|EBAY_US|PALLET-wp2~user-b', {
      id: 'clp-b', storeId: 'cs-org1-main', marketplaceId: 'EBAY_US', listingId: 'PALLET-wp2~user-b',
      categoryId: '11450', categoryName: 'Chairs', title: 'Mine B', status: 'READY', versionCount: 1,
      latestSnapshotId: 'snap-b', downloadedAt: server.tick(), updatedAt: server.tick(), stageRemovedAt: '',
      extras: { ownerUserId: 'user-b' },
      snapshot: {
        id: 'snap-b', localProductId: 'clp-b', version: 1, sourceListing: makeListing('cs-org1-main', 'PALLET-wp2~user-b'),
        details: { imageUrls: [] }, media: [], completeness: 90, missingFields: [], contentHash: 'ch-b', capturedAt: server.tick()
      } as never
    } as never)

    const listA = await a.svc.listLocalProducts('mac-store')
    const idsA = listA.map(p => p.listingId)
    expect(idsA).toContain('PALLET-wp1~user-a')
    expect(idsA).toContain('LEGACY-UNOWNED')
    expect(idsA).not.toContain('PALLET-wp2~user-b')
    expect(a.db.getEbayLocalProducts('mac-store').find(r => r.listingId === 'LEGACY-UNOWNED')?.ownerUserId).toBe('user-a')
    expect(server.products.get('cs-org1-main|EBAY_US|LEGACY-UNOWNED')?.extras.ownerUserId).toBe('user-a')
    // user-b 的云端行写进本机缓存但按归属打标，不被过滤逻辑当作「云端已删除」误移出
    expect(a.db.getEbayLocalProducts('mac-store').find(r => r.listingId === 'PALLET-wp2~user-b')).toMatchObject({ ownerUserId: 'user-b' })

    // 同账号换机：新机器同 userId 能看到 user-a 的云端行，看不到 user-b 的行
    const dirA2 = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-owner-a2-'))
    const a2 = buildOwnerMachine(server, 'user-a', dirA2)
    const listA2 = await a2.svc.listLocalProducts('mac-store')
    expect(listA2.map(p => p.listingId)).toContain('PALLET-wp1~user-a')
    expect(listA2.map(p => p.listingId)).not.toContain('PALLET-wp2~user-b')

    // 同机切换账号为 user-b：只看到自己的行（setSession 的 userId 变更触发缓存清理）
    a.svc.setSession({ userId: 'user-b', scopeKey: 'all:user-b' })
    const listBOnAMachine = await a.svc.listLocalProducts('mac-store')
    expect(listBOnAMachine.map(p => p.listingId)).toEqual(['PALLET-wp2~user-b'])

    fs.rmSync(dir, { recursive: true, force: true })
    fs.rmSync(dirA2, { recursive: true, force: true })
  })
})
