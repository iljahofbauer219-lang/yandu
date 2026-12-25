import { randomBytes } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authenticate, requirePermissions } from '../../auth/guards.js'
import { writeAudit } from '../audit.js'
import { ALL_ACCESS_FEATURE } from './access.js'
import { ManualPaymentProvider, type PaymentProvider } from './paymentProvider.js'

export const FEATURE_CATALOG = [
  { code: ALL_ACCESS_FEATURE, name: '全站付费内容通看（VIP 权益）' },
  { code: 'learn:premium', name: '学习网精品专栏阅读权限' },
]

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

export async function registerBillingRoutes(app: FastifyInstance, provider: PaymentProvider = new ManualPaymentProvider()) {
  app.get('/public/plans', async () => {
    const plans = await app.prisma.plan.findMany({ where: { active: true }, orderBy: [{ sort: 'asc' }, { priceCents: 'asc' }] })
    return { plans, featureCatalog: FEATURE_CATALOG }
  })

  app.post('/orders', { preHandler: authenticate }, async (req, reply) => {
    const { planId } = z.object({ planId: z.string().min(1) }).parse(req.body)
    const plan = await app.prisma.plan.findUnique({ where: { id: planId } })
    if (!plan || !plan.active) return reply.code(400).send({ message: '套餐不存在或已下架' })
    const orderNo = `N${new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14)}${randomBytes(4).toString('hex').toUpperCase()}`
    const order = await app.prisma.order.create({
      data: {
        orderNo,
        userId: req.currentUser!.id,
        planId: plan.id,
        amountCents: plan.priceCents,
        currency: plan.currency,
        status: 'PENDING',
      },
      include: { plan: { select: { id: true, name: true, code: true, durationDays: true, features: true } } },
    })
    const payment = await provider.createPayment({
      orderNo,
      amountCents: order.amountCents,
      currency: order.currency,
      subject: plan.name,
    })
    return reply.code(201).send({ order, payment })
  })

  app.get('/orders/mine', { preHandler: authenticate }, async (req) => {
    const orders = await app.prisma.order.findMany({
      where: { userId: req.currentUser!.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { plan: { select: { id: true, name: true, code: true, durationDays: true, features: true } } },
    })
    return { orders }
  })

  app.post('/orders/:id/cancel', { preHandler: authenticate }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const order = await app.prisma.order.findFirst({ where: { id, userId: req.currentUser!.id } })
    if (!order) return reply.code(404).send({ message: '订单不存在' })
    if (order.status !== 'PENDING') return reply.code(400).send({ message: '只有待支付订单可取消' })
    await app.prisma.order.update({ where: { id }, data: { status: 'CANCELLED' } })
    return { ok: true }
  })

  app.get('/entitlements/mine', { preHandler: authenticate }, async (req) => {
    const entitlements = await app.prisma.entitlement.findMany({
      where: { userId: req.currentUser!.id },
      orderBy: { createdAt: 'desc' },
    })
    return { entitlements }
  })

  // ---------- 后台套餐与订单管理 ----------
  app.get('/admin/billing/plans', { preHandler: requirePermissions('plan:manage') }, async () => {
    const plans = await app.prisma.plan.findMany({ orderBy: [{ sort: 'asc' }, { createdAt: 'asc' }] })
    return { plans, featureCatalog: FEATURE_CATALOG }
  })

  app.post('/admin/billing/plans', { preHandler: requirePermissions('plan:manage') }, async (req, reply) => {
    const body = planWriteSchema.parse(req.body)
    const exists = await app.prisma.plan.findUnique({ where: { code: body.code } })
    if (exists) return reply.code(409).send({ message: '套餐编码已存在' })
    const plan = await app.prisma.plan.create({ data: body })
    await writeAudit(app.prisma, { actorId: req.currentUser!.id, action: 'plan.create', targetType: 'plan', targetId: plan.id, ip: req.ip })
    return reply.code(201).send({ plan })
  })

  app.patch('/admin/billing/plans/:id', { preHandler: requirePermissions('plan:manage') }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const body = planWriteSchema.partial().omit({ code: true }).parse(req.body)
    const plan = await app.prisma.plan.update({ where: { id }, data: body }).catch(() => null)
    if (!plan) return reply.code(404).send({ message: '套餐不存在' })
    return { plan }
  })

  app.get('/admin/billing/orders', { preHandler: requirePermissions('order:manage') }, async (req) => {
    const q = req.query as { status?: string; keyword?: string }
    const orders = await app.prisma.order.findMany({
      where: {
        ...(q.status === 'PENDING' || q.status === 'PAID' || q.status === 'CANCELLED' || q.status === 'REFUNDED' ? { status: q.status } : {}),
        ...(q.keyword ? { OR: [{ orderNo: { contains: q.keyword } }, { user: { phone: { contains: q.keyword } } }] } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        user: { select: { id: true, phone: true, nickname: true } },
        plan: { select: { id: true, name: true, code: true, durationDays: true, features: true } },
      },
    })
    return { orders }
  })

  app.post('/admin/billing/orders/:id/mark-paid', { preHandler: requirePermissions('order:manage') }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const { transactionRef } = z.object({ transactionRef: z.string().trim().max(120).default('') }).parse(req.body ?? {})
    const order = await app.prisma.order.findUnique({
      where: { id },
      include: { plan: true },
    })
    if (!order) return reply.code(404).send({ message: '订单不存在' })
    if (order.status === 'PAID') return { order, alreadyPaid: true }
    if (order.status !== 'PENDING') return reply.code(400).send({ message: '只有待支付订单可确认收款' })

    const now = new Date()
    const updated = await app.prisma.$transaction(async (tx) => {
      const paid = await tx.order.update({
        where: { id },
        data: {
          status: 'PAID',
          paidAt: now,
          channel: 'manual',
          channelTradeNo: transactionRef || `manual-${order.orderNo}`,
        },
        include: { plan: { select: { id: true, name: true, code: true, features: true, durationDays: true } } },
      })
      for (const featureCode of paid.plan.features) {
        const existing = await tx.entitlement.findUnique({
          where: { userId_featureCode: { userId: order.userId, featureCode } },
        })
        const baseMs = existing && existing.status === 'ACTIVE' && existing.endsAt && existing.endsAt.getTime() > now.getTime()
          ? existing.endsAt.getTime()
          : now.getTime()
        const endsAt = new Date(baseMs + paid.plan.durationDays * 24 * 3600 * 1000)
        await tx.entitlement.upsert({
          where: { userId_featureCode: { userId: order.userId, featureCode } },
          update: { status: 'ACTIVE', startsAt: now, endsAt, planId: paid.planId, orderId: paid.id },
          create: { userId: order.userId, featureCode, startsAt: now, endsAt, planId: paid.planId, orderId: paid.id, status: 'ACTIVE' },
        })
      }
      return paid
    })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'order.mark_paid', targetType: 'order', targetId: id, detail: { orderNo: order.orderNo }, ip: req.ip,
    })
    return { order: updated }
  })

  app.post('/admin/billing/orders/:id/refund', { preHandler: requirePermissions('order:manage') }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const order = await app.prisma.order.findUnique({ where: { id } })
    if (!order) return reply.code(404).send({ message: '订单不存在' })
    if (order.status !== 'PAID') return reply.code(400).send({ message: '只有已支付订单可退款登记' })
    const updated = await app.prisma.$transaction(async (tx) => {
      const r = await tx.order.update({ where: { id }, data: { status: 'REFUNDED' } })
      await tx.entitlement.updateMany({ where: { orderId: id, status: 'ACTIVE' }, data: { status: 'REVOKED' } })
      return r
    })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id, action: 'order.refund', targetType: 'order', targetId: id, detail: { orderNo: order.orderNo }, ip: req.ip,
    })
    return { order: updated }
  })
}
