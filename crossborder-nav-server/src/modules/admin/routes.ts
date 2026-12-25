import { randomBytes } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { requirePermissions } from '../../auth/guards.js'
import { hashPassword } from '../../auth/password.js'
import { PERMISSIONS, PHONE_REGEX } from '../../rbac/permissions.js'
import { writeAudit } from '../audit.js'
import { httpUrlSchema, isP2002, logoSchema, uniqueConflictTarget } from '../sites/routes.js'

const ADMIN_SITE_NAME_CONFLICT_MESSAGE = '该分栏下已存在同名网址'
const ADMIN_SITE_URL_CONFLICT_MESSAGE = '该网址在此分栏已有待审核或已收录记录'
const SUPER_ADMIN_GUARD_LOCK_KEY = 732091827

const idParams = z.object({ id: z.string().min(1) })
const pagingQuery = z.object({
  keyword: z.string().trim().max(80).optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
})
const passwordSchema = z.string().min(8, '密码至少 8 位').max(72, '密码最多 72 位')
const createUserBody = z.object({
  phone: z.string().regex(PHONE_REGEX, '请输入 11 位大陆手机号（1 开头）'),
  password: passwordSchema,
  nickname: z.string().trim().max(30, '昵称最多 30 个字').optional().default(''),
  roleIds: z.array(z.string()).max(20).optional().default([]),
})
const adminResetPasswordBody = z.object({ newPassword: passwordSchema })

export async function registerAdminRoutes(app: FastifyInstance) {
  // ---------- 用户管理 ----------
  app.get('/users', { preHandler: requirePermissions('user:manage') }, async (req) => {
    const { keyword, page, pageSize } = pagingQuery.parse(req.query)
    const statusRaw = (req.query as { status?: string }).status
    const where = {
      ...(keyword ? { OR: [{ phone: { contains: keyword } }, { nickname: { contains: keyword } }] } : {}),
      ...(statusRaw === 'ACTIVE' || statusRaw === 'DISABLED' ? { status: statusRaw as 'ACTIVE' | 'DISABLED' } : {}),
    }
    const [total, users] = await Promise.all([
      app.prisma.user.count({ where }),
      app.prisma.user.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { roles: { include: { role: { select: { id: true, code: true, name: true } } } } },
      }),
    ])
    return {
      total,
      page,
      pageSize,
      users: users.map((u) => ({
        id: u.id,
        phone: u.phone,
        nickname: u.nickname,
        status: u.status,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt,
        roles: u.roles.map((r) => r.role),
      })),
    }
  })

  app.patch('/users/:id/status', { preHandler: requirePermissions('user:manage') }, async (req, reply) => {
    const { id } = idParams.parse(req.params)
    const { status } = z.object({ status: z.enum(['ACTIVE', 'DISABLED']) }).parse(req.body)
    if (id === req.currentUser!.id && status === 'DISABLED') {
      return reply.code(400).send({ message: '不能停用当前登录的管理员账号' })
    }
    const isActorSuper = req.currentUser!.roles.includes('SUPER_ADMIN')
    const result = await app.prisma.$transaction(async (tx) => {
      await tx.$queryRaw<Array<{ locked: string | null }>>`SELECT pg_advisory_xact_lock(${SUPER_ADMIN_GUARD_LOCK_KEY}::bigint)::text AS "locked"`
      const target = await tx.user.findUnique({ where: { id }, include: { roles: { include: { role: { select: { code: true } } } } } })
      if (!target) return { ok: false as const, statusCode: 404 as const, message: '用户不存在' }
      const targetIsSuper = target.roles.some((r) => r.role.code === 'SUPER_ADMIN')
      if (!isActorSuper && targetIsSuper) {
        return { ok: false as const, statusCode: 403 as const, message: '仅超级管理员可修改超级管理员状态' }
      }
      if (status === 'DISABLED' && target.status === 'ACTIVE' && targetIsSuper) {
        const superCount = await tx.user.count({
          where: { status: 'ACTIVE', roles: { some: { role: { code: 'SUPER_ADMIN' } } } },
        })
        if (superCount <= 1) return { ok: false as const, statusCode: 400 as const, message: '系统至少保留一名超级管理员' }
      }
      const updated = await tx.user.update({
        where: { id },
        data: { status, tokenVersion: { increment: 1 } },
      })
      return { ok: true as const, user: updated }
    })
    if (!result.ok) return reply.code(result.statusCode).send({ message: result.message })
    const updated = result.user
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: status === 'DISABLED' ? 'user.disable' : 'user.enable',
      targetType: 'user',
      targetId: id,
      detail: { phone: updated.phone, status },
      ip: req.ip,
    })
    return { user: { id: updated.id, phone: updated.phone, status: updated.status } }
  })

  app.put('/users/:id/roles', { preHandler: requirePermissions('user:manage') }, async (req, reply) => {
    const { id } = idParams.parse(req.params)
    const { roleIds } = z.object({ roleIds: z.array(z.string()).max(20) }).parse(req.body)
    const uniqueRoleIds = [...new Set(roleIds)]
    const roles = await app.prisma.role.findMany({ where: { id: { in: uniqueRoleIds } } })
    if (roles.length !== uniqueRoleIds.length) return reply.code(400).send({ message: '包含不存在的角色' })

    const isActorSuper = req.currentUser!.roles.includes('SUPER_ADMIN')
    const roleResult = await app.prisma.$transaction(async (tx) => {
      await tx.$queryRaw<Array<{ locked: string | null }>>`SELECT pg_advisory_xact_lock(${SUPER_ADMIN_GUARD_LOCK_KEY}::bigint)::text AS "locked"`
      const target = await tx.user.findUnique({ where: { id }, include: { roles: { include: { role: { select: { code: true } } } } } })
      if (!target) return { ok: false as const, statusCode: 404 as const, message: '用户不存在' }
      const hadSuper = target.roles.some((r) => r.role.code === 'SUPER_ADMIN')
      const willHaveSuper = roles.some((r) => r.code === 'SUPER_ADMIN')
      if (id === req.currentUser!.id && hadSuper && !willHaveSuper) {
        return { ok: false as const, statusCode: 400 as const, message: '不能移除自己的超级管理员角色' }
      }
      if (!isActorSuper && (hadSuper || willHaveSuper)) {
        return { ok: false as const, statusCode: 403 as const, message: '仅超级管理员可授予或调整超级管理员角色' }
      }
      if (target.status === 'ACTIVE' && hadSuper && !willHaveSuper) {
        const superCount = await tx.user.count({
          where: { status: 'ACTIVE', roles: { some: { role: { code: 'SUPER_ADMIN' } } } },
        })
        if (superCount <= 1) return { ok: false as const, statusCode: 400 as const, message: '系统至少保留一名超级管理员' }
      }
      await tx.userRole.deleteMany({ where: { userId: id } })
      await tx.userRole.createMany({ data: uniqueRoleIds.map((roleId) => ({ userId: id, roleId })) })
      await tx.user.update({ where: { id }, data: { tokenVersion: { increment: 1 } } })
      return { ok: true as const, phone: target.phone, beforeRoleCodes: target.roles.map((r) => r.role.code) }
    })
    if (!roleResult.ok) return reply.code(roleResult.statusCode).send({ message: roleResult.message })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: 'user.roles.update',
      targetType: 'user',
      targetId: id,
      detail: {
        phone: roleResult.phone,
        beforeRoleCodes: roleResult.beforeRoleCodes,
        roleCodes: roles.map((r) => r.code),
      },
      ip: req.ip,
    })
    return { ok: true }
  })

  app.post('/users', { preHandler: requirePermissions('user:manage') }, async (req, reply) => {
    const { phone, password, nickname, roleIds } = createUserBody.parse(req.body)
    const uniqueRoleIds = [...new Set(roleIds)]
    if (await app.prisma.user.findUnique({ where: { phone } })) {
      return reply.code(409).send({ message: '该手机号已注册，可直接登录或重置密码' })
    }

    let targetRoles = await app.prisma.role.findMany({ where: { id: { in: uniqueRoleIds } } })
    if (uniqueRoleIds.length > 0 && targetRoles.length !== uniqueRoleIds.length) {
      return reply.code(400).send({ message: '包含不存在的角色' })
    }
    if (uniqueRoleIds.length === 0) {
      const userRole = await app.prisma.role.findUnique({ where: { code: 'USER' } })
      targetRoles = userRole ? [userRole] : []
    }
    if (!req.currentUser!.roles.includes('SUPER_ADMIN') && targetRoles.some((r) => r.code === 'SUPER_ADMIN')) {
      return reply.code(403).send({ message: '仅超级管理员可授予超级管理员角色' })
    }

    let created
    try {
      created = await app.prisma.user.create({
        data: {
          phone,
          passwordHash: hashPassword(password),
          nickname: nickname || `用户${phone.slice(-4)}`,
          roles: { create: targetRoles.map((r) => ({ roleId: r.id })) },
        },
        include: { roles: { include: { role: { select: { id: true, code: true, name: true } } } } },
      })
    } catch (err) {
      if (isP2002(err)) {
        return reply.code(409).send({ message: '该手机号已注册，可直接登录或重置密码' })
      }
      throw err
    }
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: 'user.create',
      targetType: 'user',
      targetId: created.id,
      detail: { phone: created.phone, roleCodes: created.roles.map((r) => r.role.code) },
      ip: req.ip,
    })
    return reply.code(201).send({
      user: {
        id: created.id,
        phone: created.phone,
        nickname: created.nickname,
        status: created.status,
        createdAt: created.createdAt,
        lastLoginAt: created.lastLoginAt,
        roles: created.roles.map((r) => r.role),
      },
    })
  })

  app.post('/users/:id/reset-password', { preHandler: requirePermissions('user:manage') }, async (req, reply) => {
    const { id } = idParams.parse(req.params)
    const { newPassword } = adminResetPasswordBody.parse(req.body)
    const target = await app.prisma.user.findUnique({ where: { id }, include: { roles: { include: { role: { select: { code: true } } } } } })
    if (!target) return reply.code(404).send({ message: '用户不存在' })
    if (!req.currentUser!.roles.includes('SUPER_ADMIN') && target.roles.some((r) => r.role.code === 'SUPER_ADMIN')) {
      return reply.code(403).send({ message: '仅超级管理员可重置超级管理员密码' })
    }
    await app.prisma.user.update({
      where: { id },
      data: { passwordHash: hashPassword(newPassword), tokenVersion: { increment: 1 } },
    })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: 'user.password.reset',
      targetType: 'user',
      targetId: id,
      detail: { via: 'admin', phone: target.phone },
      ip: req.ip,
    })
    return { ok: true }
  })

  // ---------- 角色与权限管理 ----------
  app.get('/permissions', { preHandler: requirePermissions('role:manage') }, async () => {
    const rows = await app.prisma.permission.findMany({ orderBy: { code: 'asc' } })
    return { permissions: rows, catalog: PERMISSIONS }
  })

  app.get('/roles', { preHandler: requirePermissions('role:manage') }, async () => {
    const roles = await app.prisma.role.findMany({
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } },
    })
    return {
      roles: roles.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        description: r.description,
        isSystem: r.isSystem,
        userCount: r._count.users,
        permissions: r.permissions.map((p) => p.permission.code),
      })),
    }
  })

  app.post('/roles', { preHandler: requirePermissions('role:manage') }, async (req, reply) => {
    const body = z.object({
      code: z.string().regex(/^[A-Z][A-Z0-9_]{1,31}$/, '角色编码须为 2-32 位大写字母/数字/下划线且以字母开头'),
      name: z.string().trim().min(1).max(40),
      description: z.string().trim().max(200).default(''),
      permissionCodes: z.array(z.string()).max(50).default([]),
    }).parse(req.body)
    const perms = await app.prisma.permission.findMany({ where: { code: { in: body.permissionCodes } } })
    if (perms.length !== new Set(body.permissionCodes).size) {
      return reply.code(400).send({ message: '包含未知权限码' })
    }
    const exists = await app.prisma.role.findUnique({ where: { code: body.code } })
    if (exists) return reply.code(409).send({ message: '角色编码已存在' })
    let role
    try {
      role = await app.prisma.role.create({
        data: {
          code: body.code,
          name: body.name,
          description: body.description,
          isSystem: false,
          permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
        },
      })
    } catch (err) {
      if (isP2002(err)) return reply.code(409).send({ message: '角色编码已存在' })
      throw err
    }
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: 'role.create',
      targetType: 'role',
      targetId: role.id,
      detail: { code: role.code, permissionCodes: body.permissionCodes },
      ip: req.ip,
    })
    return reply.code(201).send({ role: { id: role.id, code: role.code } })
  })

  app.put('/roles/:id', { preHandler: requirePermissions('role:manage') }, async (req, reply) => {
    const { id } = idParams.parse(req.params)
    const body = z.object({
      name: z.string().trim().min(1).max(40).optional(),
      description: z.string().trim().max(200).optional(),
      permissionCodes: z.array(z.string()).max(50).optional(),
    }).parse(req.body)
    const role = await app.prisma.role.findUnique({ where: { id } })
    if (!role) return reply.code(404).send({ message: '角色不存在' })
    if (role.code === 'SUPER_ADMIN' && body.permissionCodes !== undefined) {
      return reply.code(400).send({ message: '超级管理员角色的权限锁定，不能修改' })
    }
    const perms = body.permissionCodes
      ? await app.prisma.permission.findMany({ where: { code: { in: body.permissionCodes } } })
      : []
    if (body.permissionCodes && perms.length !== new Set(body.permissionCodes).size) {
      return reply.code(400).send({ message: '包含未知权限码' })
    }
    await app.prisma.$transaction(async (tx) => {
      await tx.role.update({
        where: { id },
        data: { ...(body.name ? { name: body.name } : {}), ...(body.description !== undefined ? { description: body.description } : {}) },
      })
      if (body.permissionCodes) {
        await tx.rolePermission.deleteMany({ where: { roleId: id } })
        await tx.rolePermission.createMany({ data: perms.map((p) => ({ roleId: id, permissionId: p.id })) })
      }
    })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: 'role.update',
      targetType: 'role',
      targetId: id,
      detail: body,
      ip: req.ip,
    })
    return { ok: true }
  })

  app.delete('/roles/:id', { preHandler: requirePermissions('role:manage') }, async (req, reply) => {
    const { id } = idParams.parse(req.params)
    const role = await app.prisma.role.findUnique({ where: { id } })
    if (!role) return reply.code(404).send({ message: '角色不存在' })
    if (role.isSystem) return reply.code(400).send({ message: '内置系统角色不可删除' })
    await app.prisma.role.delete({ where: { id } })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: 'role.delete',
      targetType: 'role',
      targetId: id,
      detail: { code: role.code },
      ip: req.ip,
    })
    return { ok: true }
  })

  // ---------- 分栏管理 ----------
  app.get('/categories', { preHandler: requirePermissions('category:manage') }, async () => {
    const categories = await app.prisma.navCategory.findMany({
      orderBy: [{ kind: 'asc' }, { sort: 'asc' }, { id: 'asc' }],
      include: { _count: { select: { sites: true } } },
    })
    return {
      categories: categories.map((c) => ({
        id: c.id, code: c.code, name: c.name, kind: c.kind, sort: c.sort, enabled: c.enabled, siteCount: c._count.sites,
      })),
    }
  })

  app.post('/categories', { preHandler: requirePermissions('category:manage') }, async (req, reply) => {
    const body = z.object({
      kind: z.enum(['PLATFORM', 'TOOL']),
      name: z.string().trim().min(1, '请填写分栏名称').max(40),
      code: z.string().regex(/^[a-z0-9][a-z0-9-]{1,40}$/).optional(),
      sort: z.number().int().min(0).default(100),
      enabled: z.boolean().default(true),
    }).parse(req.body)
    const code = body.code ?? `custom-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`
    const exists = await app.prisma.navCategory.findUnique({ where: { code } })
    if (exists) return reply.code(409).send({ message: '分栏编码已存在' })
    let created
    try {
      created = await app.prisma.navCategory.create({
        data: { code, name: body.name, kind: body.kind, sort: body.sort, enabled: body.enabled },
      })
    } catch (err) {
      if (isP2002(err)) return reply.code(409).send({ message: '分栏编码已存在' })
      throw err
    }
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'category.create', targetType: 'category', targetId: created.id, detail: { name: body.name }, ip: req.ip,
    })
    return reply.code(201).send({ category: created })
  })

  app.patch('/categories/:id', { preHandler: requirePermissions('category:manage') }, async (req, reply) => {
    const { id } = idParams.parse(req.params)
    const body = z.object({
      name: z.string().trim().min(1).max(40).optional(),
      sort: z.number().int().min(0).optional(),
      enabled: z.boolean().optional(),
    }).parse(req.body)
    const existing = await app.prisma.navCategory.findUnique({ where: { id } })
    if (!existing) return reply.code(404).send({ message: '分栏不存在' })
    const updated = await app.prisma.navCategory.update({ where: { id }, data: body })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'category.update', targetType: 'category', targetId: id, detail: body, ip: req.ip,
    })
    return { category: updated }
  })

  app.delete('/categories/:id', { preHandler: requirePermissions('category:manage') }, async (req, reply) => {
    const { id } = idParams.parse(req.params)
    const count = await app.prisma.navSite.count({ where: { categoryId: id } })
    if (count > 0) return reply.code(400).send({ message: `分栏下还有 ${count} 个网址，请先移走或删除后再删分栏` })
    let deleted
    try {
      deleted = await app.prisma.navCategory.delete({ where: { id } })
    } catch (err) {
      const code = (err as { code?: string }).code
      if (code === 'P2025') return reply.code(404).send({ message: '分栏不存在' })
      if (code === 'P2003') {
        const currentCount = await app.prisma.navSite.count({ where: { categoryId: id } })
        return reply.code(400).send({ message: currentCount > 0 ? `分栏下还有 ${currentCount} 个网址，请先移走或删除后再删分栏` : '分栏下还有网址，请先移走或删除后再删分栏' })
      }
      throw err
    }
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'category.delete', targetType: 'category', targetId: id, detail: { name: deleted.name, code: deleted.code }, ip: req.ip,
    })
    return { ok: true }
  })

  // ---------- 网址内容管理（管理员手工添加，直接上架） ----------
  const siteWriteSchema = z.object({
    categoryId: z.string().min(1),
    name: z.string().trim().min(1, '请填写名称').max(80),
    url: httpUrlSchema,
    desc: z.string().trim().max(500).default(''),
    logo: logoSchema,
    guide: z.string().trim().max(2000).default(''),
    sort: z.number().int().min(0).default(0),
  })

  app.get('/sites', { preHandler: requirePermissions('site:manage') }, async (req) => {
    const { keyword, page, pageSize } = pagingQuery.parse(req.query)
    const q = req.query as { categoryId?: string; status?: string }
    const where = {
      ...(keyword ? { name: { contains: keyword } } : {}),
      ...(q.categoryId ? { categoryId: q.categoryId } : {}),
      ...(q.status === 'APPROVED' || q.status === 'PENDING' || q.status === 'REJECTED' ? { status: q.status as 'APPROVED' | 'PENDING' | 'REJECTED' } : {}),
    }
    const [total, sites] = await Promise.all([
      app.prisma.navSite.count({ where }),
      app.prisma.navSite.findMany({
        where,
        orderBy: [{ category: { sort: 'asc' } }, { sort: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { category: { select: { id: true, name: true } } },
      }),
    ])
    return { total, page, pageSize, sites }
  })

  app.post('/sites', { preHandler: requirePermissions('site:manage') }, async (req, reply) => {
    const body = siteWriteSchema.parse(req.body)
    const cat = await app.prisma.navCategory.findUnique({ where: { id: body.categoryId } })
    if (!cat) return reply.code(400).send({ message: '分栏不存在' })
    const dup = await app.prisma.navSite.findUnique({
      where: { categoryId_name: { categoryId: cat.id, name: body.name } },
    })
    if (dup) return reply.code(409).send({ message: ADMIN_SITE_NAME_CONFLICT_MESSAGE })

    let created
    try {
      created = await app.prisma.navSite.create({
        data: {
          categoryId: cat.id,
          name: body.name,
          url: body.url,
          href: body.url,
          logo: body.logo,
          desc: body.desc,
          guide: body.guide,
          sort: body.sort,
          origin: 'ADMIN',
          status: 'APPROVED',
          reviewedById: req.currentUser!.id,
          reviewedAt: new Date(),
        },
      })
    } catch (err) {
      if (!isP2002(err)) throw err
      const target = uniqueConflictTarget(err)
      if (target.includes('name')) return reply.code(409).send({ message: ADMIN_SITE_NAME_CONFLICT_MESSAGE })
      if (target.includes('url')) return reply.code(409).send({ message: ADMIN_SITE_URL_CONFLICT_MESSAGE })
      const nameTaken = await app.prisma.navSite.findUnique({
        where: { categoryId_name: { categoryId: cat.id, name: body.name } },
        select: { id: true },
      })
      return reply.code(409).send({ message: nameTaken ? ADMIN_SITE_NAME_CONFLICT_MESSAGE : ADMIN_SITE_URL_CONFLICT_MESSAGE })
    }
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'site.create', targetType: 'site', targetId: created.id, detail: { name: body.name, url: body.url }, ip: req.ip,
    })
    return reply.code(201).send({ site: created })
  })

  app.patch('/sites/:id', { preHandler: requirePermissions('site:manage') }, async (req, reply) => {
    const { id } = idParams.parse(req.params)
    const body = siteWriteSchema.partial().parse(req.body)
    const existing = await app.prisma.navSite.findUnique({ where: { id } })
    if (!existing) return reply.code(404).send({ message: '网址不存在' })
    if (body.categoryId) {
      const targetCat = await app.prisma.navCategory.findUnique({ where: { id: body.categoryId } })
      if (!targetCat) return reply.code(400).send({ message: '分栏不存在' })
    }
    if (body.categoryId || body.name) {
      const dup = await app.prisma.navSite.findUnique({
        where: { categoryId_name: { categoryId: body.categoryId ?? existing.categoryId, name: body.name ?? existing.name } },
      })
      if (dup && dup.id !== id) return reply.code(409).send({ message: ADMIN_SITE_NAME_CONFLICT_MESSAGE })
    }
    let updated
    try {
      updated = await app.prisma.navSite.update({
        where: { id },
        data: { ...body, ...(body.url ? { href: existing.origin === 'SEED' ? existing.href : body.url } : {}) },
      })
    } catch (err) {
      if (!isP2002(err)) throw err
      const target = uniqueConflictTarget(err)
      if (target.includes('name')) return reply.code(409).send({ message: ADMIN_SITE_NAME_CONFLICT_MESSAGE })
      if (target.includes('url')) return reply.code(409).send({ message: ADMIN_SITE_URL_CONFLICT_MESSAGE })
      const targetCategoryId = body.categoryId ?? existing.categoryId
      const targetName = body.name ?? existing.name
      const nameTaken = await app.prisma.navSite.findUnique({
        where: { categoryId_name: { categoryId: targetCategoryId, name: targetName } },
        select: { id: true },
      })
      return reply.code(409).send({ message: nameTaken && nameTaken.id !== id ? ADMIN_SITE_NAME_CONFLICT_MESSAGE : ADMIN_SITE_URL_CONFLICT_MESSAGE })
    }
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'site.update', targetType: 'site', targetId: id, detail: body, ip: req.ip,
    })
    return { site: updated }
  })

  app.delete('/sites/:id', { preHandler: requirePermissions('site:manage') }, async (req, reply) => {
    const { id } = idParams.parse(req.params)
    let deleted
    try {
      deleted = await app.prisma.navSite.delete({ where: { id } })
    } catch (err) {
      if ((err as { code?: string }).code === 'P2025') return reply.code(404).send({ message: '网址不存在' })
      throw err
    }
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'site.delete', targetType: 'site', targetId: id, detail: { name: deleted.name, url: deleted.url }, ip: req.ip,
    })
    return { ok: true }
  })

  // ---------- 投稿审核队列 ----------
  app.get('/submissions', { preHandler: requirePermissions('submission:review') }, async (req) => {
    const q = req.query as { status?: string }
    const status = q.status === 'APPROVED' || q.status === 'REJECTED' || q.status === 'ALL' ? q.status : 'PENDING'
    const submissions = await app.prisma.navSite.findMany({
      where: { origin: 'USER', ...(status === 'ALL' ? {} : { status }) },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 200,
      include: {
        category: { select: { id: true, name: true } },
        submitter: { select: { id: true, phone: true, nickname: true } },
      },
    })
    return { submissions }
  })

  app.post('/submissions/:id/review', { preHandler: requirePermissions('submission:review') }, async (req, reply) => {
    const { id } = idParams.parse(req.params)
    const body = z.object({
      decision: z.enum(['APPROVED', 'REJECTED']),
      reviewNote: z.string().trim().max(300).default(''),
    }).parse(req.body)
    if (body.decision === 'REJECTED' && !body.reviewNote) {
      return reply.code(400).send({ message: '驳回投稿须填写审核意见' })
    }
    const claimed = await app.prisma.navSite.updateMany({
      where: { id, origin: 'USER', status: 'PENDING' },
      data: {
        status: body.decision,
        reviewNote: body.reviewNote || (body.decision === 'APPROVED' ? '审核通过' : ''),
        reviewedById: req.currentUser!.id,
        reviewedAt: new Date(),
      },
    })
    if (claimed.count !== 1) {
      const existing = await app.prisma.navSite.findUnique({ where: { id }, select: { id: true, origin: true } })
      if (!existing || existing.origin !== 'USER') return reply.code(404).send({ message: '投稿不存在' })
      return reply.code(409).send({ message: '该投稿已审核，请勿重复操作' })
    }
    const updated = await app.prisma.navSite.findUniqueOrThrow({ where: { id } })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: body.decision === 'APPROVED' ? 'submission.approve' : 'submission.reject',
      targetType: 'site',
      targetId: id,
      detail: { name: updated.name, status: updated.status, reviewNote: updated.reviewNote ?? '' },
      ip: req.ip,
    })
    return { submission: updated }
  })

  // ---------- 操作审计日志（只读） ----------
  app.get('/audit-logs', { preHandler: requirePermissions('audit:view') }, async (req) => {
    const q = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(20),
      action: z.string().trim().max(64).default(''),
      keyword: z.string().trim().max(80).default(''),
    }).parse(req.query)
    const where = {
      ...(q.action ? { action: q.action } : {}),
      ...(q.keyword
        ? {
            OR: [
              { action: { contains: q.keyword } },
              { targetId: { contains: q.keyword } },
              { ip: { contains: q.keyword } },
              { actor: { is: { OR: [{ phone: { contains: q.keyword } }, { nickname: { contains: q.keyword } }] } } },
            ],
          }
        : {}),
    }
    const [total, logs] = await Promise.all([
      app.prisma.auditLog.count({ where }),
      app.prisma.auditLog.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        select: {
          id: true, action: true, targetType: true, targetId: true, detail: true, ip: true, createdAt: true,
          actor: { select: { id: true, phone: true, nickname: true } },
        },
      }),
    ])
    return { total, page: q.page, pageSize: q.pageSize, logs }
  })
}
