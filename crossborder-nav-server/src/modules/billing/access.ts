import type { PrismaClient } from '@prisma/client'

export const ALL_ACCESS_FEATURE = 'all_access'

export async function activeFeatureCodes(prisma: PrismaClient, userId: string | undefined): Promise<string[]> {
  if (!userId) return []
  const rows = await prisma.entitlement.findMany({
    where: {
      userId,
      status: 'ACTIVE',
      OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }],
    },
    select: { featureCode: true },
  })
  return rows.map((r) => r.featureCode)
}

export function canAccessPaidContent(features: string[], requiredFeature?: string): boolean {
  if (features.includes(ALL_ACCESS_FEATURE)) return true
  if (requiredFeature && features.includes(requiredFeature)) return true
  return false
}
