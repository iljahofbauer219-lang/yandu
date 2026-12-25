import type { Prisma } from '@prisma/client'

export const DAY_MS = 24 * 3600 * 1000

export async function recomputeEntitlementForFeature(
  tx: Prisma.TransactionClient,
  input: { userId: string; featureCode: string; now: Date },
) {
  const grants = await tx.entitlementGrant.findMany({
    where: { userId: input.userId, featureCode: input.featureCode },
    orderBy: [{ paidAt: 'asc' }, { id: 'asc' }],
  })
  if (grants.length === 0) {
    await tx.entitlement.deleteMany({ where: { userId: input.userId, featureCode: input.featureCode } })
    return null
  }
  let cursorMs = 0
  let firstStartMs = 0
  grants.forEach((g, idx) => {
    const startMs = cursorMs > g.paidAt.getTime() ? cursorMs : g.paidAt.getTime()
    if (idx === 0) firstStartMs = startMs
    cursorMs = startMs + g.days * DAY_MS
  })
  const endsAt = new Date(cursorMs)
  const status = endsAt.getTime() <= input.now.getTime() ? 'EXPIRED' : 'ACTIVE'
  const last = grants[grants.length - 1]
  const lastOrder = await tx.order.findUniqueOrThrow({ where: { id: last.orderId }, select: { planId: true } })
  return tx.entitlement.upsert({
    where: { userId_featureCode: { userId: input.userId, featureCode: input.featureCode } },
    create: {
      userId: input.userId,
      featureCode: input.featureCode,
      planId: lastOrder.planId,
      orderId: last.orderId,
      startsAt: new Date(firstStartMs),
      endsAt,
      status,
    },
    update: {
      planId: lastOrder.planId,
      orderId: last.orderId,
      startsAt: new Date(firstStartMs),
      endsAt,
      status,
    },
  })
}
