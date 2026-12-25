import { describe, expect, it } from 'vitest'
import { DEV_RULE_REGISTRY, devRuleFileName, resolveDevRuleKey } from '../devRules'

describe('devRules 页面映射与文件名白名单', () => {
  it('仅 eBay AI优化→标题优化 映射到 ebay-title', () => {
    expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'optimize', optimizeMode: 'title' })).toBe('ebay-title')
    expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'optimize', optimizeMode: 'content' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'local', optimizeMode: 'title' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'ebay', ebayTab: null, optimizeMode: 'title' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'dashboard', ebayTab: 'optimize', optimizeMode: 'title' })).toBeNull()
    expect(resolveDevRuleKey({ page: 'ebay-search-collect', ebayTab: 'optimize', optimizeMode: 'title' })).toBeNull()
  })

  it('已注册 pageKey 对应固定 .md 文件名，未注册或路径穿越一律拒绝', () => {
    expect(devRuleFileName('ebay-title')).toBe('ebay-title.md')
    expect(DEV_RULE_REGISTRY['ebay-title'].relativePath).toBe('docs/dev-rules/ebay-title.md')
    expect(() => devRuleFileName('unknown-page')).toThrow()
    expect(() => devRuleFileName('../../etc/passwd')).toThrow()
    expect(() => devRuleFileName('..')).toThrow()
    expect(() => devRuleFileName('')).toThrow()
    expect(() => devRuleFileName(123)).toThrow()
  })
})
