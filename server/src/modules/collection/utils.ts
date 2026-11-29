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
