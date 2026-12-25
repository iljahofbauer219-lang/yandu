export const DEV_RULES_DIR = 'docs/dev-rules'

export interface DevRuleRegistryEntry {
  pageKey: string
  fileName: string
  relativePath: string
  label: string
}

export const DEV_RULE_REGISTRY: Record<string, DevRuleRegistryEntry> = {
  'ebay-title': {
    pageKey: 'ebay-title',
    fileName: 'ebay-title.md',
    relativePath: 'docs/dev-rules/ebay-title.md',
    label: 'AI跨境（eBay平台）→ AI优化 → 标题优化'
  }
}

export interface DevRuleLocation {
  page: string
  ebayTab?: string | null
  optimizeMode?: string | null
}

export function resolveDevRuleKey(location: DevRuleLocation): string | null {
  if (location.page === 'ebay' && location.ebayTab === 'optimize' && location.optimizeMode === 'title') return 'ebay-title'
  return null
}

export function devRuleFileName(pageKey: unknown): string {
  if (typeof pageKey !== 'string' || !pageKey) throw new Error('无效的开发规则页面标识')
  const entry = DEV_RULE_REGISTRY[pageKey]
  if (!entry || !/^[a-z0-9][a-z0-9-]*\.md$/.test(entry.fileName)) {
    throw new Error('本页暂未配置开发规则')
  }
  return entry.fileName
}

export interface DevRuleDocument {
  pageKey: string
  fileName: string
  relativePath: string
  content: string
  exists: boolean
  updatedAt: string | null
}

export interface DevRuleSectionSaveResult extends DevRuleDocument {
  ok: boolean
  sectionIndex: number
}

export interface DevRuleAppendResult extends DevRuleDocument {
  ok: boolean
  heading: string
  sectionIndex: number
}

export interface DevRuleOptimizeResult {
  ok: boolean
  content: string
}

export function devRuleErrorMessage(reason: unknown): string {
  const raw = reason instanceof Error ? reason.message : String(reason ?? '')
  const stripped = raw.replace(/^Error invoking remote method '[^']+':\s*(?:Error:\s*)?/, '').trim()
  return stripped || '操作失败，请稍后重试'
}
