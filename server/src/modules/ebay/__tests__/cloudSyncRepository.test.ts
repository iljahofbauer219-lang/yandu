import type { PrismaClient } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('../../../lib/prisma.js', () => ({ prisma: {} }))
import { EBAY_VERSION_CONFLICT_MESSAGE } from '../cloudSync.js'
import { EbayRepository } from '../repository.js'
import type { EbayListing, EbayLocalProductSnapshotInput, EbayOptimizationDraftInput } from '../types.js'
import { createMemoryPrisma } from './memoryPrisma.js'

const OLD = '2020-01-01T00:00:00.000Z'

let mem: ReturnType<typeof createMemoryPrisma>
let repo: EbayRepository

beforeEach(() => {
  mem = createMemoryPrisma()
  repo = new EbayRepository('org-1', mem.db as unknown as PrismaClient)
})

function buildListing(storeId: string, listingId: string, overrides: Partial<EbayListing> = {}): EbayListing {
  return {
    id: `${storeId}-${listingId}`,
    storeId,
    marketplaceId: 'EBAY_US',
    listingId,
    sku: `SKU-${listingId}`,
    title: `Listing ${listingId}`,
    price: '29.99',
    currency: 'USD',
    quantity: 3,
    imageUrl: `https://i.ebayimg.com/${listingId}.jpg`,
    categoryId: '11450',
    categoryName: 'Clothing',
    status: 'ACTIVE',
    viewUrl: `https://www.ebay.com/itm/${listingId}`,
    updatedAt: '2026-12-26T08:00:00.000Z',
    ...overrides
  }
}

function buildSnapshotInput(storeId: string, listingId: string, capturedAt = '2026-12-26T09:00:00.000Z', contentHash = `hash-${listingId}`): EbayLocalProductSnapshotInput {
  return {
    listing: buildListing(storeId, listingId),
    details: { url: `https://www.ebay.com/itm/${listingId}`, itemSpecifics: [{ name: 'Brand', value: 'Yandu' }], condition: 'New', imageUrls: [`https://i.ebayimg.com/${listingId}.jpg`] },
    media: [{
      id: 'media-1', mediaType: 'IMAGE', sortOrder: 0, remoteUrl: `https://i.ebayimg.com/${listingId}.jpg`,
      localPath: `/Users/macA/Downloads/${listingId}.jpg`, mimeType: 'image/jpeg', width: 1200, height: 1200, fileSize: 204800, sha256: 'abc', downloadStatus: 'DOWNLOADED',
      ...( { storageKey: `org-1/ebay/${listingId}.jpg` } )
    } as never],
    completeness: 90,
    missingFields: [],
    contentHash,
    capturedAt
  }
}

function buildDraftInput(storeId: string, listingId: string, selectedTitle: string, extra: Record<string, unknown> = {}): EbayOptimizationDraftInput {
  return {
    storeId,
    listingId,
    listing: buildListing(storeId, listingId),
    selectedTitle,
    titleVariants: [],
    itemSpecifics: [],
    description: '<p>desc</p>',
    imageUrl: `https://i.ebayimg.com/${listingId}.jpg`,
    scoreBefore: 60,
    scoreAfter: 92,
    ...extra
  } as EbayOptimizationDraftInput
}

async function createStore(orgId: string, id: string, name: string, username: string, createdAtIso: string, sellerId = '待同步') {
  await mem.db.ebayStore.create({
    data: { id, orgId, name, sellerId, marketplaceId: 'EBAY_US', status: 'PENDING', externalStoreKey: null, createdAt: new Date(createdAtIso), updatedAt: new Date(createdAtIso) }
  })
  if (username) {
    await mem.db.marketplaceAccountCredential.create({
      data: { accountId: `ebay:${id}`, orgId, platformCode: 'EBAY', username, encryptedPassword: 'enc-pw', updatedAt: createdAtIso }
    })
  }
}

describe('EbayRepository 跨机云同步与归并', () => {
  it('同一 eBay 登录帐号跨机解析到同一云端主店、非破坏归并重复店资产且幂等', async () => {
    await createStore('org-1', 'store-a', '美国主店', 'Seller@Example.com', '2026-01-01T00:00:00.000Z')
    await createStore('org-1', 'store-b', '砚都汽车店', 'seller@example.COM', '2026-06-01T00:00:00.000Z')

    const first = await repo.resolveEbayCloudStore({ name: '砚都汽车店', loginUsername: 'seller@example.com', canCreate: false, storeScope: null })
    expect(first.id).toBe('store-a')
    expect(first.externalStoreKey).toBe('login:seller@example.com|EBAY_US')

    await repo.saveEbayLocalProductSnapshot(buildSnapshotInput('store-a', 'L-1'))
    await repo.saveEbayLocalProductSnapshot(buildSnapshotInput('store-b', 'L-2'))
    await repo.saveEbayLocalProductSnapshot(buildSnapshotInput('store-b', 'L-1', '2026-12-26T12:00:00.000Z', 'hash-l1-from-b'))
    await repo.saveEbayOptimizationDraft(buildDraftInput('store-b', 'L-2', 'Draft from B', { returnedAt: '2026-12-26T12:30:00.000Z' }))
    await repo.saveEbayListings('store-b', [buildListing('store-b', 'L-2')])

    // 注意：上面 snapshot 带 localPath 保存到云端应已被剥离
    const bBeforeMerge = await repo.getEbayLocalProducts('store-b')
    expect(bBeforeMerge.every(p => p.snapshot.media.every(m => m.localPath === ''))).toBe(true)

    const resolved = await repo.resolveEbayCloudStore({ name: '砚都汽车店', loginUsername: 'seller@example.com', canCreate: false, storeScope: null })
    expect(resolved.id).toBe('store-a')
    expect((await repo.getEbayStores()).map(s => s.id)).toEqual(['store-a'])

    const mergedProducts = await repo.getEbayLocalProducts('store-a')
    expect(mergedProducts.map(p => p.listingId).sort()).toEqual(['L-1', 'L-2'])
    const l1 = mergedProducts.find(p => p.listingId === 'L-1')!
    expect(l1.versionCount).toBeGreaterThanOrEqual(2)
    expect(l1.snapshot.contentHash).toBe('hash-l1-from-b')
    expect(l1.snapshot.sourceListing.storeId).toBe('store-a')

    const drafts = await repo.getEbayOptimizationDrafts('store-a')
    expect(drafts).toHaveLength(1)
    expect(drafts[0]!.selectedTitle).toBe('Draft from B')
    expect((drafts[0] as unknown as { returnedAt?: string }).returnedAt).toBe('2026-12-26T12:30:00.000Z')
    expect(drafts[0]!.storeId).toBe('store-a')

    const listings = await repo.getEbayListings('store-a')
    expect(listings.map(l => l.listingId)).toEqual(['L-2'])
    expect(listings[0]!.storeId).toBe('store-a')

    // 隐藏店不物理删除（保留凭据/审计），但标记 mergedIntoStoreId
    const loserRow = mem.tables.ebayStore.find(r => r.id === 'store-b')!
    expect(loserRow.mergedIntoStoreId).toBe('store-a')
    expect(loserRow.externalStoreKey).toBeNull()
    expect(mem.tables.marketplaceAccountCredential.some(r => r.accountId === 'ebay:store-b')).toBe(true)

    // 再次从不同机器名解析仍幂等指向同一主店，不重复归并、不新增 LP 版本
    const versionAfterMerge = (await repo.getEbayLocalProducts('store-a')).find(p => p.listingId === 'L-1')!.versionCount
    const again = await repo.resolveEbayCloudStore({ name: '另一个本机店名', loginUsername: 'SELLER@example.com', canCreate: true, storeScope: null })
    expect(again.id).toBe('store-a')
    expect((await repo.getEbayLocalProducts('store-a')).find(p => p.listingId === 'L-1')!.versionCount).toBe(versionAfterMerge)
    expect(mem.tables.ebayStore).toHaveLength(2)
  })

  it('storeScope 无权限在归并/写入前拒绝；canCreate=false 缺店时抛 403；缺 key 抛 400', async () => {
    await createStore('org-1', 'store-a', '美国主店', 'seller@example.com', '2026-01-01T00:00:00.000Z')
    await expect(
      repo.resolveEbayCloudStore({ name: '汽车店', loginUsername: 'seller@example.com', canCreate: true, storeScope: [] })
    ).rejects.toMatchObject({ statusCode: 403, code: 'STORE_ACCESS_DENIED' })
    expect(mem.tables.ebayStore.find(r => r.id === 'store-a')!.mergedIntoStoreId).toBeNull()

    await expect(
      repo.resolveEbayCloudStore({ name: '汽车店', loginUsername: 'other@example.com', canCreate: false, storeScope: null })
    ).rejects.toMatchObject({ statusCode: 403 })
    expect(mem.tables.ebayStore).toHaveLength(1)

    await expect(
      repo.resolveEbayCloudStore({ name: '汽车店', loginUsername: '', sellerId: '待同步', canCreate: true, storeScope: null })
    ).rejects.toMatchObject({ statusCode: 400, code: 'EXTERNAL_STORE_KEY_MISSING' })
  })

  it('strict storeScope 成员只在其有权限的重复店之间归并，不动未授权店铺', async () => {
    await createStore('org-1', 'store-a', 'A店', 'seller@example.com', '2026-01-01T00:00:00.000Z')
    await createStore('org-1', 'store-b', 'B店', 'seller@example.com', '2026-06-01T00:00:00.000Z')
    const store = await repo.resolveEbayCloudStore({ name: 'B店', loginUsername: 'seller@example.com', canCreate: false, storeScope: ['store-b'] })
    expect(store.id).toBe('store-b')
    expect(mem.tables.ebayStore.find(r => r.id === 'store-a')!.mergedIntoStoreId).toBeNull()
  })

  it('不同 orgId 之间店铺身份隔离', async () => {
    await createStore('org-1', 'store-a', '主店', 'seller@example.com', '2026-01-01T00:00:00.000Z')
    const otherRepo = new EbayRepository('org-2', mem.db as unknown as PrismaClient)
    const other = await otherRepo.resolveEbayCloudStore({ name: 'org2主店', loginUsername: 'seller@example.com', canCreate: true, storeScope: null })
    expect(other.id).not.toBe('store-a')
    expect(other.id).toBeTruthy()
  })

  it('本地产品同步：剥离 localPath、extras 往返完整、contentHash 未变不增版本、乐观锁与首次同步新者胜', async () => {
    await createStore('org-1', 'store-a', '美国主店', 'seller@example.com', '2026-01-01T00:00:00.000Z')
    const input = buildSnapshotInput('store-a', 'L-1', '2026-12-26T09:00:00.000Z', 'hash-v1')
    const first = await repo.syncEbayLocalProductSnapshot(input, { extras: { platformCategoryId: '11450', coreTermZh: '椅子', coreTermEn: 'chair', publishRef: { kind: 'draft', id: 'd1', at: '2026-12-26' }, draftQuantity: 12 } })
    expect(first.outcome).toBe('created')
    expect(first.product.versionCount).toBe(1)
    expect(first.product.snapshot.media[0]!.localPath).toBe('')
    expect((first.product.snapshot.media[0] as unknown as { storageKey?: string }).storageKey).toBe('org-1/ebay/L-1.jpg')
    expect(first.product.coreTermZh).toBe('椅子')
    expect(first.product.platformCategoryId).toBe('11450')
    expect(first.product.publishRef).toMatchObject({ kind: 'draft', id: 'd1' })
    expect(first.product.draftQuantity).toBe(12)

    // 从 DB 表列也确认 localPath 未落本机路径
    expect(mem.tables.ebayLocalProductMedia.every(r => r.localPath === '')).toBe(true)

    const sameHash = await repo.syncEbayLocalProductSnapshot({ ...input, capturedAt: '2026-12-26T10:00:00.000Z' })
    expect(sameHash.outcome).toBe('unchanged')
    expect(sameHash.product.versionCount).toBe(1)
    expect(sameHash.product.updatedAt).toBe('2026-12-26T09:00:00.000Z')

    const staleWrite = await repo.syncEbayLocalProductSnapshot(
      { ...buildSnapshotInput('store-a', 'L-1', '2026-12-26T11:00:00.000Z', 'hash-stale') },
      { baseUpdatedAt: '2026-12-26T08:00:00.000Z' }
    )
    expect(staleWrite.outcome).toBe('conflict')
    expect(staleWrite.product.snapshot.contentHash).toBe('hash-v1')
    expect(mem.tables.ebayLocalProductSnapshot.filter(r => r.localProductId === first.product.id)).toHaveLength(1)

    const freshWrite = await repo.syncEbayLocalProductSnapshot(
      { ...buildSnapshotInput('store-a', 'L-1', '2026-12-26T11:00:00.000Z', 'hash-v2') },
      { baseUpdatedAt: first.product.updatedAt }
    )
    expect(freshWrite.outcome).toBe('updated')
    expect(freshWrite.product.versionCount).toBe(2)

    // firstSync：旧副本不覆盖云端新数据（相等也留云端），新副本覆盖
    const olderFirst = await repo.syncEbayLocalProductSnapshot(
      buildSnapshotInput('store-a', 'L-1', '2026-12-26T09:30:00.000Z', 'hash-older-mac'),
      { firstSync: true }
    )
    expect(olderFirst.outcome).toBe('skipped-older')
    expect(olderFirst.product.snapshot.contentHash).toBe('hash-v2')
    expect(olderFirst.product.updatedAt).toBe('2026-12-26T11:00:00.000Z')

    const equalFirst = await repo.syncEbayLocalProductSnapshot(
      buildSnapshotInput('store-a', 'L-1', '2026-12-26T11:00:00.000Z', 'hash-equal-mac'),
      { firstSync: true }
    )
    expect(equalFirst.outcome).toBe('skipped-older')

    const newerFirst = await repo.syncEbayLocalProductSnapshot(
      buildSnapshotInput('store-a', 'L-1', '2026-12-26T12:00:00.000Z', 'hash-newer-mac'),
      { firstSync: true }
    )
    expect(newerFirst.outcome).toBe('updated')
    expect(newerFirst.product.snapshot.contentHash).toBe('hash-newer-mac')
  })

  it('preserveStageRemoved 自动首同步保护移除墓碑不复活不增版本；显式重新送入仍可恢复', async () => {
    await createStore('org-1', 'store-a', '美国主店', 'seller@example.com', '2026-01-01T00:00:00.000Z')
    const created = await repo.saveEbayLocalProductSnapshot(buildSnapshotInput('store-a', 'L-tomb', '2026-12-26T09:00:00.000Z', 'hash-v1'))
    await repo.updateEbayLocalProductRowMeta(created.id, { stageRemovedAt: '2026-12-27T01:00:00.000Z' }, created.updatedAt)
    expect(await repo.getEbayLocalProducts('store-a')).toHaveLength(0)

    const protectedPush = await repo.syncEbayLocalProductSnapshot(
      buildSnapshotInput('store-a', 'L-tomb', '2026-12-28T09:00:00.000Z', 'hash-resurrect'),
      { firstSync: true, preserveStageRemoved: true }
    )
    expect(protectedPush.outcome).toBe('stage-removed')
    expect(protectedPush.product.versionCount).toBe(1)
    expect(await repo.getEbayLocalProducts('store-a')).toHaveLength(0)
    expect(await repo.getEbayLocalProductSnapshots(created.id)).toHaveLength(1)

    const explicitRevive = await repo.syncEbayLocalProductSnapshot(
      buildSnapshotInput('store-a', 'L-tomb', '2026-12-28T10:00:00.000Z', 'hash-explicit-revive'),
      { preserveStageRemoved: false }
    )
    expect(explicitRevive.outcome).toBe('updated')
    expect(await repo.getEbayLocalProducts('store-a')).toHaveLength(1)
  })

  it('stageRemovedAt 互斥：移出列表但不删数据，重新同步/清除标记后恢复；行 meta 支持乐观锁', async () => {
    await createStore('org-1', 'store-a', '美国主店', 'seller@example.com', '2026-01-01T00:00:00.000Z')
    const created = await repo.saveEbayLocalProductSnapshot(buildSnapshotInput('store-a', 'L-9'))

    const removed = await repo.updateEbayLocalProductRowMeta(created.id, { stageRemovedAt: '2026-12-27T01:00:00.000Z' }, created.updatedAt)
    expect(removed.outcome).toBe('updated')
    expect(await repo.getEbayLocalProducts('store-a')).toEqual([])
    // 单条读取仍可取回（供冲突提示/恢复），且草稿与行未物理删除
    expect(await repo.getEbayLocalProduct(created.id)).toBeTruthy()
    expect(mem.tables.ebayLocalProduct).toHaveLength(1)

    const staleMeta = await repo.updateEbayLocalProductRowMeta(created.id, { stageRemovedAt: '' }, OLD)
    expect(staleMeta.outcome).toBe('conflict')
    expect(await repo.getEbayLocalProducts('store-a')).toEqual([])

    const restored = await repo.updateEbayLocalProductRowMeta(created.id, { stageRemovedAt: '' }, removed.product.updatedAt)
    expect(restored.outcome).toBe('updated')
    expect((await repo.getEbayLocalProducts('store-a'))).toHaveLength(1)

    // 桌面保存快照（如编辑）会重置 stage_removed_at='' 与桌面行为一致
    await repo.updateEbayLocalProductRowMeta(created.id, { stageRemovedAt: '2026-12-27T02:00:00.000Z' })
    await repo.saveEbayLocalProductSnapshot(buildSnapshotInput('store-a', 'L-9', '2026-12-27T03:00:00.000Z', 'hash-re'))
    expect(await repo.getEbayLocalProducts('store-a')).toHaveLength(1)
  })

  it('优品草稿乐观锁冲突不覆盖对方 returnedAt/selectedTitle，passthrough 字段保留且不写入 baseUpdatedAt', async () => {
    await createStore('org-1', 'store-a', '美国主店', 'seller@example.com', '2026-01-01T00:00:00.000Z')
    const saved = await repo.saveEbayOptimizationDraft(buildDraftInput('store-a', 'L-2', 'Windows 标题', { returnedAt: '2026-12-26T12:00:00.000Z' } as Record<string, unknown>))
    const current = await repo.getEbayOptimizationDrafts('store-a')
    const currentUpdatedAt = current[0]!.updatedAt
    expect(saved.updatedAt).toBe(currentUpdatedAt)

    const conflict = await repo.syncEbayOptimizationDraft(buildDraftInput('store-a', 'L-2', 'Mac 旧标题', { baseUpdatedAt: OLD }), OLD)
    expect(conflict.outcome).toBe('conflict')
    expect(conflict.draft.selectedTitle).toBe('Windows 标题')
    expect((conflict.draft as unknown as { returnedAt?: string }).returnedAt).toBe('2026-12-26T12:00:00.000Z')
    expect((conflict.draft as unknown as Record<string, unknown>).baseUpdatedAt).toBeUndefined()

    const savedNext = await repo.syncEbayOptimizationDraft(buildDraftInput('store-a', 'L-2', 'Mac 新标题', { baseUpdatedAt: currentUpdatedAt } as Record<string, unknown>), currentUpdatedAt)
    expect(savedNext.outcome).toBe('saved')
    expect(savedNext.draft.selectedTitle).toBe('Mac 新标题')
    expect((savedNext.draft as unknown as Record<string, unknown>).baseUpdatedAt).toBeUndefined()
    expect((await repo.getEbayOptimizationDrafts('store-a'))).toHaveLength(1)
  })

  it('标题阶段草稿按 listing+source 独立存放，同源更新不增行，陈旧 base 冲突', async () => {
    await createStore('org-1', 'store-a', '美国主店', 'seller@example.com', '2026-01-01T00:00:00.000Z')
    const orig = await repo.saveEbayTitleStageDraft({ storeId: 'store-a', listingId: 'L-3', source: 'ORIGINAL_FACTS', fingerprint: 'fp1', selectedTitle: 'Original Title', result: { title: 'Original Title' }, translations: { 'Original Title': '原标题' } })
    expect(orig.outcome).toBe('saved')
    const market = await repo.saveEbayTitleStageDraft({ storeId: 'store-a', listingId: 'L-3', source: 'MARKET', fingerprint: 'fp2', selectedTitle: 'Market Title', result: { title: 'Market Title' }, translations: {} })
    expect(market.outcome).toBe('saved')

    const list = await repo.getEbayTitleStageDrafts('store-a', 'L-3')
    expect(list).toHaveLength(2)
    expect(list.map(d => d.source).sort()).toEqual(['MARKET', 'ORIGINAL_FACTS'])

    const stale = await repo.saveEbayTitleStageDraft({ storeId: 'store-a', listingId: 'L-3', source: 'ORIGINAL_FACTS', fingerprint: 'fpX', selectedTitle: 'Stale Title' }, OLD)
    expect(stale.outcome).toBe('conflict')
    expect(stale.draft.selectedTitle).toBe('Original Title')

    const updated = await repo.saveEbayTitleStageDraft({ storeId: 'store-a', listingId: 'L-3', source: 'ORIGINAL_FACTS', fingerprint: 'fp3', selectedTitle: 'Original Updated' }, orig.draft.updatedAt)
    expect(updated.outcome).toBe('saved')
    const after = await repo.getEbayTitleStageDrafts('store-a', 'L-3')
    expect(after).toHaveLength(2)
    expect(after.find(d => d.source === 'ORIGINAL_FACTS')!.selectedTitle).toBe('Original Updated')
    expect(after.find(d => d.source === 'MARKET')!.selectedTitle).toBe('Market Title')
  })

  it('列表级图片采纳与利润假设随商品做字段级合并，互不覆盖且支持乐观锁', async () => {
    await createStore('org-1', 'store-a', '美国主店', 'seller@example.com', '2026-01-01T00:00:00.000Z')
    const s1 = await repo.saveEbayListingSyncState({ storeId: 'store-a', listingId: 'L-4', imageSimplified: { version: 1, selected: ['m1', 'm2'] } })
    expect(s1.outcome).toBe('saved')
    const s2 = await repo.saveEbayListingSyncState({ storeId: 'store-a', listingId: 'L-4', profitAssumptions: { exchangeRate: 7.2, shipping: 12 } })
    expect(s2.outcome).toBe('saved')

    const states = await repo.getEbayListingSyncStates('store-a')
    expect(states).toHaveLength(1)
    expect(states[0]!.imageSimplified).toEqual({ version: 1, selected: ['m1', 'm2'] })
    expect(states[0]!.profitAssumptions).toEqual({ exchangeRate: 7.2, shipping: 12 })

    const conflict = await repo.saveEbayListingSyncState({ storeId: 'store-a', listingId: 'L-4', imageSimplified: { selected: ['bad'] } }, OLD)
    expect(conflict.outcome).toBe('conflict')
    expect(conflict.state.imageSimplified).toEqual({ version: 1, selected: ['m1', 'm2'] })
    expect(conflict.state.profitAssumptions).toEqual({ exchangeRate: 7.2, shipping: 12 })

    const ok = await repo.saveEbayListingSyncState({ storeId: 'store-a', listingId: 'L-4', profitAssumptions: { exchangeRate: 7.1 } }, states[0]!.updatedAt)
    expect(ok.outcome).toBe('saved')
    const after = (await repo.getEbayListingSyncStates('store-a'))[0]!
    expect(after.profitAssumptions).toEqual({ exchangeRate: 7.1 })
    expect(after.imageSimplified).toEqual({ version: 1, selected: ['m1', 'm2'] })
  })

  it('冲突提示文案固定为统一中文口径', () => {
    expect(EBAY_VERSION_CONFLICT_MESSAGE).toBe('该商品已在另一台设备被更新，本次未覆盖对方修改；请点击「载入最新」核对后重试。')
  })
})
