import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/renderer/ui-readability.css', 'utf8')
const source = readFileSync('src/renderer/App.tsx', 'utf8')

describe('标题优化市场研究布局', () => {
  it('检索主操作三列对齐，备用渠道独立一行', () => {
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-controls:has\(\.ebay-market-channel\)\s*\{[^}]*grid-template-columns:minmax\(0,1fr\) 110px auto/)
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-controls \.ebay-market-channel\s*\{[^}]*grid-column:1\/-1/)
  })
  it('结论与关键词使用可读字号，长文本允许换行', () => {
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-latest-conclusion b\s*\{[^}]*font-size:14px/)
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-latest-terms span\s*\{[^}]*font-size:12px/)
    expect(css).toContain('overflow-wrap:anywhere')
    expect(css).toContain('.ebay-optimization-workbench:has(>.ebay-title-workbench)>.ebay-selected-product')
  })
  it('核心商品词、已确认词和候选词同步显示中文释义', () => {
    expect(source).toContain('中文：{ebayMarketTermTranslation(researchQuery)}')
    expect(source.match(/中文：\{ebayMarketTermTranslation\(item\.term\)\}/g)).toHaveLength(2)
    expect(css).toContain('.ebay-market-term-translation')
    expect(css).toContain('.ebay-market-term-tag')
  })
})
