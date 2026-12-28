import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HttpError, httpError } from '../../../lib/errors.js'
import type { CurrentUser } from '../../../plugins/auth.js'
import { EBAY_VERSION_CONFLICT_MESSAGE } from '../cloudSync.js'
import { createMemoryPrisma } from './memoryPrisma.js'

const holder = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('../../../lib/prisma.js', () => ({
  prisma: new Proxy({}, {
    get: (_target, prop: string) => (holder.db as Record<string, unknown>)[prop]
  })
}))

import { ebayRoutes } from '../routes.js'

const prefix = '/api/ebay'
let app: FastifyInstance
let mem: ReturnType<typeof createMemoryPrisma>

interface TestIdentity {
  userId?: string
  orgId?: string
  isOwner?: boolean
  permissions?: string[]
  storeScope?: string[] | null
}

function headersFor(identity: TestIdentity = {}): Record<string, string> {
  return {
    authorization: 'Bearer test-token',
    'x-user': identity.userId || 'user-1',
    'x-org': identity.orgId || 'org-1',
    'x-owner': identity.isOwner ? '1' : '0',
    'x-perms': (identity.permissions || []).join(','),
    'x-scope': identity.storeScope === null || identity.storeScope === undefined ? 'all' : JSON.stringify(identity.storeScope)
  }
}

async function buildApp(): Promise<FastifyInstance> {
  const server = Fastify()
  server.decorateRequest('currentUser', null as unknown as CurrentUser)
  server.decorate('authenticate', async (request: FastifyRequest) => {
    if (!request.headers.authorization) throw httpError(401, 'UNAUTHORIZED', '未登录或登录已过期')
    const scopeHeader = String(request.headers['x-scope'] || 'all')
    request.currentUser = {
      id: String(request.headers['x-user'] || 'user-1'),
      orgId: String(request.headers['x-org'] || 'org-1'),
      email: 'u@example.com',
      name: '测试成员',
      isOwner: request.headers['x-owner'] === '1',
      permissions: new Set(String(request.headers['x-perms'] || '').split(',').filter(Boolean)),
      storeScope: scopeHeader === 'all' ? null : JSON.parse(scopeHeader) as string[]
    }
  })
  server.decorate('requirePermission', (code: string) => async (request: FastifyRequest, reply: import('fastify').FastifyReply) => {
    const user = request.currentUser
    if (!user.isOwner && !user.permissions.has(code)) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: '没有该操作的权限', permission: code })
    }
  })
  server.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) return reply.code(400).send({ error: 'VALIDATION', message: '请求参数不合法' })
    if (error instanceof HttpError) return reply.code(error.statusCode).send({ error: error.code, message: error.message })
    return reply.code(500).send({ error: 'INTERNAL', message: (error as Error).message })
  })
  await server.register(ebayRoutes, { prefix })
  await server.ready()
  return server
}

function snapshotBody(storeId: string, listingId: string, capturedAt = '2026-12-26T09:00:00.000Z', contentHash = `h-${listingId}`) {
  return {
    listing: {
      id: `${storeId}-${listingId}`, storeId, marketplaceId: 'EBAY_US', listingId, sku: 'SKU1',
      title: 'Sturdy Chair for Home Office', price: '39.99', currency: 'USD', quantity: 2,
      imageUrl: 'https://i.ebayimg.com/a.jpg', categoryId: '11450', categoryName: 'Chairs', status: 'ACTIVE',
      viewUrl: `https://www.ebay.com/itm/${listingId}`, updatedAt: capturedAt
    },
    details: { url: `https://www.ebay.com/itm/${listingId}`, itemSpecifics: [], condition: 'New', imageUrls: ['https://i.ebayimg.com/a.jpg'] },
    media: [{ id: 'm1', mediaType: 'IMAGE', sortOrder: 0, remoteUrl: 'https://i.ebayimg.com/a.jpg', localPath: 'C:\\Users\\A\\Pictures\\a.jpg', mimeType: 'image/jpeg', width: 1200, height: 1200, fileSize: 1024, sha256: 'x', downloadStatus: 'DOWNLOADED' }],
    completeness: 90,
    missingFields: [],
    contentHash,
    capturedAt
  }
}

async function seedStore(id: string, name: string, username: string) {
  await mem.db.ebayStore.create({
    data: { id, orgId: 'org-1', name, sellerId: '待同步', marketplaceId: 'EBAY_US', status: 'PENDING', externalStoreKey: null, createdAt: new Date('2026-01-01T00:00:00.000Z'), updatedAt: new Date('2026-01-01T00:00:00.000Z') }
  })
  if (username) {
    await mem.db.marketplaceAccountCredential.create({
      data: { accountId: `ebay:${id}`, orgId: 'org-1', platformCode: 'EBAY', username, encryptedPassword: 'enc', updatedAt: '2026-01-01T00:00:00.000Z' }
    })
  }
}

beforeEach(async () => {
  mem = createMemoryPrisma()
  holder.db = mem.db
  app = await buildApp()
})

afterEach(async () => {
  await app?.close()
})

describe('eBay 云同步路由鉴权、店铺范围与 409 乐观锁契约', () => {
  it('未登录访问云同步接口返回 401', async () => {
    const res = await app.inject({ method: 'POST', url: `${prefix}/stores/cloud-resolve`, payload: { loginUsername: 'a@b.com' } })
    expect(res.statusCode).toBe(401)
  })

  it('cloud-resolve：普通成员不可新建不可见新店铺，已有可访问店铺可解析；owner 可新建且不写凭据表', async () => {
    await seedStore('store-a', '美国主店', 'seller@example.com')
    const memberHeaders = headersFor({ isOwner: false, permissions: ['product.edit'], storeScope: null })

    const forbiddenCreate = await app.inject({
      method: 'POST', url: `${prefix}/stores/cloud-resolve`, headers: memberHeaders,
      payload: { name: '新电脑本地店名', loginUsername: 'brand-new@example.com', marketplaceId: 'EBAY_US' }
    })
    expect(forbiddenCreate.statusCode).toBe(403)
    expect(mem.tables.ebayStore).toHaveLength(1)

    const resolvedExisting = await app.inject({
      method: 'POST', url: `${prefix}/stores/cloud-resolve`, headers: memberHeaders,
      payload: { name: '汽车店', loginUsername: 'Seller@Example.com', marketplaceId: 'EBAY_US' }
    })
    expect(resolvedExisting.statusCode).toBe(200)
    expect(resolvedExisting.json()).toMatchObject({ id: 'store-a', externalStoreKey: 'login:seller@example.com|EBAY_US' })

    const ownerCreated = await app.inject({
      method: 'POST', url: `${prefix}/stores/cloud-resolve`, headers: headersFor({ isOwner: true }),
      payload: { name: '另一站点店', loginUsername: 'second@example.com', marketplaceId: 'EBAY_US' }
    })
    expect(ownerCreated.statusCode).toBe(200)
    expect(mem.tables.marketplaceAccountCredential.some(r => r.accountId === `ebay:${ownerCreated.json().id}`)).toBe(false)
  })

  it('cloud-resolve：storeScope 仅含其它店铺时返回 403 STORE_ACCESS_DENIED 中文指引', async () => {
    await seedStore('store-a', '美国主店', 'seller@example.com')
    const res = await app.inject({
      method: 'POST', url: `${prefix}/stores/cloud-resolve`,
      headers: headersFor({ permissions: ['product.edit'], storeScope: ['store-other'] }),
      payload: { name: '汽车店', loginUsername: 'seller@example.com' }
    })
    expect(res.statusCode).toBe(403)
    expect(res.json().error).toBe('STORE_ACCESS_DENIED')
    expect(res.json().message).toContain('成员管理')
  })

  it('sync-snapshots：需 product.edit 与店铺访问权，200 返回 outcome/product，陈旧 base 返回 409 中文文案', async () => {
    await seedStore('store-a', '美国主店', 'seller@example.com')
    const noPerm = await app.inject({
      method: 'POST', url: `${prefix}/local-products/sync-snapshots`,
      headers: headersFor({ permissions: [], storeScope: ['store-a'] }),
      payload: snapshotBody('store-a', 'L-1')
    })
    expect(noPerm.statusCode).toBe(403)
    expect(noPerm.json().error).toBe('FORBIDDEN')

    const outOfScope = await app.inject({
      method: 'POST', url: `${prefix}/local-products/sync-snapshots`,
      headers: headersFor({ permissions: ['product.edit'], storeScope: ['store-b'] }),
      payload: snapshotBody('store-a', 'L-1')
    })
    expect(outOfScope.statusCode).toBe(403)
    expect(outOfScope.json().error).toBe('STORE_ACCESS_DENIED')

    const okHeaders = headersFor({ permissions: ['product.edit'], storeScope: ['store-a'] })
    const created = await app.inject({
      method: 'POST', url: `${prefix}/local-products/sync-snapshots`, headers: okHeaders,
      payload: { ...snapshotBody('store-a', 'L-1'), extras: { coreTermZh: '椅子' } }
    })
    expect(created.statusCode, created.body).toBe(200)
    expect(created.json().outcome).toBe('created')
    expect(created.json().product.coreTermZh).toBe('椅子')
    expect(created.json().product.snapshot.media[0].localPath).toBe('')

    const conflict = await app.inject({
      method: 'POST', url: `${prefix}/local-products/sync-snapshots`, headers: okHeaders,
      payload: { ...snapshotBody('store-a', 'L-1', '2026-12-26T11:00:00.000Z', 'h2'), baseUpdatedAt: '2020-01-01T00:00:00.000Z' }
    })
    expect(conflict.statusCode).toBe(409)
    expect(conflict.json().error).toBe('VERSION_CONFLICT')
    expect(conflict.json().message).toBe(EBAY_VERSION_CONFLICT_MESSAGE)
    expect(conflict.json().latest.snapshot.contentHash).toBe('h-L-1')

    const list = await app.inject({ method: 'GET', url: `${prefix}/local-products?storeId=store-a`, headers: okHeaders })
    expect(list.statusCode).toBe(200)
    expect(list.json()).toHaveLength(1)
    expect(list.json()[0].snapshot.contentHash).toBe('h-L-1')
  })

  it('sync-snapshots 透传 preserveStageRemoved：已移除入选行返回 stage-removed 且 GET 列表仍为空', async () => {
    await seedStore('store-a', '美国主店', 'seller@example.com')
    const okHeaders = headersFor({ permissions: ['product.edit'], storeScope: ['store-a'] })
    const created = (await app.inject({
      method: 'POST', url: `${prefix}/local-products/sync-snapshots`, headers: okHeaders,
      payload: snapshotBody('store-a', 'L-tomb')
    })).json().product

    const removed = await app.inject({
      method: 'PATCH', url: `${prefix}/local-products/${created.id}/sync-meta`, headers: okHeaders,
      payload: { stageRemovedAt: '2026-12-27T01:00:00.000Z' }
    })
    expect(removed.statusCode).toBe(200)

    const push = await app.inject({
      method: 'POST', url: `${prefix}/local-products/sync-snapshots`, headers: okHeaders,
      payload: { ...snapshotBody('store-a', 'L-tomb', '2026-12-28T11:00:00.000Z', 'h-resurrect'), firstSync: true, preserveStageRemoved: true }
    })
    expect(push.statusCode, push.body).toBe(200)
    expect(push.json().outcome).toBe('stage-removed')

    const list = await app.inject({ method: 'GET', url: `${prefix}/local-products?storeId=store-a`, headers: okHeaders })
    expect(list.json()).toHaveLength(0)
  })

  it('PATCH /local-products/:id 冲突检查先于字段校验，成功保持原返回形状', async () => {
    await seedStore('store-a', '美国主店', 'seller@example.com')
    const okHeaders = headersFor({ permissions: ['product.edit'], storeScope: ['store-a'] })
    const created = (await app.inject({
      method: 'POST', url: `${prefix}/local-products/sync-snapshots`, headers: okHeaders,
      payload: snapshotBody('store-a', 'L-1')
    })).json().product

    const staleInvalid = await app.inject({
      method: 'PATCH', url: `${prefix}/local-products/${created.id}`, headers: okHeaders,
      payload: { title: '', descriptionText: '', descriptionHtml: '', price: '0', currency: 'usd', media: [], baseUpdatedAt: '2020-01-01T00:00:00.000Z' }
    })
    expect(staleInvalid.statusCode).toBe(409)
    expect(staleInvalid.json().error).toBe('VERSION_CONFLICT')
    expect(staleInvalid.json().message).toBe(EBAY_VERSION_CONFLICT_MESSAGE)

    const fresh = await app.inject({
      method: 'PATCH', url: `${prefix}/local-products/${created.id}`, headers: okHeaders,
      payload: {
        title: 'Updated Chair Title', descriptionText: 'Nice chair', descriptionHtml: '', price: '49.99', currency: 'USD',
        media: created.snapshot.media.map((m: Record<string, unknown>, i: number) => ({ ...m, localPath: `/local/${i}.jpg` })),
        baseUpdatedAt: created.updatedAt
      }
    })
    expect(fresh.statusCode, fresh.body).toBe(200)
    expect(fresh.json().id).toBe(created.id)
    expect(fresh.json().title).toBe('Updated Chair Title')
    expect(fresh.json().outcome).toBeUndefined()
  })

  it('sync-meta 与 DELETE 乐观锁：stageRemovedAt 互斥跨机生效，陈旧写入 409', async () => {
    await seedStore('store-a', '美国主店', 'seller@example.com')
    const okHeaders = headersFor({ permissions: ['product.edit'], storeScope: ['store-a'] })
    const product = (await app.inject({
      method: 'POST', url: `${prefix}/local-products/sync-snapshots`, headers: okHeaders,
      payload: snapshotBody('store-a', 'L-1')
    })).json().product

    const meta = await app.inject({
      method: 'PATCH', url: `${prefix}/local-products/${product.id}/sync-meta`, headers: okHeaders,
      payload: { stageRemovedAt: '2026-12-27T05:00:00.000Z', baseUpdatedAt: product.updatedAt }
    })
    expect(meta.statusCode).toBe(200)
    expect(meta.json().outcome).toBe('updated')

    const list = await app.inject({ method: 'GET', url: `${prefix}/local-products?storeId=store-a`, headers: okHeaders })
    expect(list.json()).toEqual([])

    const staleDelete = await app.inject({
      method: 'DELETE', url: `${prefix}/local-products/${product.id}?baseUpdatedAt=2020-01-01T00:00:00.000Z`, headers: okHeaders
    })
    expect(staleDelete.statusCode).toBe(409)
    expect(staleDelete.json().message).toBe(EBAY_VERSION_CONFLICT_MESSAGE)

    const staleMeta = await app.inject({
      method: 'PATCH', url: `${prefix}/local-products/${product.id}/sync-meta`, headers: okHeaders,
      payload: { stageRemovedAt: '', baseUpdatedAt: '2020-01-01T00:00:00.000Z' }
    })
    expect(staleMeta.statusCode).toBe(409)
    expect(staleMeta.json().error).toBe('VERSION_CONFLICT')
  })

  it('PUT /drafts 乐观锁 409 返回 latest，payload 不混入 baseUpdatedAt', async () => {
    await seedStore('store-a', '美国主店', 'seller@example.com')
    const okHeaders = headersFor({ permissions: ['product.edit'], storeScope: ['store-a'] })
    const base = snapshotBody('store-a', 'L-2').listing
    const draftPayload = {
      storeId: 'store-a', listingId: 'L-2', listing: base, selectedTitle: 'First Draft Title',
      titleVariants: [], itemSpecifics: [], description: '<p>d</p>', imageUrl: base.imageUrl, scoreBefore: 50, scoreAfter: 80
    }
    const first = await app.inject({ method: 'PUT', url: `${prefix}/drafts`, headers: okHeaders, payload: draftPayload })
    expect(first.statusCode).toBe(200)
    const firstDraft = first.json()
    expect(firstDraft.baseUpdatedAt).toBeUndefined()

    const conflict = await app.inject({
      method: 'PUT', url: `${prefix}/drafts`, headers: okHeaders,
      payload: { ...draftPayload, selectedTitle: 'Stale Overwrite', baseUpdatedAt: '2020-01-01T00:00:00.000Z' }
    })
    expect(conflict.statusCode).toBe(409)
    expect(conflict.json().error).toBe('VERSION_CONFLICT')
    expect(conflict.json().latest.selectedTitle).toBe('First Draft Title')

    const saved = await app.inject({
      method: 'PUT', url: `${prefix}/drafts`, headers: okHeaders,
      payload: { ...draftPayload, selectedTitle: 'Second Draft Title', baseUpdatedAt: firstDraft.updatedAt }
    })
    expect(saved.statusCode).toBe(200)
    expect(saved.json().selectedTitle).toBe('Second Draft Title')
    expect(saved.json().baseUpdatedAt).toBeUndefined()
  })

  it('标题阶段草稿与 listing-sync-states 路由支持乐观锁、字段合并与 storeScope 隔离', async () => {
    await seedStore('store-a', 'A店', 'a@example.com')
    await seedStore('store-b', 'B店', 'b@example.com')
    const scopeB = headersFor({ permissions: ['product.edit'], storeScope: ['store-b'] })
    const ownerHeaders = headersFor({ isOwner: true })

    const deniedGet = await app.inject({ method: 'GET', url: `${prefix}/stores/store-a/listings/L-1/title-stage-drafts`, headers: scopeB })
    expect(deniedGet.statusCode).toBe(403)
    const deniedSyncStateGet = await app.inject({ method: 'GET', url: `${prefix}/listing-sync-states?storeId=store-a`, headers: scopeB })
    expect(deniedSyncStateGet.statusCode).toBe(403)
    const deniedSyncStatePut = await app.inject({
      method: 'PUT', url: `${prefix}/listing-sync-states`, headers: scopeB,
      payload: { storeId: 'store-a', listingId: 'L-1', imageSimplified: { selected: ['x'] } }
    })
    expect(deniedSyncStatePut.statusCode).toBe(403)

    const draftBody = { storeId: 'store-b', listingId: 'L-1', source: 'MARKET', fingerprint: 'fp', selectedTitle: 'Market A', result: { title: 'Market A' }, translations: {} }
    const t1 = await app.inject({ method: 'PUT', url: `${prefix}/title-stage-drafts`, headers: scopeB, payload: draftBody })
    expect(t1.statusCode, t1.body).toBe(200)
    expect(t1.json().outcome).toBe('saved')

    const tConflict = await app.inject({
      method: 'PUT', url: `${prefix}/title-stage-drafts`, headers: scopeB,
      payload: { ...draftBody, selectedTitle: 'Stale', baseUpdatedAt: '2020-01-01T00:00:00.000Z' }
    })
    expect(tConflict.statusCode).toBe(409)
    expect(tConflict.json().latest.selectedTitle).toBe('Market A')

    const tList = await app.inject({ method: 'GET', url: `${prefix}/stores/store-b/listings/L-1/title-stage-drafts`, headers: scopeB })
    expect(tList.json()).toHaveLength(1)

    const s1 = await app.inject({ method: 'PUT', url: `${prefix}/listing-sync-states`, headers: scopeB, payload: { storeId: 'store-b', listingId: 'L-1', imageSimplified: { adopted: true } } })
    expect(s1.statusCode, s1.body).toBe(200)
    const s2 = await app.inject({
      method: 'PUT', url: `${prefix}/listing-sync-states`, headers: scopeB,
      payload: { storeId: 'store-b', listingId: 'L-1', profitAssumptions: { margin: 0.25 }, baseUpdatedAt: s1.json().state.updatedAt }
    })
    expect(s2.statusCode, s2.body).toBe(200)
    const listStates = await app.inject({ method: 'GET', url: `${prefix}/listing-sync-states?storeId=store-b`, headers: scopeB })
    expect(listStates.json()).toHaveLength(1)
    expect(listStates.json()[0].imageSimplified).toEqual({ adopted: true })
    expect(listStates.json()[0].profitAssumptions).toEqual({ margin: 0.25 })

    const ownerList = await app.inject({ method: 'GET', url: `${prefix}/listing-sync-states`, headers: ownerHeaders })
    expect(ownerList.statusCode).toBe(200)
    expect(ownerList.json()).toHaveLength(1)
  })
})
