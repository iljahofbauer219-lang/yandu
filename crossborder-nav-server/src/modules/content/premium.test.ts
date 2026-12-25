import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../../app.js'
import { DevEchoSmsSender } from '../../sms/sender.js'
import { startTestDb } from '../../test/pgHarness.js'

let db: Awaited<ReturnType<typeof startTestDb>>
let app: FastifyInstance
let adminToken = ''

function adminPost(url: string, payload: Record<string, unknown>) {
  return app.inject({ method: 'POST', url, headers: { authorization: `Bearer ${adminToken}` }, payload })
}

function adminPatch(url: string, payload: Record<string, unknown>) {
  return app.inject({ method: 'PATCH', url, headers: { authorization: `Bearer ${adminToken}` }, payload })
}

async function createUserWithToken(phone: string) {
  const created = await adminPost('/api/v1/admin/users', { phone, password: 'UserPass123!', nickname: `会员${phone.slice(-4)}` })
  expect(created.statusCode).toBe(201)
  const userId = created.json().user.id as string
  const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password: 'UserPass123!' } })
  expect(login.statusCode).toBe(200)
  return { userId, token: login.json().token as string }
}

async function buyAndPay(userToken: string, planId: string, txn: string) {
  const order = await app.inject({
    method: 'POST',
    url: '/api/v1/orders',
    headers: { authorization: `Bearer ${userToken}` },
    payload: { planId },
  })
  expect(order.statusCode).toBe(201)
  const orderId = order.json().order.id as string
  const paid = await app.inject({
    method: 'POST',
    url: `/api/v1/admin/billing/orders/${orderId}/mark-paid`,
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { transactionRef: txn },
  })
  expect(paid.statusCode).toBe(200)
  return orderId
}

describe('premium article entitlement (learn:premium) and deterministic public ordering', () => {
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

  it('gates premium article contentHtml by learn:premium or all_access and unlocks/locks across purchase lifecycle', async () => {
    const SECRET = 'PREMIUM_SECRET_BODY_774411'
    const freeBody = 'FREE_PUBLIC_BODY_330099'

    const freeRes = await adminPost('/api/v1/admin/content/articles', {
      category: 'LEARN', title: '免费公开专栏', contentHtml: `<p>${freeBody}</p>`, status: 'PUBLISHED',
    })
    expect(freeRes.statusCode).toBe(201)
    const freeId = freeRes.json().article.id as string
    const freeView = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${freeId}` })
    expect(freeView.json().article.isPremium).toBe(false)
    expect(freeView.json().article.unlocked).toBe(true)
    expect(freeView.json().article.contentHtml).toContain(freeBody)

    const premRes = await adminPost('/api/v1/admin/content/articles', {
      category: 'LEARN', title: '精品付费专栏', summary: '精品摘要试看', contentHtml: `<p>${SECRET}</p><script>alert(1)</script>`,
      isPremium: true, status: 'PUBLISHED',
    })
    expect(premRes.statusCode).toBe(201)
    const prem = premRes.json().article
    expect(prem.isPremium).toBe(true)
    const premId = prem.id as string

    const guestView = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${premId}` })
    expect(guestView.statusCode).toBe(200)
    expect(guestView.json().article.isPremium).toBe(true)
    expect(guestView.json().article.unlocked).toBe(false)
    expect(guestView.json().article.contentHtml).toBe('')
    expect(guestView.json().article.summary).toBe('精品摘要试看')
    expect(JSON.stringify(guestView.json())).not.toContain(SECRET)

    const list = await app.inject({ method: 'GET', url: '/api/v1/public/articles?category=LEARN' })
    const listItem = list.json().items.find((i: { id: string }) => i.id === premId)
    expect(listItem).toBeTruthy()
    expect(listItem.isPremium).toBe(true)
    expect(listItem.contentHtml).toBeUndefined()
    expect(JSON.stringify(list.json())).not.toContain(SECRET)

    const { userId, token } = await createUserWithToken('13911110001')
    const authGet = () => app.inject({ method: 'GET', url: `/api/v1/public/articles/${premId}`, headers: { authorization: `Bearer ${token}` } })

    const noEnt = await authGet()
    expect(noEnt.json().article.unlocked).toBe(false)
    expect(noEnt.json().article.contentHtml).toBe('')

    const planRes = await adminPost('/api/v1/admin/billing/plans', {
      code: 'learn_premium_30', name: '精品专栏月卡', priceCents: 19900, durationDays: 30, features: ['learn:premium'],
    })
    expect(planRes.statusCode).toBe(201)
    const planId = planRes.json().plan.id as string

    const pendingOrder = await app.inject({
      method: 'POST', url: '/api/v1/orders', headers: { authorization: `Bearer ${token}` }, payload: { planId },
    })
    expect(pendingOrder.statusCode).toBe(201)
    const pendingOrderId = pendingOrder.json().order.id as string
    expect((await authGet()).json().article.unlocked).toBe(false)

    const paid = await app.inject({
      method: 'POST', url: `/api/v1/admin/billing/orders/${pendingOrderId}/mark-paid`,
      headers: { authorization: `Bearer ${adminToken}` }, payload: { transactionRef: 'prem-txn-1' },
    })
    expect(paid.statusCode).toBe(200)
    const unlocked = await authGet()
    expect(unlocked.json().article.unlocked).toBe(true)
    expect(unlocked.json().article.contentHtml).toContain(SECRET)
    expect(unlocked.json().article.contentHtml).not.toContain('<script')

    // 单科课程权益 course:<id> 不应误解锁 learn:premium 精品文章
    const courseRes = await adminPost('/api/v1/admin/content/courses', {
      title: '单科隔离验证课', isFree: false, priceCents: 9900, status: 'PUBLISHED',
      lessons: [{ title: '试看', videoUrl: 'https://cdn.example.com/a.mp4', isFree: true }],
    })
    expect(courseRes.statusCode).toBe(201)
    const courseFeaturePlan = await adminPost('/api/v1/admin/billing/plans', {
      code: 'course_only_iso', name: '单科课程包', priceCents: 9900, durationDays: 30, features: [`course:${courseRes.json().course.id}`],
    })
    expect(courseFeaturePlan.statusCode).toBe(201)
    const courseBuyer = await createUserWithToken('13911110004')
    await buyAndPay(courseBuyer.token, courseFeaturePlan.json().plan.id, 'course-txn-iso-1')
    const courseBuyerView = await app.inject({
      method: 'GET', url: `/api/v1/public/articles/${premId}`, headers: { authorization: `Bearer ${courseBuyer.token}` },
    })
    expect(courseBuyerView.json().article.unlocked).toBe(false)
    expect(courseBuyerView.json().article.contentHtml).toBe('')

    // 编辑切换精品标记立即影响公开访问，且写入 article.update 审计
    const toFree = await adminPatch(`/api/v1/admin/content/articles/${premId}`, { isPremium: false })
    expect(toFree.statusCode).toBe(200)
    expect(toFree.json().article.isPremium).toBe(false)
    const nowPublic = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${premId}` })
    expect(nowPublic.json().article.unlocked).toBe(true)
    expect(nowPublic.json().article.contentHtml).toContain(SECRET)
    await adminPatch(`/api/v1/admin/content/articles/${premId}`, { isPremium: true })
    expect((await app.inject({ method: 'GET', url: `/api/v1/public/articles/${premId}` })).json().article.unlocked).toBe(false)
    const updateAudit = await db.prisma.auditLog.findFirst({ where: { action: 'article.update', targetId: premId } })
    expect(updateAudit).not.toBeNull()

    // 退款后重锁
    const refund = await app.inject({
      method: 'POST', url: `/api/v1/admin/billing/orders/${pendingOrderId}/refund`,
      headers: { authorization: `Bearer ${adminToken}` }, payload: { reason: '测试退款回收精品权益' },
    })
    expect(refund.statusCode).toBe(200)
    expect((await authGet()).json().article.unlocked).toBe(false)

    // all_access 套餐同样解锁 learn:premium
    const allPlan = await adminPost('/api/v1/admin/billing/plans', {
      code: 'all_access_prem', name: '全站会员', priceCents: 39900, durationDays: 30, features: ['all_access'],
    })
    await buyAndPay(token, allPlan.json().plan.id, 'all-txn-1')
    expect((await authGet()).json().article.unlocked).toBe(true)

    // 过期 learn:premium 权益不解锁
    const expiredUser = await createUserWithToken('13911110003')
    await db.prisma.entitlement.create({
      data: {
        userId: expiredUser.userId, featureCode: 'learn:premium', status: 'ACTIVE',
        startsAt: new Date(Date.now() - 10 * 86400000), endsAt: new Date(Date.now() - 60000),
      },
    })
    const expiredView = await app.inject({
      method: 'GET', url: `/api/v1/public/articles/${premId}`, headers: { authorization: `Bearer ${expiredUser.token}` },
    })
    expect(expiredView.json().article.unlocked).toBe(false)
    expect(expiredView.json().article.contentHtml).toBe('')

    const del = await app.inject({ method: 'DELETE', url: `/api/v1/admin/content/articles/${freeId}`, headers: { authorization: `Bearer ${adminToken}` } })
    expect(del.statusCode).toBe(200)
    const delAudit = await db.prisma.auditLog.findFirst({ where: { action: 'article.delete', targetId: freeId } })
    expect(delAudit).not.toBeNull()
  })

  it('orders public articles and courses deterministically by id tie-breaker across pages without duplicates', async () => {
    const fixedDate = new Date('2026-12-20T08:00:00.000Z')
    const articleIds = ['zz_tie_art_05', 'zz_tie_art_04', 'zz_tie_art_03', 'zz_tie_art_02', 'zz_tie_art_01']
    for (const id of articleIds) {
      await db.prisma.article.create({
        data: {
          id, category: 'MECHANISM', title: `同分文章 ${id}`, contentHtml: `<p>${id}</p>`,
          status: 'PUBLISHED', sort: 42, isFeatured: false, publishedAt: fixedDate,
        },
      })
    }
    const courseIds = ['zz_tie_course_05', 'zz_tie_course_04', 'zz_tie_course_03', 'zz_tie_course_02', 'zz_tie_course_01']
    for (const id of courseIds) {
      await db.prisma.course.create({
        data: { id, title: `同分课程 ${id}`, isFree: true, status: 'PUBLISHED', sort: 42, createdAt: fixedDate },
      })
    }

    const seenArticles: string[] = []
    for (let page = 1; page <= 3; page++) {
      const res = await app.inject({ method: 'GET', url: `/api/v1/public/articles?category=MECHANISM&keyword=同分文章&page=${page}&pageSize=2` })
      expect(res.statusCode).toBe(200)
      expect(res.json().total).toBe(5)
      seenArticles.push(...res.json().items.map((i: { id: string }) => i.id))
    }
    expect(new Set(seenArticles).size).toBe(5)
    expect([...seenArticles].sort()).toEqual([...articleIds].sort())
    // 同 sort、同 publishedAt、同 isFeatured 时按 id 升序稳定排列（插入序故意为逆序）
    expect(seenArticles).toEqual([...articleIds].sort())

    const seenCourses: string[] = []
    for (let page = 1; page <= 3; page++) {
      const res = await app.inject({ method: 'GET', url: `/api/v1/public/courses?keyword=同分课程&page=${page}&pageSize=2` })
      expect(res.statusCode).toBe(200)
      seenCourses.push(...res.json().items.map((i: { id: string }) => i.id))
    }
    expect(new Set(seenCourses).size).toBe(5)
    expect(seenCourses).toEqual([...courseIds].sort())
  })

  it('treats tokenVersion-revoked tokens as guest for premium articles and paid course lessons', async () => {
    const ARTICLE_SECRET = 'REVOKED_TOKEN_SECRET_9911'
    const LESSON_SECRET = 'REVOKED_LESSON_NOTE_9911'
    const PAID_VIDEO = 'https://cdn.example.com/paid-revoke-9911.mp4'

    const artRes = await adminPost('/api/v1/admin/content/articles', {
      category: 'LEARN', title: '令牌吊销测试精品专栏', contentHtml: `<p>${ARTICLE_SECRET}</p>`,
      isPremium: true, status: 'PUBLISHED',
    })
    expect(artRes.statusCode).toBe(201)
    const premId = artRes.json().article.id as string

    const courseRes = await adminPost('/api/v1/admin/content/courses', {
      title: '令牌吊销测试付费课', isFree: false, priceCents: 19900, status: 'PUBLISHED',
      lessons: [
        { title: '试看公开课', videoUrl: 'https://cdn.example.com/free-preview-9911.mp4', content: '<p>公开试看</p>', isFree: true, sort: 0 },
        { title: '付费正课', videoUrl: PAID_VIDEO, content: `<p>${LESSON_SECRET}</p>`, isFree: false, sort: 1 },
      ],
    })
    expect(courseRes.statusCode).toBe(201)
    const courseId = courseRes.json().course.id as string

    const planRes = await adminPost('/api/v1/admin/billing/plans', {
      code: 'revoke_plan_9911', name: '吊销测试套餐', priceCents: 19900, durationDays: 30,
      features: ['learn:premium', `course:${courseId}`],
    })
    expect(planRes.statusCode).toBe(201)
    const planId = planRes.json().plan.id as string

    const { userId, token: token1 } = await createUserWithToken('13922220091')
    await buyAndPay(token1, planId, 'txn-revoke-9911')

    const auth1 = { authorization: `Bearer ${token1}` }
    const beforeArt = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${premId}`, headers: auth1 })
    expect(beforeArt.json().article.unlocked).toBe(true)
    expect(beforeArt.json().article.contentHtml).toContain(ARTICLE_SECRET)
    const beforeCourse = await app.inject({ method: 'GET', url: `/api/v1/public/courses/${courseId}`, headers: auth1 })
    expect(beforeCourse.json().course.unlocked).toBe(true)
    const beforePaidLesson = beforeCourse.json().course.lessons.find((l: { isFree: boolean }) => !l.isFree)
    expect(beforePaidLesson.unlocked).toBe(true)
    expect(beforePaidLesson.videoUrl).toBe(PAID_VIDEO)
    expect(beforePaidLesson.content).toContain(LESSON_SECRET)

    // 课程子表按 sort 排序返回
    expect(beforeCourse.json().course.lessons.map((l: { sort: number }) => l.sort)).toEqual([0, 1])

    // 改密使 tokenVersion 递增、token1 在受保护接口已 401
    const changePw = await app.inject({
      method: 'POST', url: '/api/v1/auth/change-password', headers: auth1,
      payload: { oldPassword: 'UserPass123!', newPassword: 'UserPass456!' },
    })
    expect(changePw.statusCode).toBe(200)
    const token2 = changePw.json().token as string
    expect(token2).toBeTruthy()
    const oldProtected = await app.inject({ method: 'GET', url: '/api/v1/orders/mine', headers: auth1 })
    expect(oldProtected.statusCode).toBe(401)

    // 新 token 仍解锁
    const auth2 = { authorization: `Bearer ${token2}` }
    const newArt = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${premId}`, headers: auth2 })
    expect(newArt.json().article.unlocked).toBe(true)
    expect(newArt.json().article.contentHtml).toContain(ARTICLE_SECRET)
    const newCourse = await app.inject({ method: 'GET', url: `/api/v1/public/courses/${courseId}`, headers: auth2 })
    expect(newCourse.json().course.unlocked).toBe(true)

    // 已吊销旧 token1 在公开详情按游客处理：HTTP 200 但锁定且正文/付费课时零泄漏
    const revokedArt = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${premId}`, headers: auth1 })
    expect(revokedArt.statusCode).toBe(200)
    expect(revokedArt.json().article.unlocked).toBe(false)
    expect(revokedArt.json().article.contentHtml).toBe('')
    expect(JSON.stringify(revokedArt.json())).not.toContain(ARTICLE_SECRET)

    const revokedCourse = await app.inject({ method: 'GET', url: `/api/v1/public/courses/${courseId}`, headers: auth1 })
    expect(revokedCourse.statusCode).toBe(200)
    expect(revokedCourse.json().course.unlocked).toBe(false)
    const revokedPaidLesson = revokedCourse.json().course.lessons.find((l: { isFree: boolean }) => !l.isFree)
    expect(revokedPaidLesson.unlocked).toBe(false)
    expect(revokedPaidLesson.videoUrl).toBe('')
    expect(revokedPaidLesson.content).toBe('')
    expect(JSON.stringify(revokedCourse.json())).not.toContain(LESSON_SECRET)
    expect(JSON.stringify(revokedCourse.json())).not.toContain(PAID_VIDEO)

    // 后台重置密码再次吊销 token2，token2 同样不得继续解锁
    const resetRes = await adminPost(`/api/v1/admin/users/${userId}/reset-password`, { newPassword: 'AdminReset789!' })
    expect(resetRes.statusCode).toBe(200)
    const revokedArt2 = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${premId}`, headers: auth2 })
    expect(revokedArt2.statusCode).toBe(200)
    expect(revokedArt2.json().article.unlocked).toBe(false)
    expect(JSON.stringify(revokedArt2.json())).not.toContain(ARTICLE_SECRET)

    // 公开课程分页响应补齐 page/pageSize 增量字段
    const courseList = await app.inject({ method: 'GET', url: '/api/v1/public/courses?page=2&pageSize=5' })
    expect(courseList.statusCode).toBe(200)
    expect(courseList.json().page).toBe(2)
    expect(courseList.json().pageSize).toBe(5)
  })
})
