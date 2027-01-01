import { randomUUID } from 'node:crypto'
import type { Prisma, PrismaClient } from '@prisma/client'
import { prisma } from '../../lib/prisma.js'
import { httpError } from '../../lib/errors.js'
import { ComplianceRepository } from '../compliance/repository.js'
import { complianceCheckFingerprint } from '../compliance/engine.js'
import type { ComplianceCheckRequest } from '../compliance/types.js'
import { ebayCountryForMarketplace, rebuildEbayImageVisualReport, uniqueEbayImages } from './utils.js'
import {
  EBAY_VERSION_CONFLICT_MESSAGE,
  computeEbayExternalStoreKey,
  isEbayOptimisticConflict,
  normalizeEbayLocalProductExtras,
  normalizeEbayMarketplaceId,
  shouldAcceptFirstSyncSnapshot,
  stripEbayMediaLocalPaths
} from './cloudSync.js'
import type { EbayLocalProductExtrasData, EbayLocalProductRowExtras } from './cloudSync.js'
import type {
  EbayAcceptanceBatch,
  EbayCategoryChange,
  EbayCategorySyncSummary,
  EbayCategoryWorkspace,
  EbayCollectedProduct,
  EbayCollectionImportResult,
  EbayContentOptimizationRecord,
  EbayContentOptimizationRecordInput,
  EbayDirectoryProductScanCategory,
  EbayDirectoryProductSyncCheckpoint,
  EbayDirectoryProductSyncResult,
  EbayImageVisualInspectionReport,
  EbayImageVisualReviewInput,
  EbayListing,
  EbayListingsReportImportResult,
  EbayLocalProduct,
  EbayLocalProductRowMetaPatch,
  EbayLocalProductSnapshot,
  EbayLocalProductSnapshotInput,
  EbayMarketResearchDecisionRequest,
  EbayMarketResearchSnapshot,
  EbayOptimizationDraft,
  EbayOptimizationDraftInput,
  EbayProductSyncChange,
  EbayProductSyncCheckpointData,
  EbayProductSyncRun,
  EbayProductDetails,
  EbayPublishComplianceValidation,
  EbayPublishTask,
  EbayStore,
  EbayStoreCategory,
  EbayTitleDecision,
  EbayTitleDecisionInput,
  EbayTitleStageDraftRecord,
  EbayTitleHandoff,
  EbayUploadLedgerEntryInput,
  EbayUploadLedgerRecord
} from './types.js'

type Db = PrismaClient | Prisma.TransactionClient

function toJsonValue(value: unknown): Prisma.JsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.JsonValue
}

function toJsonObject(value: unknown): Prisma.JsonObject {
  return (toJsonValue(value) || {}) as Prisma.JsonObject
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const CHECKPOINT_ACTIVE_STATUSES = ['RUNNING', 'PAUSED', 'INTERRUPTED', 'NEEDS_ATTENTION']

/**
 * eBay 域仓储：从 AppDatabase.ts eBay 段（原 1574-2257 行）忠实移植。
 * 差异：全部查询强制 orgId 过滤；JSON 列由 Prisma Json 原生承载；
 * BEGIN IMMEDIATE → prisma.$transaction；多语句写操作包裹事务保证多用户下的原子性。
 * 范围：仅数据层。浏览器动作留客户端；AI 调用走 AI 网关；令牌记录不下发（无读取端点）。
 */
export class EbayRepository {
  constructor(
    private readonly orgId: string,
    private readonly db: Db = prisma
  ) {}

  /** 在事务中执行；若当前实例已处于事务则直接复用 */
  private inTx<T>(fn: (repo: EbayRepository) => Promise<T>): Promise<T> {
    if (this.db !== prisma) return fn(this)
    return prisma.$transaction(tx => fn(new EbayRepository(this.orgId, tx)), { timeout: 30000 })
  }

  // ---------------------------------------------------------------- 店铺扩展

  async getEbayStores(): Promise<EbayStore[]> {
    const stores = await this.db.ebayStore.findMany({ where: { orgId: this.orgId, mergedIntoStoreId: null }, orderBy: { createdAt: 'asc' } })
    if (!stores.length) return []
    const storeIds = stores.map(store => store.id)
    const credentials = await this.db.marketplaceAccountCredential.findMany({
      where: { orgId: this.orgId, accountId: { in: storeIds.map(id => `ebay:${id}`) } }
    })
    const credentialMap = new Map(credentials.map(row => [row.accountId, row]))
    const counts = await this.db.ebayListing.groupBy({
      by: ['storeId'],
      where: { orgId: this.orgId, storeId: { in: storeIds }, status: 'ACTIVE' },
      _count: { _all: true }
    })
    const countMap = new Map(counts.map(row => [row.storeId, row._count._all]))
    return stores.map(store => {
      const credential = credentialMap.get(`ebay:${store.id}`)
      return {
        id: store.id,
        name: store.name,
        sellerId: store.sellerId,
        publicStoreUrl: store.publicStoreUrl || '',
        publicStoreVerifiedAt: store.publicStoreVerifiedAt || undefined,
        loginUsername: credential?.username || '',
        passwordSaved: Boolean(credential?.encryptedPassword),
        marketplaceId: store.marketplaceId,
        status: store.status as EbayStore['status'],
        lastSyncAt: store.lastSyncAt || undefined,
        syncError: store.syncError || undefined,
        listingCount: countMap.get(store.id) || 0,
        externalStoreKey: store.externalStoreKey || undefined
      }
    })
  }

  /**
   * 跨机解析同一家 eBay 店：按稳定 externalStoreKey 归一（登录名优先、sellerId 兜底），
   * 多台机器各自建的本地不同名店铺非破坏归并到同一主店（主店取有权限候选中最早创建者）。
   * 非破坏：loser 行只标 mergedIntoStoreId、externalStoreKey 置空，不物理删除店铺或凭据。
   */
  async resolveEbayCloudStore(input: {
    name: string
    loginUsername?: string
    sellerId?: string
    marketplaceId?: string
    canCreate: boolean
    storeScope: string[] | null
  }): Promise<EbayStore> {
    const key = computeEbayExternalStoreKey({ loginUsername: input.loginUsername, sellerId: input.sellerId, marketplaceId: input.marketplaceId })
    if (!key) throw httpError(400, 'EXTERNAL_STORE_KEY_MISSING', '该店铺缺少 eBay 登录帐号或卖家 ID，暂不能跨机同步，请补全店铺登录信息')

    const allStores = await this.db.ebayStore.findMany({ where: { orgId: this.orgId } })
    const storeById = new Map(allStores.map(store => [store.id, store]))
    const credentials = allStores.length
      ? await this.db.marketplaceAccountCredential.findMany({ where: { orgId: this.orgId, accountId: { in: allStores.map(store => `ebay:${store.id}`) } } })
      : []
    const credentialMap = new Map(credentials.map(row => [row.accountId, row]))

    const effectiveKeyOf = (store: (typeof allStores)[number]): string | null =>
      store.externalStoreKey || computeEbayExternalStoreKey({
        loginUsername: credentialMap.get(`ebay:${store.id}`)?.username,
        sellerId: store.sellerId,
        marketplaceId: store.marketplaceId
      })

    const rootOf = (start: (typeof allStores)[number]) => {
      let current = start
      for (let hop = 0; hop < 10 && current.mergedIntoStoreId; hop++) {
        const next = storeById.get(current.mergedIntoStoreId)
        if (!next || next.id === current.id) break
        current = next
      }
      return current
    }

    const rootMap = new Map<string, (typeof allStores)[number]>()
    for (const store of allStores) {
      if (effectiveKeyOf(store) !== key) continue
      const root = rootOf(store)
      if (!root.mergedIntoStoreId) rootMap.set(root.id, root)
    }
    const activeRoots = Array.from(rootMap.values())

    if (!activeRoots.length) {
      if (!input.canCreate) throw httpError(403, 'STORE_CREATE_FORBIDDEN', '当前帐号没有新建店铺权限，请联系主帐号同步店铺或开通权限')
      const id = randomUUID()
      try {
        await this.db.ebayStore.create({
          data: {
            id,
            orgId: this.orgId,
            name: (input.name || '').trim() || 'eBay 店铺',
            sellerId: input.sellerId?.trim() || '待同步',
            marketplaceId: normalizeEbayMarketplaceId(input.marketplaceId),
            status: 'PENDING',
            externalStoreKey: key
          }
        })
        return await this.requireStoreDto(id)
      } catch (error) {
        if ((error as { code?: string }).code !== 'P2002') throw error
        const raced = await this.db.ebayStore.findFirst({ where: { orgId: this.orgId, externalStoreKey: key } })
        if (raced) return this.requireStoreDto(rootOf(raced).id)
        throw error
      }
    }

    const pool = input.storeScope === null ? activeRoots : activeRoots.filter(store => input.storeScope!.includes(store.id))
    if (!pool.length) throw httpError(403, 'STORE_ACCESS_DENIED', '当前帐号未被授权操作该店铺，请联系主帐号在成员管理中开通店铺权限')

    pool.sort((a, b) => {
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      return diff !== 0 ? diff : a.id.localeCompare(b.id)
    })
    const winner = pool[0]!
    const losers = pool.slice(1)
    const loserMap = new Map<string, (typeof allStores)[number]>(losers.map(store => [store.id, store]))
    for (const store of allStores) {
      if (store.mergedIntoStoreId && !loserMap.has(store.id) && rootOf(store).id === winner.id && effectiveKeyOf(store) === key) {
        loserMap.set(store.id, store)
      }
    }

    await this.inTx(async repo => {
      for (const loser of loserMap.values()) {
        await repo.consolidateStoreIntoWinner(winner.id, loser.id)
        if (!loser.mergedIntoStoreId || loser.externalStoreKey) {
          await repo.db.ebayStore.update({
            where: { id: loser.id },
            data: { externalStoreKey: null, mergedIntoStoreId: winner.id }
          })
        }
      }
      await repo.db.ebayStore.update({ where: { id: winner.id }, data: { externalStoreKey: key } })
    })

    return this.requireStoreDto(winner.id)
  }

  /** 已归并店铺的行读取/写入统一落到根店，兼容尚未刷新本地店铺映射的旧客户端 */
  private async resolveStoreRootId(storeId: string): Promise<string> {
    let currentId = storeId
    for (let hop = 0; hop < 10; hop++) {
      const row = await this.db.ebayStore.findFirst({ where: { id: currentId, orgId: this.orgId }, select: { mergedIntoStoreId: true } })
      if (!row?.mergedIntoStoreId || row.mergedIntoStoreId === currentId) break
      currentId = row.mergedIntoStoreId
    }
    return currentId
  }

  private async requireStoreDto(storeId: string): Promise<EbayStore> {
    const found = (await this.getEbayStores()).find(store => store.id === storeId)
    if (found) return found
    const row = await this.db.ebayStore.findFirst({ where: { id: storeId, orgId: this.orgId } })
    if (!row) throw httpError(404, 'STORE_NOT_FOUND', '店铺不存在')
    const credential = await this.db.marketplaceAccountCredential.findFirst({ where: { accountId: `ebay:${row.id}` } })
    return {
      id: row.id, name: row.name, sellerId: row.sellerId, publicStoreUrl: row.publicStoreUrl || '',
      publicStoreVerifiedAt: row.publicStoreVerifiedAt || undefined, loginUsername: credential?.username || '',
      passwordSaved: Boolean(credential?.encryptedPassword), marketplaceId: row.marketplaceId,
      status: row.status as EbayStore['status'], listingCount: 0, externalStoreKey: row.externalStoreKey || undefined
    }
  }

  /** 在事务仓储实例上把 loser 店铺业务资产并入 winner（重复项新者胜），不调用 store.manage 等越权写接口 */
  private async consolidateStoreIntoWinner(winnerId: string, loserId: string): Promise<void> {
    if (winnerId === loserId) return
    const orgId = this.orgId

    const loserProducts = await this.db.ebayLocalProduct.findMany({ where: { orgId, storeId: loserId } })
    for (const lLp of loserProducts) {
      const wLp = await this.db.ebayLocalProduct.findFirst({
        where: { orgId, storeId: winnerId, marketplaceId: lLp.marketplaceId, listingId: lLp.listingId }
      })
      if (!wLp) {
        await this.db.ebayLocalProduct.update({ where: { id: lLp.id }, data: { storeId: winnerId } })
        const snapshots = await this.db.ebayLocalProductSnapshot.findMany({ where: { orgId, localProductId: lLp.id } })
        for (const snap of snapshots) {
          const payload = isRecord(snap.payload) ? { ...snap.payload } : {}
          const listing = isRecord(payload.sourceListing) ? { ...payload.sourceListing, storeId: winnerId } : payload.sourceListing
          payload.sourceListing = listing
          await this.db.ebayLocalProductSnapshot.update({ where: { id: snap.id }, data: { payload: toJsonObject(payload) } })
        }
      } else {
        if (isEbayOptimisticConflict(String(lLp.updatedAt), String(wLp.updatedAt)) && lLp.latestSnapshotId) {
          const lSnap = await this.db.ebayLocalProductSnapshot.findFirst({ where: { id: lLp.latestSnapshotId } })
          if (lSnap) {
            const snapshotId = randomUUID()
            const version = wLp.versionCount + 1
            const basePayload = isRecord(lSnap.payload) ? lSnap.payload : {}
            const listing = isRecord(basePayload.sourceListing) ? { ...basePayload.sourceListing, storeId: winnerId } : undefined
            const snapshotPayload = { ...basePayload, ...(listing ? { sourceListing: listing } : {}), id: snapshotId, localProductId: wLp.id, version }
            await this.db.ebayLocalProductSnapshot.create({
              data: { id: snapshotId, orgId, localProductId: wLp.id, version, payload: toJsonObject(snapshotPayload), contentHash: lSnap.contentHash, capturedAt: lSnap.capturedAt }
            })
            const mediaRows = await this.db.ebayLocalProductMedia.findMany({ where: { orgId, snapshotId: lSnap.id } })
            if (mediaRows.length) {
              await this.db.ebayLocalProductMedia.createMany({
                data: mediaRows.map(row => ({
                  id: randomUUID(), mediaKey: row.mediaKey, orgId, snapshotId, mediaType: row.mediaType,
                  sortOrder: row.sortOrder, remoteUrl: row.remoteUrl, localPath: '', mimeType: row.mimeType,
                  width: row.width, height: row.height, fileSize: row.fileSize || 0, sha256: row.sha256, downloadStatus: row.downloadStatus
                }))
              })
            }
            await this.db.ebayLocalProduct.update({
              where: { id: wLp.id },
              data: {
                categoryId: lLp.categoryId, categoryName: lLp.categoryName, title: lLp.title, status: lLp.status,
                versionCount: version, latestSnapshotId: snapshotId, downloadedAt: lLp.downloadedAt, updatedAt: lLp.updatedAt,
                extras: toJsonValue(lLp.extras ?? wLp.extras ?? {}) as Prisma.InputJsonValue
              }
            })
          }
        }
        await this.db.ebayLocalProduct.delete({ where: { id: lLp.id } })
      }
    }

    interface SimpleRowDelegate {
      findMany: (args?: Record<string, unknown>) => Promise<Array<Record<string, any>>>
      findFirst: (args?: Record<string, unknown>) => Promise<Record<string, any> | null>
      update: (args: Record<string, unknown>) => Promise<unknown>
      delete: (args: Record<string, unknown>) => Promise<unknown>
    }
    const draftPairs: Array<{ model: SimpleRowDelegate; matchSource: boolean }> = [
      { model: this.db.ebayOptimizationDraft as unknown as SimpleRowDelegate, matchSource: false },
      { model: this.db.ebayTitleDecision as unknown as SimpleRowDelegate, matchSource: false },
      { model: this.db.ebayContentOptimizationRecord as unknown as SimpleRowDelegate, matchSource: false },
      { model: this.db.ebayTitleStageDraft as unknown as SimpleRowDelegate, matchSource: true }
    ]
    for (const { model, matchSource } of draftPairs) {
      const loserRows = await model.findMany({ where: { orgId, storeId: loserId } })
      for (const lRow of loserRows) {
        const whereWinner: Record<string, unknown> = { orgId, storeId: winnerId, listingId: lRow.listingId }
        if (matchSource) whereWinner.source = lRow.source
        const wRow = await model.findFirst({ where: whereWinner })
        const fixPayload = (raw: unknown, rowId: string) => {
          const p: Record<string, unknown> = isRecord(raw) ? { ...raw } : {}
          p.storeId = winnerId
          if (typeof p.id === 'string') p.id = rowId
          if (isRecord(p.listing)) p.listing = { ...p.listing, storeId: winnerId }
          return toJsonObject(p)
        }
        const lNewer = wRow ? isEbayOptimisticConflict(String(lRow.updatedAt), String(wRow.updatedAt)) : false
        if (!wRow) {
          await model.update({ where: { id: lRow.id }, data: { storeId: winnerId, payload: fixPayload(lRow.payload, String(lRow.id)) } })
        } else {
          if (lNewer) {
            const data: Record<string, unknown> = { payload: fixPayload(lRow.payload, String(wRow.id)), updatedAt: lRow.updatedAt }
            if (lRow.status !== undefined) data.status = lRow.status
            if (lRow.selectedTitle !== undefined) data.selectedTitle = lRow.selectedTitle
            if (lRow.fingerprint !== undefined) data.fingerprint = lRow.fingerprint
            await model.update({ where: { id: wRow.id }, data })
          }
          await model.delete({ where: { id: lRow.id } })
        }
      }
    }

    const loserListings = await this.db.ebayListing.findMany({ where: { orgId, storeId: loserId } })
    for (const lL of loserListings) {
      const wL = await this.db.ebayListing.findFirst({
        where: { orgId, storeId: winnerId, marketplaceId: lL.marketplaceId, listingId: lL.listingId }
      })
      if (!wL) {
        const payload = isRecord(lL.payload) ? { ...lL.payload, storeId: winnerId } : lL.payload
        await this.db.ebayListing.update({ where: { id: lL.id }, data: { storeId: winnerId, payload: toJsonObject(payload) } })
      } else {
        if (isEbayOptimisticConflict(String(lL.updatedAt), String(wL.updatedAt))) {
          const payload = isRecord(lL.payload) ? { ...lL.payload, id: wL.id, storeId: winnerId } : lL.payload
          await this.db.ebayListing.update({
            where: { id: wL.id },
            data: {
              sku: lL.sku, title: lL.title, price: lL.price, currency: lL.currency, quantity: lL.quantity,
              imageUrl: lL.imageUrl, categoryId: lL.categoryId, categoryName: lL.categoryName,
              status: lL.status, viewUrl: lL.viewUrl, updatedAt: lL.updatedAt, payload: toJsonObject(payload)
            }
          })
        }
        await this.db.ebayListing.delete({ where: { id: lL.id } })
      }
    }

    const loserSyncStates = await this.db.ebayListingSyncState.findMany({ where: { orgId, storeId: loserId } })
    for (const lS of loserSyncStates) {
      const wS = await this.db.ebayListingSyncState.findFirst({ where: { orgId, storeId: winnerId, listingId: lS.listingId } })
      if (!wS) {
        await this.db.ebayListingSyncState.update({ where: { id: lS.id }, data: { storeId: winnerId } })
      } else {
        const lNewer = isEbayOptimisticConflict(String(lS.updatedAt), String(wS.updatedAt))
        const merged = lNewer
          ? { ...(isRecord(wS.payload) ? wS.payload : {}), ...(isRecord(lS.payload) ? lS.payload : {}) }
          : { ...(isRecord(lS.payload) ? lS.payload : {}), ...(isRecord(wS.payload) ? wS.payload : {}) }
        await this.db.ebayListingSyncState.update({
          where: { id: wS.id },
          data: { payload: toJsonObject(merged), updatedAt: lNewer ? lS.updatedAt : wS.updatedAt }
        })
        await this.db.ebayListingSyncState.delete({ where: { id: lS.id } })
      }
    }

    const loserGrants = await this.db.userStoreGrant.findMany({ where: { storeId: loserId } })
    for (const grant of loserGrants) {
      const existing = await this.db.userStoreGrant.findFirst({ where: { userId: grant.userId, storeId: winnerId } })
      const loserKey = { userId_storeId: { userId: grant.userId, storeId: loserId } }
      if (existing) await this.db.userStoreGrant.delete({ where: loserKey })
      else await this.db.userStoreGrant.update({ where: loserKey, data: { storeId: winnerId } })
    }
  }

  private async requireStore(storeId: string) {
    const store = await this.db.ebayStore.findFirst({ where: { id: storeId, orgId: this.orgId }, select: { id: true } })
    if (!store) throw httpError(404, 'STORE_NOT_FOUND', '店铺不存在')
    return store
  }

  async createEbayStore(name: string, username: string, encryptedPassword: string, marketplaceId = 'EBAY_US'): Promise<EbayStore> {
    const id = randomUUID()
    const now = new Date().toISOString()
    const externalStoreKey = computeEbayExternalStoreKey({ loginUsername: username, marketplaceId })
    if (externalStoreKey) {
      const existing = await this.db.ebayStore.findFirst({ where: { orgId: this.orgId, externalStoreKey, mergedIntoStoreId: null } })
      if (existing) {
        const dto = (await this.getEbayStores()).find(item => item.id === existing.id)
        if (dto) return dto
      }
    }
    await this.inTx(async repo => {
      await repo.db.ebayStore.create({
        data: { id, orgId: repo.orgId, name, sellerId: '待同步', marketplaceId, status: 'PENDING', externalStoreKey: externalStoreKey || null }
      })
      await repo.db.marketplaceAccountCredential.create({
        data: { accountId: `ebay:${id}`, orgId: repo.orgId, platformCode: 'EBAY', username, encryptedPassword, automationMode: 'AUTO_FILL', updatedAt: now }
      })
    })
    const store = (await this.getEbayStores()).find(item => item.id === id)
    if (!store) throw httpError(500, 'STORE_CREATE_FAILED', '店铺创建失败')
    return store
  }

  async saveEbayPublicStore(storeId: string, publicStoreUrl: string, sellerId = '') {
    const now = new Date().toISOString()
    const previous = await this.db.ebayStore.findFirst({ where: { id: storeId, orgId: this.orgId }, select: { publicStoreUrl: true } })
    if (!previous) throw httpError(404, 'STORE_NOT_FOUND', '店铺不存在')
    await this.inTx(async repo => {
      await repo.db.ebayStore.update({
        where: { id: storeId },
        data: { publicStoreUrl, publicStoreVerifiedAt: now, ...(sellerId ? { sellerId } : {}) }
      })
      if (publicStoreUrl && previous.publicStoreUrl !== publicStoreUrl) {
        await repo.db.ebayStoreUrlHistory.create({
          data: { id: randomUUID(), orgId: repo.orgId, storeId, publicStoreUrl, changeType: previous.publicStoreUrl ? 'CHANGED' : 'DISCOVERED', verifiedAt: now }
        })
      }
    })
  }

  /** 保存 eBay 店铺登录凭据（密文由客户端加密后上传；空密码保留原值，与原版一致） */
  async saveEbayStoreCredential(storeId: string, username: string, encryptedPassword: string, mode = 'AUTO_FILL') {
    await this.requireStore(storeId)
    const accountId = `ebay:${storeId}`
    const now = new Date().toISOString()
    const existing = await this.db.marketplaceAccountCredential.findUnique({ where: { accountId } })
    await this.db.marketplaceAccountCredential.upsert({
      where: { accountId },
      create: { accountId, orgId: this.orgId, platformCode: 'EBAY', username, encryptedPassword, automationMode: mode, updatedAt: now },
      update: {
        username,
        encryptedPassword: encryptedPassword === '' ? existing?.encryptedPassword ?? '' : encryptedPassword,
        automationMode: mode,
        updatedAt: now
      }
    })
  }

  async saveEbayAuthorization(storeId: string, input: { encryptedAccessToken: string; encryptedRefreshToken: string; accessTokenExpiresAt: string; refreshTokenExpiresAt: string }) {
    await this.requireStore(storeId)
    await this.db.ebayStore.update({
      where: { id: storeId },
      data: {
        status: 'CONNECTED',
        encryptedAccessToken: input.encryptedAccessToken,
        encryptedRefreshToken: input.encryptedRefreshToken,
        accessTokenExpiresAt: input.accessTokenExpiresAt,
        refreshTokenExpiresAt: input.refreshTokenExpiresAt,
        syncError: null
      }
    })
  }

  async updateEbayAccessToken(storeId: string, encryptedAccessToken: string, expiresAt: string) {
    await this.requireStore(storeId)
    await this.db.ebayStore.update({
      where: { id: storeId },
      data: { encryptedAccessToken, accessTokenExpiresAt: expiresAt }
    })
  }

  async setEbaySyncError(storeId: string, message: string) {
    await this.requireStore(storeId)
    await this.db.ebayStore.update({ where: { id: storeId }, data: { status: 'ERROR', syncError: message } })
  }

  // ---------------------------------------------------------------- 线上产品（listing）

  async saveEbayListings(storeId: string, listings: EbayListing[]) {
    await this.requireStore(storeId)
    await this.inTx(async repo => {
      const now = new Date().toISOString()
      await repo.db.ebayListing.updateMany({ where: { orgId: repo.orgId, storeId }, data: { status: 'ENDED', updatedAt: now } })
      for (const item of listings) {
        const canonical: EbayListing = {
          ...item,
          imageUrls: item.imageUrls?.length ? item.imageUrls : (item.imageUrl ? [item.imageUrl] : []),
          originalTitle: item.originalTitle || item.title,
          originalTitleVerified: true,
          titleSource: 'EBAY_API'
        }
        await repo.upsertListing(canonical, { forceActive: false })
      }
      await repo.db.ebayStore.update({ where: { id: storeId }, data: { lastSyncAt: now, syncError: null, status: 'CONNECTED' } })
    })
  }

  /** listing 窄列 + payload 整体 upsert（对应原版 save 预处理语句）；forceActive 对应 importReport/collected 的 status='ACTIVE' 语义 */
  private async upsertListing(canonical: EbayListing, options: { forceActive: boolean; touchSkuQuantity?: boolean }) {
    const payload = canonical as unknown as Prisma.JsonObject
    const update: Prisma.EbayListingUpdateInput = {
      title: canonical.title,
      price: canonical.price,
      currency: canonical.currency,
      imageUrl: canonical.imageUrl,
      categoryId: canonical.categoryId,
      categoryName: canonical.categoryName,
      status: options.forceActive ? 'ACTIVE' : canonical.status,
      viewUrl: canonical.viewUrl,
      payload,
      updatedAt: canonical.updatedAt
    }
    if (options.touchSkuQuantity !== false) {
      update.sku = canonical.sku
      update.quantity = canonical.quantity
    }
    await this.db.ebayListing.upsert({
      where: { id: canonical.id },
      create: {
        id: canonical.id,
        orgId: this.orgId,
        storeId: canonical.storeId,
        marketplaceId: canonical.marketplaceId,
        listingId: canonical.listingId,
        sku: canonical.sku,
        title: canonical.title,
        price: canonical.price,
        currency: canonical.currency,
        quantity: canonical.quantity,
        imageUrl: canonical.imageUrl,
        categoryId: canonical.categoryId,
        categoryName: canonical.categoryName,
        status: canonical.status,
        viewUrl: canonical.viewUrl,
        payload,
        updatedAt: canonical.updatedAt
      },
      update
    })
  }

  async importEbayListingsReport(storeId: string, listings: EbayListing[]): Promise<EbayListingsReportImportResult> {
    await this.requireStore(storeId)
    return this.inTx(async repo => {
      const existingRows = await repo.db.ebayListing.findMany({ where: { orgId: repo.orgId, storeId }, select: { id: true } })
      const existing = new Set(existingRows.map(row => row.id))
      let imported = 0
      let updated = 0
      for (const item of listings) {
        if (existing.has(item.id)) updated += 1
        else { imported += 1; existing.add(item.id) }
        const canonical: EbayListing = {
          ...item,
          imageUrls: item.imageUrls?.length ? item.imageUrls : (item.imageUrl ? [item.imageUrl] : []),
          originalTitle: item.originalTitle || item.title,
          originalTitleVerified: true,
          titleSource: 'EBAY_REPORT'
        }
        await repo.upsertListing(canonical, { forceActive: true })
      }
      const now = new Date().toISOString()
      await repo.db.ebayStore.update({ where: { id: storeId }, data: { lastSyncAt: now, syncError: null } })
      const total = await repo.db.ebayListing.count({ where: { orgId: repo.orgId, storeId, status: 'ACTIVE' } })
      return { imported, updated, total, importedAt: now }
    })
  }

  async importEbayCollectedProducts(storeId: string, marketplaceId: string, products: EbayCollectedProduct[]): Promise<EbayCollectionImportResult> {
    await this.requireStore(storeId)
    return this.inTx(async repo => {
      const now = new Date().toISOString()
      const existingRows = await repo.db.ebayListing.findMany({
        where: { orgId: repo.orgId, storeId, status: 'ACTIVE' },
        select: { id: true, listingId: true, payload: true }
      })
      const existing = new Map(existingRows.map(row => [row.listingId, row]))
      const categories = await repo.activeEbayCategories(storeId)
      let imported = 0
      let duplicates = 0
      for (const product of products) {
        const sourceTitle = (product.originalTitle || product.title).trim()
        const existingRow = existing.get(product.listingId)
        if (existingRow) {
          if (product.originalTitle && product.originalTitleVerified) {
            const payload = existingRow.payload as unknown as EbayListing
            const refreshed: EbayListing = {
              ...payload,
              title: sourceTitle,
              originalTitle: sourceTitle,
              translatedTitle: product.translatedTitle || payload.translatedTitle,
              originalTitleVerified: true,
              titleSource: product.titleSource,
              updatedAt: now
            }
            await repo.db.ebayListing.update({
              where: { id: existingRow.id },
              data: { title: refreshed.title, payload: refreshed as unknown as Prisma.JsonObject, updatedAt: now }
            })
          }
          duplicates += 1
          continue
        }
        const matched = repo.matchEbayCategory(categories, product.categoryId, product.categoryName, product.title)
        const item: EbayListing = {
          id: `${storeId}:${marketplaceId}:${product.listingId}`,
          storeId,
          marketplaceId,
          listingId: product.listingId,
          sku: '',
          title: sourceTitle,
          originalTitle: product.originalTitleVerified ? sourceTitle : undefined,
          translatedTitle: product.translatedTitle || '',
          originalTitleVerified: Boolean(product.originalTitleVerified),
          titleSource: product.titleSource || 'UNVERIFIED_PAGE_TEXT',
          price: product.price,
          currency: product.currency,
          quantity: 0,
          imageUrl: product.imageUrl,
          imageUrls: product.imageUrl ? [product.imageUrl] : [],
          categoryId: matched?.categoryId || '',
          categoryName: matched?.name || '',
          status: 'ACTIVE',
          viewUrl: product.url,
          updatedAt: now
        }
        await repo.upsertListing(item, { forceActive: true })
        existing.set(product.listingId, { id: item.id, listingId: item.listingId, payload: item as unknown as Prisma.JsonValue })
        imported += 1
      }
      await repo.reconcileEbayListingCategories(storeId)
      await repo.db.ebayStore.update({ where: { id: storeId }, data: { updatedAt: new Date() } })
      const total = await repo.db.ebayListing.count({ where: { orgId: repo.orgId, storeId, status: 'ACTIVE' } })
      return { imported, duplicates, total }
    })
  }

  async getEbayListings(storeId?: string): Promise<EbayListing[]> {
    if (storeId && storeId !== 'all') {
      await this.reconcileEbayListingCategories(storeId)
      const rows = await this.db.ebayListing.findMany({
        where: { orgId: this.orgId, storeId, status: 'ACTIVE' },
        orderBy: { updatedAt: 'desc' }
      })
      return rows.map(row => row.payload as unknown as EbayListing)
    }
    const stores = await this.db.ebayStore.findMany({ where: { orgId: this.orgId }, select: { id: true } })
    for (const store of stores) await this.reconcileEbayListingCategories(store.id)
    const rows = await this.db.ebayListing.findMany({
      where: { orgId: this.orgId, status: 'ACTIVE' },
      orderBy: { updatedAt: 'desc' }
    })
    return rows.map(row => row.payload as unknown as EbayListing)
  }

  async removeEbayListingLocal(storeId: string, listingId: string) {
    const row = await this.db.ebayListing.findFirst({
      where: { orgId: this.orgId, storeId, listingId, status: 'ACTIVE' },
      select: { id: true }
    })
    if (!row) throw httpError(404, 'LISTING_NOT_FOUND', '线上产品不存在，或已从本地产品库移除')
    await this.inTx(async repo => {
      await repo.db.ebayTitleDecision.deleteMany({ where: { orgId: repo.orgId, storeId, listingId } })
      await repo.db.ebayTitleHandoff.deleteMany({ where: { orgId: repo.orgId, storeId, listingId } })
      await repo.db.ebayListing.delete({ where: { id: row.id } })
    })
    return true
  }

  // ---------------------------------------------------------------- 店铺目录（类目）

  async listUploadLedger(storeId: string): Promise<EbayUploadLedgerRecord[]> {
    await this.requireStore(storeId)
    const rows = await this.db.ebayUploadLedger.findMany({
      where: { orgId: this.orgId, storeId },
      orderBy: { updatedAt: 'desc' }
    })
    return rows.map(row => ({
      id: row.id,
      orgId: row.orgId,
      storeId: row.storeId,
      marketplaceId: row.marketplaceId,
      itemId: row.itemId,
      sku: row.sku,
      localProductId: row.localProductId,
      draftId: row.draftId,
      loginUsername: row.loginUsername,
      sourceUserId: row.sourceUserId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    }))
  }

  async recordUploadLedger(storeId: string, entries: EbayUploadLedgerEntryInput[], operatorUserId = ''): Promise<{ recorded: number }> {
    await this.requireStore(storeId)
    return this.inTx(async repo => {
      const now = new Date().toISOString()
      const marketRow = await repo.db.ebayStore.findFirst({ where: { id: storeId, orgId: repo.orgId }, select: { marketplaceId: true } })
      const marketplaceId = marketRow?.marketplaceId || 'EBAY_US'
      let recorded = 0
      for (const entry of entries) {
        const itemId = String(entry.itemId || '').trim()
        if (!itemId) continue
        const sku = String(entry.sku || '').trim()
        const localProductId = String(entry.localProductId || '').trim()
        const draftId = String(entry.draftId || '').trim()
        const loginUsername = String(entry.loginUsername || '').trim()
        const existing = await repo.db.ebayUploadLedger.findUnique({ where: { storeId_itemId: { storeId, itemId } } })
        const nextSku = sku || existing?.sku || ''
        const nextLocalProductId = localProductId || existing?.localProductId || ''
        const nextDraftId = draftId || existing?.draftId || ''
        const nextLoginUsername = loginUsername || existing?.loginUsername || ''
        const nextSourceUserId = operatorUserId || existing?.sourceUserId || ''
        await repo.db.ebayUploadLedger.upsert({
          where: { storeId_itemId: { storeId, itemId } },
          create: {
            id: randomUUID(),
            orgId: repo.orgId,
            storeId,
            marketplaceId,
            itemId,
            sku: nextSku,
            localProductId: nextLocalProductId,
            draftId: nextDraftId,
            loginUsername: nextLoginUsername,
            sourceUserId: nextSourceUserId,
            createdAt: now,
            updatedAt: now
          },
          update: {
            sku: nextSku,
            localProductId: nextLocalProductId,
            draftId: nextDraftId,
            loginUsername: nextLoginUsername,
            sourceUserId: nextSourceUserId,
            updatedAt: now
          }
        })
        recorded += 1
      }
      return { recorded }
    })
  }

  /** 范围局部 upsert：只写给定行，绝不把未涉及行整店标 ENDED */
  async upsertEbayListingsPartial(storeId: string, listings: EbayListing[]): Promise<{ upserted: number }> {
    await this.requireStore(storeId)
    const deduped = new Map<string, EbayListing>()
    for (const item of listings) {
      const listingId = String(item.listingId || '').trim()
      if (!listingId) continue
      const marketplaceId = item.marketplaceId || 'EBAY_US'
      deduped.set(`${marketplaceId}:${listingId}`, { ...item, listingId, marketplaceId })
    }
    const items = [...deduped.values()]
    if (!items.length) return { upserted: 0 }
    return this.inTx(async repo => {
      const now = new Date().toISOString()
      const existingRows = await repo.db.ebayListing.findMany({
        where: { orgId: repo.orgId, storeId, listingId: { in: items.map(item => item.listingId) } },
        select: { marketplaceId: true, listingId: true, sku: true }
      })
      const existingSkuMap = new Map(existingRows.map(row => [`${row.marketplaceId}:${row.listingId}`, row.sku]))
      for (const item of items) {
        const canonical: EbayListing = {
          ...item,
          id: `${storeId}:${item.marketplaceId}:${item.listingId}`,
          storeId,
          sku: item.sku || existingSkuMap.get(`${item.marketplaceId}:${item.listingId}`) || '',
          imageUrls: item.imageUrls?.length ? item.imageUrls : (item.imageUrl ? [item.imageUrl] : []),
          updatedAt: item.updatedAt || now
        }
        const payload = canonical as unknown as Prisma.JsonObject
        const updateData = {
          title: canonical.title,
          price: canonical.price,
          currency: canonical.currency,
          imageUrl: canonical.imageUrl,
          categoryId: canonical.categoryId,
          categoryName: canonical.categoryName,
          status: canonical.status,
          viewUrl: canonical.viewUrl,
          updatedAt: canonical.updatedAt,
          payload
        }
        await repo.db.ebayListing.upsert({
          where: { storeId_marketplaceId_listingId: { storeId, marketplaceId: item.marketplaceId, listingId: item.listingId } },
          create: {
            id: canonical.id,
            orgId: repo.orgId,
            storeId,
            marketplaceId: item.marketplaceId,
            listingId: item.listingId,
            sku: canonical.sku,
            title: canonical.title,
            price: canonical.price,
            currency: canonical.currency,
            quantity: canonical.quantity,
            imageUrl: canonical.imageUrl,
            categoryId: canonical.categoryId,
            categoryName: canonical.categoryName,
            status: canonical.status,
            viewUrl: canonical.viewUrl,
            payload,
            updatedAt: canonical.updatedAt
          },
          update: {
            ...updateData,
            ...(canonical.sku ? { sku: canonical.sku } : {})
          }
        })
      }
      await repo.db.ebayStore.update({ where: { id: storeId }, data: { lastSyncAt: now, syncError: null } })
      return { upserted: items.length }
    })
  }

  /** 批量物理删除本机云端镜像 listing（含 ENDED 行），幂等可重入；绝不动 ebay_local_products */
  async removeEbayListingsBatch(storeId: string, listingIds: string[]): Promise<{ deleted: number; requested: number }> {
    await this.requireStore(storeId)
    const ids = [...new Set(listingIds.map(id => String(id || '').trim()).filter(Boolean))]
    if (!ids.length) return { deleted: 0, requested: 0 }
    return this.inTx(async repo => {
      await repo.db.ebayTitleDecision.deleteMany({ where: { orgId: repo.orgId, storeId, listingId: { in: ids } } })
      await repo.db.ebayTitleHandoff.deleteMany({ where: { orgId: repo.orgId, storeId, listingId: { in: ids } } })
      await repo.db.ebayListingAbsenceEvidence.deleteMany({ where: { orgId: repo.orgId, storeId, listingId: { in: ids } } })
      await repo.db.ebayListingSyncState.deleteMany({ where: { orgId: repo.orgId, storeId, listingId: { in: ids } } })
      const del = await repo.db.ebayListing.deleteMany({ where: { orgId: repo.orgId, storeId, listingId: { in: ids } } })
      return { deleted: del.count, requested: ids.length }
    })
  }

  private async activeEbayCategories(storeId: string) {
    const rows = await this.db.ebayStoreCategory.findMany({
      where: { orgId: this.orgId, storeId, status: 'ACTIVE', categoryId: { not: { startsWith: 'collected:' } } },
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }],
      select: { categoryId: true, name: true, listingCount: true }
    })
    return rows
  }

  private normalizeEbayCategoryName(value: string) {
    return value.toLocaleLowerCase().replace(/[\s·•_\-/\\]+/g, '').replace(/[()（）]/g, '').trim()
  }

  private matchEbayCategory(categories: Array<{ categoryId: string; name: string; listingCount: number }>, categoryId: string, categoryName: string, title: string) {
    const direct = categories.find(item => item.categoryId === categoryId)
    if (direct) return direct
    const normalizedName = this.normalizeEbayCategoryName(categoryName)
    if (normalizedName && !/^\d+$/.test(normalizedName) && !/^allitems$|^全部物品$/.test(normalizedName)) {
      const byName = categories.find(item => this.normalizeEbayCategoryName(item.name) === normalizedName)
      if (byName) return byName
    }
    const normalizedTitle = this.normalizeEbayCategoryName(title)
    const byTitle = categories.filter(item => {
      const name = this.normalizeEbayCategoryName(item.name)
      return name.length >= 3 && normalizedTitle.includes(name)
    })
    if (byTitle.length === 1) return byTitle[0]
    const populated = categories.filter(item => Number(item.listingCount) > 0)
    if (populated.length === 1) return populated[0]
    if (categories.length === 1) return categories[0]
    return undefined
  }

  private async reconcileEbayListingCategories(storeId: string) {
    const categories = await this.activeEbayCategories(storeId)
    if (!categories.length) return 0
    const rows = await this.db.ebayListing.findMany({
      where: { orgId: this.orgId, storeId, status: 'ACTIVE' },
      select: { id: true, categoryId: true, categoryName: true, title: true, payload: true }
    })
    let changed = 0
    for (const row of rows) {
      const matched = this.matchEbayCategory(categories, row.categoryId, row.categoryName, row.title)
      if (!matched || (row.categoryId === matched.categoryId && row.categoryName === matched.name)) continue
      let payload: Record<string, unknown>
      try { payload = row.payload as Record<string, unknown> } catch { payload = {} }
      payload.categoryId = matched.categoryId
      payload.categoryName = matched.name
      const updatedAt = new Date().toISOString()
      payload.updatedAt = updatedAt
      await this.db.ebayListing.update({
        where: { id: row.id },
        data: { categoryId: matched.categoryId, categoryName: matched.name, payload: payload as Prisma.JsonObject, updatedAt }
      })
      changed += 1
    }
    if (changed) {
      await this.db.ebayStoreCategory.deleteMany({
        where: { orgId: this.orgId, storeId, categoryId: { startsWith: 'collected:' } }
      })
    }
    return changed
  }

  async updateEbayListingCategory(storeId: string, listingId: string, categoryId: string): Promise<EbayListing> {
    const category = await this.db.ebayStoreCategory.findFirst({
      where: { orgId: this.orgId, storeId, status: 'ACTIVE', categoryId: { equals: categoryId, not: { startsWith: 'collected:' } } },
      select: { categoryId: true, name: true }
    })
    if (!category) throw httpError(400, 'CATEGORY_NOT_FOUND', '所选eBay店铺目录不存在，请先重新同步目录')
    const row = await this.db.ebayListing.findFirst({
      where: { orgId: this.orgId, storeId, listingId, status: 'ACTIVE' },
      select: { id: true, payload: true }
    })
    if (!row) throw httpError(404, 'LISTING_NOT_FOUND', '线上产品不存在或已经下架')
    const now = new Date().toISOString()
    let payload: Record<string, unknown>
    try { payload = row.payload as Record<string, unknown> } catch { payload = {} }
    payload.categoryId = category.categoryId
    payload.categoryName = category.name
    payload.updatedAt = now
    await this.db.ebayListing.update({
      where: { id: row.id },
      data: { categoryId: category.categoryId, categoryName: category.name, payload: payload as Prisma.JsonObject, updatedAt: now }
    })
    return payload as unknown as EbayListing
  }

  async updateEbayListingDetails(storeId: string, listingId: string, details: EbayProductDetails): Promise<EbayListing> {
    const row = await this.db.ebayListing.findFirst({
      where: { orgId: this.orgId, storeId, listingId, status: 'ACTIVE' },
      select: { id: true, payload: true }
    })
    if (!row) throw httpError(404, 'LISTING_NOT_FOUND', '线上产品不存在或已经下架')
    const now = new Date().toISOString()
    let payload: Record<string, unknown>
    try { payload = row.payload as Record<string, unknown> } catch { payload = {} }
    payload.itemSpecifics = details.itemSpecifics
    payload.condition = details.condition
    const previousImages = Array.isArray(payload.imageUrls) ? (payload.imageUrls as unknown[]).filter((value): value is string => typeof value === 'string' && Boolean(value)) : []
    const currentImage = typeof payload.imageUrl === 'string' && payload.imageUrl ? payload.imageUrl : ''
    const imageUrls = uniqueEbayImages([...details.imageUrls, ...previousImages, currentImage])
    payload.imageUrls = imageUrls
    if (imageUrls[0]) payload.imageUrl = imageUrls[0]
    const livePrice = String(details.price || '').replace(/[^0-9.,-]/g, '').replace(/,/g, '')
    if (Number.isFinite(Number(livePrice)) && Number(livePrice) > 0) payload.price = livePrice
    if (details.currency?.trim()) payload.currency = details.currency.trim().toUpperCase()
    payload.updatedAt = now
    await this.db.ebayListing.update({
      where: { id: row.id },
      data: {
        price: String(payload.price || ''),
        currency: String(payload.currency || 'USD'),
        imageUrl: String(payload.imageUrl || ''),
        payload: payload as Prisma.JsonObject,
        updatedAt: now
      }
    })
    return payload as unknown as EbayListing
  }

  // ---------------------------------------------------------------- 目录同步检查点

  async createEbayProductSyncCheckpoint(storeId: string, categoryIds: string[], publicStoreUrl: string): Promise<EbayProductSyncCheckpointData> {
    await this.requireStore(storeId)
    const taskId = randomUUID()
    const now = new Date().toISOString()
    await this.db.ebayProductSyncCheckpoint.create({
      data: {
        taskId,
        orgId: this.orgId,
        storeId,
        status: 'RUNNING',
        categoryIds: categoryIds as unknown as Prisma.JsonArray,
        completedCategoryIds: [],
        failedCategoryIds: [],
        products: [],
        scans: [],
        publicStoreUrl,
        startedAt: now,
        updatedAt: now
      }
    })
    const checkpoint = await this.getEbayProductSyncCheckpointData(taskId)
    if (!checkpoint) throw httpError(500, 'CHECKPOINT_CREATE_FAILED', '同步检查点创建失败')
    return checkpoint
  }

  async getEbayProductSyncCheckpointData(taskId: string): Promise<EbayProductSyncCheckpointData | undefined> {
    const row = await this.db.ebayProductSyncCheckpoint.findFirst({ where: { taskId, orgId: this.orgId } })
    if (!row) return undefined
    return {
      taskId: row.taskId,
      storeId: row.storeId,
      status: row.status as EbayProductSyncCheckpointData['status'],
      categoryIds: row.categoryIds as unknown as string[],
      completedCategoryIds: row.completedCategoryIds as unknown as string[],
      failedCategoryIds: row.failedCategoryIds as unknown as string[],
      products: row.products as unknown as EbayCollectedProduct[],
      scans: row.scans as unknown as EbayDirectoryProductScanCategory[],
      publicStoreUrl: row.publicStoreUrl || '',
      startedAt: row.startedAt,
      updatedAt: row.updatedAt
    }
  }

  async getPendingEbayProductSyncCheckpoint(storeId: string): Promise<EbayDirectoryProductSyncCheckpoint | undefined> {
    const row = await this.db.ebayProductSyncCheckpoint.findFirst({
      where: { orgId: this.orgId, storeId, status: { in: CHECKPOINT_ACTIVE_STATUSES } },
      orderBy: { updatedAt: 'desc' },
      select: { taskId: true }
    })
    const checkpoint = row ? await this.getEbayProductSyncCheckpointData(row.taskId) : undefined
    if (!checkpoint) return undefined
    return {
      taskId: checkpoint.taskId,
      storeId: checkpoint.storeId,
      status: checkpoint.status,
      categoryIds: checkpoint.categoryIds,
      completedCategoryIds: checkpoint.completedCategoryIds,
      failedCategoryIds: checkpoint.failedCategoryIds,
      publicStoreUrl: checkpoint.publicStoreUrl,
      startedAt: checkpoint.startedAt,
      updatedAt: checkpoint.updatedAt
    }
  }

  async saveEbayProductSyncCheckpointCategory(taskId: string, scan: EbayDirectoryProductScanCategory, products: EbayCollectedProduct[], publicStoreUrl: string) {
    const checkpoint = await this.getEbayProductSyncCheckpointData(taskId)
    if (!checkpoint) return
    const productMap = new Map(checkpoint.products.map(item => [item.listingId, item]))
    products.forEach(item => productMap.set(item.listingId, item))
    const scans = [...checkpoint.scans.filter(item => item.categoryId !== scan.categoryId), scan]
    const completed = scan.complete ? [...new Set([...checkpoint.completedCategoryIds, scan.categoryId])] : checkpoint.completedCategoryIds.filter(id => id !== scan.categoryId)
    const failed = scans.filter(item => !item.complete).map(item => item.categoryId)
    await this.db.ebayProductSyncCheckpoint.update({
      where: { taskId },
      data: {
        completedCategoryIds: completed as unknown as Prisma.JsonArray,
        failedCategoryIds: failed as unknown as Prisma.JsonArray,
        products: [...productMap.values()] as unknown as Prisma.JsonArray,
        scans: scans as unknown as Prisma.JsonArray,
        publicStoreUrl,
        updatedAt: new Date().toISOString()
      }
    })
  }

  async setEbayProductSyncCheckpointStatus(taskId: string, status: EbayDirectoryProductSyncCheckpoint['status']) {
    await this.db.ebayProductSyncCheckpoint.updateMany({
      where: { taskId, orgId: this.orgId },
      data: { status, updatedAt: new Date().toISOString() }
    })
  }

  async deleteEbayProductSyncCheckpoint(taskId: string) {
    await this.db.ebayProductSyncCheckpoint.deleteMany({ where: { taskId, orgId: this.orgId } })
  }

  // ---------------------------------------------------------------- 目录产品同步

  async syncEbayDirectoryProducts(
    storeId: string,
    marketplaceId: string,
    products: EbayCollectedProduct[],
    scans: EbayDirectoryProductScanCategory[],
    errors: string[],
    scopeListingIds?: string[]
  ): Promise<Omit<EbayDirectoryProductSyncResult, 'publicStoreUrl' | 'failedCategoryIds'>> {
    await this.requireStore(storeId)
    const scopeListingSet = scopeListingIds ? new Set(scopeListingIds) : null
    return this.inTx(async repo => {
      const now = new Date().toISOString()
      const runId = randomUUID()
      const rows = await repo.db.ebayListing.findMany({
        where: { orgId: repo.orgId, storeId },
        select: { id: true, listingId: true, payload: true, status: true }
      })
      const existing = new Map(rows.map(row => [row.listingId, row]))
      const draftRows = await repo.db.ebayOptimizationDraft.findMany({ where: { orgId: repo.orgId, storeId }, select: { listingId: true } })
      const protectedListingIds = new Set(draftRows.map(row => row.listingId))
      const protectedOptimizations = new Set<string>()
      const categories = await repo.activeEbayCategories(storeId)
      let imported = 0
      let updated = 0
      let unchanged = 0
      let ended = 0
      let reactivated = 0
      let moved = 0
      let suspectedEnded = 0
      const changes: EbayProductSyncChange[] = []
      for (const product of products) {
        const sourceTitle = (product.originalTitle || product.title).trim()
        const matched = repo.matchEbayCategory(categories, product.categoryId, product.categoryName, sourceTitle)
        const categoryId = matched?.categoryId || product.categoryId || ''
        const categoryName = matched?.name || product.categoryName || ''
        const previous = existing.get(product.listingId)
        let previousPayload: EbayListing | undefined
        if (previous) {
          try { previousPayload = previous.payload as unknown as EbayListing } catch { previousPayload = undefined }
        }
        const item: EbayListing = {
          ...(previousPayload || {} as EbayListing),
          id: previous?.id || `${storeId}:${marketplaceId}:${product.listingId}`,
          storeId,
          marketplaceId,
          listingId: product.listingId,
          sku: previousPayload?.sku || '',
          title: sourceTitle,
          originalTitle: sourceTitle,
          translatedTitle: product.translatedTitle || previousPayload?.translatedTitle || '',
          originalTitleVerified: true,
          titleSource: 'EBAY_STORE_LINK',
          price: product.price || previousPayload?.price || '',
          currency: product.currency || previousPayload?.currency || 'USD',
          quantity: previousPayload?.quantity || 0,
          imageUrl: product.imageUrl || previousPayload?.imageUrl || '',
          imageUrls: product.imageUrl ? [product.imageUrl, ...(previousPayload?.imageUrls || []).filter(value => value !== product.imageUrl)] : (previousPayload?.imageUrls || []),
          categoryId,
          categoryName,
          status: 'ACTIVE',
          viewUrl: product.url,
          updatedAt: now
        }
        const changed = !previousPayload
          || previous?.status !== 'ACTIVE'
          || previousPayload.title !== item.title
          || previousPayload.price !== item.price
          || previousPayload.currency !== item.currency
          || previousPayload.imageUrl !== item.imageUrl
          || previousPayload.categoryId !== item.categoryId
          || previousPayload.viewUrl !== item.viewUrl
        const categoryMoved = Boolean(previousPayload?.categoryId && item.categoryId && previousPayload.categoryId !== item.categoryId)
        if (categoryMoved) moved += 1
        await repo.db.ebayListingAbsenceEvidence.deleteMany({ where: { orgId: repo.orgId, storeId, listingId: product.listingId } })
        if (protectedListingIds.has(product.listingId)) protectedOptimizations.add(product.listingId)
        if (!previous) {
          imported += 1
          changes.push({ listingId: item.listingId, title: item.title, type: 'IMPORTED', beforeCategory: '', afterCategory: item.categoryName })
        } else if (previous.status !== 'ACTIVE') {
          reactivated += 1
          changes.push({ listingId: item.listingId, title: item.title, type: 'REACTIVATED', beforeCategory: previousPayload?.categoryName || '', afterCategory: item.categoryName })
        } else if (changed) {
          updated += 1
          changes.push({ listingId: item.listingId, title: item.title, type: categoryMoved ? 'MOVED' : 'UPDATED', beforeCategory: previousPayload?.categoryName || '', afterCategory: item.categoryName })
        } else {
          unchanged += 1
        }
        if (!previous || changed) await repo.upsertListing(item, { forceActive: true, touchSkuQuantity: false })
        existing.set(product.listingId, { id: item.id, listingId: item.listingId, payload: item as unknown as Prisma.JsonValue, status: 'ACTIVE' })
      }
      const endedListingIds = new Set<string>()
      for (const scan of scans.filter(item => item.complete)) {
        const visibleListingIds = new Set(scan.listingIds)
        for (const row of existing.values()) {
          if (row.status !== 'ACTIVE' || endedListingIds.has(row.listingId) || visibleListingIds.has(row.listingId)) continue
          if (scopeListingSet && !scopeListingSet.has(row.listingId)) continue
          let payload: EbayListing | undefined
          try { payload = row.payload as unknown as EbayListing } catch { payload = undefined }
          if (payload?.categoryId !== scan.categoryId) continue
          const evidence = await repo.db.ebayListingAbsenceEvidence.findFirst({
            where: { orgId: repo.orgId, storeId, listingId: row.listingId },
            select: { consecutiveCount: true }
          })
          if ((evidence?.consecutiveCount || 0) >= 1) {
            const endedPayload: EbayListing = { ...payload, status: 'ENDED', updatedAt: now }
            await repo.db.ebayListing.update({
              where: { id: row.id },
              data: { status: 'ENDED', payload: endedPayload as unknown as Prisma.JsonObject, updatedAt: now }
            })
            await repo.db.ebayListingAbsenceEvidence.deleteMany({ where: { orgId: repo.orgId, storeId, listingId: row.listingId } })
            endedListingIds.add(row.listingId)
            if (protectedListingIds.has(row.listingId)) protectedOptimizations.add(row.listingId)
            ended += 1
            changes.push({ listingId: row.listingId, title: payload.title, type: 'ENDED', beforeCategory: payload.categoryName, afterCategory: '' })
          } else {
            await repo.db.ebayListingAbsenceEvidence.upsert({
              where: { storeId_listingId: { storeId, listingId: row.listingId } },
              create: { orgId: repo.orgId, storeId, listingId: row.listingId, consecutiveCount: 1, lastMissingAt: now },
              update: { consecutiveCount: { increment: 1 }, lastMissingAt: now }
            })
            suspectedEnded += 1
            changes.push({ listingId: row.listingId, title: payload.title, type: 'SUSPECTED_ENDED', beforeCategory: payload.categoryName, afterCategory: '' })
          }
        }
      }
      await repo.reconcileEbayListingCategories(storeId)
      const total = await repo.db.ebayListing.count({ where: { orgId: repo.orgId, storeId, status: 'ACTIVE' } })
      const status: EbayProductSyncRun['status'] = errors.length ? 'PARTIAL' : 'SUCCESS'
      await repo.db.ebayProductSyncRun.create({
        data: {
          id: runId,
          orgId: repo.orgId,
          storeId,
          mode: 'INCREMENTAL',
          categoryCount: scans.length,
          scannedCategoryCount: scans.filter(item => item.complete).length,
          importedCount: imported,
          updatedCount: updated,
          unchangedCount: unchanged,
          endedCount: ended,
          suspectedEndedCount: suspectedEnded,
          movedCount: moved,
          reactivatedCount: reactivated,
          protectedCount: protectedOptimizations.size,
          failedCount: errors.length,
          totalCount: total,
          status,
          errors: errors as unknown as Prisma.JsonArray,
          changes: changes as unknown as Prisma.JsonArray,
          syncedAt: now
        }
      })
      await repo.db.ebayStore.update({
        where: { id: storeId },
        data: { lastSyncAt: now, syncError: errors.length ? errors.join('；') : null }
      })
      return {
        runId,
        storeId,
        mode: 'INCREMENTAL' as const,
        categoryCount: scans.length,
        scannedCategoryCount: scans.filter(item => item.complete).length,
        imported,
        updated,
        unchanged,
        ended,
        suspectedEnded,
        moved,
        reactivated,
        protectedOptimizations: protectedOptimizations.size,
        failed: errors.length,
        total,
        syncedAt: now,
        errors,
        changes
      }
    })
  }

  async recordEbayProductSyncFailure(storeId: string, categoryCount: number, errors: string[]): Promise<EbayProductSyncRun> {
    await this.requireStore(storeId)
    const total = await this.db.ebayListing.count({ where: { orgId: this.orgId, storeId, status: 'ACTIVE' } })
    const run: EbayProductSyncRun = {
      id: randomUUID(),
      storeId,
      mode: 'INCREMENTAL',
      categoryCount,
      scannedCategoryCount: 0,
      imported: 0,
      updated: 0,
      unchanged: 0,
      ended: 0,
      suspectedEnded: 0,
      moved: 0,
      reactivated: 0,
      protectedOptimizations: 0,
      failed: Math.max(1, errors.length),
      total,
      status: 'FAILED',
      errors,
      changes: [],
      syncedAt: new Date().toISOString()
    }
    await this.db.ebayProductSyncRun.create({
      data: {
        id: run.id,
        orgId: this.orgId,
        storeId,
        mode: run.mode,
        categoryCount: run.categoryCount,
        scannedCategoryCount: run.scannedCategoryCount,
        importedCount: 0,
        updatedCount: 0,
        unchangedCount: 0,
        endedCount: 0,
        suspectedEndedCount: 0,
        movedCount: 0,
        reactivatedCount: 0,
        protectedCount: 0,
        failedCount: run.failed,
        totalCount: run.total,
        status: run.status,
        errors: run.errors as unknown as Prisma.JsonArray,
        changes: [],
        syncedAt: run.syncedAt
      }
    })
    return run
  }

  async getEbayProductSyncRuns(storeId: string): Promise<EbayProductSyncRun[]> {
    const rows = await this.db.ebayProductSyncRun.findMany({
      where: { orgId: this.orgId, storeId },
      orderBy: { syncedAt: 'desc' },
      take: 20
    })
    return rows.map(row => ({
      id: row.id,
      storeId: row.storeId,
      mode: 'INCREMENTAL' as const,
      categoryCount: row.categoryCount,
      scannedCategoryCount: row.scannedCategoryCount,
      imported: row.importedCount,
      updated: row.updatedCount,
      unchanged: row.unchangedCount,
      ended: row.endedCount,
      suspectedEnded: row.suspectedEndedCount || 0,
      moved: row.movedCount || 0,
      reactivated: row.reactivatedCount,
      protectedOptimizations: row.protectedCount,
      failed: row.failedCount,
      total: row.totalCount,
      status: row.status as EbayProductSyncRun['status'],
      errors: row.errors as unknown as string[],
      changes: row.changes as unknown as EbayProductSyncChange[],
      syncedAt: row.syncedAt
    }))
  }

  // ---------------------------------------------------------------- 本地产品库 / 快照

  async getEbayLocalProducts(storeId?: string): Promise<EbayLocalProduct[]> {
    const scopedStoreId = storeId && storeId !== 'all' ? await this.resolveStoreRootId(storeId) : undefined
    const products = await this.db.ebayLocalProduct.findMany({
      where: { orgId: this.orgId, stageRemovedAt: '', ...(scopedStoreId ? { storeId: scopedStoreId } : {}) },
      orderBy: { updatedAt: 'desc' }
    })
    if (!products.length) return []
    const snapshots = await this.db.ebayLocalProductSnapshot.findMany({
      where: { orgId: this.orgId, id: { in: products.map(product => product.latestSnapshotId) } },
      select: { id: true, payload: true }
    })
    const snapshotMap = new Map(snapshots.map(row => [row.id, row.payload]))
    return products
      .filter(product => snapshotMap.has(product.latestSnapshotId))
      .map(product => ({
        ...normalizeEbayLocalProductExtras(product.extras as unknown as EbayLocalProductRowExtras | null),
        id: product.id,
        storeId: product.storeId,
        marketplaceId: product.marketplaceId,
        listingId: product.listingId,
        categoryId: product.categoryId,
        categoryName: product.categoryName,
        title: product.title,
        status: product.status as EbayLocalProduct['status'],
        versionCount: product.versionCount,
        latestSnapshotId: product.latestSnapshotId,
        downloadedAt: product.downloadedAt,
        updatedAt: product.updatedAt,
        snapshot: snapshotMap.get(product.latestSnapshotId) as unknown as EbayLocalProductSnapshot
      }))
  }

  /** 供路由做店铺范围检查：返回本地产品所属店铺 */
  async findLocalProductStoreId(localProductId: string): Promise<string | undefined> {
    const row = await this.db.ebayLocalProduct.findFirst({ where: { id: localProductId, orgId: this.orgId }, select: { storeId: true } })
    return row?.storeId
  }

  /** 单个本地产品（含最新快照水合）；不存在返回 null。供本地产品编辑（PATCH）使用 */
  async getEbayLocalProduct(localProductId: string): Promise<EbayLocalProduct | null> {
    const product = await this.db.ebayLocalProduct.findFirst({ where: { id: localProductId, orgId: this.orgId } })
    if (!product) return null
    const snapshot = await this.db.ebayLocalProductSnapshot.findFirst({
      where: { orgId: this.orgId, id: product.latestSnapshotId },
      select: { payload: true }
    })
    if (!snapshot) return null
    return {
      ...normalizeEbayLocalProductExtras(product.extras as unknown as EbayLocalProductRowExtras | null),
      id: product.id,
      storeId: product.storeId,
      marketplaceId: product.marketplaceId,
      listingId: product.listingId,
      categoryId: product.categoryId,
      categoryName: product.categoryName,
      title: product.title,
      status: product.status as EbayLocalProduct['status'],
      versionCount: product.versionCount,
      latestSnapshotId: product.latestSnapshotId,
      downloadedAt: product.downloadedAt,
      updatedAt: product.updatedAt,
      snapshot: snapshot.payload as unknown as EbayLocalProductSnapshot
    }
  }

  async getEbayLocalProductSnapshots(localProductId: string): Promise<EbayLocalProductSnapshot[]> {
    const rows = await this.db.ebayLocalProductSnapshot.findMany({
      where: { orgId: this.orgId, localProductId },
      orderBy: { version: 'desc' }
    })
    return rows.map(row => row.payload as unknown as EbayLocalProductSnapshot)
  }

  async saveEbayLocalProductSnapshot(input: EbayLocalProductSnapshotInput): Promise<EbayLocalProduct> {
    return (await this.syncEbayLocalProductSnapshot(input)).product
  }

  /** 跨机快照同步：localPath 不落云（仅远端引用/storageKey），支持乐观锁 baseUpdatedAt、首次同步新者胜与 contentHash 幂等 */
  async syncEbayLocalProductSnapshot(
    input: EbayLocalProductSnapshotInput,
    options?: { baseUpdatedAt?: string | null; firstSync?: boolean; preserveStageRemoved?: boolean; extras?: EbayLocalProductRowExtras }
  ): Promise<{ outcome: 'created' | 'updated' | 'unchanged' | 'skipped-older' | 'conflict' | 'stage-removed'; product: EbayLocalProduct }> {
    const rootStoreId = await this.resolveStoreRootId(input.listing.storeId)
    const listing = rootStoreId === input.listing.storeId ? input.listing : { ...input.listing, storeId: rootStoreId }
    const cleanMedia = stripEbayMediaLocalPaths(input.media)
    const txResult = await this.inTx(async repo => {
      const existing = await repo.db.ebayLocalProduct.findFirst({
        where: { orgId: repo.orgId, storeId: listing.storeId, marketplaceId: listing.marketplaceId, listingId: listing.listingId }
      })
      if (existing && existing.stageRemovedAt !== '' && options?.preserveStageRemoved) {
        return { outcome: 'stage-removed' as const, localProductId: existing.id }
      }
      if (existing && !options?.firstSync && isEbayOptimisticConflict(existing.updatedAt, options?.baseUpdatedAt)) {
        return { outcome: 'conflict' as const, localProductId: existing.id }
      }
      if (existing && options?.firstSync && !shouldAcceptFirstSyncSnapshot(existing.updatedAt, input.capturedAt)) {
        return { outcome: 'skipped-older' as const, localProductId: existing.id }
      }

      const extras = options?.extras !== undefined
        ? normalizeEbayLocalProductExtras({ ...normalizeEbayLocalProductExtras(existing?.extras as unknown as EbayLocalProductRowExtras | null), ...options.extras })
        : normalizeEbayLocalProductExtras(existing?.extras as unknown as EbayLocalProductRowExtras | null)
      const extrasJson = toJsonObject(extras)

      if (existing && existing.stageRemovedAt === '' && existing.extras !== undefined) {
        const latestSnap = await repo.db.ebayLocalProductSnapshot.findFirst({
          where: { id: existing.latestSnapshotId, orgId: repo.orgId },
          select: { contentHash: true }
        })
        const sameExtras = JSON.stringify(toJsonValue(normalizeEbayLocalProductExtras(existing.extras as unknown as EbayLocalProductRowExtras | null))) === JSON.stringify(toJsonValue(extras))
        if (latestSnap?.contentHash === input.contentHash && sameExtras) {
          return { outcome: 'unchanged' as const, localProductId: existing.id }
        }
      }

      const localProductId = existing?.id || randomUUID()
      const snapshotId = randomUUID()
      const version = (existing?.versionCount || 0) + 1
      const status: EbayLocalProduct['status'] = input.completeness >= 80 ? 'READY' : 'INCOMPLETE'
      const snapshot: EbayLocalProductSnapshot = {
        id: snapshotId,
        localProductId,
        version,
        sourceListing: listing,
        details: input.details,
        media: cleanMedia,
        completeness: input.completeness,
        missingFields: input.missingFields,
        contentHash: input.contentHash,
        capturedAt: input.capturedAt
      }
      await repo.db.ebayLocalProduct.upsert({
        where: { storeId_marketplaceId_listingId: { storeId: listing.storeId, marketplaceId: listing.marketplaceId, listingId: listing.listingId } },
        create: {
          id: localProductId,
          orgId: repo.orgId,
          storeId: listing.storeId,
          marketplaceId: listing.marketplaceId,
          listingId: listing.listingId,
          categoryId: listing.categoryId,
          categoryName: listing.categoryName,
          title: listing.title,
          status,
          versionCount: version,
          latestSnapshotId: snapshotId,
          downloadedAt: input.capturedAt,
          updatedAt: input.capturedAt,
          stageRemovedAt: '',
          extras: extrasJson
        },
        update: {
          categoryId: listing.categoryId,
          categoryName: listing.categoryName,
          title: listing.title,
          status,
          versionCount: version,
          latestSnapshotId: snapshotId,
          downloadedAt: input.capturedAt,
          updatedAt: input.capturedAt,
          stageRemovedAt: '',
          extras: extrasJson
        }
      })
      await repo.db.ebayLocalProductSnapshot.create({
        data: {
          id: snapshotId,
          orgId: repo.orgId,
          localProductId,
          version,
          payload: snapshot as unknown as Prisma.JsonObject,
          contentHash: input.contentHash,
          capturedAt: input.capturedAt
        }
      })
      if (cleanMedia.length) {
        await repo.db.ebayLocalProductMedia.createMany({
          data: cleanMedia.map(media => ({
            id: randomUUID(),
            mediaKey: media.id,
            orgId: repo.orgId,
            snapshotId,
            mediaType: media.mediaType,
            sortOrder: media.sortOrder,
            remoteUrl: media.remoteUrl,
            localPath: '',
            mimeType: media.mimeType,
            width: media.width,
            height: media.height,
            fileSize: media.fileSize || 0,
            sha256: media.sha256,
            downloadStatus: media.downloadStatus
          }))
        })
      }
      return { outcome: (existing ? 'updated' : 'created') as 'updated' | 'created', localProductId }
    })
    const product = await this.getEbayLocalProduct(txResult.localProductId)
    if (!product) throw httpError(500, 'LOCAL_PRODUCT_SAVE_FAILED', '本地产品保存失败')
    return { outcome: txResult.outcome, product }
  }

  /** 本地产品行级元数据同步（stageRemovedAt 互斥标记、平台类目/核心词/publishRef/中文标题/草稿数量等 extras） */
  async updateEbayLocalProductRowMeta(
    localProductId: string,
    patch: EbayLocalProductRowMetaPatch,
    baseUpdatedAt?: string | null
  ): Promise<{ outcome: 'updated' | 'conflict'; product: EbayLocalProduct }> {
    const row = await this.db.ebayLocalProduct.findFirst({ where: { id: localProductId, orgId: this.orgId } })
    if (!row) throw httpError(404, 'LOCAL_PRODUCT_NOT_FOUND', '本地产品不存在或已删除')
    if (isEbayOptimisticConflict(row.updatedAt, baseUpdatedAt)) {
      const current = await this.getEbayLocalProduct(localProductId)
      if (!current) throw httpError(404, 'LOCAL_PRODUCT_NOT_FOUND', '本地产品不存在或已删除')
      return { outcome: 'conflict', product: current }
    }

    const merged = { ...normalizeEbayLocalProductExtras(row.extras as unknown as EbayLocalProductRowExtras | null) } as Record<string, unknown>
    const extraKeys: Array<keyof EbayLocalProductRowMetaPatch> = [
      'platformCategoryId', 'platformCategoryName', 'coreTermZh', 'coreTermEn', 'publishRef',
      'draftSavedAt', 'titleZh', 'titleZhAt', 'draftQuantity', 'draftQuantityAt', 'ownerUserId'
    ]
    for (const key of extraKeys) {
      if (patch[key] !== undefined) merged[key] = patch[key]
    }
    const extrasJson = toJsonObject(normalizeEbayLocalProductExtras(merged as EbayLocalProductRowExtras))
    const data: Record<string, unknown> = { extras: extrasJson, updatedAt: new Date().toISOString() }
    if (patch.categoryId !== undefined) data.categoryId = patch.categoryId
    if (patch.categoryName !== undefined) data.categoryName = patch.categoryName
    if (patch.stageRemovedAt !== undefined) data.stageRemovedAt = patch.stageRemovedAt

    await this.db.ebayLocalProduct.update({ where: { id: localProductId }, data })

    if ((patch.categoryId !== undefined || patch.categoryName !== undefined) && row.latestSnapshotId) {
      const snap = await this.db.ebayLocalProductSnapshot.findFirst({ where: { id: row.latestSnapshotId, orgId: this.orgId } })
      if (snap && isRecord(snap.payload)) {
        const payload = { ...snap.payload }
        if (isRecord(payload.sourceListing)) {
          payload.sourceListing = {
            ...payload.sourceListing,
            ...(patch.categoryId !== undefined ? { categoryId: patch.categoryId } : {}),
            ...(patch.categoryName !== undefined ? { categoryName: patch.categoryName } : {})
          }
        }
        await this.db.ebayLocalProductSnapshot.update({ where: { id: snap.id }, data: { payload: toJsonObject(payload) } })
      }
    }

    const product = await this.getEbayLocalProduct(localProductId)
    if (!product) throw httpError(500, 'LOCAL_PRODUCT_SAVE_FAILED', '本地产品保存失败')
    return { outcome: 'updated', product }
  }

  async removeEbayLocalProduct(localProductId: string, baseUpdatedAt?: string | null) {
    if (baseUpdatedAt !== undefined) {
      const row = await this.db.ebayLocalProduct.findFirst({ where: { id: localProductId, orgId: this.orgId } })
      if (!row) throw httpError(404, 'LOCAL_PRODUCT_NOT_FOUND', '本地产品不存在或已删除')
      if (isEbayOptimisticConflict(row.updatedAt, baseUpdatedAt)) {
        throw httpError(409, 'VERSION_CONFLICT', EBAY_VERSION_CONFLICT_MESSAGE)
      }
    }
    const result = await this.db.ebayLocalProduct.deleteMany({ where: { id: localProductId, orgId: this.orgId } })
    if (!result.count) throw httpError(404, 'LOCAL_PRODUCT_NOT_FOUND', '本地产品不存在或已删除')
    return true
  }

  // ---------------------------------------------------------------- 跨机标题阶段草稿与列表级采纳/假设状态

  async getEbayTitleStageDrafts(storeId: string, listingId?: string): Promise<EbayTitleStageDraftRecord[]> {
    const rows = await this.db.ebayTitleStageDraft.findMany({
      where: { orgId: this.orgId, storeId, ...(listingId ? { listingId } : {}) },
      orderBy: { updatedAt: 'desc' }
    })
    return rows.map(row => row.payload as unknown as EbayTitleStageDraftRecord)
  }

  async saveEbayTitleStageDraft(
    input: Partial<EbayTitleStageDraftRecord> & { storeId: string; listingId: string; source: 'ORIGINAL_FACTS' | 'MARKET' },
    baseUpdatedAt?: string | null
  ): Promise<{ outcome: 'saved' | 'conflict'; draft: EbayTitleStageDraftRecord }> {
    await this.requireStore(input.storeId)
    const existing = await this.db.ebayTitleStageDraft.findFirst({
      where: { orgId: this.orgId, storeId: input.storeId, listingId: input.listingId, source: input.source }
    })
    if (existing && isEbayOptimisticConflict(existing.updatedAt, baseUpdatedAt)) {
      return { outcome: 'conflict', draft: existing.payload as unknown as EbayTitleStageDraftRecord }
    }
    const now = new Date().toISOString()
    const draft: EbayTitleStageDraftRecord = {
      ...input,
      id: existing?.id || input.id || randomUUID(),
      fingerprint: input.fingerprint ?? (existing?.fingerprint || ''),
      selectedTitle: input.selectedTitle ?? (existing?.selectedTitle || ''),
      result: input.result !== undefined ? input.result : (existing ? (existing.payload as Record<string, unknown>).result : {}),
      translations: input.translations || (existing ? ((existing.payload as Record<string, unknown>).translations as Record<string, string> || {}) : {}),
      createdAt: existing?.createdAt || now,
      updatedAt: now
    }
    await this.db.ebayTitleStageDraft.upsert({
      where: { storeId_listingId_source: { storeId: draft.storeId, listingId: draft.listingId, source: draft.source } },
      create: {
        id: draft.id, orgId: this.orgId, storeId: draft.storeId, listingId: draft.listingId, source: draft.source,
        fingerprint: draft.fingerprint, selectedTitle: draft.selectedTitle,
        payload: toJsonObject(draft), createdAt: draft.createdAt, updatedAt: draft.updatedAt
      },
      update: {
        fingerprint: draft.fingerprint, selectedTitle: draft.selectedTitle,
        payload: toJsonObject(draft), updatedAt: draft.updatedAt
      }
    })
    return { outcome: 'saved', draft }
  }

  async getEbayListingSyncStates(storeId?: string): Promise<Array<Record<string, unknown> & { storeId: string; listingId: string; updatedAt: string }>> {
    const rows = await this.db.ebayListingSyncState.findMany({
      where: { orgId: this.orgId, ...(storeId ? { storeId } : {}) },
      orderBy: { updatedAt: 'desc' }
    })
    return rows.map(row => ({
      ...(isRecord(row.payload) ? row.payload : {}),
      storeId: row.storeId,
      listingId: row.listingId,
      updatedAt: row.updatedAt
    }))
  }

  /** 列表级图片采纳/利润假设同步：只覆盖本次提供的字段，另一字段保留，避免两页互相冲掉 */
  async saveEbayListingSyncState(
    input: { storeId: string; listingId: string; imageSimplified?: unknown; profitAssumptions?: unknown },
    baseUpdatedAt?: string | null
  ): Promise<{ outcome: 'saved' | 'conflict'; state: Record<string, unknown> & { storeId: string; listingId: string; updatedAt: string } }> {
    await this.requireStore(input.storeId)
    const existing = await this.db.ebayListingSyncState.findFirst({
      where: { orgId: this.orgId, storeId: input.storeId, listingId: input.listingId }
    })
    if (existing && isEbayOptimisticConflict(existing.updatedAt, baseUpdatedAt)) {
      const state = { ...(isRecord(existing.payload) ? existing.payload : {}), storeId: existing.storeId, listingId: existing.listingId, updatedAt: existing.updatedAt }
      return { outcome: 'conflict', state }
    }
    const merged: Record<string, unknown> = { ...(existing && isRecord(existing.payload) ? existing.payload : {}) }
    if (input.imageSimplified !== undefined) merged.imageSimplified = input.imageSimplified
    if (input.profitAssumptions !== undefined) merged.profitAssumptions = input.profitAssumptions
    const updatedAt = new Date().toISOString()
    await this.db.ebayListingSyncState.upsert({
      where: { storeId_listingId: { storeId: input.storeId, listingId: input.listingId } },
      create: { id: randomUUID(), orgId: this.orgId, storeId: input.storeId, listingId: input.listingId, payload: toJsonObject(merged), updatedAt },
      update: { payload: toJsonObject(merged), updatedAt }
    })
    return { outcome: 'saved', state: { ...merged, storeId: input.storeId, listingId: input.listingId, updatedAt } }
  }

  // ---------------------------------------------------------------- 图片视觉检查

  async getEbayImageVisualInspection(localProductId: string): Promise<EbayImageVisualInspectionReport | null> {
    const product = await this.db.ebayLocalProduct.findFirst({ where: { id: localProductId, orgId: this.orgId }, select: { latestSnapshotId: true } })
    if (!product) return null
    const snapshot = await this.db.ebayLocalProductSnapshot.findFirst({
      where: { id: product.latestSnapshotId, localProductId, orgId: this.orgId },
      select: { contentHash: true }
    })
    if (!snapshot) return null
    const row = await this.db.ebayImageVisualInspection.findFirst({
      where: { orgId: this.orgId, localProductId, snapshotId: product.latestSnapshotId, contentHash: snapshot.contentHash },
      orderBy: { checkedAt: 'desc' },
      select: { reportJson: true }
    })
    return row ? (row.reportJson as unknown as EbayImageVisualInspectionReport) : null
  }

  async saveEbayImageVisualInspection(localProductId: string, snapshot: EbayLocalProductSnapshot, report: EbayImageVisualInspectionReport): Promise<EbayImageVisualInspectionReport> {
    const current = await this.db.ebayLocalProduct.findFirst({ where: { id: localProductId, orgId: this.orgId }, select: { latestSnapshotId: true } })
    if (!current || current.latestSnapshotId !== snapshot.id) throw httpError(409, 'LOCAL_PRODUCT_STALE', '本地产品内容已变化，请按最新版本重新检查')
    await this.db.ebayImageVisualInspection.create({
      data: {
        id: randomUUID(),
        orgId: this.orgId,
        localProductId,
        snapshotId: snapshot.id,
        contentHash: snapshot.contentHash,
        status: report.status,
        reportJson: report as unknown as Prisma.JsonObject,
        checkedAt: report.checkedAt,
        updatedAt: report.checkedAt
      }
    })
    return report
  }

  async reviewEbayImageVisualRule(input: EbayImageVisualReviewInput): Promise<EbayImageVisualInspectionReport> {
    const product = await this.db.ebayLocalProduct.findFirst({ where: { id: input.localProductId, orgId: this.orgId }, select: { latestSnapshotId: true } })
    if (!product) throw httpError(404, 'LOCAL_PRODUCT_NOT_FOUND', '本地产品不存在或已删除')
    const snapshot = await this.db.ebayLocalProductSnapshot.findFirst({
      where: { id: product.latestSnapshotId, localProductId: input.localProductId, orgId: this.orgId },
      select: { contentHash: true }
    })
    if (!snapshot) throw httpError(404, 'SNAPSHOT_NOT_FOUND', '本地产品快照不存在')
    const row = await this.db.ebayImageVisualInspection.findFirst({
      where: { orgId: this.orgId, localProductId: input.localProductId, snapshotId: product.latestSnapshotId, contentHash: snapshot.contentHash },
      orderBy: { checkedAt: 'desc' },
      select: { id: true, reportJson: true }
    })
    if (!row) throw httpError(400, 'VISUAL_INSPECTION_MISSING', '当前本地产品版本尚未执行图片内容检查')
    const report = row.reportJson as unknown as EbayImageVisualInspectionReport
    const image = report.images.find(item => item.mediaId === input.mediaId)
    const rule = image?.rules.find(item => item.rule === input.rule)
    if (!image || !rule) throw httpError(400, 'VISUAL_RULE_NOT_FOUND', '待复核图片规则不存在')
    if (rule.status !== 'REVIEW' && !rule.manualReview) throw httpError(400, 'VISUAL_RULE_NOT_REVIEWABLE', '只有人工复核项可以手动确认')
    const reviewedAt = new Date().toISOString()
    rule.modelStatus = rule.modelStatus || rule.status
    rule.status = input.decision
    rule.manualReview = {
      decision: input.decision,
      reviewedAt,
      reviewedBy: input.reviewedBy.trim() || '本机用户',
      note: input.note.trim() || '人工查看原图后确认'
    }
    const updated = rebuildEbayImageVisualReport(report)
    await this.inTx(async repo => {
      await repo.db.ebayImageVisualInspection.update({
        where: { id: row.id },
        data: { status: updated.status, reportJson: updated as unknown as Prisma.JsonObject, updatedAt: reviewedAt }
      })
      await repo.db.ebayImageVisualReviewEvent.create({
        data: {
          id: randomUUID(),
          orgId: repo.orgId,
          inspectionId: row.id,
          mediaId: input.mediaId,
          ruleCode: input.rule,
          decision: input.decision,
          reviewedBy: rule.manualReview!.reviewedBy,
          reviewNote: rule.manualReview!.note,
          reviewedAt
        }
      })
    })
    return updated
  }

  // ---------------------------------------------------------------- 类目工作区

  async getEbayCategoryWorkspace(storeId: string): Promise<EbayCategoryWorkspace> {
    const rows = await this.db.ebayStoreCategory.findMany({
      where: { orgId: this.orgId, storeId, status: 'ACTIVE' },
      orderBy: [{ level: 'asc' }, { sortOrder: 'asc' }]
    })
    const categories: EbayStoreCategory[] = rows.map(row => ({
      storeId: row.storeId,
      categoryId: row.categoryId,
      name: row.name,
      parentCategoryId: row.parentCategoryId,
      level: row.level,
      childCount: row.childCount,
      listingCount: row.listingCount,
      sortOrder: row.sortOrder,
      status: 'ACTIVE',
      syncedAt: row.syncedAt
    }))
    const run = await this.db.ebayCategorySyncRun.findFirst({
      where: { orgId: this.orgId, storeId },
      orderBy: { syncedAt: 'desc' }
    })
    const lastSync: EbayCategorySyncSummary | undefined = run
      ? {
          storeId,
          total: run.totalCount,
          added: run.addedCount,
          renamed: run.renamedCount,
          moved: run.movedCount,
          removed: run.removedCount,
          reordered: run.reorderedCount,
          changes: run.changes as unknown as EbayCategoryChange[],
          syncedAt: run.syncedAt
        }
      : undefined
    return { categories, lastSync }
  }

  async saveEbayStoreCategories(storeId: string, categories: EbayStoreCategory[]): Promise<EbayCategoryWorkspace> {
    await this.requireStore(storeId)
    if (!categories.length) throw httpError(400, 'CATEGORY_EMPTY', 'eBay店铺目录为空，已取消写入')
    await this.inTx(async repo => {
      const existingRows = await repo.db.ebayStoreCategory.findMany({
        where: { orgId: repo.orgId, storeId },
        select: { categoryId: true, name: true, parentCategoryId: true, sortOrder: true, status: true }
      })
      const existing = new Map(existingRows.map(row => [row.categoryId, row]))
      const remoteIds = new Set(categories.map(item => item.categoryId))
      const changes: EbayCategoryChange[] = []
      let added = 0
      let renamed = 0
      let moved = 0
      let removed = 0
      let reordered = 0
      for (const item of categories) {
        const previous = existing.get(item.categoryId)
        if (!previous || previous.status === 'REMOVED') {
          added += 1
          changes.push({ type: 'ADDED', categoryId: item.categoryId, beforeName: '', afterName: item.name })
          continue
        }
        if (previous.name !== item.name) {
          renamed += 1
          changes.push({ type: 'RENAMED', categoryId: item.categoryId, beforeName: previous.name, afterName: item.name })
        }
        if (previous.parentCategoryId !== item.parentCategoryId) {
          moved += 1
          changes.push({ type: 'MOVED', categoryId: item.categoryId, beforeName: previous.name, afterName: item.name })
        }
        if (previous.sortOrder !== item.sortOrder) {
          reordered += 1
          changes.push({ type: 'REORDERED', categoryId: item.categoryId, beforeName: item.name, afterName: item.name })
        }
      }
      for (const previous of existingRows) {
        if (previous.status === 'ACTIVE' && !previous.categoryId.startsWith('collected:') && !remoteIds.has(previous.categoryId)) {
          removed += 1
          changes.push({ type: 'REMOVED', categoryId: previous.categoryId, beforeName: previous.name, afterName: '' })
        }
      }
      const now = new Date().toISOString()
      for (const item of categories) {
        await repo.db.ebayStoreCategory.upsert({
          where: { storeId_categoryId: { storeId, categoryId: item.categoryId } },
          create: {
            orgId: repo.orgId,
            storeId,
            categoryId: item.categoryId,
            name: item.name,
            parentCategoryId: item.parentCategoryId,
            level: item.level,
            childCount: item.childCount,
            listingCount: item.listingCount,
            sortOrder: item.sortOrder,
            status: 'ACTIVE',
            syncedAt: now,
            updatedAt: now
          },
          update: {
            name: item.name,
            parentCategoryId: item.parentCategoryId,
            level: item.level,
            childCount: item.childCount,
            listingCount: item.listingCount,
            sortOrder: item.sortOrder,
            status: 'ACTIVE',
            syncedAt: now,
            updatedAt: now
          }
        })
      }
      await repo.db.ebayStoreCategory.updateMany({
        where: {
          orgId: repo.orgId,
          storeId,
          status: 'ACTIVE',
          categoryId: { notIn: categories.map(item => item.categoryId), not: { startsWith: 'collected:' } }
        },
        data: { status: 'REMOVED', syncedAt: now, updatedAt: now }
      })
      await repo.db.ebayCategorySyncRun.create({
        data: {
          id: randomUUID(),
          orgId: repo.orgId,
          storeId,
          totalCount: categories.length,
          addedCount: added,
          renamedCount: renamed,
          movedCount: moved,
          removedCount: removed,
          reorderedCount: reordered,
          changes: changes as unknown as Prisma.JsonArray,
          syncedAt: now
        }
      })
      await repo.reconcileEbayListingCategories(storeId)
    })
    return this.getEbayCategoryWorkspace(storeId)
  }

  // ---------------------------------------------------------------- 市场研究

  private normalizeEbayMarketResearchSnapshot(snapshot: EbayMarketResearchSnapshot): EbayMarketResearchSnapshot | undefined {
    // 与 src/shared/contracts.ts 的 EbayMarketResearchSnapshot.source 手工镜像（server 不 import shared）
    if (!['EBAY_PRODUCT_RESEARCH', 'EBAY_SOLD_SEARCH', 'OMKAR_EBAY_SCRAPER'].includes(snapshot.source)) return undefined
    if (snapshot.captureMode && !['MANUAL_RESEARCH_PAGE', 'AUTOMATIC'].includes(snapshot.captureMode)) return undefined
    const valid = snapshot.samples.filter(item => !/^(shop on ebay|sign in|register|see all|view item|research)$/i.test(item.title.trim()))
    const unique = new Map<string, EbayMarketResearchSnapshot['samples'][number]>()
    valid.forEach(item => {
      const key = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
      if (key && !unique.has(key)) unique.set(key, item)
    })
    const samples = [...unique.values()]
    const soldQuantityEvidenceCount = snapshot.soldQuantityEvidenceCount ?? samples.filter(item => Number((item.soldQuantity || '').replace(/,/g, '')) > 0).length
    const rankingBasis = snapshot.rankingBasis || (soldQuantityEvidenceCount >= Math.min(5, Math.max(1, Math.ceil(samples.length * 0.1))) ? 'SOLD_QUANTITY' : 'EBAY_RESULT_ORDER')
    return {
      ...snapshot,
      rawSampleCount: snapshot.rawSampleCount ?? snapshot.samples.length,
      samples,
      sampleCount: samples.length,
      analysisSampleCount: Math.min(snapshot.analysisSampleCount ?? 30, samples.length),
      rankingBasis,
      soldQuantityEvidenceCount
    }
  }

  async getEbayMarketResearch(storeId: string, listingId: string): Promise<EbayMarketResearchSnapshot | undefined> {
    const row = await this.db.ebayMarketResearch.findFirst({ where: { orgId: this.orgId, storeId, listingId }, select: { payload: true } })
    return row ? this.normalizeEbayMarketResearchSnapshot(row.payload as unknown as EbayMarketResearchSnapshot) : undefined
  }

  async getEbayMarketResearchHistory(storeId: string, listingId: string): Promise<EbayMarketResearchSnapshot[]> {
    const rows = await this.db.ebayMarketResearchHistory.findMany({
      where: { orgId: this.orgId, storeId, listingId },
      orderBy: { fetchedAt: 'desc' },
      take: 30,
      select: { payload: true }
    })
    return rows
      .map(row => this.normalizeEbayMarketResearchSnapshot(row.payload as unknown as EbayMarketResearchSnapshot))
      .filter((snapshot): snapshot is EbayMarketResearchSnapshot => Boolean(snapshot))
  }

  async saveEbayMarketResearch(snapshot: EbayMarketResearchSnapshot): Promise<EbayMarketResearchSnapshot> {
    await this.db.ebayMarketResearch.upsert({
      where: { storeId_listingId: { storeId: snapshot.storeId, listingId: snapshot.listingId } },
      create: { id: snapshot.id, orgId: this.orgId, storeId: snapshot.storeId, listingId: snapshot.listingId, payload: snapshot as unknown as Prisma.JsonObject, fetchedAt: snapshot.fetchedAt },
      update: { id: snapshot.id, payload: snapshot as unknown as Prisma.JsonObject, fetchedAt: snapshot.fetchedAt }
    })
    return snapshot
  }

  async recordEbayMarketResearch(snapshot: EbayMarketResearchSnapshot): Promise<EbayMarketResearchSnapshot> {
    await this.inTx(async repo => {
      await repo.db.ebayMarketResearchHistory.create({
        data: { id: snapshot.id, orgId: repo.orgId, storeId: snapshot.storeId, listingId: snapshot.listingId, payload: snapshot as unknown as Prisma.JsonObject, fetchedAt: snapshot.fetchedAt }
      })
      await repo.db.ebayMarketResearch.upsert({
        where: { storeId_listingId: { storeId: snapshot.storeId, listingId: snapshot.listingId } },
        create: { id: snapshot.id, orgId: repo.orgId, storeId: snapshot.storeId, listingId: snapshot.listingId, payload: snapshot as unknown as Prisma.JsonObject, fetchedAt: snapshot.fetchedAt },
        update: { id: snapshot.id, payload: snapshot as unknown as Prisma.JsonObject, fetchedAt: snapshot.fetchedAt }
      })
    })
    return snapshot
  }

  async decideEbayMarketResearchTerm(request: EbayMarketResearchDecisionRequest): Promise<EbayMarketResearchSnapshot> {
    const snapshot = await this.getEbayMarketResearch(request.storeId, request.listingId)
    if (!snapshot) throw httpError(404, 'MARKET_RESEARCH_NOT_FOUND', '尚未获取当前商品的 eBay 市场数据')
    const key = request.kind === 'KEYWORD' ? 'keywords' : 'combinations'
    const index = snapshot[key].findIndex(item => item.term === request.term)
    if (index < 0) throw httpError(400, 'MARKET_TERM_NOT_FOUND', '当前市场词不存在，请重新获取市场数据')
    snapshot[key][index] = {
      ...snapshot[key][index]!,
      factStatus: request.status,
      factSource: request.status === 'CONFIRMED' ? '人工确认：与当前商品事实一致' : request.status === 'EXCLUDED' ? '人工排除：不得用于当前商品标题' : '市场成交词，需结合商品事实人工确认'
    }
    return this.saveEbayMarketResearch({ ...snapshot, id: randomUUID() })
  }

  // ---------------------------------------------------------------- 标题决策 / 交接

  async getEbayTitleDecision(storeId: string, listingId: string): Promise<EbayTitleDecision | undefined> {
    const row = await this.db.ebayTitleDecision.findFirst({ where: { orgId: this.orgId, storeId, listingId }, select: { payload: true } })
    return row ? (row.payload as unknown as EbayTitleDecision) : undefined
  }

  async saveEbayTitleDecision(input: EbayTitleDecisionInput, audit: EbayTitleDecision['audit']): Promise<EbayTitleDecision> {
    const decision: EbayTitleDecision = { ...input, audit, id: randomUUID(), status: 'CONFIRMED', confirmedAt: new Date().toISOString() }
    await this.db.ebayTitleDecision.upsert({
      where: { storeId_listingId: { storeId: decision.storeId, listingId: decision.listingId } },
      create: { id: decision.id, orgId: this.orgId, storeId: decision.storeId, listingId: decision.listingId, researchSnapshotId: decision.researchSnapshotId, payload: decision as unknown as Prisma.JsonObject, confirmedAt: decision.confirmedAt },
      update: { id: decision.id, researchSnapshotId: decision.researchSnapshotId, payload: decision as unknown as Prisma.JsonObject, confirmedAt: decision.confirmedAt }
    })
    return decision
  }

  async getEbayTitleHandoff(storeId: string, listingId: string): Promise<EbayTitleHandoff | undefined> {
    const row = await this.db.ebayTitleHandoff.findFirst({ where: { orgId: this.orgId, storeId, listingId }, select: { payload: true } })
    return row ? (row.payload as unknown as EbayTitleHandoff) : undefined
  }

  async saveEbayTitleHandoff(handoff: EbayTitleHandoff): Promise<EbayTitleHandoff> {
    await this.db.ebayTitleHandoff.upsert({
      where: { storeId_listingId: { storeId: handoff.storeId, listingId: handoff.listingId } },
      create: { id: handoff.id, orgId: this.orgId, storeId: handoff.storeId, listingId: handoff.listingId, titleDecisionId: handoff.titleDecisionId, status: handoff.status, payload: handoff as unknown as Prisma.JsonObject, createdAt: handoff.createdAt, updatedAt: handoff.updatedAt },
      update: { id: handoff.id, titleDecisionId: handoff.titleDecisionId, status: handoff.status, payload: handoff as unknown as Prisma.JsonObject, updatedAt: handoff.updatedAt }
    })
    return handoff
  }

  // ---------------------------------------------------------------- 内容优化记录

  async getEbayContentOptimizationRecord(storeId: string, listingId: string): Promise<EbayContentOptimizationRecord | undefined> {
    const row = await this.db.ebayContentOptimizationRecord.findFirst({ where: { orgId: this.orgId, storeId, listingId }, select: { payload: true } })
    return row ? (row.payload as unknown as EbayContentOptimizationRecord) : undefined
  }

  async saveEbayContentOptimizationRecord(input: EbayContentOptimizationRecordInput): Promise<EbayContentOptimizationRecord> {
    const existing = await this.db.ebayContentOptimizationRecord.findFirst({
      where: { orgId: this.orgId, storeId: input.storeId, listingId: input.listingId },
      select: { id: true, createdAt: true }
    })
    const now = new Date().toISOString()
    const record: EbayContentOptimizationRecord = { ...input, id: existing?.id || randomUUID(), createdAt: existing?.createdAt || now, updatedAt: now }
    await this.db.ebayContentOptimizationRecord.upsert({
      where: { storeId_listingId: { storeId: record.storeId, listingId: record.listingId } },
      create: { id: record.id, orgId: this.orgId, storeId: record.storeId, listingId: record.listingId, selectedTitle: record.selectedTitle, payload: record as unknown as Prisma.JsonObject, createdAt: record.createdAt, updatedAt: record.updatedAt },
      update: { selectedTitle: record.selectedTitle, payload: record as unknown as Prisma.JsonObject, updatedAt: record.updatedAt }
    })
    return record
  }

  // ---------------------------------------------------------------- 优化草稿 / 合规验证

  async getEbayOptimizationDrafts(storeId?: string): Promise<EbayOptimizationDraft[]> {
    const rows = await this.db.ebayOptimizationDraft.findMany({
      where: { orgId: this.orgId, ...(storeId ? { storeId } : {}) },
      orderBy: { updatedAt: 'desc' },
      select: { payload: true }
    })
    return rows.map(row => row.payload as unknown as EbayOptimizationDraft)
  }

  async getEbayOptimizationDraft(draftId: string): Promise<EbayOptimizationDraft | undefined> {
    const row = await this.db.ebayOptimizationDraft.findFirst({ where: { id: draftId, orgId: this.orgId }, select: { payload: true } })
    return row ? (row.payload as unknown as EbayOptimizationDraft) : undefined
  }

  async saveEbayOptimizationDraft(input: EbayOptimizationDraftInput): Promise<EbayOptimizationDraft> {
    return (await this.syncEbayOptimizationDraft(input)).draft
  }

  /** 优品/优化草稿同步写入（带可选乐观锁）：冲突时不落库、原样返回云端最新草稿供调用方核对 */
  async syncEbayOptimizationDraft(input: EbayOptimizationDraftInput, baseUpdatedAt?: string | null): Promise<{ outcome: 'saved' | 'conflict'; draft: EbayOptimizationDraft }> {
    const cleanInput = { ...(input as unknown as Record<string, unknown>) }
    delete cleanInput.baseUpdatedAt
    const typedInput = cleanInput as unknown as EbayOptimizationDraftInput
    const existing = await this.db.ebayOptimizationDraft.findFirst({
      where: { orgId: this.orgId, storeId: typedInput.storeId, listingId: typedInput.listingId }
    })
    if (existing && isEbayOptimisticConflict(existing.updatedAt, baseUpdatedAt)) {
      return { outcome: 'conflict', draft: existing.payload as unknown as EbayOptimizationDraft }
    }
    const now = new Date().toISOString()
    const draft: EbayOptimizationDraft = {
      ...typedInput,
      id: existing?.id || randomUUID(),
      status: 'PREMIUM',
      createdAt: existing?.createdAt || now,
      updatedAt: now
    }
    await this.db.ebayOptimizationDraft.upsert({
      where: { storeId_listingId: { storeId: draft.storeId, listingId: draft.listingId } },
      create: { id: draft.id, orgId: this.orgId, storeId: draft.storeId, listingId: draft.listingId, status: draft.status, payload: toJsonObject(draft), createdAt: draft.createdAt, updatedAt: draft.updatedAt },
      update: { status: draft.status, payload: toJsonObject(draft), updatedAt: draft.updatedAt }
    })
    return { outcome: 'saved', draft }
  }

  /**
   * 发布前合规验证（原版 validateEbayOptimizationDraft 1665-1702 行）：
   * 指纹匹配复用最新检查，否则重新执行；PASSED 或已复核的 REVIEW_REQUIRED 放行并签发许可；
   * 草稿回写合规结论字段。
   */
  async validateEbayOptimizationDraft(draftId: string): Promise<EbayPublishComplianceValidation> {
    const row = await this.db.ebayOptimizationDraft.findFirst({ where: { id: draftId, orgId: this.orgId }, select: { payload: true } })
    if (!row) throw httpError(404, 'DRAFT_NOT_FOUND', '优品草稿不存在，请刷新后重试')
    const draft = row.payload as unknown as EbayOptimizationDraft
    const compliance = new ComplianceRepository(this.orgId)
    const request: ComplianceCheckRequest = {
      productId: draft.listing.id,
      platform: 'EBAY',
      marketplaceSite: draft.listing.marketplaceId || 'EBAY_US',
      country: ebayCountryForMarketplace(draft.listing.marketplaceId || 'EBAY_US'),
      categoryId: draft.listing.categoryId,
      categoryName: draft.listing.categoryName,
      title: draft.selectedTitle,
      description: draft.description,
      imageUrl: draft.imageUrl,
      itemSpecifics: draft.itemSpecifics.map(item => ({ name: item.name, value: item.value }))
    }
    const fingerprint = complianceCheckFingerprint(request)
    const latest = await compliance.getLatestCheck(request.productId)
    const check = latest && latest.inputFingerprint === fingerprint && latest.gateStatus !== 'RECHECK_REQUIRED' ? latest : await compliance.runCheck(request)
    const publishAllowed = check.gateStatus === 'PASSED' || (check.gateStatus === 'REVIEW_REQUIRED' && Boolean(check.reviewedAt))
    const permit = publishAllowed ? await compliance.issueReleasePermit(check.id) : undefined
    if (permit) await compliance.resolveEnforcementCases(request.productId, '最新合规结论有效并已续签发布许可')
    const updated: EbayOptimizationDraft = {
      ...draft,
      complianceCheckId: check.id,
      complianceGateStatus: check.gateStatus,
      complianceRuleSetVersion: check.ruleSetVersion,
      complianceCheckedAt: check.checkedAt,
      complianceReviewedAt: check.reviewedAt,
      complianceInputFingerprint: check.inputFingerprint,
      updatedAt: new Date().toISOString()
    }
    await this.db.ebayOptimizationDraft.update({
      where: { id: draftId },
      data: { payload: updated as unknown as Prisma.JsonObject, updatedAt: updated.updatedAt }
    })
    const reason = publishAllowed
      ? check.gateStatus === 'PASSED' ? '已通过最新规则与内容一致性检查，可进入发布确认。' : '已完成最新规则检查和人工复核，可进入发布确认。'
      : check.gateStatus === 'BLOCKED' ? '存在禁止发布风险，必须整改或停止发布。' : check.gateStatus === 'REVIEW_REQUIRED' ? '当前结论需要人工复核并留痕。' : '规则或商品内容已变化，必须整改后重新检查。'
    return { draft: updated, check, permit, publishAllowed, reason }
  }

  // ---------------------------------------------------------------- 发布任务 / 验收

  async getEbayPublishTasks(storeId?: string): Promise<EbayPublishTask[]> {
    const rows = await this.db.ebayPublishTask.findMany({
      where: { orgId: this.orgId, ...(storeId ? { storeId } : {}) },
      orderBy: { updatedAt: 'desc' },
      select: { payload: true }
    })
    return rows.map(row => {
      const task = row.payload as unknown as EbayPublishTask
      if (task.videoUpload?.status === 'FILE_SELECTED' && /尚未上传或提交/.test(task.videoUpload.message)) {
        const message = '已选择本地视频文件，eBay 可能正在上传或处理；尚未提交，请人工确认处理结果'
        return { ...task, message, videoUpload: { ...task.videoUpload, message } }
      }
      return task
    })
  }

  async saveEbayPublishTask(task: EbayPublishTask): Promise<EbayPublishTask> {
    await this.db.ebayPublishTask.upsert({
      where: { storeId_draftId: { storeId: task.storeId, draftId: task.draftId } },
      create: { id: task.id, orgId: this.orgId, storeId: task.storeId, draftId: task.draftId, listingId: task.listingId, status: task.status, payload: task as unknown as Prisma.JsonObject, createdAt: task.createdAt, updatedAt: task.updatedAt },
      update: { id: task.id, status: task.status, payload: task as unknown as Prisma.JsonObject, updatedAt: task.updatedAt }
    })
    return task
  }

  async getEbayAcceptanceBatches(storeId: string): Promise<EbayAcceptanceBatch[]> {
    const rows = await this.db.ebayAcceptanceBatch.findMany({
      where: { orgId: this.orgId, storeId },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: { payload: true }
    })
    return rows.map(row => row.payload as unknown as EbayAcceptanceBatch)
  }

  async saveEbayAcceptanceBatch(batch: EbayAcceptanceBatch): Promise<EbayAcceptanceBatch> {
    await this.db.ebayAcceptanceBatch.create({
      data: { id: batch.id, orgId: this.orgId, storeId: batch.storeId, mode: batch.mode, status: batch.status, payload: batch as unknown as Prisma.JsonObject, createdAt: batch.createdAt }
    })
    return batch
  }
}
