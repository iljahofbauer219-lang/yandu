import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HttpError, httpError } from '../../../lib/errors.js'
import type { CurrentUser } from '../../../plugins/auth.js'
import { PERMISSIONS } from '../../rbac/permissions.js'
import { MENU_PERMISSION_CODES } from '../../rbac/menuPermissions.generated.js'

const holder = vi.hoisted(() => ({ db: null as Record<string, any> | null }))

vi.mock('../../../lib/prisma.js', () => ({
  prisma: new Proxy({}, {
    get: (_target, prop: string) => (holder.db as Record<string, unknown>)[prop]
  })
}))

vi.mock('../../../lib/password.js', () => ({
  assertPasswordStrength: (pwd: string) => {
    if (pwd.length < 8 || !/[a-zA-Z]/.test(pwd) || !/\d/.test(pwd)) throw httpError(400, 'WEAK_PASSWORD', '密码需为 8~72 位，且同时包含字母和数字')
  },
  hashPassword: async (pwd: string) => 'hash:' + pwd
}))

vi.mock('../../linduo/tier-seed.js', () => ({
  assignDefaultTierToNewUser: vi.fn(async (userId: string) => {
    holder.db?.user.update({ where: { id: userId }, data: { linduoTierId: 'tier-adv' } })
    return 'tier-adv'
  })
}))

import { authPlugin } from '../../../plugins/auth.js'
import { loadProfile } from '../../auth/routes.js'
import { memberRoutes } from '../routes.js'
import { linduoChatModelsRoutes } from '../../linduo/chat-models-routes.js'

interface StoreUser {
  id: string
  orgId: string
  email: string
  name: string
  passwordHash: string
  isOwner: boolean
  adminLevel: string | null
  status: string
  mustChangePassword: boolean
  linduoTierId: string | null
  preferredLinduoModelId: string | null
  lastLoginAt: Date | null
  createdAt: Date
}

function createFakeDb() {
  const users: StoreUser[] = []
  const roles: Array<{ id: string; orgId: string; key: string | null; name: string; isSystem: boolean; permCodes: Set<string> }> = []
  const userRoles: Array<{ userId: string; roleId: string }> = []
  const storeGrants: Array<{ userId: string; storeId: string }> = []
  const stores = [
    { id: 's1', orgId: 'org-1', name: '店铺一', marketplaceId: 'EBAY_US' },
    { id: 's2', orgId: 'org-1', name: '店铺二', marketplaceId: 'EBAY_US' }
  ]
  const tiers = [
    { id: 'tier-basic', orgId: 'org-1', key: 'basic', name: '基础组', description: null, displayOrder: 1, isSystem: true },
    { id: 'tier-adv', orgId: 'org-1', key: 'advanced', name: '进阶组', description: null, displayOrder: 2, isSystem: true },
    { id: 'tier-full', orgId: 'org-1', key: 'full', name: '全开组', description: null, displayOrder: 3, isSystem: true }
  ]
  const models = [
    { id: 'cm1', modelId: 'gpt-x', vendor: 'openai', displayName: 'GPT X', description: null, contextLabel: null, capabilities: '[]', effort: 'medium', enabled: true }
  ]
  let tierGrants: Array<{ tierId: string; modelId: string }> = [{ tierId: 'tier-adv', modelId: 'cm1' }]
  const exceptions: Array<{ userId: string; modelId: string; kind: string; grantedBy: string; grantedAt: Date }> = []
  const authTokens: Array<{ userId: string; revokedAt: Date | null }> = []
  const auditLogs: Array<{ action: string; detail?: Record<string, unknown> }> = []
  let seq = 0

  const matchWhere = (row: Record<string, any>, where?: Record<string, any>): boolean => {
    if (!where) return true
    return Object.entries(where).every(([k, v]) => {
      if (v && typeof v === 'object' && 'in' in (v as Record<string, unknown>)) return ((v as { in: unknown[] }).in).includes(row[k])
      return row[k] === v
    })
  }

  const tierView = (t: { id: string; key: string; name: string; description: string | null; displayOrder: number; isSystem: boolean }) => ({
    ...t,
    _count: { grants: tierGrants.filter(g => g.tierId === t.id).length },
    grants: tierGrants.filter(g => g.tierId === t.id).map(g => ({ tierId: g.tierId, modelId: g.modelId, model: models.find(m => m.id === g.modelId)! }))
  })

  const fullUser = (u: StoreUser) => ({
    ...u,
    org: { id: u.orgId, name: '测试组织' },
    roles: userRoles.filter(ur => ur.userId === u.id).map(ur => {
      const r = roles.find(role => role.id === ur.roleId)!
      return { userId: u.id, roleId: r.id, role: { ...r, permissions: [...r.permCodes].map(code => ({ roleId: r.id, code })) } }
    }),
    storeGrants: storeGrants.filter(g => g.userId === u.id).map(g => ({ userId: u.id, storeId: g.storeId, store: stores.find(s => s.id === g.storeId)! })),
    linduoTier: (() => {
      const t = tiers.find(x => x.id === u.linduoTierId)
      return t ? tierView(t) : null
    })(),
    linduoExceptions: exceptions.filter(e => e.userId === u.id).map(e => ({ ...e, model: models.find(m => m.id === e.modelId)! }))
  })

  const project = (row: Record<string, any> | null, args?: Record<string, any>): any => {
    if (!row) return null
    if (args?.select) {
      return Object.fromEntries(Object.keys(args.select).filter(k => args.select[k]).map(k => [k, row[k]]))
    }
    return row
  }

  const db: Record<string, any> = {
    _state: { users, roles, userRoles, storeGrants, exceptions, auditLogs, tierGrants: () => tierGrants },
    user: {
      findMany: async (args?: any) => users.filter(u => matchWhere(u as any, args?.where)).map(fullUser).map(u => project(u, args)),
      findFirst: async (args?: any) => project(users.find(u => matchWhere(u as any, args?.where)) ? fullUser(users.find(u => matchWhere(u as any, args?.where))!) : null, args),
      findUnique: async (args?: any) => project(users.find(u => matchWhere(u as any, args?.where)) ? fullUser(users.find(u => matchWhere(u as any, args?.where))!) : null, args),
      findUniqueOrThrow: async (args?: any) => {
        const found = users.find(u => matchWhere(u as any, args?.where))
        if (!found) throw new Error('Record not found')
        return project(fullUser(found), args)
      },
      create: async (args: any) => {
        const d = args.data
        const u: StoreUser = {
          id: d.id || `u-${++seq}`, orgId: d.orgId, email: d.email, name: d.name, passwordHash: d.passwordHash,
          isOwner: d.isOwner ?? false, adminLevel: d.adminLevel ?? null, status: d.status ?? 'ACTIVE',
          mustChangePassword: d.mustChangePassword ?? false, linduoTierId: d.linduoTierId ?? null,
          preferredLinduoModelId: null, lastLoginAt: null, createdAt: new Date('2026-12-28T00:00:00.000Z')
        }
        users.push(u)
        for (const r of d.roles?.create || []) userRoles.push({ userId: u.id, roleId: r.roleId })
        for (const s of d.storeGrants?.create || []) storeGrants.push({ userId: u.id, storeId: s.storeId })
        return fullUser(u)
      },
      update: async (args: any) => {
        const u = users.find(x => x.id === args.where.id)!
        Object.assign(u, args.data)
        return fullUser(u)
      },
      updateMany: async (args: any) => {
        let count = 0
        for (const u of users.filter(x => matchWhere(x as any, args.where))) { Object.assign(u, args.data); count++ }
        return { count }
      },
      delete: async (args: any) => {
        const idx = users.findIndex(x => x.id === args.where.id)
        const removed = users.splice(idx, 1)[0]!
        for (let i = userRoles.length - 1; i >= 0; i--) if (userRoles[i]!.userId === removed.id) userRoles.splice(i, 1)
        for (let i = storeGrants.length - 1; i >= 0; i--) if (storeGrants[i]!.userId === removed.id) storeGrants.splice(i, 1)
        return removed
      }
    },
    role: {
      findMany: async (args?: any) => roles.filter(r => matchWhere(r as any, args?.where)).map(r => ({ ...r, permissions: [...r.permCodes].map(code => ({ roleId: r.id, code })) })),
      create: async (args: any) => {
        const d = args.data
        const r = { id: d.id || `role-${++seq}`, orgId: d.orgId, key: d.key ?? null, name: d.name, isSystem: d.isSystem ?? false, permCodes: new Set<string>((d.permissions?.create || []).map((p: { code: string }) => p.code)) }
        roles.push(r)
        return r
      },
      update: async (args: any) => {
        const r = roles.find(x => x.id === args.where.id)!
        if (args.data.name) r.name = args.data.name
        return r
      },
      delete: async (args: any) => {
        const idx = roles.findIndex(r => r.id === args.where.id)
        return roles.splice(idx, 1)[0]
      }
    },
    rolePermission: {
      deleteMany: async (args: any) => { for (const r of roles) if (r.id === args.where.roleId) r.permCodes.clear() },
      createMany: async (args: any) => { for (const item of args.data) roles.find(r => r.id === item.roleId)?.permCodes.add(item.code) }
    },
    userRole: {
      deleteMany: async (args: any) => {
        const w = args.where
        for (let i = userRoles.length - 1; i >= 0; i--) {
          const ur = userRoles[i]!
          if (ur.userId !== w.userId) continue
          if (w.roleId?.not && ur.roleId === w.roleId.not) continue
          if (w.roleId && typeof w.roleId === 'string' && ur.roleId !== w.roleId) continue
          userRoles.splice(i, 1)
        }
      },
      createMany: async (args: any) => { for (const item of args.data) userRoles.push({ userId: item.userId, roleId: item.roleId }) },
      create: async (args: any) => { userRoles.push({ userId: args.data.userId, roleId: args.data.roleId }) },
      count: async (args?: any) => userRoles.filter(ur => matchWhere(ur as any, args?.where)).length
    },
    userStoreGrant: {
      deleteMany: async (args: any) => {
        for (let i = storeGrants.length - 1; i >= 0; i--) if (storeGrants[i]!.userId === args.where.userId) storeGrants.splice(i, 1)
      },
      createMany: async (args: any) => { for (const item of args.data) storeGrants.push({ userId: item.userId, storeId: item.storeId }) }
    },
    authToken: {
      updateMany: async (args: any) => { for (const t of authTokens.filter(x => x.userId === args.where.userId)) t.revokedAt = args.data.revokedAt }
    },
    ebayStore: {
      findMany: async (args?: any) => stores.filter(s => matchWhere(s as any, args?.where))
    },
    auditLog: {
      create: async (args: any) => { auditLogs.push(args.data); return args.data }
    },
    linduoModelTier: {
      findMany: async (args?: any) => tiers.filter(t => matchWhere(t as any, args?.where)).map(tierView),
      findFirst: async (args?: any) => {
        const t = tiers.find(x => matchWhere(x as any, args?.where))
        return t ? tierView(t) : null
      },
      findUnique: async (args?: any) => {
        const t = tiers.find(x => x.id === args?.where?.id)
        return t ? tierView(t) : null
      }
    },
    linduoChatModel: {
      findMany: async (args?: any) => models.filter(m => matchWhere(m as any, args?.where)),
      findUnique: async (args?: any) => models.find(m => m.id === args?.where?.id) ?? null,
      update: async (args: any) => {
        const m = models.find(x => x.id === args.where.id)!
        Object.assign(m, args.data)
        return m
      }
    },
    linduoTierGrant: {
      deleteMany: async (args: any) => { tierGrants = tierGrants.filter(g => g.tierId !== args.where.tierId) },
      createMany: async (args: any) => { for (const item of args.data) tierGrants.push({ tierId: item.tierId, modelId: item.modelId }) }
    },
    userLinduoException: {
      findMany: async () => exceptions.map(e => ({ ...e, model: models.find(m => m.id === e.modelId)!, user: fullUser(users.find(u => u.id === e.userId)!) })),
      upsert: async (args: any) => {
        const key = args.where.userId_modelId
        const existing = exceptions.find(e => e.userId === key.userId && e.modelId === key.modelId)
        if (existing) Object.assign(existing, args.update)
        else exceptions.push({ userId: key.userId, modelId: key.modelId, grantedAt: new Date(), ...args.create })
        return exceptions.find(e => e.userId === key.userId && e.modelId === key.modelId)!
      },
      delete: async (args: any) => {
        const key = args.where.userId_modelId
        const idx = exceptions.findIndex(e => e.userId === key.userId && e.modelId === key.modelId)
        if (idx < 0) throw new Error('Record to delete does not exist')
        return exceptions.splice(idx, 1)[0]
      }
    },
    $transaction: async (input: any) => typeof input === 'function' ? input(db) : Promise.all(input)
  }
  return db
}

function seedMember(id: string, opts: { isOwner?: boolean; adminLevel?: string | null; perms?: string[]; status?: string; storeIds?: string[]; orgId?: string; email?: string; name?: string } = {}) {
  const db = holder.db!
  const roles = db._state.roles as Array<{ id: string; orgId: string; name: string; key: string | null; isSystem: boolean; permCodes: Set<string> }>
  const roleId = `role-${id}`
  roles.push({ id: roleId, orgId: opts.orgId || 'org-1', key: null, name: `自定义-${opts.name || id}`, isSystem: false, permCodes: new Set(opts.perms || []) })
  const userRoles = db._state.userRoles as Array<{ userId: string; roleId: string }>
  userRoles.push({ userId: id, roleId })
  const storeGrants = db._state.storeGrants as Array<{ userId: string; storeId: string }>
  for (const sid of opts.storeIds || []) storeGrants.push({ userId: id, storeId: sid })
  return db.user.create({
    data: {
      id, orgId: opts.orgId || 'org-1', email: opts.email || `1380000${String(usersCount()).padStart(4, '0')}`,
      name: opts.name || id, passwordHash: 'hash:Init12345', isOwner: opts.isOwner || false,
      adminLevel: opts.adminLevel ?? null, status: opts.status || 'ACTIVE',
      roles: { create: [{ roleId }] }
    }
  })
}

function usersCount() {
  return (holder.db!._state.users as StoreUser[]).length
}

let app: FastifyInstance

async function buildApp(): Promise<FastifyInstance> {
  const server = Fastify()
  server.decorateRequest('currentUser', null as unknown as CurrentUser)
  server.decorate('authenticate', async (request: FastifyRequest, reply) => {
    const uid = String(request.headers['x-user'] || 'owner')
    const raw = (holder.db!.user as any)
    // 直接从 fake state 构造与生产 auth.ts 一致的 currentUser
    const users = holder.db!._state.users as StoreUser[]
    const u = users.find(x => x.id === uid)
    if (!u) return reply.code(401).send({ error: 'UNAUTHORIZED', message: '账号不存在' })
    if (u.status !== 'ACTIVE') return reply.code(401).send({ error: 'ACCOUNT_DISABLED', message: '账号已被禁用' })
    const userRoles = holder.db!._state.userRoles as Array<{ userId: string; roleId: string }>
    const roles = holder.db!._state.roles as Array<{ id: string; permCodes: Set<string> }>
    const perms = new Set<string>()
    for (const ur of userRoles.filter(x => x.userId === u.id)) {
      const r = roles.find(role => role.id === ur.roleId)
      if (r) for (const c of r.permCodes) perms.add(c)
    }
    const grants = (holder.db!._state.storeGrants as Array<{ userId: string; storeId: string }>).filter(g => g.userId === u.id).map(g => g.storeId)
    request.currentUser = {
      id: u.id, orgId: u.orgId, email: u.email, name: u.name, isOwner: u.isOwner,
      adminLevel: u.adminLevel === 'SUPER_ADMIN' || u.adminLevel === 'NORMAL_ADMIN' ? u.adminLevel : null,
      permissions: perms, storeScope: u.isOwner || u.adminLevel === 'SUPER_ADMIN' ? null : grants
    }
    void raw
  })
  server.decorate('requirePermission', (code: string) => async (request: FastifyRequest, reply: import('fastify').FastifyReply) => {
    const user = request.currentUser
    if (!user.isOwner && !user.permissions.has(code)) {
      return reply.status(403).send({ error: 'FORBIDDEN', message: '没有该操作的权限', permission: code })
    }
  })
  server.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) return reply.code(400).send({ error: 'VALIDATION', message: error.issues[0]?.message || '请求参数不合法' })
    if (error instanceof HttpError) return reply.code(error.statusCode).send({ error: error.code, message: error.message })
    return reply.code(500).send({ error: 'INTERNAL', message: (error as Error).message })
  })
  await server.register(memberRoutes, { prefix: '/api/members' })
  await server.register(linduoChatModelsRoutes, { prefix: '/api/linduo' })
  await server.ready()
  return server
}

const fullMenuPerms = [...MENU_PERMISSION_CODES]
const normalAdminPerms = [...fullMenuPerms, 'member.manage', 'ai.use', 'collection.run']

beforeEach(async () => {
  holder.db = createFakeDb()
  await seedMember('owner', { isOwner: true, email: '13900000001', name: '朱云初', perms: [...PERMISSIONS] })
  await seedMember('sa', { adminLevel: 'SUPER_ADMIN', email: '13900000002', name: '超管甲', perms: [...PERMISSIONS] })
  await seedMember('na', { adminLevel: 'NORMAL_ADMIN', email: '13900000003', name: '普管甲', perms: normalAdminPerms })
  await seedMember('m1', { email: '13900000004', name: '成员一', perms: ['ai.use'] })
  await seedMember('m2', { email: '13900000005', name: '成员二', perms: ['ai.use'] })
  app = await buildApp()
})

afterEach(async () => {
  await app.close()
})

const reqAs = (userId: string) => ({ authorization: 'Bearer t', 'x-user': userId })

describe('成员管理三级等级门禁', () => {
  it('仅主帐号可授予/撤销管理等级；授予普通管理员物化默认模板，后续改权限不洗掉 adminLevel', async () => {
    const forbidden = await app.inject({ method: 'PUT', url: '/api/members/m1/admin-level', headers: reqAs('sa'), payload: { adminLevel: 'NORMAL_ADMIN' } })
    expect(forbidden.statusCode).toBe(403)
    expect(forbidden.json().error).toBe('ADMIN_LEVEL_OWNER_ONLY')

    const grant = await app.inject({ method: 'PUT', url: '/api/members/m1/admin-level', headers: reqAs('owner'), payload: { adminLevel: 'NORMAL_ADMIN' } })
    expect(grant.statusCode).toBe(200)
    expect(grant.json().adminLevel).toBe('NORMAL_ADMIN')

    // 用刚授予的普通管理员身份登录（authenticate 从 DB 实时读权限）
    const members = await app.inject({ method: 'GET', url: '/api/members', headers: reqAs('m1') })
    expect(members.statusCode).toBe(200)
    const body = members.json()
    const row = body.find((r: { id: string }) => r.id === 'm1')
    expect(row.adminLevel).toBe('NORMAL_ADMIN')

    const m1RoleIds = (holder.db!._state.userRoles as Array<{ userId: string; roleId: string }>).filter(ur => ur.userId === 'm1').map(ur => ur.roleId)
    const m1Role = (holder.db!._state.roles as Array<{ id: string; permCodes: Set<string> }>).find(r => m1RoleIds.includes(r.id))!
    expect(m1Role.permCodes.has('menu.hq')).toBe(true)
    expect(m1Role.permCodes.has('menu.hq.admin')).toBe(true)
    expect(m1Role.permCodes.has('member.manage')).toBe(true)
    expect(m1Role.permCodes.has('store.manage')).toBe(false)
    expect(m1Role.permCodes.has('role.manage')).toBe(false)

    const updatePerms = await app.inject({ method: 'PUT', url: '/api/members/m1/permissions', headers: reqAs('owner'), payload: { permissions: ['ai.use'] } })
    expect(updatePerms.statusCode).toBe(200)
    const after = (holder.db!._state.users as StoreUser[]).find(u => u.id === 'm1')!
    expect(after.adminLevel).toBe('NORMAL_ADMIN')

    const downgrade = await app.inject({ method: 'PUT', url: '/api/members/m1/admin-level', headers: reqAs('owner'), payload: { adminLevel: null } })
    expect(downgrade.statusCode).toBe(200)
    expect(downgrade.json().adminLevel).toBeNull()

    const audits = (holder.db!._state.auditLogs as Array<{ action: string }>).filter(a => a.action === 'member.set-admin-level')
    expect(audits.length).toBe(2)

    const touchOwner = await app.inject({ method: 'PUT', url: '/api/members/owner/admin-level', headers: reqAs('owner'), payload: { adminLevel: 'SUPER_ADMIN' } })
    expect(touchOwner.statusCode).toBe(400)
    expect(touchOwner.json().error).toBe('CANNOT_MODIFY_OWNER')
  })

  it('授予超级管理员：全量权限 + 初始全开组 Linduo + 可建成员，但不可改/删其它超管与主帐号', async () => {
    const grant = await app.inject({ method: 'PUT', url: '/api/members/m2/admin-level', headers: reqAs('owner'), payload: { adminLevel: 'SUPER_ADMIN' } })
    expect(grant.statusCode).toBe(200)
    const u = (holder.db!._state.users as StoreUser[]).find(x => x.id === 'm2')!
    expect(u.linduoTierId).toBe('tier-full')

    const createRes = await app.inject({
      method: 'POST', url: '/api/members', headers: reqAs('m2'),
      payload: { email: '13711112222', name: '超管建的', password: 'Passw0rd1', permissions: ['role.manage', 'menu.collect'] }
    })
    expect(createRes.statusCode).toBe(200)
    expect(createRes.json().adminLevel).toBeNull()

    const touchSa = await app.inject({ method: 'PATCH', url: '/api/members/sa', headers: reqAs('m2'), payload: { name: '改名' } })
    expect(touchSa.statusCode).toBe(403)
    const delSa = await app.inject({ method: 'DELETE', url: '/api/members/sa', headers: reqAs('m2') })
    expect(delSa.statusCode).toBe(403)
    const touchSelf = await app.inject({ method: 'DELETE', url: '/api/members/m2', headers: reqAs('m2') })
    expect(touchSelf.statusCode).toBe(403)
    const touchOwner = await app.inject({ method: 'PATCH', url: '/api/members/owner', headers: reqAs('m2'), payload: { name: 'x' } })
    expect(touchOwner.statusCode).toBe(400)
  })

  it('普通管理员：只能管 adminLevel=null 普通成员，权限不超自身；可建/改/停/重置/删普通成员', async () => {
    const createOk = await app.inject({
      method: 'POST', url: '/api/members', headers: reqAs('na'),
      payload: { email: '13733334444', name: '普管建的', password: 'Passw0rd1', permissions: ['ai.use', 'menu.collect'] }
    })
    expect(createOk.statusCode).toBe(200)

    for (const payload of [
      { email: '13733335555', name: '越权1', password: 'Passw0rd1', permissions: ['store.manage'] },
      { email: '13733336666', name: '越权2', password: 'Passw0rd1', permissions: ['role.manage'] }
    ]) {
      const res = await app.inject({ method: 'POST', url: '/api/members', headers: reqAs('na'), payload })
      expect(res.statusCode).toBe(403)
      expect(res.json().error).toBe('PERMISSION_ABOVE_CALLER')
    }

    const createLevel = await app.inject({
      method: 'POST', url: '/api/members', headers: reqAs('na'),
      payload: { email: '13733337777', name: '授等级', password: 'Passw0rd1', permissions: ['ai.use'], adminLevel: 'NORMAL_ADMIN' }
    })
    expect(createLevel.statusCode).toBe(403)

    const editMemberPerms = await app.inject({ method: 'PUT', url: '/api/members/m1/permissions', headers: reqAs('na'), payload: { permissions: ['ai.use', 'collection.run'] } })
    expect(editMemberPerms.statusCode).toBe(200)

    const aboveMemberPerms = await app.inject({ method: 'PUT', url: '/api/members/m1/permissions', headers: reqAs('na'), payload: { permissions: ['ai.use', 'store.manage'] } })
    expect(aboveMemberPerms.statusCode).toBe(403)
    expect(aboveMemberPerms.json().error).toBe('PERMISSION_ABOVE_CALLER')

    const patchOk = await app.inject({ method: 'PATCH', url: '/api/members/m1', headers: reqAs('na'), payload: { status: 'DISABLED' } })
    expect(patchOk.statusCode).toBe(200)
    const resetOk = await app.inject({ method: 'POST', url: '/api/members/m2/reset-password', headers: reqAs('na'), payload: { password: 'Reset1234' } })
    expect(resetOk.statusCode).toBe(200)

    for (const targetId of ['sa', 'na', 'owner']) {
      for (const call of [
        app.inject({ method: 'PATCH', url: `/api/members/${targetId}`, headers: reqAs('na'), payload: { name: '禁改' } }),
        app.inject({ method: 'PUT', url: `/api/members/${targetId}/permissions`, headers: reqAs('na'), payload: { permissions: ['ai.use'] } }),
        app.inject({ method: 'DELETE', url: `/api/members/${targetId}`, headers: reqAs('na') }),
        app.inject({ method: 'PUT', url: `/api/members/${targetId}/store-grants`, headers: reqAs('na'), payload: { storeIds: ['s1'] } }),
        app.inject({ method: 'POST', url: `/api/members/${targetId}/reset-password`, headers: reqAs('na'), payload: { password: 'Reset1234' } })
      ]) {
        const r = await call
        expect(r.statusCode).toBeGreaterThanOrEqual(400)
        if (targetId === 'owner') expect(r.statusCode).toBe(400)
        else {
          expect(r.statusCode).toBe(403)
          expect(r.json().error).toBe('ADMIN_LEVEL_FORBIDDEN')
        }
      }
    }

    const delMember = await app.inject({ method: 'DELETE', url: '/api/members/m1', headers: reqAs('na') })
    expect(delMember.statusCode).toBe(200)
  })

  it('注册审核：普通管理员审核通过时同样拒绝超出自身权限集的权限码', async () => {
    await seedMember('pend1', { email: '13999990001', name: '待审1', status: 'PENDING', perms: [] })
    const bad = await app.inject({ method: 'POST', url: '/api/members/pend1/approve', headers: reqAs('na'), payload: { permissions: ['ai.use', 'store.manage'] } })
    expect(bad.statusCode).toBe(403)
    expect(bad.json().error).toBe('PERMISSION_ABOVE_CALLER')
    const ok = await app.inject({ method: 'POST', url: '/api/members/pend1/approve', headers: reqAs('na'), payload: { permissions: ['ai.use', 'menu.collect'] } })
    expect(ok.statusCode).toBe(200)
  })

  it('存量 adminLevel=null 但持 member.manage 的普通成员仍可管理普通成员，且不能授自身没有的权限', async () => {
    await seedMember('legacy', { email: '13988880001', name: '旧权限员', perms: ['member.manage', 'ai.use'] })
    const list = await app.inject({ method: 'GET', url: '/api/members', headers: reqAs('legacy') })
    expect(list.statusCode).toBe(200)
    const edit = await app.inject({ method: 'PUT', url: '/api/members/m1/permissions', headers: reqAs('legacy'), payload: { permissions: ['ai.use'] } })
    expect(edit.statusCode).toBe(200)
    const touchNa = await app.inject({ method: 'PATCH', url: '/api/members/na', headers: reqAs('legacy'), payload: { name: 'x' } })
    expect(touchNa.statusCode).toBe(403)
  })
})

describe('Linduo 全局写与成员档位/例外等级门禁', () => {
  it('全局模型启停与档位模型清单：普通管理员 403，超管/主帐号 200；GET 仍对 member.manage 开放', async () => {
    const patchNa = await app.inject({ method: 'PATCH', url: '/api/linduo/chat-models/cm1/enabled', headers: reqAs('na'), payload: { enabled: false } })
    expect(patchNa.statusCode).toBe(403)
    const putNa = await app.inject({ method: 'PUT', url: '/api/linduo/tiers/tier-adv/models', headers: reqAs('na'), payload: { modelIds: ['cm1'] } })
    expect(putNa.statusCode).toBe(403)

    expect((await app.inject({ method: 'GET', url: '/api/linduo/tiers', headers: reqAs('na') })).statusCode).toBe(200)
    expect((await app.inject({ method: 'GET', url: '/api/linduo/chat-models/all', headers: reqAs('na') })).statusCode).toBe(200)

    expect((await app.inject({ method: 'PATCH', url: '/api/linduo/chat-models/cm1/enabled', headers: reqAs('sa'), payload: { enabled: false } })).statusCode).toBe(200)
    const putOwner = await app.inject({ method: 'PUT', url: '/api/linduo/tiers/tier-adv/models', headers: reqAs('owner'), payload: { modelIds: ['cm1'] } })
    expect(putOwner.statusCode).toBe(200)
  })

  it('成员 Linduo 档位与例外：普通管理员只可改普通成员；不能碰超管/跨组织用户', async () => {
    const tierNormal = await app.inject({ method: 'PUT', url: '/api/linduo/members/m1/tier', headers: reqAs('na'), payload: { tierId: 'tier-basic' } })
    expect(tierNormal.statusCode).toBe(200)
    const tierSa = await app.inject({ method: 'PUT', url: '/api/linduo/members/sa/tier', headers: reqAs('na'), payload: { tierId: 'tier-basic' } })
    expect(tierSa.statusCode).toBe(403)
    const saEditNa = await app.inject({ method: 'PUT', url: '/api/linduo/members/na/tier', headers: reqAs('sa'), payload: { tierId: 'tier-basic' } })
    expect(saEditNa.statusCode).toBe(200)
    const ownerLock = await app.inject({ method: 'PUT', url: '/api/linduo/members/owner/tier', headers: reqAs('owner'), payload: { tierId: null } })
    expect(ownerLock.statusCode).toBe(400)
    expect(ownerLock.json().error).toBe('OWNER_TIER_LOCKED')

    const excOk = await app.inject({ method: 'POST', url: '/api/linduo/exceptions', headers: reqAs('na'), payload: { userId: 'm1', modelId: 'cm1', kind: 'GRANT' } })
    expect(excOk.statusCode).toBe(200)
    const excSa = await app.inject({ method: 'POST', url: '/api/linduo/exceptions', headers: reqAs('na'), payload: { userId: 'sa', modelId: 'cm1', kind: 'GRANT' } })
    expect(excSa.statusCode).toBe(403)
    await seedMember('otherOrgUser', { orgId: 'org-2', email: '13977770001', perms: [] })
    const excCrossOrg = await app.inject({ method: 'POST', url: '/api/linduo/exceptions', headers: reqAs('na'), payload: { userId: 'otherOrgUser', modelId: 'cm1', kind: 'GRANT' } })
    expect(excCrossOrg.statusCode).toBe(404)
    const delExcNa = await app.inject({ method: 'DELETE', url: '/api/linduo/exceptions', headers: reqAs('na'), payload: { userId: 'm1', modelId: 'cm1' } })
    expect(delExcNa.statusCode).toBe(200)
    const delExcSa = await app.inject({ method: 'DELETE', url: '/api/linduo/exceptions', headers: reqAs('na'), payload: { userId: 'sa', modelId: 'cm1' } })
    expect(delExcSa.statusCode).toBe(403)
  })
})

describe('storeScope 与 loadProfile 等级口径', () => {
  it('超管 storeScope 恒 null（全店含未来新增店铺），普通管理员按 storeGrants；loadProfile stores 同步', async () => {
    const db = holder.db!
    db._state.storeGrants.push({ userId: 'sa', storeId: 's1' }, { userId: 'na', storeId: 's1' })

    const server = Fastify()
    await server.register(authPlugin)
    server.addHook('onRequest', async (request) => {
      ;(request as unknown as { jwtVerify: () => Promise<void> }).jwtVerify = async () => {
        ;(request as unknown as { user: unknown }).user = { sub: String(request.headers['x-user']), org: 'org-1' }
      }
    })
    server.get('/scope', { preHandler: [(request, reply) => server.authenticate(request, reply)] }, async (request) => ({ storeScope: request.currentUser.storeScope }))
    await server.ready()
    const saScope = (await server.inject({ method: 'GET', url: '/scope', headers: { 'x-user': 'sa' } })).json()
    expect(saScope.storeScope).toBeNull()
    const naScope = (await server.inject({ method: 'GET', url: '/scope', headers: { 'x-user': 'na' } })).json()
    expect(naScope.storeScope).toEqual(['s1'])
    await server.close()

    const saProfile = await loadProfile('sa')
    expect(saProfile.adminLevel).toBe('SUPER_ADMIN')
    expect(saProfile.stores).toBeNull()
    const naProfile = await loadProfile('na')
    expect(naProfile.adminLevel).toBe('NORMAL_ADMIN')
    expect(naProfile.stores?.map(s => s.id)).toEqual(['s1'])
  })
})
