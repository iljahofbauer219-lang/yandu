import type { EbayItemSpecific } from './contracts'

export interface ContentPlanSource {
  sourceDescription: string
  itemSpecifics: Array<{ name: string; value: string }>
}

export function mergeMissingItemSpecifics(local: EbayItemSpecific[], latest: EbayItemSpecific[]): { items: EbayItemSpecific[]; changed: boolean } {
  const items = local.map(item => ({ ...item }))
  let changed = false
  for (const raw of latest) {
    const name = raw.name.trim()
    const value = raw.value.trim()
    if (!name || !value) continue
    const index = items.findIndex(item => item.name.trim().toLowerCase() === name.toLowerCase())
    if (index < 0) {
      items.push({ ...raw, name, value })
      changed = true
      continue
    }
    const current = items[index]
    if (current && !current.value.trim() && current.source !== 'MANUAL') {
      items[index] = { ...raw, name: current.name, value }
      changed = true
    }
  }
  return { items, changed }
}

// 生成/重新生成内容方案时优先采纳最新一次下载图文的事实；最新为空则保留本地快照事实
export function resolveContentPlanSource(local: ContentPlanSource, latest: ContentPlanSource | null): { source: ContentPlanSource; refreshed: boolean } {
  if (!latest) return { source: local, refreshed: false }
  const sourceDescription = latest.sourceDescription.trim() ? latest.sourceDescription : local.sourceDescription
  const itemSpecifics = latest.itemSpecifics.length ? latest.itemSpecifics : local.itemSpecifics
  const refreshed = Boolean(latest.sourceDescription.trim()) || latest.itemSpecifics.length > 0
  return { source: { sourceDescription, itemSpecifics }, refreshed }
}
