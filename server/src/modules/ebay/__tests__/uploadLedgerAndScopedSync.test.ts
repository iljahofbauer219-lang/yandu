import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import type { PrismaClient } from '@prisma/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HttpError, httpError } from '../../../lib/errors.js'
import type { CurrentUser } from '../../../plugins/auth.js'
import type { EbayListing } from '../types.js'
import { createMemoryPrisma } from './memoryPrisma.js'

const holder = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('../../../lib/prisma.js', () => ({
  prisma: new Proxy({}, {
    get: (_target, prop: string) => (holder.db as Record<string, unknown>)[prop]
  })
}))

import { EbayRepository } from '../repository.js'
import { ebayRoutes } from '../routes.js'

const prefix = '/api/ebay'
let app: FastifyInstance
let mem: ReturnType<typeof createMemoryPrisma>
let repo: EbayRepository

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

function listing(storeId: string, listingId: string, overrides: Partial<EbayListing> = {}): EbayListing {
  return {
    id: `${storeId}:EBAY_US:${listingId}`,
    storeId,
    marketplaceId: 'EBAY_US',
    listingId,
    sku: '',
    title: `Title ${listingId}`,
    price: '19.99',
    currency: 'USD',
    quantity: 1,
    imageUrl: '',
    categoryId: 'C1',
    categoryName: 'Parts',
    status: 'ACTIVE',
    viewUrl: `https://www.ebay.com/itm/${listingId}`,
    updatedAt: '2026-12-28T01:00:00.000Z',
    ...overrides
  }
}

async function seedStore(id: string, orgId = 'org-1') {
  await mem.db.ebayStore.create({
    data: { id, orgId, name: id, sellerId: 'seller', marketplaceId: 'EBAY_US', status: 'CONNECTED', createdAt: new Date('2026-01-01T00:00:00.000Z'), updatedAt: new Date('2026-01-01T00:00:00.000Z') }
  })
}

beforeEach(async () => {
  mem = createMemoryPrisma()
  holder.db = mem.db
  repo = new EbayRepository('org-1', mem.db as unknown as PrismaClient)
  await seedStore('s-1', 'org-1')
  await seedStore('s-2', 'org-1')
  await seedStore('s-other-org', 'org-2')
  app = await buildApp()
})

afterEach(async () => {
  await app.close()
})

describe('上架台账仓储 · org/store 隔离、幂等与空 SKU 不覆盖', () => {
  it('按 (storeId, itemId) 幂等 upsert，空 SKU 不抹掉已有 SKU，跨店/跨组织不可见', async () => {
    await repo.recordUploadLedger('s-1', [{ itemId: '111111111', sku: '1601724', localProductId: 'lp-1', draftId: 'd-1', loginUsername: 'cnyandu' }], 'user-1')
    await repo.recordUploadLedger('s-1', [{ itemId: '111111111', sku: '', localProductId: 'lp-1', loginUsername: 'cnyandu' }], 'user-2')
    await repo.recordUploadLedger('s-2', [{ itemId: '222222222', sku: '999', loginUsername: 'other' }], 'user-3')
    await new EbayRepository('org-2', mem.db as unknown as PrismaClient).recordUploadLedger('s-other-org', [{ itemId: '333333333', sku: '888' }], 'u')

    const list = await repo.listUploadLedger('s-1')
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ storeId: 's-1', itemId: '111111111', sku: '1601724', localProductId: 'lp-1', draftId: 'd-1', loginUsername: 'cnyandu' })
    expect(list[0]?.sourceUserId).toBe('user-2')
  })
})

describe('范围 listing 写入与批量物理清理', () => {
  it('upsertEbayListingsPartial 只增改给定行并保留 SKU，绝不把未涉及行标 ENDED', async () => {
    await repo.saveEbayListings('s-1', [listing('s-1', '100000001'), listing('s-1', '100000002')])
    await repo.upsertEbayListingsPartial('s-1', [listing('s-1', '100000001', { sku: '1601724', title: 'Updated App Item' }), listing('s-1', '100000003', { sku: '1091290' })])

    const rows = (await mem.db.ebayListing.findMany({ where: { storeId: 's-1' } })) as Array<{ listingId: string; status: string; sku: string }>
    const byListing = new Map(rows.map(r => [String(r.listingId), r]))
    expect(byListing.get('100000002')?.status).toBe('ACTIVE')
    expect(byListing.get('100000001')?.status).toBe('ACTIVE')
    expect(byListing.get('100000001')?.sku).toBe('1601724')
    expect(byListing.get('100000003')?.sku).toBe('1091290')
    expect(byListing.size).toBe(3)
  })

  it('removeEbayListingsBatch 同时清理 ACTIVE 与 ENDED 且幂等可重入，不误伤他店与本地产品', async () => {
    await repo.saveEbayListings('s-1', [listing('s-1', '100000001'), listing('s-1', '100000002')])
    await repo.saveEbayListings('s-1', [listing('s-1', '100000001')]) // 100000002 -> ENDED
    await repo.saveEbayListings('s-2', [listing('s-2', '100000001')])
    await mem.db.ebayTitleDecision.create({ data: { id: 'td-1', orgId: 'org-1', storeId: 's-1', listingId: '100000001', status: 'CONFIRMED', payload: {}, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })

    const first = await repo.removeEbayListingsBatch('s-1', ['100000001', '100000002', '199999999'])
    expect(first.deleted).toBe(2)
    expect(first.requested).toBe(3)
    const second = await repo.removeEbayListingsBatch('s-1', ['100000001', '100000002'])
    expect(second.deleted).toBe(0)
    expect(await mem.db.ebayListing.count({ where: { storeId: 's-1' } })).toBe(0)
    expect(await mem.db.ebayListing.count({ where: { storeId: 's-2' } })).toBe(1)
    expect(await mem.db.ebayTitleDecision.count({ where: { storeId: 's-1' } })).toBe(0)
  })

  it('syncEbayDirectoryProducts 传入 scopeListingIds 时下架核对只作用于范围内商品', async () => {
    await repo.saveEbayListings('s-1', [listing('s-1', '100000001'), listing('s-1', '100000002')])
    await repo.saveEbayListings('s-2', [listing('s-2', '100000003')])

    const scan = { categoryId: 'C1', categoryName: 'Parts', expected: 2, found: 0, complete: true, listingIds: [], error: '' }
    await repo.syncEbayDirectoryProducts('s-1', 'EBAY_US', [], [scan], [], ['100000001'])
    await repo.syncEbayDirectoryProducts('s-1', 'EBAY_US', [], [scan], [], ['100000001'])

    const rows = (await mem.db.ebayListing.findMany({ where: { storeId: 's-1' } })) as Array<{ listingId: string; status: string }>
    const byListing = new Map(rows.map(r => [String(r.listingId), r]))
    expect(byListing.get('100000001')?.status).toBe('ENDED')
    expect(byListing.get('100000002')?.status).toBe('ACTIVE')
  })
})

describe('服务端路由 · 权限码、storeScope 隔离、上限与审计', () => {
  it('GET/POST upload-ledger：校验权限、storeScope 与跨组织隔离，拒绝超 300 条', async () => {
    const deniedRead = await app.inject({ method: 'GET', url: `${prefix}/stores/s-1/upload-ledger`, headers: headersFor({ storeScope: ['s-2'] }) })
    expect(deniedRead.statusCode).toBe(403)

    const writeDenied = await app.inject({
      method: 'POST',
      url: `${prefix}/stores/s-1/upload-ledger`,
      headers: headersFor({ permissions: [] }),
      payload: { entries: [{ itemId: '111111111', sku: '1601724' }] }
    })
    expect(writeDenied.statusCode).toBe(403)

    const tooMany = await app.inject({
      method: 'POST',
      url: `${prefix}/stores/s-1/upload-ledger`,
      headers: headersFor({ permissions: ['product.edit'] }),
      payload: { entries: Array.from({ length: 301 }, (_, i) => ({ itemId: String(10000000 + i) })) }
    })
    expect(tooMany.statusCode).toBe(400)

    const ok = await app.inject({
      method: 'POST',
      url: `${prefix}/stores/s-1/upload-ledger`,
      headers: headersFor({ userId: 'u-9', permissions: ['product.edit'] }),
      payload: { entries: [{ itemId: '111111111', sku: '1601724', loginUsername: 'cnyandu' }] }
    })
    expect(ok.statusCode).toBe(200)

    const got = await app.inject({ method: 'GET', url: `${prefix}/stores/s-1/upload-ledger`, headers: headersFor({ storeScope: ['s-1'] }) })
    expect(got.statusCode).toBe(200)
    expect(got.json()).toHaveLength(1)
    expect(got.json()[0]).toMatchObject({ itemId: '111111111', sku: '1601724' })

    const crossOrg = await app.inject({ method: 'GET', url: `${prefix}/stores/s-other-org/upload-ledger`, headers: headersFor({ orgId: 'org-1' }) })
    expect([403, 404]).toContain(crossOrg.statusCode)
  })

  it('POST listings/scoped-sync 与 listings/batch-delete：权限、分块上限、幂等与审计日志', async () => {
    await app.inject({
      method: 'POST',
      url: `${prefix}/stores/s-1/listings/sync`,
      headers: headersFor({ permissions: ['collection.run'] }),
      payload: { listings: [listing('s-1', '100000001'), listing('s-1', '100000002')] }
    })

    const syncDenied = await app.inject({
      method: 'POST',
      url: `${prefix}/stores/s-1/listings/scoped-sync`,
      headers: headersFor({ permissions: [] }),
      payload: { listings: [listing('s-1', '100000001')] }
    })
    expect(syncDenied.statusCode).toBe(403)

    const scopedOk = await app.inject({
      method: 'POST',
      url: `${prefix}/stores/s-1/listings/scoped-sync`,
      headers: headersFor({ permissions: ['collection.run'] }),
      payload: { listings: [listing('s-1', '100000001', { sku: '1601724' })] }
    })
    expect(scopedOk.statusCode).toBe(200)

    const tooMany = await app.inject({
      method: 'POST',
      url: `${prefix}/stores/s-1/listings/batch-delete`,
      headers: headersFor({ permissions: ['product.edit'] }),
      payload: { listingIds: Array.from({ length: 301 }, (_, i) => String(10000000 + i)) }
    })
    expect(tooMany.statusCode).toBe(400)

    const delDenied = await app.inject({
      method: 'POST',
      url: `${prefix}/stores/s-1/listings/batch-delete`,
      headers: headersFor({ permissions: ['collection.run'] }),
      payload: { listingIds: ['100000002'] }
    })
    expect(delDenied.statusCode).toBe(403)

    const delOk = await app.inject({
      method: 'POST',
      url: `${prefix}/stores/s-1/listings/batch-delete`,
      headers: headersFor({ permissions: ['product.edit'] }),
      payload: { listingIds: ['100000002'] }
    })
    expect(delOk.statusCode).toBe(200)
    expect(delOk.json().deleted).toBe(1)

    const listings = await app.inject({ method: 'GET', url: `${prefix}/listings?storeId=s-1`, headers: headersFor() })
    expect(listings.json()).toHaveLength(1)
    expect(listings.json()[0].listingId).toBe('100000001')
    expect(((await mem.db.auditLog.findMany()) as Array<{ action?: string }>).some(row => row.action === 'ebay.listings.batch-remove')).toBe(true)
  })
})
