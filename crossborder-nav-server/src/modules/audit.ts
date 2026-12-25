import type { PrismaClient } from '@prisma/client'

export async function writeAudit(
  prisma: PrismaClient,
  entry: { actorId?: string; action: string; targetType?: string; targetId?: string; detail?: Record<string, unknown>; ip?: string },
) {
  await prisma.auditLog.create({
    data: {
      actorId: entry.actorId,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      detail: (entry.detail ?? {}) as never,
      ip: entry.ip,
    },
  })
}
