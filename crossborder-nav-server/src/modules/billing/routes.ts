import { randomBytes } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authenticate, requirePermissions } from '../../auth/guards.js'
import { createRateLimiter } from '../../auth/rateLimit.js'
import { writeAudit } from '../audit.js'
import { ALL_ACCESS_FEATURE } from './access.js'
import { recomputeEntitlementForFeature } from './entitlements.js'
import { ManualPaymentProvider, type PaymentProvider } from './paymentProvider.js'

export const FEATURE_CATALOG = [
  { code: ALL_ACCESS_FEATURE, name: '全站付费内容通看（VIP 权益）' },
  { code: 'learn:premium', name: '学习网精品专栏阅读权限' },
]

const planOrderSelect = { id: true, name: true, code: true, durationDays: true, features: true } as const
const DUPLICATE_PENDING_MESSAGE = '您已有该套餐的待支付订单，请在下方「我的订单」中取消旧单或联系管理员确认收款'

const orderStatusSchema = z.preprocess(
  (v) => (v === '' || v === undefined || v === null ? undefined : v),
  z.enum(['PENDING', 'PAID', 'CANCELLED', 'REFUNDED']).optional(),
)

const pageQueryFields = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
}

const planWriteSchema = z.object({
  code: z.string().regex(/^[a-z][a-z0-9_]{1,30}$/, '套餐编码须为小写字母/数字/下划线'),
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(300).default(''),
  priceCents: z.number().int().min(0),
  currency: z.string().length(3).default('CNY'),
  durationDays: z.number().int().min(1).max(3650),
  features: z.array(z.string().min(1).max(60)).max(20).min(1),
  active: z.boolean().default(true),
  sort: z.number().int().min(0).default(0),
})

async function buildFeatureCatalog(prisma: FastifyInstance['prisma']) {
  const courses = await prisma.course.findMany({
    where: { status: 'PUBLISHED' },
    select: { id: true, title: true },
    orderBy: [{ sort: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
    take: 200,
  })
  return [
    ...FEATURE_CATALOG,
    ...courses.map((c) => ({ code: `course:${c.id}`, name: `课程解锁：${c.title}` })),
  ]
}

async function validateFeatureCodes(prisma: FastifyInstance['prisma'], codes: string[]): Promise<{ ok: true; features: string[] } | { ok: false; message: string }> {
  const unique = [...new Set(codes)]
  const baseCodes = new Set(FEATURE_CATALOG.map((f) => f.code))
  const courseIds: string[] = []
  for (const code of unique) {
    if (baseCodes.has(code)) continue
    if (code.startsWith('course:') && code.length > 'course:'.length) {
      courseIds.push(code.slice('course:'.length))
      continue
    }
    return { ok: false, message: `包含不支持的权益编码：${code}` }
  }
  if (courseIds.length > 0) {
    const count = await prisma.course.count({ where: { id: { in: courseIds } } })
    if (count !== courseIds.length) return { ok: false, message: '包含不存在的课程权益编码' }
  }
  return { ok: true, features: unique }
}

export async function registerBillingRoutes(app: FastifyInstance, provider: PaymentProvider = new ManualPaymentProvider()) {
  const orderCreateLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 })

  app.get('/public/plans', async () => {
    const [plans, featureCatalog] = await Promise.all([
      app.prisma.plan.findMany({ where: { active: true }, orderBy: [{ sort: 'asc' }, { priceCents: 'asc' }, { id: 'asc' }] }),
      buildFeatureCatalog(app.prisma),
    ])
    return { plans, featureCatalog }
  })

  app.post('/orders', { preHandler: authenticate }, async (req, reply) => {
    const userId = req.currentUser!.id
    const limitCheck = orderCreateLimiter.check(userId)
    if (!limitCheck.allowed) {
      return reply.code(429).send({ message: `下单过于频繁，请 ${limitCheck.retryAfterSec} 秒后再试`, retryAfterSec: limitCheck.retryAfterSec })
    }
    const { planId } = z.object({ planId: z.string().min(1) }).parse(req.body)
    const plan = await app.prisma.plan.findUnique({ where: { id: planId } })
    if (!plan || !plan.active) return reply.code(400).send({ message: '套餐不存在或已下架' })

    const existingPending = await app.prisma.order.findFirst({
      where: { userId, planId: plan.id, status: 'PENDING' },
      select: { id: true },
    })
    if (existingPending) {
      return reply.code(409).send({
        message: DUPLICATE_PENDING_MESSAGE,
        orderId: existingPending.id,
      })
    }

    orderCreateLimiter.hit(userId)
    const orderNo = `N${new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14)}${randomBytes(4).toString('hex').toUpperCase()}`
    let order
    try {
      order = await app.prisma.order.create({
        data: {
          orderNo,
          userId,
          planId: plan.id,
          amountCents: plan.priceCents,
          currency: plan.currency,
          status: 'PENDING',
        },
        include: { plan: { select: planOrderSelect } },
      })
    } catch (err) {
      if ((err as { code?: string }).code === 'P2002') {
        const pending = await app.prisma.order.findFirst({
          where: { userId, planId: plan.id, status: 'PENDING' },
          select: { id: true },
        })
        return reply.code(409).send({
          message: DUPLICATE_PENDING_MESSAGE,
          ...(pending ? { orderId: pending.id } : {}),
        })
      }
      throw err
    }
    const payment = await provider.createPayment({
      orderNo,
      amountCents: order.amountCents,
      currency: order.currency,
      subject: plan.name,
    })
    return reply.code(201).send({ order, payment })
  })

  app.get('/orders/mine', { preHandler: authenticate }, async (req) => {
    const q = z.object(pageQueryFields).parse(req.query)
    const where = { userId: req.currentUser!.id }
    const [total, orders] = await Promise.all([
      app.prisma.order.count({ where }),
      app.prisma.order.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        include: { plan: { select: planOrderSelect } },
      }),
    ])
    return { orders, total, page: q.page, pageSize: q.pageSize }
  })

  app.post('/orders/:id/cancel', { preHandler: authenticate }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const userId = req.currentUser!.id
    const updated = await app.prisma.order.updateMany({
      where: { id, userId, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    })
    if (updated.count !== 1) {
      const existing = await app.prisma.order.findFirst({ where: { id, userId }, select: { id: true } })
      if (!existing) return reply.code(404).send({ message: '订单不存在' })
      return reply.code(400).send({ message: '只有待支付订单可取消' })
    }
    const cancelled = await app.prisma.order.findUnique({
      where: { id },
      select: { orderNo: true, amountCents: true, plan: { select: { name: true } } },
    })
    await writeAudit(app.prisma, {
      actorId: userId,
      action: 'order.cancel',
      targetType: 'order',
      targetId: id,
      detail: {
        orderNo: cancelled?.orderNo ?? '',
        planName: cancelled?.plan.name ?? '',
        amountCents: cancelled?.amountCents ?? 0,
        via: 'user',
      },
      ip: req.ip,
    })
    return { ok: true }
  })

  app.get('/entitlements/mine', { preHandler: authenticate }, async (req) => {
    const now = new Date()
    const entitlements = await app.prisma.entitlement.findMany({
      where: { userId: req.currentUser!.id },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    })
    return {
      entitlements: entitlements.map((e) => ({
        ...e,
        status: e.status === 'ACTIVE' && e.endsAt && e.endsAt.getTime() <= now.getTime() ? 'EXPIRED' : e.status,
      })),
    }
  })

  // ---------- 后台套餐与订单管理 ----------
  app.get('/admin/billing/plans', { preHandler: requirePermissions('plan:manage') }, async () => {
    const [plans, featureCatalog] = await Promise.all([
      app.prisma.plan.findMany({ orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }] }),
      buildFeatureCatalog(app.prisma),
    ])
    return { plans, featureCatalog }
  })

  app.post('/admin/billing/plans', { preHandler: requirePermissions('plan:manage') }, async (req, reply) => {
    const body = planWriteSchema.parse(req.body)
    const checked = await validateFeatureCodes(app.prisma, body.features)
    if (!checked.ok) return reply.code(400).send({ message: checked.message })
    const exists = await app.prisma.plan.findUnique({ where: { code: body.code } })
    if (exists) return reply.code(409).send({ message: '套餐编码已存在' })
    let plan
    try {
      plan = await app.prisma.plan.create({ data: { ...body, features: checked.features } })
    } catch (err) {
      if ((err as { code?: string })?.code === 'P2002') return reply.code(409).send({ message: '套餐编码已存在' })
      throw err
    }
    await writeAudit(app.prisma, { actorId: req.currentUser!.id, action: 'plan.create', targetType: 'plan', targetId: plan.id, detail: { code: plan.code, features: plan.features }, ip: req.ip })
    return reply.code(201).send({ plan })
  })

  app.patch('/admin/billing/plans/:id', { preHandler: requirePermissions('plan:manage') }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const body = planWriteSchema.partial().omit({ code: true }).parse(req.body)
    const existing = await app.prisma.plan.findUnique({ where: { id } })
    if (!existing) return reply.code(404).send({ message: '套餐不存在' })
    let features: string[] | undefined
    if (body.features !== undefined) {
      const checked = await validateFeatureCodes(app.prisma, body.features)
      if (!checked.ok) return reply.code(400).send({ message: checked.message })
      features = checked.features
    }
    const plan = await app.prisma.plan.update({ where: { id }, data: { ...body, ...(features ? { features } : {}) } })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'plan.update', targetType: 'plan', targetId: id,
      detail: { code: plan.code, fields: Object.keys(body) }, ip: req.ip,
    })
    return { plan }
  })

  app.get('/admin/billing/orders', { preHandler: requirePermissions('order:manage') }, async (req) => {
    const q = z.object({
      status: orderStatusSchema,
      keyword: z.string().trim().max(80).default(''),
      ...pageQueryFields,
    }).parse(req.query)
    const where = {
      ...(q.status ? { status: q.status } : {}),
      ...(q.keyword
        ? {
            OR: [
              { orderNo: { contains: q.keyword, mode: 'insensitive' as const } },
              { user: { phone: { contains: q.keyword } } },
              { user: { nickname: { contains: q.keyword, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    }
    const [total, orders] = await Promise.all([
      app.prisma.order.count({ where }),
      app.prisma.order.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        include: {
          user: { select: { id: true, phone: true, nickname: true } },
          plan: { select: planOrderSelect },
        },
      }),
    ])
    return { orders, total, page: q.page, pageSize: q.pageSize }
  })

  app.post('/admin/billing/orders/:id/mark-paid', { preHandler: requirePermissions('order:manage') }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const { transactionRef } = z.object({ transactionRef: z.string().trim().max(120).default('') }).parse(req.body ?? {})
    const now = new Date()

    type MarkPaidOutcome =
      | { kind: 'paid'; order: { orderNo: string; channelTradeNo: string | null } }
      | { kind: 'already'; order: unknown }
      | { kind: 'error'; statusCode: number; message: string }

    let outcome: MarkPaidOutcome
    try {
      outcome = await app.prisma.$transaction(async (tx): Promise<MarkPaidOutcome> => {
        const existing = await tx.order.findUnique({ where: { id }, select: { id: true, orderNo: true } })
        if (!existing) return { kind: 'error', statusCode: 404, message: '订单不存在' }

        const claimed = await tx.order.updateMany({
          where: { id, status: 'PENDING' },
          data: {
            status: 'PAID',
            paidAt: now,
            channel: 'manual',
            channelTradeNo: transactionRef || `manual-${existing.orderNo}`,
          },
        })
        if (claimed.count !== 1) {
          const fresh = await tx.order.findUniqueOrThrow({ where: { id }, include: { plan: { select: planOrderSelect } } })
          if (fresh.status === 'PAID') return { kind: 'already', order: fresh }
          return { kind: 'error', statusCode: 400, message: '只有待支付订单可确认收款' }
        }

        const paidOrder = await tx.order.findUniqueOrThrow({ where: { id }, include: { plan: true } })
        const features = [...new Set(paidOrder.plan.features)]
        for (const featureCode of features) {
          await tx.entitlementGrant.create({
            data: {
              userId: paidOrder.userId,
              featureCode,
              orderId: paidOrder.id,
              days: paidOrder.plan.durationDays,
              paidAt: now,
            },
          })
        }
        for (const featureCode of features) {
          await recomputeEntitlementForFeature(tx, { userId: paidOrder.userId, featureCode, now })
        }
        const full = await tx.order.findUniqueOrThrow({ where: { id }, include: { plan: { select: planOrderSelect } } })
        return { kind: 'paid', order: full }
      })
    } catch (err) {
      if ((err as { code?: string })?.code === 'P2002') {
        return reply.code(409).send({ message: '该收款流水号已被其它订单使用，请核对是否重复收款' })
      }
      throw err
    }

    if (outcome.kind === 'error') return reply.code(outcome.statusCode).send({ message: outcome.message })
    if (outcome.kind === 'already') return { order: outcome.order, alreadyPaid: true }
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'order.mark_paid', targetType: 'order', targetId: id,
      detail: { orderNo: outcome.order.orderNo, channelTradeNo: outcome.order.channelTradeNo ?? '' }, ip: req.ip,
    })
    return { order: outcome.order }
  })

  app.post('/admin/billing/orders/:id/refund', { preHandler: requirePermissions('order:manage') }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const { reason } = z.object({ reason: z.string().trim().max(200).default('') }).parse(req.body ?? {})

    const outcome = await app.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id } })
      if (!order) return { ok: false as const, statusCode: 404, message: '订单不存在' }
      const marked = await tx.order.updateMany({ where: { id, status: 'PAID' }, data: { status: 'REFUNDED' } })
      if (marked.count !== 1) return { ok: false as const, statusCode: 400, message: '只有已支付订单可退款登记' }

      const now = new Date()
      const grants = await tx.entitlementGrant.findMany({ where: { orderId: id }, select: { featureCode: true } })
      await tx.entitlementGrant.deleteMany({ where: { orderId: id } })
      const featureCodes = [...new Set(grants.map((g) => g.featureCode))]
      for (const featureCode of featureCodes) {
        await recomputeEntitlementForFeature(tx, { userId: order.userId, featureCode, now })
      }
      const updated = await tx.order.findUniqueOrThrow({ where: { id }, include: { plan: { select: planOrderSelect } } })
      return { ok: true as const, order: updated, featureCodes }
    })

    if (!outcome.ok) return reply.code(outcome.statusCode).send({ message: outcome.message })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'order.refund', targetType: 'order', targetId: id,
      detail: { orderNo: outcome.order.orderNo, reason, revokedFeatures: outcome.featureCodes }, ip: req.ip,
    })
    return { order: outcome.order }
  })
}
