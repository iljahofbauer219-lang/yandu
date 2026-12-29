/**
 * 选品采集域工具函数：移植自 AppDatabase.ts 顶部私有函数。
 */

/** 候选图是否可用：必须是 http(s) 链接，且不是占位/懒加载/默认图 */
export function isUsableCandidateImage(value: string) {
  return /^https?:\/\//i.test(value) && !/(?:product_base|placeholder|default[-_]?image|loading|lazyload|blank|transparent|no[-_]?image)/i.test(value)
}

export interface CollectedMarkBackfillItem {
  url: string
  platformCode: string
  productId: string
  title: string
}

export interface CollectedMarkExistingRow {
  url: string
  platformCode: string
  deletedAt: string | null
}

/** 老 HISTORY 标记回填只补缺行：已有行（存活或软删）一律不动，避免软删同事在用的候选或复活已删候选 */
export function planCollectedMarksBackfill(existing: CollectedMarkExistingRow[], incoming: CollectedMarkBackfillItem[]) {
  const existingKeys = new Set(existing.map(row => `${row.platformCode}:${row.url}`))
  const seen = new Set<string>()
  const create: CollectedMarkBackfillItem[] = []
  let skipped = 0
  for (const item of incoming) {
    const key = `${item.platformCode}:${item.url}`
    if (existingKeys.has(key) || seen.has(key)) {
      skipped += 1
      continue
    }
    seen.add(key)
    create.push(item)
  }
  return { create, skipped }
}

/** 候选卡缺采集时间时从同 candidateKey 的采集记录回填最早真实采集时间；不改已有非空值、不原地修改入参 */
export function backfillSupplyCollectedAt<T extends { platformCode?: string; url: string; collectedAt?: string }>(
  products: T[],
  records: Array<{ candidateKey: string; collectedAt: string }>
): T[] {
  const earliest = new Map<string, string>()
  for (const record of records) {
    const at = record.collectedAt?.trim()
    if (!at || Number.isNaN(Date.parse(at))) continue
    const prev = earliest.get(record.candidateKey)
    if (!prev || Date.parse(at) < Date.parse(prev)) earliest.set(record.candidateKey, at)
  }
  return products.map(product => {
    if (product.collectedAt && product.collectedAt.trim()) return product
    const found = earliest.get(`${product.platformCode || ''}:${product.url}`)
    return found ? { ...product, collectedAt: found } : product
  })
}

export interface EliminationHistoryMergeRow {
  identityKey?: string
  sourceUrl: string
}

/** 历史淘汰合并规划：按 identityKey（非空）或 sourceUrl 幂等去重（含库内已存在与批内重复），保留原状态/操作人/时间字段不动 */
export function planEliminationHistoryMerge<T extends EliminationHistoryMergeRow>(
  existing: Array<{ identityKey?: string | null; sourceUrl?: string | null }>,
  incoming: T[]
): { toCreate: T[]; skipped: number } {
  const identityKeys = new Set(existing.map(row => row.identityKey).filter((value): value is string => Boolean(value)))
  const sourceUrls = new Set(existing.map(row => row.sourceUrl).filter((value): value is string => Boolean(value)))
  const toCreate: T[] = []
  let skipped = 0
  for (const row of incoming) {
    const keyHit = Boolean(row.identityKey && identityKeys.has(row.identityKey))
    const urlHit = Boolean(row.sourceUrl && sourceUrls.has(row.sourceUrl))
    if (keyHit || urlHit) {
      skipped += 1
      continue
    }
    if (row.identityKey) identityKeys.add(row.identityKey)
    if (row.sourceUrl) sourceUrls.add(row.sourceUrl)
    toCreate.push(row)
  }
  return { toCreate, skipped }
}
