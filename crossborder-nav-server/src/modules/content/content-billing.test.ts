import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../../app.js'
import { DevEchoSmsSender } from '../../sms/sender.js'
import { startTestDb } from '../../test/pgHarness.js'

let db: Awaited<ReturnType<typeof startTestDb>>
let app: FastifyInstance
let sms: DevEchoSmsSender
let adminToken = ''
let userToken = ''

beforeAll(async () => {
  db = await startTestDb()
  sms = new DevEchoSmsSender()
  app = await buildApp({
    config: {
      DATABASE_URL: db.databaseUrl, HOST: '127.0.0.1', PORT: 8790,
      JWT_SECRET: 'test-secret-0123456789abcdef', JWT_EXPIRES_IN: '7d', NODE_ENV: 'test',
      ALIYUN_SMS_ACCESS_KEY_ID: '', ALIYUN_SMS_ACCESS_KEY_SECRET: '', ALIYUN_SMS_SIGN_NAME: '', ALIYUN_SMS_TEMPLATE_CODE: '',
    },
    prisma: db.prisma,
    smsSender: sms,
  })
  await app.ready()
  adminToken = (await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: '13800000001', password: 'Admin12345!' } })).json().token

  await app.inject({ method: 'POST', url: '/api/v1/auth/sms-code', payload: { phone: '13800138009', scene: 'REGISTER' } })
  userToken = (await app.inject({
    method: 'POST', url: '/api/v1/auth/register',
    payload: { phone: '13800138009', code: sms.lastSent.at(-1)!.code, password: 'BuyerPass123!' },
  })).json().token
})

afterAll(async () => {
  await app.close()
  await db.close()
})

describe('content publish + sanitize + paid course gating + billing preparation', () => {
  it('publishes NEWS/MECHANISM articles with HTML sanitized and draft hidden', async () => {
    const draft = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/content/articles',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        category: 'NEWS',
        title: '草稿资讯不公开',
        contentHtml: '<p>draft body</p>',
        status: 'DRAFT',
      },
    })
    expect(draft.statusCode).toBe(201)

    const pub = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/content/articles',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        category: 'MECHANISM',
        title: '亚马逊平台机制详解',
        summary: '平台机制正文',
        contentHtml: '<h2>标题</h2><script>alert(1)</script><p onclick="steal()">正文<a href="javascript:alert(2)">链接</a><a href="https://example.com">官网</a></p>',
        tags: ['亚马逊', '机制'],
        status: 'PUBLISHED',
      },
    })
    expect(pub.statusCode).toBe(201)
    const html = pub.json().article.contentHtml as string
    expect(html).not.toContain('<script')
    expect(html).not.toContain('onclick')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('https://example.com')

    const list = await app.inject({ method: 'GET', url: '/api/v1/public/articles?category=MECHANISM' })
    expect(list.json().total).toBe(1)
    expect(list.json().items[0].title).toBe('亚马逊平台机制详解')
    expect(list.json().items[0].contentHtml).toBeUndefined()

    const detail = await app.inject({ method: 'GET', url: `/api/v1/public/articles/${pub.json().article.id}` })
    expect(detail.statusCode).toBe(200)
  })

  it('gates paid course videos by entitlement and unlocks them via manual-paid order -> refund revokes', async () => {
    const courseRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/content/courses',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        title: 'TikTok 进阶投流课', isFree: false, priceCents: 9900, status: 'PUBLISHED',
        lessons: [
          { title: '免费试看', videoUrl: 'https://cdn.example.com/free.mp4', isFree: true, sort: 0 },
          { title: '付费正课', videoUrl: 'https://cdn.example.com/paid.mp4', isFree: false, sort: 1 },
        ],
      },
    })
    expect(courseRes.statusCode).toBe(201)
    const courseId = courseRes.json().course.id as string

    // 未登录/未购买只能看免费试看
    const guestView = await app.inject({ method: 'GET', url: `/api/v1/public/courses/${courseId}` })
    const gLessons = guestView.json().course.lessons
    expect(gLessons[0].videoUrl).toBe('https://cdn.example.com/free.mp4')
    expect(gLessons[1].videoUrl).toBe('')
    expect(gLessons[1].unlocked).toBe(false)

    // 创建套餐（含 all_access 权益），用户下单金额为服务端套餐价
    const planRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/billing/plans',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { code: 'vip_month', name: '月度会员', description: '全站通看', priceCents: 29900, durationDays: 30, features: ['all_access'] },
    })
    expect(planRes.statusCode).toBe(201)
    const planId = planRes.json().plan.id as string

    const orderRes = await app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      headers: { authorization: `Bearer ${userToken}` },
      payload: { planId },
    })
    expect(orderRes.statusCode).toBe(201)
    expect(orderRes.json().order.amountCents).toBe(29900)
    expect(orderRes.json().payment.mode).toBe('manual')
    expect(orderRes.json().payment.instructions).toContain('未接入真实在线扣费')
    const orderId = orderRes.json().order.id as string

    // 未支付前仍锁定
    const stillLocked = await app.inject({ method: 'GET', url: `/api/v1/public/courses/${courseId}`, headers: { authorization: `Bearer ${userToken}` } })
    expect(stillLocked.json().course.lessons[1].videoUrl).toBe('')

    // 管理员确认收款 -> 发放权益 -> 解锁
    const markPaid = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/billing/orders/${orderId}/mark-paid`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { transactionRef: 'manual-ref-1' },
    })
    expect(markPaid.statusCode).toBe(200)
    expect(markPaid.json().order.status).toBe('PAID')

    const unlocked = await app.inject({ method: 'GET', url: `/api/v1/public/courses/${courseId}`, headers: { authorization: `Bearer ${userToken}` } })
    expect(unlocked.json().course.lessons[1].videoUrl).toBe('https://cdn.example.com/paid.mp4')

    // 退款 -> 收回权益 -> 重新锁定
    const refund = await app.inject({ method: 'POST', url: `/api/v1/admin/billing/orders/${orderId}/refund`, headers: { authorization: `Bearer ${adminToken}` } })
    expect(refund.statusCode).toBe(200)
    const relocked = await app.inject({ method: 'GET', url: `/api/v1/public/courses/${courseId}`, headers: { authorization: `Bearer ${userToken}` } })
    expect(relocked.json().course.lessons[1].videoUrl).toBe('')
  })
})
