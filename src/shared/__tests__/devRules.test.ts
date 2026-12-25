import { describe, expect, it } from 'vitest'
import { DEV_RULE_REGISTRY, devRuleFileName, resolveDevRuleKey } from '../devRules'

describe('devRules 页面映射与文件名白名单', () => {
  it('eBay AI优化下 5 个 optimizeMode 各自映射到对应规则页，非 optimize 或未识别模式返回 null', () => {
    const modes = ['title', 'content', 'image', 'video', 'pricing'] as const
    for (const mode of modes) {
      expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'optimize', optimizeMode: mode })).toBe(`ebay-${mode}`)
    }
    for (const unknown of [null, undefined, '', 'keywords', 'seo']) {
      expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'optimize', optimizeMode: unknown })).toBeNull()
    }
    for (const tab of ['local', 'premium', null]) {
      expect(resolveDevRuleKey({ page: 'ebay', ebayTab: tab, optimizeMode: 'title' })).toBeNull()
      expect(resolveDevRuleKey({ page: 'ebay', ebayTab: tab, optimizeMode: 'pricing' })).toBeNull()
    }
    expect(resolveDevRuleKey({ page: 'dashboard', ebayTab: 'optimize', optimizeMode: 'title' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'dashboard', ebayTab: 'optimize', optimizeMode: 'image' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'ebay-search-collect', ebayTab: 'optimize', optimizeMode: 'title' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'ebay-search-collect', ebayTab: 'optimize', optimizeMode: 'video' })).toBeNull()
  })

  it('已注册 pageKey 对应固定 .md 文件名，未注册或路径穿越一律拒绝', () => {
    expect(devRuleFileName('ebay-title')).toBe('ebay-title.md')
    expect(DEV_RULE_REGISTRY['ebay-title'].relativePath).toBe('docs/dev-rules/ebay-title.md')
    expect(Object.keys(DEV_RULE_REGISTRY).sort()).toEqual(['ebay-content', 'ebay-image', 'ebay-pricing', 'ebay-title', 'ebay-video'])
    for (const key of ['ebay-title', 'ebay-content', 'ebay-image', 'ebay-video', 'ebay-pricing']) {
      expect(devRuleFileName(key)).toBe(`${key}.md`)
      expect(DEV_RULE_REGISTRY[key].relativePath).toBe(`docs/dev-rules/${key}.md`)
    }
    expect(() => devRuleFileName('unknown-page')).toThrow()
    expect(() => devRuleFileName('../../etc/passwd')).toThrow()
    expect(() => devRuleFileName('..')).toThrow()
    expect(() => devRuleFileName('')).toThrow()
    expect(() => devRuleFileName(123)).toThrow()
  })
})
