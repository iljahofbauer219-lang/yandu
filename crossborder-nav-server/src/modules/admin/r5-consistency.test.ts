import { createHash, randomBytes } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import type { PrismaClient } from '@prisma/client'
import { buildApp } from '../../app.js'
import { DevEchoSmsSender } from '../../sms/sender.js'
import { startTestDb } from '../../test/pgHarness.js'

const JWT_SECRET = 'test-secret-0123456789abcdef'
const USER_PASSWORD = 'UserPass123!'

let db: Awaited<ReturnType<typeof startTestDb>>
let prisma: PrismaClient
let app: FastifyInstance
let adminToken = ''
let superRoleId = ''
let seedAdminId = ''

const adminAuth = () => ({ authorization: `Bearer ${adminToken}` })
const authAs = (token: string) => ({ authorization: `Bearer ${token}` })
const codeHash = (code: string) => createHash('sha256').update(`${JWT_SECRET}:${code}`).digest('hex')
const randomCode = () => String(Math.floor(100000 + Math.random() * 900000))
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function appConfig(databaseUrl: string) {
  return {
    DATABASE_URL: databaseUrl,
    HOST: '127.0.0.1',
    PORT: 8790,
    JWT_SECRET,
    JWT_EXPIRES_IN: '7d',
    NODE_ENV: 'test' as const,
    ALIYUN_SMS_ACCESS_KEY_ID: '',
    ALIYUN_SMS_ACCESS_KEY_SECRET: '',
    ALIYUN_SMS_SIGN_NAME: '',
    ALIYUN_SMS_TEMPLATE_CODE: '',
  }
}

async function createManagedUser(phone: string, roleIds: string[] = [], nickname = 'R5测试用户') {
  const res = await app.inject({
    method: 'POST',
    url: '/api/v1/admin/users',
    headers: adminAuth(),
    payload: { phone, password: USER_PASSWORD, nickname, roleIds },
  })
  expect(res.statusCode, res.body).toBe(201)
  return res.json().user.id as string
}

async function loginToken(phone: string, password = USER_PASSWORD) {
  const res = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password } })
  expect(res.statusCode, res.body).toBe(200)
  return res.json().token as string
}

async function insertSmsCode(phone: string, scene: 'REGISTER' | 'RESET_PASSWORD', code: string) {
  const row = await prisma.smsCode.create({
    data: { phone, scene, codeHash: codeHash(code), expiresAt: new Date(Date.now() + 5 * 60 * 1000) },
  })
  return row.id
}

async function activeSuperCount() {
  return prisma.user.count({ where: { status: 'ACTIVE', roles: { some: { role: { code: 'SUPER_ADMIN' } } } } })
}

beforeAll(async () => {
  db = await startTestDb()
  prisma = db.prisma
  app = await buildApp({
    config: appConfig(db.databaseUrl),
    prisma,
    smsSender: new DevEchoSmsSender(),
  })
  await app.ready()
  adminToken = await loginToken('13800000001', 'Admin12345!')
  const superRole = await prisma.role.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } })
  superRoleId = superRole.id
  seedAdminId = (await prisma.user.findUniqueOrThrow({ where: { phone: '13800000001' } })).id
})

afterAll(async () => {
  await app.close()
  await db.close()
})

describe('Round 5 account/role consistency, atomic super-admin guard, truthful delete and SMS consumption atomicity', () => {
  it('1. PUT /admin/roles/:id rename or permission change does not revoke member tokens; permissions apply live and premium unlock survives', async () => {
    const roleRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/roles',
      headers: adminAuth(),
      payload: { code: 'R5MEMBER', name: 'R5会员角色', permissionCodes: ['content:manage'] },
    })
    expect(roleRes.statusCode, roleRes.body).toBe(201)
    const roleId = roleRes.json().role.id as string

    const phone = '13911110001'
    const userId = await createManagedUser(phone, [roleId])
    const token = await loginToken(phone)
    const beforeTv = (await prisma.user.findUniqueOrThrow({ where: { id: userId } })).tokenVersion

    await prisma.entitlement.create({
      data: { userId, featureCode: 'learn:premium', status: 'ACTIVE', endsAt: new Date(Date.now() + 7 * 86400 * 1000) },
    })
    const article = await prisma.article.create({
      data: {
        category: 'LEARN',
        title: 'R5会员精品解锁测试文',
        contentHtml: '<p>R5精品全文内容</p>',
        isPremium: true,
        status: 'PUBLISHED',
        publishedAt: new Date(),
      },
    })
    const detailBefore = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${article.id}`, headers: authAs(token) })
    expect(detailBefore.statusCode).toBe(200)
    expect(detailBefore.json().article.unlocked).toBe(true)

    const rename = await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/roles/${roleId}`,
      headers: adminAuth(),
      payload: { name: 'R5会员角色改名' },
    })
    expect(rename.statusCode).toBe(200)

    const tvAfterRename = (await prisma.user.findUniqueOrThrow({ where: { id: userId } })).tokenVersion
    const meAfterRename = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: authAs(token) })
    const detailAfterRename = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${article.id}`, headers: authAs(token) })
    expect(tvAfterRename, '仅修改角色名称不应递增成员 tokenVersion').toBe(beforeTv)
    expect(meAfterRename.statusCode, '仅修改角色名称后原 token 仍应 200').toBe(200)
    expect(detailAfterRename.json().article.unlocked, '角色改名后已购精品权益不应掉解锁').toBe(true)
    expect(detailAfterRename.json().article.contentHtml).toContain('R5精品全文内容')

    const revokePerm = await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/roles/${roleId}`,
      headers: adminAuth(),
      payload: { permissionCodes: [] },
    })
    expect(revokePerm.statusCode).toBe(200)
    const blockedAfterRevoke = await app.inject({ method: 'GET', url: '/api/v1/admin/content/articles', headers: authAs(token) })
    const meAfterRevoke = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: authAs(token) })
    expect(blockedAfterRevoke.statusCode, '收回权限后旧 token 应立即 403（而非被踢成 401）').toBe(403)
    expect(meAfterRevoke.statusCode, '收回角色权限后旧 token 登录态仍应有效').toBe(200)

    const restorePerm = await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/roles/${roleId}`,
      headers: adminAuth(),
      payload: { permissionCodes: ['content:manage'] },
    })
    expect(restorePerm.statusCode).toBe(200)
    const allowedAfterRestore = await app.inject({ method: 'GET', url: '/api/v1/admin/content/articles', headers: authAs(token) })
    expect(allowedAfterRestore.statusCode, '恢复权限后同一 token 应立即恢复 200').toBe(200)
  })

  it('2. regression lock: personal PUT /admin/users/:id/roles still increments tokenVersion and invalidates old token', async () => {
    const phone = '13911110002'
    const userId = await createManagedUser(phone, [])
    const oldToken = await loginToken(phone)
    const beforeTv = (await prisma.user.findUniqueOrThrow({ where: { id: userId } })).tokenVersion

    const put = await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/users/${userId}/roles`,
      headers: adminAuth(),
      payload: { roleIds: [] },
    })
    expect(put.statusCode).toBe(200)
    const afterTv = (await prisma.user.findUniqueOrThrow({ where: { id: userId } })).tokenVersion
    expect(afterTv).toBe(beforeTv + 1)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: authAs(oldToken) })).statusCode).toBe(401)
  })

  it('3. removing SUPER_ADMIN role from an already DISABLED super admin is not blocked by last-ACTIVE-super guard; self-remove stays 400', async () => {
    const phone = '13911110003'
    const userId = await createManagedUser(phone, [superRoleId], 'R5已停用超管')
    await prisma.user.update({ where: { id: userId }, data: { status: 'DISABLED' } })
    expect(await activeSuperCount()).toBe(1)

    const put = await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/users/${userId}/roles`,
      headers: adminAuth(),
      payload: { roleIds: [] },
    })
    expect(put.statusCode, `已停用超管不再占用 ACTIVE 超管名额，剥除其超管角色应 200：${put.body}`).toBe(200)
    expect(await prisma.userRole.count({ where: { userId } })).toBe(0)
    const audits = await prisma.auditLog.findMany({ where: { action: 'user.roles.update', targetId: userId } })
    expect(audits.length).toBe(1)
    expect(audits[0]!.detail).toMatchObject({ beforeRoleCodes: ['SUPER_ADMIN'], roleCodes: [] })

    const selfRemove = await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/users/${seedAdminId}/roles`,
      headers: adminAuth(),
      payload: { roleIds: [] },
    })
    expect(selfRemove.statusCode).toBe(400)
    expect(selfRemove.json().message).toBe('不能移除自己的超级管理员角色')
  })

  it('4. concurrent mutual disable of last two ACTIVE supers yields one 200 + one 400 and keeps one ACTIVE super; real PGlite lock SQL works', async () => {
    await runTwoSuperRace('status')
    const missing = await app.inject({
      method: 'PATCH', url: '/api/v1/admin/users/r5-missing-user-id/status', headers: adminAuth(), payload: { status: 'DISABLED' },
    })
    expect(missing.statusCode).toBe(404)
    expect(missing.json().message).toBe('用户不存在')
    const survivor = await prisma.user.findFirst({
      where: { status: 'ACTIVE', id: { not: seedAdminId }, roles: { some: { roleId: superRoleId } } },
    })
    expect(survivor).toBeTruthy()
    const realDisable = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/users/${survivor!.id}/status`, headers: adminAuth(), payload: { status: 'DISABLED' },
    })
    expect(realDisable.statusCode, `真实事务与咨询锁停用应 200：${realDisable.body}`).toBe(200)
    expect(await activeSuperCount()).toBe(1)
  }, 30000)

  it('5. concurrent mutual SUPER_ADMIN role stripping of last two ACTIVE supers yields one 200 + one 400 and keeps one ACTIVE super; real PGlite lock SQL works', async () => {
    await runTwoSuperRace('roles')
    const extraId = await createManagedUser('13911110031', [], 'R5锁SQL冒烟用户')
    const grant = await app.inject({
      method: 'PUT', url: `/api/v1/admin/users/${extraId}/roles`, headers: adminAuth(), payload: { roleIds: [superRoleId] },
    })
    expect(grant.statusCode, `真实事务与咨询锁授超管应 200：${grant.body}`).toBe(200)
    const stripExtra = await app.inject({
      method: 'PUT', url: `/api/v1/admin/users/${extraId}/roles`, headers: adminAuth(), payload: { roleIds: [] },
    })
    expect(stripExtra.statusCode, `真实事务与咨询锁剥超管应 200：${stripExtra.body}`).toBe(200)
    const survivor = await prisma.user.findFirst({
      where: { status: 'ACTIVE', id: { not: seedAdminId }, roles: { some: { roleId: superRoleId } } },
    })
    expect(survivor).toBeTruthy()
    const stripSurvivor = await app.inject({
      method: 'PUT', url: `/api/v1/admin/users/${survivor!.id}/roles`, headers: adminAuth(), payload: { roleIds: [] },
    })
    expect(stripSurvivor.statusCode, `真实事务与咨询锁剥存活超管应 200：${stripSurvivor.body}`).toBe(200)
    expect(await activeSuperCount()).toBe(1)
  }, 30000)

  async function runTwoSuperRace(mode: 'status' | 'roles') {
    const phoneA = mode === 'status' ? '13911110011' : '13911110021'
    const phoneB = mode === 'status' ? '13911110012' : '13911110022'
    const idA = await createManagedUser(phoneA, [superRoleId], 'R5并发超管A')
    const idB = await createManagedUser(phoneB, [superRoleId], 'R5并发超管B')
    const tokenA = await loginToken(phoneA)
    const tokenB = await loginToken(phoneB)



    // PGlite socket 服务端是全局单会话串行队列（事务内其它连接查询排队，咨询锁同会话可重入），
    // 本机也无真实 Postgres 进程。这里跑真实路由 handler，用代理 $transaction 模拟真实 Postgres MVCC 并发：
    // 路由若先取 pg_advisory_xact_lock 则用进程内互斥锁串行临界区；user.count 先读真实 DB 再等待双到屏障，
    // 使无锁事务两方都在任何写入落库前读到 superCount=2（即真实 PG 快照双读竞态）。
    let lockTail: Promise<void> = Promise.resolve()
    const acquireLock = (): Promise<() => void> => {
      let release!: () => void
      const current = new Promise<void>((resolve) => { release = resolve })
      const turn = lockTail.then(() => release)
      lockTail = lockTail.then(() => current)
      return turn
    }
    let barrierCount = 0
    let barrierGen = 0
    const barrierResolvers = new Map<number, Set<() => void>>()
    const countBarrier = () => new Promise<void>((resolve) => {
      const gen = barrierGen
      let set = barrierResolvers.get(gen)
      if (!set) { set = new Set(); barrierResolvers.set(gen, set) }
      set.add(resolve)
      barrierCount += 1
      const releaseAll = () => {
        const s = barrierResolvers.get(gen)
        if (!s) return
        barrierResolvers.delete(gen)
        if (gen === barrierGen) { barrierCount = 0; barrierGen += 1 }
        for (const r of s) r()
      }
      if (barrierCount >= 2) releaseAll()
      else setTimeout(releaseAll, 120)
    })

    const originalTransaction = prisma.$transaction.bind(prisma)
    let raceApp: FastifyInstance | null = null
    let rA: Awaited<ReturnType<typeof app.inject>> | undefined
    let rB: Awaited<ReturnType<typeof app.inject>> | undefined
    let activeAfterRace = -1
    try {
      await prisma.userRole.deleteMany({ where: { userId: seedAdminId, roleId: superRoleId } })
      expect(await activeSuperCount()).toBe(2)
      const transactionImpl = async (arg: unknown, opts?: unknown): Promise<unknown> => {
        if (typeof arg !== 'function') return (originalTransaction as (...a: unknown[]) => unknown)(arg, opts)
        await sleep(30)
        let releaseMutex: (() => void) | null = null
        const fakeTx = {
          $queryRaw: async (query: unknown, ...values: unknown[]) => {
            const sql = Array.isArray(query)
              ? query.join(' ')
              : query && typeof query === 'object' && Array.isArray((query as { strings?: unknown }).strings)
                ? (query as { strings: unknown[] }).strings.join(' ')
                : String(query)
            if (sql.includes('pg_advisory_xact_lock')) {
              if (!releaseMutex) releaseMutex = await acquireLock()
              return [{ locked: '' }]
            }
            return (prisma.$queryRaw as (...a: unknown[]) => unknown)(query, ...values)
          },
          user: {
            findUnique: (args: unknown) => prisma.user.findUnique(args as never),
            count: async (args?: unknown) => {
              const n = await prisma.user.count(args as never)
              await countBarrier()
              return n
            },
            update: (args: unknown) => prisma.user.update(args as never),
          },
          userRole: {
            deleteMany: (args: unknown) => prisma.userRole.deleteMany(args as never),
            createMany: (args: unknown) => prisma.userRole.createMany(args as never),
          },
        }
        try {
          return await (arg as (tx: unknown) => Promise<unknown>)(fakeTx)
        } finally {
          if (releaseMutex) (releaseMutex as () => void)()
        }
      }
      const prismaProxy = new Proxy(prisma, {
        get(target, prop, receiver) {
          if (prop === '$transaction') return transactionImpl
          const v = Reflect.get(target, prop, receiver)
          return typeof v === 'function' ? v.bind(target) : v
        },
      })
      raceApp = await buildApp({
        config: appConfig(db.databaseUrl),
        prisma: prismaProxy,
        smsSender: new DevEchoSmsSender(),
      })
      await raceApp.ready()

      const reqA = mode === 'status'
        ? { method: 'PATCH' as const, url: `/api/v1/admin/users/${idB}/status`, headers: authAs(tokenA), payload: { status: 'DISABLED' } }
        : { method: 'PUT' as const, url: `/api/v1/admin/users/${idB}/roles`, headers: authAs(tokenA), payload: { roleIds: [] } }
      const reqB = mode === 'status'
        ? { method: 'PATCH' as const, url: `/api/v1/admin/users/${idA}/status`, headers: authAs(tokenB), payload: { status: 'DISABLED' } }
        : { method: 'PUT' as const, url: `/api/v1/admin/users/${idA}/roles`, headers: authAs(tokenB), payload: { roleIds: [] } }
      ;[rA, rB] = await Promise.all([raceApp.inject(reqA), raceApp.inject(reqB)])
      activeAfterRace = await activeSuperCount()
    } finally {
      if (raceApp) await raceApp.close()
      await prisma.userRole.createMany({ data: [{ userId: seedAdminId, roleId: superRoleId }], skipDuplicates: true })
    }

    const statuses = [rA!.statusCode, rB!.statusCode].sort((a, b) => a - b)
    const failBody = rA!.statusCode !== 200 ? rA!.body : rB!.statusCode !== 200 ? rB!.body : ''
    expect(statuses, `两名互操作超管并发${mode === 'status' ? '互停' : '互剥超管'}必须恰 1 个 200 + 1 个 400：${failBody}`).toEqual([200, 400])
    const errRes = rA!.statusCode === 400 ? rA! : rB!
    expect(errRes.json().message).toBe('系统至少保留一名超级管理员')
    expect(activeAfterRace, '并发操作后必须保留恰好 1 名 ACTIVE 超管').toBe(1)
  }

  it('6. DELETE of non-existent category/site/article/course returns 404 and writes zero audit rows', async () => {
    const tag = randomBytes(5).toString('hex')
    const ids = {
      category: `missing-r5-cat-${tag}`,
      site: `missing-r5-site-${tag}`,
      article: `missing-r5-art-${tag}`,
      course: `missing-r5-course-${tag}`,
    }
    const urls = [
      `/api/v1/admin/categories/${ids.category}`,
      `/api/v1/admin/sites/${ids.site}`,
      `/api/v1/admin/content/articles/${ids.article}`,
      `/api/v1/admin/content/courses/${ids.course}`,
    ]
    const rs = await Promise.all(urls.map((url) => app.inject({ method: 'DELETE', url, headers: adminAuth() })))
    const auditCount = await prisma.auditLog.count({
      where: { action: { in: ['category.delete', 'site.delete', 'article.delete', 'course.delete'] }, targetId: { in: Object.values(ids) } },
    })
    expect(rs.map((r) => r.statusCode), rs.map((r) => r.body).join(' | ')).toEqual([404, 404, 404, 404])
    expect(auditCount, '不存在的资源删除失败不得写入删除审计').toBe(0)
  })

  it('7. real delete writes locating audit detail once; concurrent repeat deletes yield one 200 and rest 404', async () => {
    const catName = `R5删除分栏-${randomBytes(2).toString('hex')}`
    const catCode = `r5-del-${randomBytes(3).toString('hex')}`
    const catRes = await app.inject({
      method: 'POST', url: '/api/v1/admin/categories', headers: adminAuth(),
      payload: { kind: 'TOOL', name: catName, code: catCode },
    })
    expect(catRes.statusCode, catRes.body).toBe(201)
    const catId = catRes.json().category.id as string

    const siteName = `R5删除网址-${randomBytes(2).toString('hex')}`
    const siteUrl = `https://r5-del-${randomBytes(3).toString('hex')}.example.com`
    const siteRes = await app.inject({
      method: 'POST', url: '/api/v1/admin/sites', headers: adminAuth(),
      payload: { categoryId: catId, name: siteName, url: siteUrl },
    })
    expect(siteRes.statusCode, siteRes.body).toBe(201)
    const siteId = siteRes.json().site.id as string

    const siteRace = await Promise.all(
      [0, 1, 2].map(() => app.inject({ method: 'DELETE', url: `/api/v1/admin/sites/${siteId}`, headers: adminAuth() })),
    )
    const siteAudits = await prisma.auditLog.findMany({ where: { action: 'site.delete', targetId: siteId } })
    expect(siteRace.map((r) => r.statusCode).sort((a, b) => a - b), siteRace.map((r) => r.body).join(' | ')).toEqual([200, 404, 404])
    expect(siteAudits.length).toBe(1)
    expect(siteAudits[0]!.detail).toMatchObject({ name: siteName, url: siteUrl })

    const siteAgain = await app.inject({ method: 'DELETE', url: `/api/v1/admin/sites/${siteId}`, headers: adminAuth() })
    expect(siteAgain.statusCode).toBe(404)
    expect(await prisma.auditLog.count({ where: { action: 'site.delete', targetId: siteId } })).toBe(1)

    const nonEmptyCatRes = await app.inject({
      method: 'POST', url: '/api/v1/admin/categories', headers: adminAuth(),
      payload: { kind: 'TOOL', name: `${catName}-非空`, code: `${catCode}-ne` },
    })
    expect(nonEmptyCatRes.statusCode, nonEmptyCatRes.body).toBe(201)
    const nonEmptyCatId = nonEmptyCatRes.json().category.id as string
    const nonEmptySiteRes = await app.inject({
      method: 'POST', url: '/api/v1/admin/sites', headers: adminAuth(),
      payload: { categoryId: nonEmptyCatId, name: `${siteName}-非空`, url: `https://r5-ne-${randomBytes(3).toString('hex')}.example.com` },
    })
    expect(nonEmptySiteRes.statusCode, nonEmptySiteRes.body).toBe(201)

    const nonEmptyDel = await app.inject({ method: 'DELETE', url: `/api/v1/admin/categories/${nonEmptyCatId}`, headers: adminAuth() })
    expect(nonEmptyDel.statusCode).toBe(400)
    expect(nonEmptyDel.json().message).toContain('分栏下还有')
    expect(await prisma.navCategory.count({ where: { id: nonEmptyCatId } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'category.delete', targetId: nonEmptyCatId } })).toBe(0)

    const catRace = await Promise.all(
      [0, 1, 2].map(() => app.inject({ method: 'DELETE', url: `/api/v1/admin/categories/${catId}`, headers: adminAuth() })),
    )
    const catAudits = await prisma.auditLog.findMany({ where: { action: 'category.delete', targetId: catId } })
    expect(catRace.map((r) => r.statusCode).sort((a, b) => a - b)).toEqual([200, 404, 404])
    expect(catAudits.length).toBe(1)
    expect(catAudits[0]!.detail).toMatchObject({ name: catName, code: catCode })

    const article = await prisma.article.create({ data: { category: 'NEWS', title: 'R5并发删除文章', contentHtml: '<p>正文</p>', status: 'DRAFT' } })
    const course = await prisma.course.create({ data: { title: 'R5并发删除课程', status: 'DRAFT' } })
    const [artRace, courseRace] = await Promise.all([
      Promise.all([0, 1, 2].map(() => app.inject({ method: 'DELETE', url: `/api/v1/admin/content/articles/${article.id}`, headers: adminAuth() }))),
      Promise.all([0, 1, 2].map(() => app.inject({ method: 'DELETE', url: `/api/v1/admin/content/courses/${course.id}`, headers: adminAuth() }))),
    ])
    expect(artRace.map((r) => r.statusCode).sort((a, b) => a - b)).toEqual([200, 404, 404])
    expect(courseRace.map((r) => r.statusCode).sort((a, b) => a - b)).toEqual([200, 404, 404])
    const artAudits = await prisma.auditLog.findMany({ where: { action: 'article.delete', targetId: article.id } })
    const courseAudits = await prisma.auditLog.findMany({ where: { action: 'course.delete', targetId: course.id } })
    expect(artAudits.length).toBe(1)
    expect(artAudits[0]!.detail).toMatchObject({ title: article.title })
    expect(courseAudits.length).toBe(1)
    expect(courseAudits[0]!.detail).toMatchObject({ title: course.title })
  })

  it('8. register code is not consumed when default USER role lookup fails; same code registers successfully after restore', async () => {
    const phone = '13922220001'
    const code = randomCode()
    const smsId = await insertSmsCode(phone, 'REGISTER', code)
    const auditBefore = await prisma.auditLog.count({ where: { action: 'user.register' } })
    const userRoleRow = await prisma.role.findUniqueOrThrow({ where: { code: 'USER' } })

    let firstStatus = 0
    try {
      await prisma.role.update({ where: { id: userRoleRow.id }, data: { code: 'USER_R5_BAK' } })
      const first = await app.inject({
        method: 'POST', url: '/api/v1/auth/register', payload: { phone, code, password: USER_PASSWORD },
      })
      firstStatus = first.statusCode
    } finally {
      await prisma.role.update({ where: { id: userRoleRow.id }, data: { code: 'USER' } })
    }

    const rowAfterFail = await prisma.smsCode.findUniqueOrThrow({ where: { id: smsId } })
    const usersAfterFail = await prisma.user.count({ where: { phone } })
    const auditsAfterFail = await prisma.auditLog.count({ where: { action: 'user.register' } })
    const retry = await app.inject({
      method: 'POST', url: '/api/v1/auth/register', payload: { phone, code, password: USER_PASSWORD },
    })

    expect(firstStatus).toBe(500)
    expect(rowAfterFail.consumedAt, '注册失败回滚后验证码 consumedAt 必须保持 null（不得吞码）').toBeNull()
    expect(usersAfterFail).toBe(0)
    expect(auditsAfterFail).toBe(auditBefore)
    expect(retry.statusCode, `角色恢复后同一验证码重试注册应 200：${retry.body}`).toBe(200)
    expect(retry.json().user.phone).toBe(phone)
    expect((await prisma.smsCode.findUniqueOrThrow({ where: { id: smsId } })).consumedAt).not.toBeNull()
    expect(await prisma.auditLog.count({ where: { action: 'user.register' } })).toBe(auditBefore + 1)
    expect((await loginToken(phone))).toBeTruthy()
  })

  it('9. DISABLED account reset-password returns 403 without consuming code or bumping tokenVersion; works after re-enable', async () => {
    const phone = '13922220002'
    const newPassword = 'NewPassR5!234'
    const userId = await createManagedUser(phone)
    const oldToken = await loginToken(phone)
    const beforeUser = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
    await prisma.user.update({ where: { id: userId }, data: { status: 'DISABLED' } })
    const code = randomCode()
    const smsId = await insertSmsCode(phone, 'RESET_PASSWORD', code)

    const disabledReset = await app.inject({
      method: 'POST', url: '/api/v1/auth/reset-password', payload: { phone, code, password: newPassword },
    })
    const rowAfterDisabled = await prisma.smsCode.findUniqueOrThrow({ where: { id: smsId } })
    const userAfterDisabled = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
    const auditsAfterDisabled = await prisma.auditLog.count({ where: { action: 'user.password.reset', targetId: userId } })

    await prisma.user.update({ where: { id: userId }, data: { status: 'ACTIVE' } })
    const activeReset = await app.inject({
      method: 'POST', url: '/api/v1/auth/reset-password', payload: { phone, code, password: newPassword },
    })
    const userAfterActive = await prisma.user.findUniqueOrThrow({ where: { id: userId } })

    expect(disabledReset.statusCode, `停用账号自助重置密码应 403：${disabledReset.body}`).toBe(403)
    expect(disabledReset.json().message).toBe('账号已被停用，请联系管理员')
    expect(rowAfterDisabled.consumedAt, '停用拦截不得消费验证码').toBeNull()
    expect(userAfterDisabled.tokenVersion).toBe(beforeUser.tokenVersion)
    expect(userAfterDisabled.passwordHash).toBe(beforeUser.passwordHash)
    expect(auditsAfterDisabled).toBe(0)

    expect(activeReset.statusCode, `恢复启用后原验证码重置应 200：${activeReset.body}`).toBe(200)
    expect(userAfterActive.tokenVersion).toBe(beforeUser.tokenVersion + 1)
    expect(await prisma.auditLog.count({ where: { action: 'user.password.reset', targetId: userId } })).toBe(1)
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password: USER_PASSWORD } })).statusCode).toBe(401)
    expect((await loginToken(phone, newPassword))).toBeTruthy()
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: authAs(oldToken) })).statusCode).toBe(401)
  })

  it('10. regression lock: wrong-code attempts commit independently (strict cap 5) and concurrent same-code register claims once', async () => {
    const phoneWrong = '13922220003'
    const rightCode = '654321'
    const wrongCode = '123456'
    const wrongSmsId = await insertSmsCode(phoneWrong, 'REGISTER', rightCode)

    const wrongStatuses: number[] = []
    for (let i = 0; i < 6; i++) {
      const r = await app.inject({
        method: 'POST', url: '/api/v1/auth/register', payload: { phone: phoneWrong, code: wrongCode, password: USER_PASSWORD },
      })
      wrongStatuses.push(r.statusCode)
    }
    const wrongRow = await prisma.smsCode.findUniqueOrThrow({ where: { id: wrongSmsId } })
    const afterMax = await app.inject({
      method: 'POST', url: '/api/v1/auth/register', payload: { phone: phoneWrong, code: rightCode, password: USER_PASSWORD },
    })
    expect(wrongStatuses).toEqual([400, 400, 400, 400, 400, 429])
    expect(wrongRow.attempts).toBe(5)
    expect(wrongRow.consumedAt).toBeNull()
    expect(afterMax.statusCode).toBe(429)

    const phoneRace = '13922220004'
    const raceCode = randomCode()
    const raceSmsId = await insertSmsCode(phoneRace, 'REGISTER', raceCode)
    const raceRs = await Promise.all(
      [0, 1, 2].map(() => app.inject({
        method: 'POST', url: '/api/v1/auth/register', payload: { phone: phoneRace, code: raceCode, password: USER_PASSWORD },
      })),
    )
    const winner = raceRs.find((r) => r.statusCode === 200)
    expect(raceRs.map((r) => r.statusCode).sort((a, b) => a - b)).toEqual([200, 400, 400])
    expect(winner).toBeTruthy()
    const winnerId = winner!.json().user.id as string
    expect(await prisma.user.count({ where: { phone: phoneRace } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'user.register', targetId: winnerId } })).toBe(1)
    expect((await prisma.smsCode.findUniqueOrThrow({ where: { id: raceSmsId } })).consumedAt).not.toBeNull()
  })
})
