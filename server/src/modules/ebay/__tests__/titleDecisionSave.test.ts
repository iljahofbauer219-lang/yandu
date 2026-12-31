import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HttpError, httpError } from '../../../lib/errors.js'
import type { CurrentUser } from '../../../plugins/auth.js'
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

function headersFor(permissions: string[] | null = ['product.edit']): Record<string, string> {
  return {
    authorization: 'Bearer test-token',
    'x-user': 'user-1',
    'x-org': 'org-1',
    'x-owner': permissions === null ? '1' : '0',
    'x-perms': (permissions || []).join(','),
    'x-scope': 'all'
  }
}

async function buildApp(): Promise<FastifyInstance> {
  const server = Fastify()
  server.decorateRequest('currentUser', null as unknown as CurrentUser)
  server.decorate('authenticate', async (request: FastifyRequest) => {
    if (!request.headers.authorization) throw httpError(401, 'UNAUTHORIZED', '未登录或登录已过期')
    request.currentUser = {
      id: String(request.headers['x-user'] || 'user-1'),
      orgId: String(request.headers['x-org'] || 'org-1'),
      email: 'u@example.com',
      name: '测试成员',
      isOwner: request.headers['x-owner'] === '1',
      permissions: new Set(String(request.headers['x-perms'] || '').split(',').filter(Boolean)),
      storeScope: null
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

const makeVariants = (ids: string[]) => ids.map(id => ({
  id, name: id, title: 'Metro Mobility Scooter Rear Basket Black Iron 27 While Hands Free Making',
  keywords: ['rear basket'], rationale: '依据原标题与已核实属性'
}))

const makeAudit = () => ({
  characterCount: 72,
  withinLimit: true,
  duplicateTerms: [] as string[],
  danglingConnector: false,
  confirmedTermHits: [] as string[],
  unverifiedTerms: ['Mobility'],
  manuallyVerifiedTerms: ['Mobility'],
  pendingUnverifiedTerms: [] as string[],
  coverageScore: 1,
  passed: true
})

const factsPayload = (variantId: 'ORIGINAL_TRIM' | 'FIT_SEARCH') => ({
  input: {
    storeId: 'store-a',
    listingId: '304812345678',
    researchSnapshotId: '',
    originalTitle: 'Metro mobility scooter parts-rear basket',
    selectedTitle: 'Metro Mobility Scooter Rear Basket Black Iron 27 While Hands Free Making',
    selectedVariantId: variantId,
    variants: makeVariants(['ORIGINAL_TRIM', 'FIT_SEARCH']),
    verifiedFacts: ['Black Iron', '27 inch'],
    manuallyVerifiedTerms: ['Mobility'],
    source: 'ORIGINAL_FACTS',
    factsKey: 'facts-hash-1'
  },
  audit: makeAudit()
})

beforeEach(async () => {
  mem = createMemoryPrisma()
  holder.db = mem.db
  await mem.db.ebayStore.create({
    data: { id: 'store-a', orgId: 'org-1', name: '砚都汽车店', sellerId: 'seller-a', marketplaceId: 'EBAY_US', status: 'ACTIVE', externalStoreKey: 'seller:seller-a|EBAY_US' }
  })
  app = await buildApp()
})

afterEach(async () => {
  await app?.close()
})

describe('PUT /title-decisions 原标优化与数据优化审核确认', () => {
  for (const variantId of ['ORIGINAL_TRIM', 'FIT_SEARCH'] as const) {
    it(`接受原标优化 ${variantId} 并完整保留 source/factsKey/audit 人工核实字段`, async () => {
      const res = await app.inject({ method: 'PUT', url: `${prefix}/title-decisions`, headers: headersFor(), payload: factsPayload(variantId) })
      expect(res.statusCode, res.body).toBe(200)
      const body = res.json()
      expect(body.selectedVariantId).toBe(variantId)
      expect(body.source).toBe('ORIGINAL_FACTS')
      expect(body.factsKey).toBe('facts-hash-1')
      expect(body.researchSnapshotId).toBe('')
      expect(body.audit.manuallyVerifiedTerms).toEqual(['Mobility'])
      expect(body.audit.pendingUnverifiedTerms).toEqual([])
      expect(body.audit.passed).toBe(true)

      const got = await app.inject({ method: 'GET', url: `${prefix}/stores/store-a/listings/304812345678/title-decision`, headers: headersFor(null) })
      expect(got.statusCode).toBe(200)
      expect(got.json().selectedVariantId).toBe(variantId)
      expect(got.json().audit.manuallyVerifiedTerms).toEqual(['Mobility'])
    })
  }

  it('同商品重复确认走 upsert 覆盖不新增行，且兼容旧客户端无 manuallyVerifiedTerms 的 audit', async () => {
    await app.inject({ method: 'PUT', url: `${prefix}/title-decisions`, headers: headersFor(), payload: factsPayload('ORIGINAL_TRIM') })
    const legacyAudit: Record<string, unknown> = { ...makeAudit() }
    delete legacyAudit.manuallyVerifiedTerms
    delete legacyAudit.pendingUnverifiedTerms
    const second = factsPayload('FIT_SEARCH')
    const res = await app.inject({ method: 'PUT', url: `${prefix}/title-decisions`, headers: headersFor(), payload: { input: second.input, audit: legacyAudit } })
    expect(res.statusCode, res.body).toBe(200)
    expect(res.json().selectedVariantId).toBe('FIT_SEARCH')
    expect(res.json().audit.manuallyVerifiedTerms).toEqual([])
    expect(res.json().audit.pendingUnverifiedTerms).toEqual([])
    expect(mem.tables.ebayTitleDecision).toHaveLength(1)
  })

  it('数据优化 MARKET 来源确认不回归', async () => {
    const payload = factsPayload('ORIGINAL_TRIM')
    payload.input.selectedVariantId = 'BALANCED' as 'ORIGINAL_TRIM'
    payload.input.source = 'MARKET'
    payload.input.researchSnapshotId = 'research-1'
    const res = await app.inject({ method: 'PUT', url: `${prefix}/title-decisions`, headers: headersFor(), payload })
    expect(res.statusCode, res.body).toBe(200)
  })

  it('非法方案编号返回 400 具体中文根因与补救动作，不甩笼统「请求参数不合法」', async () => {
    const payload = factsPayload('ORIGINAL_TRIM')
    payload.input.selectedVariantId = 'BOGUS_ID' as 'ORIGINAL_TRIM'
    const res = await app.inject({ method: 'PUT', url: `${prefix}/title-decisions`, headers: headersFor(), payload })
    expect(res.statusCode).toBe(400)
    const body = res.json()
    expect(body.error).toBe('VALIDATION')
    expect(body.message).not.toBe('请求参数不合法')
    expect(body.message).toContain('标题方案')
    expect(body.message).toContain('重新生成')
    expect(/[一-龥]/.test(body.message)).toBe(true)
  })

  it('无 product.edit 权限仍被 403 拦截（不放宽权限门禁）', async () => {
    const res = await app.inject({ method: 'PUT', url: `${prefix}/title-decisions`, headers: headersFor([]), payload: factsPayload('ORIGINAL_TRIM') })
    expect(res.statusCode).toBe(403)
  })
})
