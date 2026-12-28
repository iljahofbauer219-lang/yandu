import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HttpError, httpError } from '../../../lib/errors.js'
import type { CurrentUser } from '../../../plugins/auth.js'

interface Row { id: string; orgId: string; userId: string; warehouseProductId: string; addedAt: string }

const holder = vi.hoisted(() => ({
  db: {
    rows: [] as Row[],
    products: [] as Array<{ id: string; orgId: string; status: string }>,
    seq: 0
  }
}))

vi.mock('../../../lib/prisma.js', () => {
  const db = holder.db
  const matches = (row: Row, where: Record<string, unknown>) => {
    if (where.orgId && row.orgId !== where.orgId) return false
    if (where.userId && row.userId !== where.userId) return false
    const wp = where.warehouseProductId as { in?: string[] } | undefined
    if (wp && Array.isArray(wp.in) && !wp.in.includes(row.warehouseProductId)) return false
    return true
  }
  const client = {
    memberPalletItem: {
      async findMany(args: { where: Record<string, unknown>; select?: unknown }) {
        return db.rows
          .filter(row => matches(row, args.where))
          .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
          .map(row => ({ warehouseProductId: row.warehouseProductId, addedAt: row.addedAt }))
      },
      async createMany(args: { data: Array<Omit<Row, 'id'>>; skipDuplicates?: boolean }) {
        let count = 0
        for (const entry of args.data) {
          const exists = db.rows.some(row => row.orgId === entry.orgId && row.userId === entry.userId && row.warehouseProductId === entry.warehouseProductId)
          if (exists && args.skipDuplicates) continue
          db.rows.push({ id: `row-${++db.seq}`, ...entry })
          count++
        }
        return { count }
      },
      async deleteMany(args: { where: Record<string, unknown> }) {
        const before = db.rows.length
        db.rows = db.rows.filter(row => !matches(row, args.where))
        return { count: before - db.rows.length }
      }
    },
    supplyWarehouseProduct: {
      async findMany(args: { where: { orgId: string; status: string; id: { in: string[] } } }) {
        const ids = new Set(args.where.id.in)
        return db.products
          .filter(p => p.orgId === args.where.orgId && p.status === args.where.status && ids.has(p.id))
          .map(p => ({ id: p.id }))
      }
    }
  }
  return {
    prisma: new Proxy({}, {
      get: (_target, prop: string) => (client as unknown as Record<string, unknown>)[prop]
    })
  }
})

import { collectionRoutes } from '../routes.js'

const prefix = '/api/collection'
let app: FastifyInstance

function headersFor(userId = 'user-1', orgId = 'org-1', withToken = true): Record<string, string> {
  return { ...(withToken ? { authorization: 'Bearer test-token' } : {}), 'x-user': userId, 'x-org': orgId }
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
      isOwner: false,
      permissions: new Set<string>(),
      storeScope: null
    }
  })
  server.decorate('requirePermission', () => async () => undefined)
  server.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) return reply.code(400).send({ error: 'VALIDATION', message: '请求参数不合法' })
    if (error instanceof HttpError) return reply.code(error.statusCode).send({ error: error.code, message: error.message })
    return reply.code(500).send({ error: 'INTERNAL', message: (error as Error).message })
  })
  await server.register(collectionRoutes, { prefix })
  await server.ready()
  return server
}

const merge = (items: Array<{ warehouseProductId: string; addedAt?: string }>, userId = 'user-1', orgId = 'org-1') =>
  app.inject({ method: 'POST', url: `${prefix}/my-pallet/merge`, headers: headersFor(userId, orgId), payload: { items } })
const remove = (warehouseProductIds: string[], userId = 'user-1') =>
  app.inject({ method: 'POST', url: `${prefix}/my-pallet/remove`, headers: headersFor(userId), payload: { warehouseProductIds } })
const list = (userId = 'user-1', orgId = 'org-1') =>
  app.inject({ method: 'GET', url: `${prefix}/my-pallet`, headers: headersFor(userId, orgId) })

describe('我的货盘个人入选服务端接口（按 orgId+userId 隔离）', () => {
  beforeEach(async () => {
    holder.db.rows = []
    holder.db.seq = 0
    holder.db.products = [
      { id: 'p1', orgId: 'org-1', status: 'ACTIVE' },
      { id: 'p2', orgId: 'org-1', status: 'ACTIVE' },
      { id: 'p3', orgId: 'org-1', status: 'DELISTED' },
      { id: 'p9', orgId: 'org-2', status: 'ACTIVE' }
    ]
    app = await buildApp()
  })

  afterEach(async () => { await app.close() })

  it('未登录返回 401，已登录成员无特殊权限码即可读写本人入选', async () => {
    const res = await app.inject({ method: 'GET', url: `${prefix}/my-pallet`, headers: headersFor('user-1', 'org-1', false) })
    expect(res.statusCode).toBe(401)
    expect((await list()).statusCode).toBe(200)
    expect((await merge([{ warehouseProductId: 'p1' }])).statusCode).toBe(200)
  })

  it('merge 幂等、保留既有 addedAt，只接受本组织 ACTIVE 商品且去掉重复项', async () => {
    const first = await merge([
      { warehouseProductId: 'p1', addedAt: '2026-12-28T01:00:00.000Z' },
      { warehouseProductId: 'p1', addedAt: '2026-12-28T02:00:00.000Z' },
      { warehouseProductId: 'p3', addedAt: '2026-12-28T03:00:00.000Z' },
      { warehouseProductId: 'p9', addedAt: '2026-12-28T03:00:00.000Z' },
      { warehouseProductId: 'missing', addedAt: '2026-12-28T03:00:00.000Z' }
    ])
    expect(first.statusCode).toBe(200)
    expect(first.json().items).toEqual([{ warehouseProductId: 'p1', addedAt: '2026-12-28T01:00:00.000Z' }])

    const second = await merge([
      { warehouseProductId: 'p1', addedAt: '2026-12-29T00:00:00.000Z' },
      { warehouseProductId: 'p2' }
    ])
    const items = second.json().items as Array<{ warehouseProductId: string; addedAt: string }>
    expect(items).toHaveLength(2)
    expect(items.find(i => i.warehouseProductId === 'p1')?.addedAt).toBe('2026-12-28T01:00:00.000Z')
    expect(items.find(i => i.warehouseProductId === 'p2')?.addedAt).toBeTruthy()
  })

  it('成员与组织之间完全隔离；remove 只删除本人指定商品并返回最新列表', async () => {
    await merge([{ warehouseProductId: 'p1' }, { warehouseProductId: 'p2' }], 'user-1', 'org-1')
    await merge([{ warehouseProductId: 'p2' }], 'user-2', 'org-1')
    await merge([{ warehouseProductId: 'p9' }], 'user-1', 'org-2')

    expect((await list('user-1', 'org-1')).json().items.map((i: { warehouseProductId: string }) => i.warehouseProductId).sort()).toEqual(['p1', 'p2'])
    expect((await list('user-2', 'org-1')).json().items.map((i: { warehouseProductId: string }) => i.warehouseProductId)).toEqual(['p2'])
    expect((await list('user-1', 'org-2')).json().items.map((i: { warehouseProductId: string }) => i.warehouseProductId)).toEqual(['p9'])

    const removed = await remove(['p1'], 'user-1')
    expect(removed.json().items.map((i: { warehouseProductId: string }) => i.warehouseProductId)).toEqual(['p2'])
    expect((await list('user-2', 'org-1')).json().items).toHaveLength(1)
    expect((await list('user-1', 'org-2')).json().items).toHaveLength(1)
  })

  it('非法参数返回 400 且不写入数据', async () => {
    expect((await merge([{ warehouseProductId: '' }])).statusCode).toBe(400)
    expect((await remove([''])).statusCode).toBe(400)
    expect(holder.db.rows).toHaveLength(0)
  })
})
