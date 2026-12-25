import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../../app.js'
import { DevEchoSmsSender } from '../../sms/sender.js'
import { startTestDb } from '../../test/pgHarness.js'

let db: Awaited<ReturnType<typeof startTestDb>>
let app: FastifyInstance
let adminToken = ''

const DAY_MS = 24 * 3600 * 1000

async function createPlan(payload: Record<string, unknown>) {
  const res = await app.inject({
    method: 'POST',
    url: '/api/v1/admin/billing/plans',
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { durationDays: 30, features: ['all_access'], priceCents: 9900, ...payload },
  })
  expect(res.statusCode).toBe(201)
  return res.json().plan as { id: string; code: string }
}

async function createUserWithToken(phone: string) {
  const created = await app.inject({
    method: 'POST',
    url: '/api/v1/admin/users',
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { phone, password: 'UserPass123!', nickname: `用户${phone.slice(-4)}` },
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

function buy(token: string, planId: string) {
  return app.inject({
    method: 'POST',
    url: '/api/v1/orders',
    headers: { authorization: `Bearer ${token}` },
    payload: { planId },
  })
}

function markPaid(orderId: string, transactionRef = '') {
  return app.inject({
    method: 'POST',
    url: `/api/v1/admin/billing/orders/${orderId}/mark-paid`,
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { transactionRef },
  })
}

function refund(orderId: string, reason = '') {
  return app.inject({
    method: 'POST',
    url: `/api/v1/admin/billing/orders/${orderId}/refund`,
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { reason },
  })
}

function cancelOrder(token: string, orderId: string) {
  return app.inject({
    method: 'POST',
    url: `/api/v1/orders/${orderId}/cancel`,
    headers: { authorization: `Bearer ${token}` },
  })
}

async function grantCount(orderId: string): Promise<number> {
  const delegate = (db.prisma as unknown as { entitlementGrant?: { count(args: unknown): Promise<number> } }).entitlementGrant
  if (!delegate) return 0
  return delegate.count({ where: { orderId } })
}

beforeAll(async () => {
  db = await startTestDb()
  app = await buildApp({
    config: {
      DATABASE_URL: db.databaseUrl, HOST: '127.0.0.1', PORT: 8790,
      JWT_SECRET: 'test-secret-0123456789abcdef', JWT_EXPIRES_IN: '7d', NODE_ENV: 'test',
      ALIYUN_SMS_ACCESS_KEY_ID: '', ALIYUN_SMS_ACCESS_KEY_SECRET: '', ALIYUN_SMS_SIGN_NAME: '', ALIYUN_SMS_TEMPLATE_CODE: '',
    },
    prisma: db.prisma,
    smsSender: new DevEchoSmsSender(),
  })
  await app.ready()
  adminToken = (await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: '13800000001', password: 'Admin12345!' } })).json().token
})

afterAll(async () => {
  await app.close()
  await db.close()
})

describe('billing orders, entitlement ledger and paid content hardening', () => {
  it('hides paid lesson notes from guests, validates lesson video URLs, and unlocks via course-specific plan feature', async () => {
    const badVideo = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/content/courses',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        title: '坏视频地址课程', isFree: false, priceCents: 1000, status: 'PUBLISHED',
        lessons: [{ title: '坏地址', videoUrl: 'javascript:alert(1)', isFree: true, sort: 0 }],
      },
    })
    expect(badVideo.statusCode).toBe(400)

    const courseRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/content/courses',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        title: '亚马逊广告高阶课', isFree: false, priceCents: 19900, status: 'PUBLISHED',
        lessons: [
          { title: '公开导学', videoUrl: 'https://cdn.example.com/intro.mp4', isFree: true, sort: 0, content: '<p>公开讲义内容</p>' },
          { title: '付费正课', videoUrl: 'https://cdn.example.com/vip.mp4', isFree: false, sort: 1, content: '<p>机密讲义SECRET</p>' },
        ],
      },
    })
    expect(courseRes.statusCode).toBe(201)
    const courseId = courseRes.json().course.id as string

    const guestView = await app.inject({ method: 'GET', url: `/api/v1/public/courses/${courseId}` })
    const gLessons = guestView.json().course.lessons
    expect(gLessons[0].content).toContain('公开讲义内容')
    expect(gLessons[1].videoUrl).toBe('')
    expect(gLessons[1].content).toBe('')

    const publicPlans = await app.inject({ method: 'GET', url: '/api/v1/public/plans' })
    expect(publicPlans.json().featureCatalog.some((f: { code: string }) => f.code === `course:${courseId}`)).toBe(true)

    const invalidFeature = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/billing/plans',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { code: 'bad_feature_plan', name: '错误权益套餐', priceCents: 1000, durationDays: 30, features: ['all-acces'] },
    })
    expect(invalidFeature.statusCode).toBe(400)

    const plan = await createPlan({ code: 'course_only_pass', name: '广告课单科包', features: [`course:${courseId}`], durationDays: 15 })
    const { token } = await createUserWithToken('13933330001')
    const order = (await buy(token, plan.id)).json().order
    expect((await markPaid(order.id, 'course-ref-1')).statusCode).toBe(200)

    const unlockedView = await app.inject({ method: 'GET', url: `/api/v1/public/courses/${courseId}`, headers: { authorization: `Bearer ${token}` } })
    const uLessons = unlockedView.json().course.lessons
    expect(unlockedView.json().course.unlocked).toBe(true)
    expect(uLessons[1].unlocked).toBe(true)
    expect(uLessons[1].videoUrl).toBe('https://cdn.example.com/vip.mp4')
    expect(uLessons[1].content).toContain('机密讲义SECRET')

    const mineEnt = await app.inject({ method: 'GET', url: '/api/v1/entitlements/mine', headers: { authorization: `Bearer ${token}` } })
    expect(mineEnt.json().entitlements.some((e: { featureCode: string; status: string }) => e.featureCode === `course:${courseId}` && e.status === 'ACTIVE')).toBe(true)
  })

  it('rejects duplicate pending order for same plan, enforces cancel ownership, and blocks paying cancelled orders', async () => {
    const plan = await createPlan({ code: 'dup_guard_plan', name: '防重套餐' })
    const userA = await createUserWithToken('13911110001')
    const userB = await createUserWithToken('13911110002')

    const first = await buy(userA.token, plan.id)
    expect(first.statusCode).toBe(201)
    const orderId = first.json().order.id as string

    const dup = await buy(userA.token, plan.id)
    expect(dup.statusCode).toBe(409)
    expect(dup.json().message).toContain('待支付')

    expect((await cancelOrder(userB.token, orderId)).statusCode).toBe(404)
    expect((await cancelOrder(userA.token, orderId)).statusCode).toBe(200)

    expect((await markPaid(orderId, 'should-not-pay')).statusCode).toBe(400)
    expect(await grantCount(orderId)).toBe(0)
    const orderAfter = await db.prisma.order.findUniqueOrThrow({ where: { id: orderId } })
    expect(orderAfter.status).toBe('CANCELLED')

    expect((await buy(userA.token, plan.id)).statusCode).toBe(201)
  })

  it('serializes concurrent user cancel and admin mark-paid so cancelled orders never keep entitlements', async () => {
    const plan = await createPlan({ code: 'race_transition_plan', name: '并发竞态套餐' })
    for (let i = 0; i < 6; i++) {
      const user = await createUserWithToken(`1392222000${i}`)
      const created = await buy(user.token, plan.id)
      expect(created.statusCode).toBe(201)
      const orderId = created.json().order.id as string

      const [cancelRes, paidRes] = await Promise.all([
        cancelOrder(user.token, orderId),
        markPaid(orderId, `race-ref-${i}`),
      ])
      expect(cancelRes.statusCode).toBeLessThan(500)
      expect(paidRes.statusCode).toBeLessThan(500)

      const finalOrder = await db.prisma.order.findUniqueOrThrow({ where: { id: orderId } })
      const summary = await db.prisma.entitlement.findUnique({
        where: { userId_featureCode: { userId: user.userId, featureCode: 'all_access' } },
      })
      if (finalOrder.status === 'CANCELLED') {
        expect(cancelRes.statusCode).toBe(200)
        expect(paidRes.statusCode).toBeGreaterThanOrEqual(400)
        expect(await grantCount(orderId)).toBe(0)
        expect(summary).toBeNull()
      } else {
        expect(finalOrder.status).toBe('PAID')
        expect(paidRes.statusCode).toBe(200)
        expect(cancelRes.statusCode).toBe(400)
        expect(await grantCount(orderId)).toBe(1)
        expect(summary).not.toBeNull()
        expect(summary!.status).toBe('ACTIVE')
        expect(summary!.endsAt!.getTime() - finalOrder.paidAt!.getTime()).toBe(30 * DAY_MS)
      }
    }
  })

  it('makes concurrent mark-paid idempotent (extends once) and rejects reused transactionRef with 409', async () => {
    const plan = await createPlan({ code: 'concurrent_paid_plan', name: '并发收款套餐' })
    const user = await createUserWithToken('13944440001')
    const orderId = (await buy(user.token, plan.id)).json().order.id as string

    const results = await Promise.all(Array.from({ length: 5 }, () => markPaid(orderId, 'txn-shared-once')))
    for (const r of results) expect(r.statusCode).toBe(200)

    const order = await db.prisma.order.findUniqueOrThrow({ where: { id: orderId } })
    expect(order.status).toBe('PAID')
    expect(await grantCount(orderId)).toBe(1)
    const summary = await db.prisma.entitlement.findUniqueOrThrow({
      where: { userId_featureCode: { userId: user.userId, featureCode: 'all_access' } },
    })
    expect(summary.endsAt!.getTime() - order.paidAt!.getTime()).toBe(30 * DAY_MS)

    const user2 = await createUserWithToken('13944440002')
    const order2Id = (await buy(user2.token, plan.id)).json().order.id as string
    const reused = await markPaid(order2Id, 'txn-shared-once')
    expect(reused.statusCode).toBe(409)
    expect(reused.json().message).toContain('流水号')
    const order2 = await db.prisma.order.findUniqueOrThrow({ where: { id: order2Id } })
    expect(order2.status).toBe('PENDING')
    expect(await grantCount(order2Id)).toBe(0)
  })

  it('accumulates multiple paid terms and recomputes expiry deterministically on partial or full refund', async () => {
    const plan = await createPlan({ code: 'stack_learn_plan', name: '学习专栏季卡', features: ['learn:premium'], durationDays: 30 })

    // 场景 A：先买 A 再买 B，退 A（旧单）后 B 的完整时长仍保留且仍生效
    const u1 = await createUserWithToken('13955550001')
    const orderA = (await buy(u1.token, plan.id)).json().order.id as string
    expect((await markPaid(orderA, 'stack-a1')).statusCode).toBe(200)
    const paidA = (await db.prisma.order.findUniqueOrThrow({ where: { id: orderA } })).paidAt!
    const buyB = await buy(u1.token, plan.id)
    expect(buyB.statusCode).toBe(201)
    const orderB = buyB.json().order.id as string
    expect((await markPaid(orderB, 'stack-b1')).statusCode).toBe(200)
    const paidB = (await db.prisma.order.findUniqueOrThrow({ where: { id: orderB } })).paidAt!

    const summaryBeforeRefund = await db.prisma.entitlement.findUniqueOrThrow({
      where: { userId_featureCode: { userId: u1.userId, featureCode: 'learn:premium' } },
    })
    expect(summaryBeforeRefund.endsAt!.getTime()).toBe(paidA.getTime() + 60 * DAY_MS)
    void paidB

    const refA = await refund(orderA, '重复支付退旧单')
    expect(refA.statusCode).toBe(200)
    const afterRefA = await db.prisma.entitlement.findUnique({
      where: { userId_featureCode: { userId: u1.userId, featureCode: 'learn:premium' } },
    })
    expect(afterRefA).not.toBeNull()
    expect(afterRefA!.status).toBe('ACTIVE')
    const grantsAfterA = await (db.prisma as unknown as { entitlementGrant?: { findMany(args: unknown): Promise<{ paidAt: Date; days: number }[]> } }).entitlementGrant
      ?.findMany({ where: { userId: u1.userId, featureCode: 'learn:premium' }, orderBy: [{ paidAt: 'asc' }, { id: 'asc' }] }) ?? []
    expect(grantsAfterA.length).toBe(1)
    expect(afterRefA!.endsAt!.getTime()).toBe(grantsAfterA[0].paidAt.getTime() + grantsAfterA[0].days * DAY_MS)

    const refB = await refund(orderB, '全部退款')
    expect(refB.statusCode).toBe(200)
    expect(await db.prisma.entitlement.count({ where: { userId: u1.userId, featureCode: 'learn:premium' } })).toBe(0)
    expect((await refund(orderB)).statusCode).toBe(400)

    // 场景 B：先买 A 再买 B，退 B（后买的新单）后 A 的原有效期必须完整保留
    const u2 = await createUserWithToken('13955550002')
    const order2A = (await buy(u2.token, plan.id)).json().order.id as string
    await markPaid(order2A, 'stack-a2')
    const paid2A = (await db.prisma.order.findUniqueOrThrow({ where: { id: order2A } })).paidAt!
    const order2B = (await buy(u2.token, plan.id)).json().order.id as string
    await markPaid(order2B, 'stack-b2')
    expect((await refund(order2B)).statusCode).toBe(200)

    const afterRefNewer = await db.prisma.entitlement.findUniqueOrThrow({
      where: { userId_featureCode: { userId: u2.userId, featureCode: 'learn:premium' } },
    })
    expect(afterRefNewer.status).toBe('ACTIVE')
    expect(afterRefNewer.endsAt!.getTime()).toBe(paid2A.getTime() + 30 * DAY_MS)

    const refundAudit = await db.prisma.auditLog.findFirst({ where: { action: 'order.refund', targetId: orderA } })
    expect(refundAudit).not.toBeNull()
    expect((refundAudit!.detail as { reason?: string }).reason).toBe('重复支付退旧单')

    // 场景 C：过期但数据库仍为 ACTIVE 的权益在接口返回中显示 EXPIRED
    const u3 = await createUserWithToken('13955550003')
    await db.prisma.entitlement.create({
      data: {
        userId: u3.userId, featureCode: 'learn:premium', status: 'ACTIVE',
        startsAt: new Date(Date.now() - 10 * DAY_MS), endsAt: new Date(Date.now() - 5 * DAY_MS),
      },
    })
    const mine = await app.inject({ method: 'GET', url: '/api/v1/entitlements/mine', headers: { authorization: `Bearer ${u3.token}` } })
    const row = mine.json().entitlements.find((e: { featureCode: string }) => e.featureCode === 'learn:premium')
    expect(row.status).toBe('EXPIRED')
  })

  it('paginates admin orders deterministically with keyword/status filters and audits plan updates', async () => {
    const p1 = await createPlan({ code: 'page_plan_1', name: '分页套餐一' })
    const p2 = await createPlan({ code: 'page_plan_2', name: '分页套餐二' })
    const user = await createUserWithToken('13988887777')

    const createdIds: string[] = []
    for (let i = 0; i < 23; i++) {
      const orderId = (await buy(user.token, i % 2 === 0 ? p1.id : p2.id)).json().order.id as string
      expect((await cancelOrder(user.token, orderId)).statusCode).toBe(200)
      createdIds.push(orderId)
    }
    expect((await buy(user.token, p1.id)).statusCode).toBe(201)

    const p1Res = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/billing/orders?keyword=13988887777&status=CANCELLED&page=1&pageSize=10',
      headers: { authorization: `Bearer ${adminToken}` },
    })
    expect(p1Res.statusCode).toBe(200)
    expect(p1Res.json().total).toBe(23)
    expect(p1Res.json().page).toBe(1)
    expect(p1Res.json().pageSize).toBe(10)
    expect(p1Res.json().orders.length).toBe(10)

    const allIds: string[] = []
    for (let page = 1; page <= 3; page++) {
      const r = await app.inject({
        method: 'GET',
        url: `/api/v1/admin/billing/orders?keyword=13988887777&status=CANCELLED&page=${page}&pageSize=10`,
        headers: { authorization: `Bearer ${adminToken}` },
      })
      for (const o of r.json().orders) allIds.push(o.id)
    }
    expect(allIds.length).toBe(23)
    expect(new Set(allIds).size).toBe(23)
    expect(new Set(allIds)).toEqual(new Set(createdIds))

    const pendingOnly = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/billing/orders?keyword=13988887777&status=PENDING',
      headers: { authorization: `Bearer ${adminToken}` },
    })
    expect(pendingOnly.json().total).toBe(1)
    expect(pendingOnly.json().orders.length).toBe(1)

    const mineOrders = await app.inject({
      method: 'GET',
      url: '/api/v1/orders/mine?page=2&pageSize=10',
      headers: { authorization: `Bearer ${user.token}` },
    })
    expect(mineOrders.json().total).toBe(24)
    expect(mineOrders.json().orders.length).toBe(10)

    const patch = await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/billing/plans/${p1.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { description: '更新后的套餐说明' },
    })
    expect(patch.statusCode).toBe(200)
    const audit = await db.prisma.auditLog.findFirst({ where: { action: 'plan.update', targetId: p1.id } })
    expect(audit).not.toBeNull()
  })

  it('writes order.cancel audit exactly once on atomic buyer cancel with readable detail', async () => {
    const plan = await createPlan({ code: 'cancel_audit_9911', name: '取消审计测试套餐', priceCents: 8800 })
    const user = await createUserWithToken('13933330091')

    const created = await buy(user.token, plan.id)
    expect(created.statusCode).toBe(201)
    const orderId = created.json().order.id as string
    const orderNo = created.json().order.orderNo as string
    expect(orderNo).toBeTruthy()

    const first = await cancelOrder(user.token, orderId)
    expect(first.statusCode).toBe(200)
    const second = await cancelOrder(user.token, orderId)
    expect(second.statusCode).toBe(400)
    const otherUser = await createUserWithToken('13933330092')
    const third = await cancelOrder(otherUser.token, orderId)
    expect(third.statusCode).toBe(404)

    const audits = await db.prisma.auditLog.findMany({ where: { action: 'order.cancel', targetId: orderId } })
    expect(audits.length).toBe(1)
    expect(audits[0].actorId).toBe(user.userId)
    const detail = audits[0].detail as Record<string, unknown> | null
    expect(detail).not.toBeNull()
    expect(detail!.orderNo).toBe(orderNo)
    expect(detail!.planName).toBe('取消审计测试套餐')
    expect(detail!.via).toBe('user')
    expect(JSON.stringify(detail)).not.toContain('passwordHash')
  })

  it('orders public/admin plans and course featureCatalog by id tiebreaker when sort and price tie', async () => {
    const fixedDate = new Date('2026-06-01T00:00:00.000Z')
    const planIdsDesc = ['zz_tie_plan_05', 'zz_tie_plan_04', 'zz_tie_plan_03', 'zz_tie_plan_02', 'zz_tie_plan_01']
    for (const id of planIdsDesc) {
      await db.prisma.plan.create({
        data: {
          id, code: `tie_plan_${id.slice(-2)}`, name: `同分套餐 ${id}`, priceCents: 12345, currency: 'CNY',
          durationDays: 30, features: ['all_access'], active: true, sort: 54321, createdAt: fixedDate,
        },
      })
    }
    const physPlans = await db.prisma.plan.findMany({ where: { sort: 54321 }, select: { id: true } })
    expect(physPlans.map((p) => p.id)).toEqual(planIdsDesc)
    const expectedPlanIds = [...planIdsDesc].sort()

    const pubPlans = await app.inject({ method: 'GET', url: '/api/v1/public/plans' })
    expect(pubPlans.statusCode).toBe(200)
    const pubFiltered = pubPlans.json().plans.filter((p: { id: string }) => p.id.startsWith('zz_tie_plan_')).map((p: { id: string }) => p.id)
    expect(pubFiltered).toEqual(expectedPlanIds)

    const adminPlans = await app.inject({
      method: 'GET', url: '/api/v1/admin/billing/plans', headers: { authorization: `Bearer ${adminToken}` },
    })
    expect(adminPlans.statusCode).toBe(200)
    const adminFiltered = adminPlans.json().plans.filter((p: { id: string }) => p.id.startsWith('zz_tie_plan_')).map((p: { id: string }) => p.id)
    expect(adminFiltered).toEqual(expectedPlanIds)

    const courseIdsDesc = ['zz_tie_fcat_05', 'zz_tie_fcat_04', 'zz_tie_fcat_03', 'zz_tie_fcat_02', 'zz_tie_fcat_01']
    const lateDate = new Date('2099-06-01T00:00:00.000Z')
    for (const id of courseIdsDesc) {
      await db.prisma.course.create({
        data: { id, title: `同分目录课程 ${id}`, isFree: true, status: 'PUBLISHED', sort: 0, createdAt: lateDate },
      })
    }
    const physCourses = await db.prisma.course.findMany({ where: { sort: 0, createdAt: lateDate }, select: { id: true } })
    expect(physCourses.map((c) => c.id)).toEqual(courseIdsDesc)
    const expectedCodes = [...courseIdsDesc].sort().map((id) => `course:${id}`)

    const pubPlansWithCourses = await app.inject({ method: 'GET', url: '/api/v1/public/plans' })
    expect(pubPlansWithCourses.statusCode).toBe(200)
    const fcat = pubPlansWithCourses.json().featureCatalog as Array<{ code: string }>
    const fcatFiltered = fcat.map((f) => f.code).filter((code) => code.startsWith('course:zz_tie_fcat_'))
    expect(fcatFiltered).toEqual(expectedCodes)

    // 后台课程列表子表 lessons 即使逆序创建也按 sort 升序返回（courseId+sort 有唯一约束）
    const lessonCourse = await db.prisma.course.create({
      data: { title: '课时排序测试课', isFree: true, status: 'PUBLISHED', sort: 999 },
    })
    for (const [id, sort] of [['zz_tie_les_03', 30], ['zz_tie_les_01', 10], ['zz_tie_les_02', 20]] as const) {
      await db.prisma.lesson.create({
        data: { id, courseId: lessonCourse.id, title: `课时 ${id}`, videoUrl: 'https://example.com/t.mp4', isFree: true, sort },
      })
    }
    const adminCourses = await app.inject({
      method: 'GET', url: '/api/v1/admin/content/courses', headers: { authorization: `Bearer ${adminToken}` },
    })
    const foundCourse = adminCourses.json().items.find((c: { id: string }) => c.id === lessonCourse.id)
    expect(foundCourse.lessons.map((l: { id: string }) => l.id)).toEqual(['zz_tie_les_01', 'zz_tie_les_02', 'zz_tie_les_03'])
  })

  it('allows only one concurrent PENDING order per user and plan, and permits reorder after cancel or payment', async () => {
    const plan = await createPlan({ code: 'race_pending_plan', name: '并发防重待支付套餐' })
    const user = await createUserWithToken('13977770001')

    const results = await Promise.all(Array.from({ length: 4 }, () => buy(user.token, plan.id)))
    const created = results.filter((r) => r.statusCode === 201)
    const conflicts = results.filter((r) => r.statusCode === 409)
    expect(results.map((r) => r.statusCode).sort((a, b) => a - b)).toEqual([201, 409, 409, 409])
    expect(created).toHaveLength(1)
    expect(conflicts).toHaveLength(3)

    const firstOrderId = created[0].json().order.id as string
    for (const c of conflicts) {
      expect(c.json().message).toContain('待支付')
      expect(c.json().orderId).toBe(firstOrderId)
    }
    expect(await db.prisma.order.count({ where: { userId: user.userId, planId: plan.id, status: 'PENDING' } })).toBe(1)

    expect((await cancelOrder(user.token, firstOrderId)).statusCode).toBe(200)
    const rebuy = await buy(user.token, plan.id)
    expect(rebuy.statusCode).toBe(201)
    expect((await markPaid(rebuy.json().order.id)).statusCode).toBe(200)
    expect((await buy(user.token, plan.id)).statusCode).toBe(201)

    const afterPaid = await Promise.all([buy(user.token, plan.id), buy(user.token, plan.id), buy(user.token, plan.id)])
    expect(afterPaid.every((r) => r.statusCode === 409)).toBe(true)
    expect(await db.prisma.order.count({ where: { userId: user.userId, planId: plan.id, status: 'PENDING' } })).toBe(1)
  })

  it('enforces URL protocol whitelist on sourceUrl, coverUrl, videoUrl and logo', async () => {
    const cat = await db.prisma.navCategory.create({ data: { kind: 'TOOL', code: 'url_wl_cat', name: 'URL白名单测试分栏' } })
    const user = await createUserWithToken('13977770002')

    for (const bad of ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>', '//evil.com/src', 'ftp://example.com/a']) {
      const res = await app.inject({
        method: 'POST', url: '/api/v1/admin/content/articles', headers: { authorization: `Bearer ${adminToken}` },
        payload: { category: 'NEWS', title: 'URL白名单测试文', contentHtml: '<p>正文</p>', sourceUrl: bad },
      })
      expect(res.statusCode).toBe(400)
    }
    expect(await db.prisma.article.count({ where: { title: 'URL白名单测试文' } })).toBe(0)

    const badCover = await app.inject({
      method: 'POST', url: '/api/v1/admin/content/articles', headers: { authorization: `Bearer ${adminToken}` },
      payload: { category: 'NEWS', title: 'URL白名单测试文', contentHtml: '<p>正文</p>', coverUrl: '//evil.com/cover.png' },
    })
    expect(badCover.statusCode).toBe(400)

    const badVideo = await app.inject({
      method: 'POST', url: '/api/v1/admin/content/courses', headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        title: 'URL白名单视频课', isFree: true, priceCents: 0,
        lessons: [{ title: '课时一', videoUrl: '//evil.com/v.mp4', isFree: true, sort: 0 }],
      },
    })
    expect(badVideo.statusCode).toBe(400)

    const badLogo = await app.inject({
      method: 'POST', url: '/api/v1/submissions', headers: { authorization: `Bearer ${user.token}` },
      payload: { categoryId: cat.id, name: 'URL白名单测试站', url: 'https://example.com/logo-sub', logo: '//evil.com/logo.png' },
    })
    expect(badLogo.statusCode).toBe(400)

    const okArticle = await app.inject({
      method: 'POST', url: '/api/v1/admin/content/articles', headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        category: 'NEWS', title: '合法原文链接测试文', contentHtml: '<p>正文</p>',
        sourceUrl: 'https://example.com/origin-article', coverUrl: '/shots/ok.png', status: 'PUBLISHED',
      },
    })
    expect(okArticle.statusCode).toBe(201)
    const aid = okArticle.json().article.id as string

    const pub = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${aid}` })
    expect(pub.statusCode).toBe(200)
    expect(pub.json().article.sourceUrl).toBe('https://example.com/origin-article')

    const badPatch = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/content/articles/${aid}`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { sourceUrl: 'javascript:alert(2)' },
    })
    expect(badPatch.statusCode).toBe(400)
    expect((await db.prisma.article.findUniqueOrThrow({ where: { id: aid } })).sourceUrl).toBe('https://example.com/origin-article')

    const clearPatch = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/content/articles/${aid}`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { sourceUrl: '' },
    })
    expect(clearPatch.statusCode).toBe(200)
    expect(clearPatch.json().article.sourceUrl).toBeNull()

    const okCourse = await app.inject({
      method: 'POST', url: '/api/v1/admin/content/courses', headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        title: '合法站内视频课', isFree: true, priceCents: 0,
        lessons: [{ title: '课时一', videoUrl: '/videos/ok.mp4', isFree: true, sort: 0 }],
      },
    })
    expect(okCourse.statusCode).toBe(201)
  })

  it('normalizes explicit zero lesson sort without collision and audits updated price/free/status on course update', async () => {
    const created = await app.inject({
      method: 'POST', url: '/api/v1/admin/content/courses', headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        title: '显式零排序审计测试课', isFree: true, priceCents: 0, status: 'DRAFT',
        lessons: [
          { title: '甲一', videoUrl: 'https://example.com/a1.mp4', isFree: true, sort: 1 },
          { title: '乙零', videoUrl: 'https://example.com/b0.mp4', isFree: true, sort: 0 },
        ],
      },
    })
    expect(created.statusCode).toBe(201)
    const cid = created.json().course.id as string
    expect(created.json().course.lessons.map((l: { title: string }) => l.title)).toEqual(['乙零', '甲一'])
    expect(created.json().course.lessons.map((l: { sort: number }) => l.sort)).toEqual([0, 1])

    const patchedLessons = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/content/courses/${cid}`, headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        lessons: [
          { title: '丙三', videoUrl: 'https://example.com/c3.mp4', isFree: true, sort: 3 },
          { title: '丁零', videoUrl: 'https://example.com/d0.mp4', isFree: true, sort: 0 },
        ],
      },
    })
    expect(patchedLessons.statusCode).toBe(200)
    expect(patchedLessons.json().course.lessons.map((l: { title: string }) => l.title)).toEqual(['丁零', '丙三'])
    expect(patchedLessons.json().course.lessons.map((l: { sort: number }) => l.sort)).toEqual([0, 3])

    const dupSort = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/content/courses/${cid}`, headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        lessons: [
          { title: '重复A', videoUrl: 'https://example.com/da.mp4', isFree: true, sort: 0 },
          { title: '重复B', videoUrl: 'https://example.com/db.mp4', isFree: true, sort: 0 },
        ],
      },
    })
    expect(dupSort.statusCode).toBe(200)
    expect(dupSort.json().course.lessons.map((l: { sort: number }) => l.sort)).toEqual([0, 1])

    const patchedMeta = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/content/courses/${cid}`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { priceCents: 6600, isFree: false, status: 'PUBLISHED' },
    })
    expect(patchedMeta.statusCode).toBe(200)

    const audits = await db.prisma.auditLog.findMany({ where: { action: 'course.update', targetId: cid } })
    const hit = audits.some((a) => {
      const d = a.detail as Record<string, unknown> | null
      return !!d
        && d.priceCents === 6600
        && d.isFree === false
        && d.status === 'PUBLISHED'
        && typeof d.title === 'string'
        && Array.isArray(d.fields)
        && (d.fields as string[]).includes('priceCents')
    })
    expect(hit).toBe(true)
    expect(JSON.stringify(audits.map((a) => a.detail))).not.toContain('passwordHash')
  })
})
