import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

function emit(obj) {
  console.log(`E2E_GUARD_JSON:${JSON.stringify(obj)}`)
}

function decodePayload() {
  const raw = process.env.E2E_GUARD_PAYLOAD_B64
  if (!raw) throw new Error('缺少环境变量 E2E_GUARD_PAYLOAD_B64')
  return JSON.parse(Buffer.from(raw, 'base64').toString('utf8'))
}

async function tableCounts(tx) {
  // PGlite socket 单连接不支持并发命名 prepared statement（42P05），统一串行查询
  const users = await tx.user.count()
  const roles = await tx.role.count()
  const permissions = await tx.permission.count()
  const rolePermissions = await tx.rolePermission.count()
  const userRoles = await tx.userRole.count()
  const plans = await tx.plan.count()
  const orders = await tx.order.count()
  const articles = await tx.article.count()
  const courses = await tx.course.count()
  const lessons = await tx.lesson.count()
  const entitlements = await tx.entitlement.count()
  const entitlementGrants = await tx.entitlementGrant.count()
  const navSites = await tx.navSite.count()
  const auditLogs = await tx.auditLog.count()
  return {
    users, roles, permissions, rolePermissions, userRoles,
    plans, orders, articles, courses, lessons,
    entitlements, entitlementGrants, navSites, auditLogs,
  }
}

function validateCleanConfig(cfg = {}) {
  const checks = [
    ['phonePfx', /^\d{8,10}$/.test(cfg.phonePfx || '') && cfg.phonePfx.startsWith('1'), 'phonePfx 须为 1 开头的 8–10 位数字前缀'],
    ['codePfx', /^[a-z][a-z0-9_]{1,20}$/.test(cfg.codePfx || ''), 'codePfx 须匹配 /^[a-z][a-z0-9_]{1,20}$/'],
    ['rolePfx', /^[A-Z][A-Z0-9_]{1,20}$/.test(cfg.rolePfx || ''), 'rolePfx 须匹配 /^[A-Z][A-Z0-9_]{1,20}$/'],
    ['tag', typeof cfg.tag === 'string' && cfg.tag.length >= 2 && cfg.tag.length <= 60, 'tag 长度须为 2–60'],
    ['courseTitlePfx', typeof cfg.courseTitlePfx === 'string' && cfg.courseTitlePfx.length >= 2 && cfg.courseTitlePfx.length <= 60, 'courseTitlePfx 长度须为 2–60'],
  ]
  const bad = checks.filter((c) => !c[1]).map((c) => c[2])
  if (bad.length) throw new Error(`清理安全门禁拒绝执行：${bad.join('；')}`)
}

async function cleanData(payload) {
  const cfg = payload.config || {}
  validateCleanConfig(cfg)
  const snapshot = payload.snapshot && Array.isArray(payload.snapshot.auditIds) ? payload.snapshot : null

  return prisma.$transaction(async (tx) => {
    const testUsers = await tx.user.findMany({ where: { phone: { startsWith: cfg.phonePfx } }, select: { id: true } })
    const testPlans = await tx.plan.findMany({ where: { code: { startsWith: cfg.codePfx } }, select: { id: true } })
    const testCourses = await tx.course.findMany({ where: { title: { startsWith: cfg.courseTitlePfx } }, select: { id: true } })
    const testRoles = await tx.role.findMany({ where: { code: { startsWith: cfg.rolePfx }, isSystem: false }, select: { id: true } })
    const testArticles = await tx.article.findMany({ where: { tags: { has: cfg.tag } }, select: { id: true } })
    const userIds = testUsers.map((r) => r.id)
    const planIds = testPlans.map((r) => r.id)
    const courseIds = testCourses.map((r) => r.id)
    const roleIds = testRoles.map((r) => r.id)
    const articleIds = testArticles.map((r) => r.id)

    const testOrders = await tx.order.findMany({
      where: {
        OR: [
          ...(userIds.length ? [{ userId: { in: userIds } }] : []),
          ...(planIds.length ? [{ planId: { in: planIds } }] : []),
        ],
      },
      select: { id: true },
    })
    const orderIds = testOrders.map((r) => r.id)
    const testSubmissions = userIds.length
      ? await tx.navSite.findMany({ where: { submitterId: { in: userIds }, origin: 'USER' }, select: { id: true } })
      : []
    const submissionIds = testSubmissions.map((r) => r.id)
    const targetIds = [...userIds, ...planIds, ...orderIds, ...roleIds, ...articleIds, ...courseIds, ...submissionIds]

    const auditOr = []
    if (userIds.length) auditOr.push({ actorId: { in: userIds } })
    if (targetIds.length) auditOr.push({ targetId: { in: targetIds } })
    let deletedAudits = 0
    if (auditOr.length) {
      const deleted = await tx.auditLog.deleteMany({
        where: {
          AND: [
            ...(snapshot ? [{ id: { notIn: snapshot.auditIds } }] : []),
            { OR: auditOr },
          ],
        },
      })
      deletedAudits = deleted.count
    }

    const userOr = []
    if (userIds.length) userOr.push({ userId: { in: userIds } })
    if (planIds.length) userOr.push({ planId: { in: planIds } })
    if (orderIds.length) userOr.push({ orderId: { in: orderIds } })
    if (courseIds.length) userOr.push({ featureCode: { in: courseIds.map((id) => `course:${id}`) } })
    const grantOr = userOr.filter((c) => 'userId' in c || 'orderId' in c)
    if (grantOr.length) await tx.entitlementGrant.deleteMany({ where: { OR: grantOr } })
    if (userOr.length) await tx.entitlement.deleteMany({ where: { OR: userOr } })

    if (orderIds.length) await tx.order.deleteMany({ where: { id: { in: orderIds } } })
    if (planIds.length) await tx.plan.deleteMany({ where: { id: { in: planIds } } })
    if (courseIds.length) await tx.course.deleteMany({ where: { id: { in: courseIds } } })
    if (articleIds.length) await tx.article.deleteMany({ where: { id: { in: articleIds } } })
    if (submissionIds.length) await tx.navSite.deleteMany({ where: { id: { in: submissionIds } } })
    if (userIds.length) await tx.user.deleteMany({ where: { id: { in: userIds } } })
    if (roleIds.length) await tx.role.deleteMany({ where: { id: { in: roleIds }, isSystem: false } })

    const counts = await tableCounts(tx)
    const preservedSnapshotAudits = snapshot
      ? await tx.auditLog.count({ where: { id: { in: snapshot.auditIds } } })
      : null
    const leftoverNewAudits = snapshot
      ? await tx.auditLog.findMany({
          where: { id: { notIn: snapshot.auditIds } },
          select: { id: true, action: true, targetType: true, targetId: true, actorId: true },
          take: 20,
        })
      : []

    return {
      deletedAudits,
      removed: {
        users: userIds.length,
        plans: planIds.length,
        orders: orderIds.length,
        courses: courseIds.length,
        roles: roleIds.length,
        articles: articleIds.length,
        submissions: submissionIds.length,
      },
      counts,
      preservedSnapshotAudits,
      leftoverNewAudits,
    }
  }, { timeout: 60000, maxWait: 15000 })
}

try {
  const payload = decodePayload()
  if (payload.mode === 'snapshot') {
    const auditRows = await prisma.auditLog.findMany({ select: { id: true } })
    const counts = await tableCounts(prisma)
    emit({ ok: true, mode: 'snapshot', snapshot: { auditIds: auditRows.map((r) => r.id), counts, takenAt: new Date().toISOString() } })
  } else if (payload.mode === 'clean') {
    const result = await cleanData(payload)
    emit({ ok: true, mode: 'clean', ...result })
  } else if (payload.mode === 'tie-articles') {
    const ids = Array.isArray(payload.articleIds) ? payload.articleIds : []
    if (!ids.length || !payload.publishedAt) throw new Error('tie-articles 需要 articleIds 与 publishedAt')
    const updated = await prisma.article.updateMany({
      where: { id: { in: ids } },
      data: { publishedAt: new Date(payload.publishedAt), sort: Number.isInteger(payload.sort) ? payload.sort : 77 },
    })
    emit({ ok: true, mode: 'tie-articles', updated: updated.count })
  } else {
    throw new Error(`未知 mode: ${String(payload.mode)}`)
  }
} catch (err) {
  console.error(`E2E_GUARD_ERROR: ${err instanceof Error ? err.message : String(err)}`)
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
