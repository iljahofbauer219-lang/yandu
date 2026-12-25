import { randomBytes } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../../app.js'
import { startTestDb } from '../../test/pgHarness.js'

let db: Awaited<ReturnType<typeof startTestDb>>
let app: FastifyInstance
let adminToken = ''
let catMainId = ''
let catOtherId = ''

const hex = (n = 4) => randomBytes(n).toString('hex')
const adminAuth = () => ({ authorization: `Bearer ${adminToken}` })
const userAuth = (token: string) => ({ authorization: `Bearer ${token}` })

async function createUserWithToken(phone: string) {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/admin/users',
    headers: adminAuth(),
    payload: { phone, password: 'UserPass123!', nickname: `并发测试${phone.slice(-4)}` },
  })
  expect(created.statusCode).toBe(201)
  const userId = created.json().user.id as string
  const login = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { phone, password: 'UserPass123!' },
  })
  expect(login.statusCode).toBe(200)
  return { userId, token: login.json().token as string }
}

function submit(token: string, payload: Record<string, unknown>) {
  return app.inject({ method: 'POST', url: '/api/v1/submissions', headers: userAuth(token), payload })
}

function review(id: string, decision: 'APPROVED' | 'REJECTED', reviewNote: string) {
  return app.inject({
    method: 'POST',
    url: `/api/v1/admin/submissions/${id}/review`,
    headers: adminAuth(),
    payload: { decision, reviewNote },
  })
}

beforeAll(async () => {
  db = await startTestDb()
  app = await buildApp({
    config: {
      DATABASE_URL: db.databaseUrl,
      HOST: '127.0.0.1',
      PORT: 8790,
      JWT_SECRET: 'test-secret-0123456789abcdef',
      JWT_EXPIRES_IN: '7d',
      NODE_ENV: 'test',
      ALIYUN_SMS_ACCESS_KEY_ID: '',
      ALIYUN_SMS_ACCESS_KEY_SECRET: '',
      ALIYUN_SMS_SIGN_NAME: '',
      ALIYUN_SMS_TEMPLATE_CODE: '',
    },
    prisma: db.prisma,
  })
  await app.ready()
  const login = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { phone: '13800000001', password: 'Admin12345!' },
  })
  adminToken = login.json().token as string
  const c1 = await db.prisma.navCategory.create({ data: { code: 'cg-main', name: '并发主分栏', kind: 'TOOL', sort: 1 } })
  const c2 = await db.prisma.navCategory.create({ data: { code: 'cg-other', name: '并发副分栏', kind: 'TOOL', sort: 2 } })
  catMainId = c1.id
  catOtherId = c2.id
})

afterAll(async () => {
  await app.close()
  await db.close()
})

describe('submission concurrency, review state machine and admin write conflict contracts', () => {
  it('1. concurrent same category+url different name submissions yield one 201 and rest 409 with single PENDING row', async () => {
    const u = await createUserWithToken('13877771001')
    const url = `https://race-url-${hex()}.example.com`
    const rs = await Promise.all(
      [0, 1, 2].map((i) => submit(u.token, { categoryId: catMainId, name: `并发URL名${i}-${hex(2)}`, url })),
    )
    const statuses = rs.map((r) => r.statusCode).sort((a, b) => a - b)
    expect(statuses, JSON.stringify(rs.map((r) => ({ s: r.statusCode, m: r.json().message })))).toEqual([201, 409, 409])
    const winner = rs.find((r) => r.statusCode === 201)!.json().submission
    for (const r of rs.filter((r) => r.statusCode === 409)) {
      expect(r.json().message).toContain('请勿重复投稿')
    }
    const activeRows = await db.prisma.navSite.findMany({
      where: { categoryId: catMainId, url, status: { in: ['PENDING', 'APPROVED'] } },
    })
    expect(activeRows.map((r) => r.id)).toEqual([winner.id])
    expect(await db.prisma.auditLog.count({ where: { action: 'submission.create', targetId: winner.id } })).toBe(1)
  })

  it('2. concurrent same category+name submissions yield one 201 and 409 failures do not consume rate limit', async () => {
    const u = await createUserWithToken('13877771002')
    const name = `并发同名站-${hex(2)}`
    const rs = await Promise.all(
      [0, 1, 2].map((i) => submit(u.token, { categoryId: catMainId, name, url: `https://race-name-${i}-${hex()}.example.com` })),
    )
    const statuses = rs.map((r) => r.statusCode).sort((a, b) => a - b)
    expect(statuses, JSON.stringify(rs.map((r) => ({ s: r.statusCode, m: r.json().message })))).toEqual([201, 409, 409])
    for (const r of rs.filter((r) => r.statusCode === 409)) {
      expect(r.json().message).toContain('同名网址')
    }
    expect(await db.prisma.navSite.count({ where: { categoryId: catMainId, name } })).toBe(1)

    for (let i = 0; i < 9; i++) {
      const r = await submit(u.token, {
        categoryId: catMainId,
        name: `额度样本${i}-${hex(2)}`,
        url: `https://quota-${i}-${hex()}.example.com`,
      })
      expect(r.statusCode).toBe(201)
    }
    const eleventh = await submit(u.token, {
      categoryId: catMainId,
      name: `超额样本-${hex(2)}`,
      url: `https://quota-over-${hex()}.example.com`,
    })
    expect(eleventh.statusCode).toBe(429)
    expect(eleventh.json().retryAfterSec).toBeGreaterThan(0)
  })

  it('3. DB partial unique index blocks USER active duplicate URLs directly but spares REJECTED/cross-category/SEED/ADMIN', async () => {
    const url = `https://db-idx-${hex()}.example.com`
    await db.prisma.navSite.create({
      data: { categoryId: catMainId, name: 'DB直插甲', url, href: url, origin: 'USER', status: 'PENDING' },
    })

    let dupPendingCode = ''
    try {
      await db.prisma.navSite.create({
        data: { categoryId: catMainId, name: 'DB直插乙', url, href: url, origin: 'USER', status: 'PENDING' },
      })
    } catch (e) {
      dupPendingCode = (e as { code?: string })?.code || String(e)
    }
    expect(dupPendingCode).toBe('P2002')

    await db.prisma.navSite.updateMany({ where: { categoryId: catMainId, url }, data: { status: 'APPROVED' } })
    let dupApprovedCode = ''
    try {
      await db.prisma.navSite.create({
        data: { categoryId: catMainId, name: 'DB直插丙', url, href: url, origin: 'USER', status: 'APPROVED' },
      })
    } catch (e) {
      dupApprovedCode = (e as { code?: string })?.code || String(e)
    }
    expect(dupApprovedCode).toBe('P2002')

    const crossCat = await db.prisma.navSite.create({
      data: { categoryId: catOtherId, name: '跨栏同URL', url, href: url, origin: 'USER', status: 'PENDING' },
    })
    expect(crossCat.id).toBeTruthy()

    await db.prisma.navSite.updateMany({ where: { categoryId: catMainId, url, origin: 'USER' }, data: { status: 'REJECTED' } })
    const afterReject = await db.prisma.navSite.create({
      data: { categoryId: catMainId, name: '驳回后DB重投', url, href: url, origin: 'USER', status: 'PENDING' },
    })
    expect(afterReject.id).toBeTruthy()

    const seedUrl = 'https://www.amazon.com'
    const seedNames = [`种子同URL沙特-${hex(2)}`, `种子同URL阿联酋-${hex(2)}`, `种子同URL土耳其-${hex(2)}`]
    for (const name of seedNames) {
      await db.prisma.navSite.create({
        data: { categoryId: catMainId, name, url: seedUrl, href: seedUrl, origin: 'SEED', status: 'APPROVED' },
      })
    }
    for (const name of [`后台同URL甲-${hex(2)}`, `后台同URL乙-${hex(2)}`]) {
      await db.prisma.navSite.create({
        data: { categoryId: catMainId, name, url: seedUrl, href: seedUrl, origin: 'ADMIN', status: 'APPROVED' },
      })
    }
    expect(await db.prisma.navSite.count({ where: { categoryId: catMainId, url: seedUrl, status: 'APPROVED' } })).toBe(5)
  })

  it('4. submission review is atomic one-shot from PENDING with single audit and readable detail', async () => {
    const u = await createUserWithToken('13877771004')
    const name = `审核状态机投稿-${hex(2)}`
    const s1 = await submit(u.token, { categoryId: catMainId, name, url: `https://rev-a-${hex()}.example.com` })
    expect(s1.statusCode).toBe(201)
    const s1Id = s1.json().submission.id as string

    const pair = await Promise.all([
      review(s1Id, 'APPROVED', '并发通过意见'),
      review(s1Id, 'REJECTED', '并发驳回意见'),
    ])
    expect(pair.map((r) => r.statusCode).sort(), JSON.stringify(pair.map((r) => ({ s: r.statusCode, m: r.json().message })))).toEqual([200, 409])
    const okRes = pair.find((r) => r.statusCode === 200)!
    const conflictRes = pair.find((r) => r.statusCode === 409)!
    expect(conflictRes.json().message).toContain('已审核')
    const winnerSubmission = okRes.json().submission

    const again = await review(s1Id, winnerSubmission.status === 'APPROVED' ? 'REJECTED' : 'APPROVED', '试图覆盖的第三次意见')
    expect(again.statusCode).toBe(409)

    const fresh = await db.prisma.navSite.findUniqueOrThrow({ where: { id: s1Id } })
    expect(fresh.status).toBe(winnerSubmission.status)
    expect(fresh.reviewNote).toBe(winnerSubmission.reviewNote)
    expect(fresh.reviewedById).toBe(winnerSubmission.reviewedById)

    const audits = await db.prisma.auditLog.findMany({
      where: { targetId: s1Id, action: { in: ['submission.approve', 'submission.reject'] } },
    })
    expect(audits.length).toBe(1)
    const detail = audits[0].detail as Record<string, unknown>
    expect(detail.name).toBe(name)
    expect(detail.status).toBe(fresh.status)
    expect(detail.reviewNote).toBe(winnerSubmission.reviewNote)
    expect(JSON.stringify(detail)).not.toContain('passwordHash')

    const sB = await submit(u.token, { categoryId: catMainId, name: `先驳后投-${hex(2)}`, url: `https://rev-b-${hex()}.example.com` })
    const sBId = sB.json().submission.id as string
    expect((await review(sBId, 'REJECTED', '资料不全请补充')).statusCode).toBe(200)
    expect((await review(sBId, 'APPROVED', '试图直接改判通过')).statusCode).toBe(409)
    expect((await db.prisma.navSite.findUniqueOrThrow({ where: { id: sBId } })).status).toBe('REJECTED')

    const resub = await submit(u.token, {
      categoryId: catMainId,
      name: `先驳后投重投-${hex(2)}`,
      url: sB.json().submission.url as string,
    })
    expect(resub.statusCode).toBe(201)
    expect((await review(resub.json().submission.id, 'APPROVED', '')).statusCode).toBe(200)
    expect(resub.json().submission && (await review(resub.json().submission.id, 'APPROVED', '')).statusCode).toBe(409)

    const adminSite = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/sites',
      headers: adminAuth(),
      payload: { categoryId: catMainId, name: `后台站点-${hex(2)}`, url: `https://admin-site-${hex()}.example.com` },
    })
    const adminSiteId = adminSite.json().site.id as string
    expect((await review(adminSiteId, 'REJECTED', '尝试审核非用户投稿')).statusCode).toBe(404)
    expect((await review('nonexistent-submission-id', 'APPROVED', '')).statusCode).toBe(404)
    expect(await db.prisma.auditLog.count({ where: { targetId: adminSiteId, action: { in: ['submission.approve', 'submission.reject'] } } })).toBe(0)
  })

  it('5. POST /admin/roles duplicate code returns 409 (sequential and concurrent) without 500 or duplicate audits', async () => {
    const seqBody = { code: 'R4SEQCODE01', name: '顺序重码角色', description: '', permissionCodes: [] }
    const first = await app.inject({ method: 'POST', url: '/api/v1/admin/roles', headers: adminAuth(), payload: seqBody })
    expect(first.statusCode).toBe(201)
    const seqDup = await app.inject({ method: 'POST', url: '/api/v1/admin/roles', headers: adminAuth(), payload: seqBody })
    expect(seqDup.statusCode, `顺序重复角色编码应 409 而非 ${seqDup.statusCode}`).toBe(409)
    expect(seqDup.json().message).toContain('角色编码')

    const raceBody = { code: 'R4RACECODE1', name: '并发重码角色', description: '', permissionCodes: ['content:manage'] }
    const rs = await Promise.all(
      [0, 1, 2, 3].map(() => app.inject({ method: 'POST', url: '/api/v1/admin/roles', headers: adminAuth(), payload: raceBody })),
    )
    const statuses = rs.map((r) => r.statusCode).sort((a, b) => a - b)
    expect(statuses, JSON.stringify(rs.map((r) => ({ s: r.statusCode, m: r.json().message })))).toEqual([201, 409, 409, 409])
    for (const r of rs.filter((r) => r.statusCode === 409)) {
      expect(r.json().message).toContain('角色编码')
    }
    const roleRows = await db.prisma.role.findMany({ where: { code: 'R4RACECODE1' } })
    expect(roleRows.length).toBe(1)
    expect(await db.prisma.auditLog.count({ where: { action: 'role.create', targetId: roleRows[0].id } })).toBe(1)
  })

  it('6. roleIds containing duplicates are deduplicated in POST /admin/users and PUT /admin/users/:id/roles', async () => {
    const roleRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/roles',
      headers: adminAuth(),
      payload: { code: 'R4DEDUPROLE', name: '去重测试角色', description: '', permissionCodes: ['content:manage'] },
    })
    expect(roleRes.statusCode).toBe(201)
    const roleId = roleRes.json().role.id as string

    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/users',
      headers: adminAuth(),
      payload: { phone: '13877771006', password: 'UserPass123!', roleIds: [roleId, roleId] },
    })
    expect(created.statusCode, `重复 roleIds 开通账号应 201 而非误报手机号 409/500：${created.body}`).toBe(201)
    const uid = created.json().user.id as string
    expect(created.json().user.roles.map((r: { id: string }) => r.id)).toEqual([roleId])
    expect(await db.prisma.userRole.count({ where: { userId: uid } })).toBe(1)

    const beforeTv = (await db.prisma.user.findUniqueOrThrow({ where: { id: uid } })).tokenVersion
    const put = await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/users/${uid}/roles`,
      headers: adminAuth(),
      payload: { roleIds: [roleId, roleId] },
    })
    expect(put.statusCode, `重复 roleIds 调整角色应 200：${put.body}`).toBe(200)
    expect(await db.prisma.userRole.count({ where: { userId: uid } })).toBe(1)
    const afterUser = await db.prisma.user.findUniqueOrThrow({ where: { id: uid } })
    expect(afterUser.tokenVersion).toBe(beforeTv + 1)
    expect(await db.prisma.auditLog.count({ where: { action: 'user.roles.update', targetId: uid } })).toBe(1)

    const bad = await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/users/${uid}/roles`,
      headers: adminAuth(),
      payload: { roleIds: ['missing-role-x', 'missing-role-x'] },
    })
    expect(bad.statusCode).toBe(400)
  })

  it('7. POST /admin/billing/plans concurrent duplicate code yields one 201 and rest 409 with single audit', async () => {
    const payload = { code: 'r4race_plan_1', name: '并发套餐编码', priceCents: 9900, durationDays: 30, features: ['all_access'] }
    const rs = await Promise.all(
      [0, 1, 2].map(() => app.inject({ method: 'POST', url: '/api/v1/admin/billing/plans', headers: adminAuth(), payload })),
    )
    const statuses = rs.map((r) => r.statusCode).sort((a, b) => a - b)
    expect(statuses, JSON.stringify(rs.map((r) => ({ s: r.statusCode, m: r.json().message })))).toEqual([201, 409, 409])
    for (const r of rs.filter((r) => r.statusCode === 409)) {
      expect(r.json().message).toBe('套餐编码已存在')
    }
    const plans = await db.prisma.plan.findMany({ where: { code: payload.code } })
    expect(plans.length).toBe(1)
    expect(await db.prisma.auditLog.count({ where: { action: 'plan.create', targetId: plans[0].id } })).toBe(1)
  })

  it('8. category/site unique races and PATCH invalid FK return 4xx instead of 500, auto category code never collides', async () => {
    const catCode = 'r4-race-cat-code'
    const catRs = await Promise.all(
      [0, 1, 2].map(() =>
        app.inject({
          method: 'POST',
          url: '/api/v1/admin/categories',
          headers: adminAuth(),
          payload: { kind: 'TOOL', name: '并发显式编码分栏', code: catCode },
        }),
      ),
    )
    expect(catRs.map((r) => r.statusCode).sort((a, b) => a - b)).toEqual([201, 409, 409])
    const catWinnerId = catRs.find((r) => r.statusCode === 201)!.json().category.id as string
    expect(await db.prisma.auditLog.count({ where: { action: 'category.create', targetId: catWinnerId } })).toBe(1)

    const autoRs = await Promise.all(
      [0, 1, 2].map((i) =>
        app.inject({
          method: 'POST',
          url: '/api/v1/admin/categories',
          headers: adminAuth(),
          payload: { kind: 'TOOL', name: `自动编码并发分栏${i}` },
        }),
      ),
    )
    expect(autoRs.map((r) => r.statusCode)).toEqual([201, 201, 201])
    const autoCodes = autoRs.map((r) => r.json().category.code as string)
    expect(new Set(autoCodes).size).toBe(3)

    const dupName = `后台并发同名站-${hex(2)}`
    const siteRs = await Promise.all(
      [0, 1, 2].map((i) =>
        app.inject({
          method: 'POST',
          url: '/api/v1/admin/sites',
          headers: adminAuth(),
          payload: { categoryId: catMainId, name: dupName, url: `https://admin-race-${i}-${hex()}.example.com` },
        }),
      ),
    )
    expect(siteRs.map((r) => r.statusCode).sort((a, b) => a - b)).toEqual([201, 409, 409])
    for (const r of siteRs.filter((r) => r.statusCode === 409)) {
      expect(r.json().message).toContain('同名网址')
    }
    const siteWinnerId = siteRs.find((r) => r.statusCode === 201)!.json().site.id as string
    expect(await db.prisma.auditLog.count({ where: { action: 'site.create', targetId: siteWinnerId } })).toBe(1)

    const badCatPatch = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/sites/${siteWinnerId}`,
      headers: adminAuth(),
      payload: { categoryId: 'nonexistent-category-fk' },
    })
    expect(badCatPatch.statusCode, `PATCH 不存在分栏应 400 而非外键 500：${badCatPatch.body}`).toBe(400)
    expect(badCatPatch.json().message).toBe('分栏不存在')

    const u = await createUserWithToken('13877771008')
    const userUrl = `https://user-patch-idx-${hex()}.example.com`
    const us1 = await submit(u.token, { categoryId: catMainId, name: `用户URL甲-${hex(2)}`, url: userUrl })
    expect(us1.statusCode).toBe(201)
    const us2 = await submit(u.token, { categoryId: catMainId, name: `用户URL乙-${hex(2)}`, url: `https://user-patch-orig-${hex()}.example.com` })
    expect(us2.statusCode).toBe(201)
    const us2Id = us2.json().submission.id as string

    const patchUrlDup = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/sites/${us2Id}`,
      headers: adminAuth(),
      payload: { url: userUrl },
    })
    expect(patchUrlDup.statusCode, `PATCH 改成已被 USER 占用的活跃 URL 应 409 而非 500：${patchUrlDup.body}`).toBe(409)
    expect((await db.prisma.navSite.findUniqueOrThrow({ where: { id: us2Id } })).url).toBe(us2.json().submission.url)
  })
})
