import type { CollectedSupplyProduct } from './contracts'

/** 取首个非空白字符串（trim 后），用于采集时间等回退 */
export function firstNonEmptyText(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

/** 采集人展示口径：有真实记录显示原值，无据恒显示「未记录」，不编造也不回退「—」 */
export function collectorDisplayText(...values: unknown[]): string {
  return firstNonEmptyText(...values) || '未记录'
}

/**
 * 三卡事实展示非空合并：参数数组按优先级从高到低排列，每个字段取首个非空值。
 * undefined / null / '' 视为空跳过；0（如可售库存为 0）与 false 属于有效值保留。
 */
export function mergeSupplyDisplayFacts(
  ...sources: Array<Partial<CollectedSupplyProduct> | undefined | null>
): Partial<CollectedSupplyProduct> {
  const result: Record<string, unknown> = {}
  const keys = new Set<string>()
  for (const source of sources) {
    if (!source) continue
    for (const key of Object.keys(source)) keys.add(key)
  }
  for (const key of keys) {
    for (const source of sources) {
      if (!source) continue
      const value = (source as Record<string, unknown>)[key]
      if (value === undefined || value === null || value === '') continue
      result[key] = value
      break
    }
  }
  return result as Partial<CollectedSupplyProduct>
}
