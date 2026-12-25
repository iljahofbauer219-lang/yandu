import type { PrismaClient } from '@prisma/client'
import { hashPassword } from '../auth/password.js'
import { PERMISSIONS, SYSTEM_ROLES } from '../rbac/permissions.js'

export interface SeedCategory {
  code: string
  name: string
  kind: 'PLATFORM' | 'TOOL'
  sort: number
}

export interface SeedSite {
  categoryCode: string
  name: string
  url: string
  href: string
  logo: string
  desc: string
  guide: string
  slug: string | null
  sort: number
}

export interface SeedData {
  categories: SeedCategory[]
  sites: SeedSite[]
}

export interface SeedOptions {
  adminPhone?: string
  adminPassword?: string
}

export async function runSeed(prisma: PrismaClient, data: SeedData, opts: SeedOptions = {}) {
  const permByCode = new Map<string, string>()
  for (const p of PERMISSIONS) {
    const row = await prisma.permission.upsert({
      where: { code: p.code },
      update: { name: p.name, groupName: p.groupName },
      create: { code: p.code, name: p.name, groupName: p.groupName },
    })
    permByCode.set(p.code, row.id)
  }

  const roleByCode = new Map<string, string>()
  for (const r of SYSTEM_ROLES) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      update: { name: r.name, description: r.description, isSystem: true },
      create: { code: r.code, name: r.name, description: r.description, isSystem: true },
    })
    roleByCode.set(r.code, role.id)
    const permIds = r.permissions.map((c) => permByCode.get(c)!)
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } })
    if (permIds.length > 0) {
      await prisma.rolePermission.createMany({
        data: permIds.map((permissionId) => ({ roleId: role.id, permissionId })),
      })
    }
  }

  const categoryIdByCode = new Map<string, string>()
  for (const c of data.categories) {
    const row = await prisma.navCategory.upsert({
      where: { code: c.code },
      update: { name: c.name, kind: c.kind, sort: c.sort },
      create: { code: c.code, name: c.name, kind: c.kind, sort: c.sort },
    })
    categoryIdByCode.set(c.code, row.id)
  }

  for (const s of data.sites) {
    const categoryId = categoryIdByCode.get(s.categoryCode)!
    await prisma.navSite.upsert({
      where: { categoryId_name: { categoryId, name: s.name } },
      update: {
        url: s.url,
        href: s.href,
        logo: s.logo,
        desc: s.desc,
        guide: s.guide,
        slug: s.slug,
        sort: s.sort,
      },
      create: {
        categoryId,
        name: s.name,
        url: s.url,
        href: s.href,
        logo: s.logo,
        desc: s.desc,
        guide: s.guide,
        slug: s.slug,
        sort: s.sort,
        origin: 'SEED',
        status: 'APPROVED',
      },
    })
  }

  let adminCreated = false
  if (opts.adminPhone && opts.adminPassword) {
    const userRoleId = roleByCode.get('USER')!
    const adminRoleId = roleByCode.get('SUPER_ADMIN')!
    const passwordHash = hashPassword(opts.adminPassword)
    const admin = await prisma.user.upsert({
      where: { phone: opts.adminPhone },
      update: {},
      create: {
        phone: opts.adminPhone,
        passwordHash,
        nickname: '超级管理员',
        roles: { create: [{ roleId: userRoleId }, { roleId: adminRoleId }] },
      },
    })
    if (admin) adminCreated = true
  }

  return {
    permissions: await prisma.permission.count(),
    roles: await prisma.role.count(),
    categories: await prisma.navCategory.count(),
    sites: await prisma.navSite.count(),
    adminReady: opts.adminPhone ? adminCreated : false,
  }
}
