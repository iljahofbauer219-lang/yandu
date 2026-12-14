import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/renderer/ui-readability.css', 'utf8')
const source = readFileSync('src/renderer/App.tsx', 'utf8')

describe('标题优化市场研究布局', () => {
  it('检索主操作单行紧凑排列，备用选项同行', () => {
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-controls:has\(\.ebay-market-channel\)\s*\{[^}]*grid-template-columns:minmax\(180px,300px\) 110px auto minmax\(0,1fr\)/)
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-controls \.ebay-market-channel\s*\{[^}]*grid-column:4/)
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-actions\s*\{[^}]*grid-column:3/)
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-label-row\s*\{[^}]*display:flex/)
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-label-row \.ebay-market-query-translation\s*\{[^}]*display:inline/)
    expect(css).not.toContain('.ebay-market-controls>.ebay-market-query-translation')
    expect(source).toContain('ebay-market-query-translation')
  })
  it('结论与关键词使用可读字号，长文本允许换行', () => {
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-latest-conclusion b\s*\{[^}]*font-size:14px/)
    expect(css).toMatch(/\.ebay-title-workbench \.ebay-market-latest-terms span\s*\{[^}]*font-size:12px/)
    expect(css).toContain('overflow-wrap:anywhere')
    expect(css).toContain('.ebay-optimization-workbench:has(>.ebay-title-workbench)>.ebay-selected-product')
  })
  it('核心商品词、已确认词和候选词同步显示中文释义', () => {
    expect(source).toContain('ebayMarketTermDisplayGloss(researchQuery,researchQueryGloss||undefined,marketUnavailable)')
    expect(source.match(/ebayMarketTermDisplayGloss\(item\.term,item\.zh,marketUnavailable\)/g)).toHaveLength(2)
    expect(css).toContain('.ebay-market-term-translation')
    expect(css).toContain('.ebay-market-term-tag')
  })
  it('无需翻译的品牌型号与规格词不显示中文行、不标待核对', () => {
    expect(source).toContain('const marketUnavailable=new Set((marketResearch?.zhUnavailable||[]).map(term=>term.toLowerCase()))')
    expect(source).toContain('return gloss?<i>中文：{gloss}</i>:null')
    expect(source).toContain('return gloss?<i className="ebay-market-term-translation">中文：{gloss}</i>:null')
    expect(source).toContain('const queryGlossText=researchQuery.trim()?ebayMarketTermDisplayGloss(researchQuery,researchQueryGloss||undefined,marketUnavailable):null')
    expect(source).toContain('const marketQueryGlossChip=researchQueryGlossPending?null:queryGlossText?<small className="ebay-market-term-translation ebay-market-query-translation">中文：{queryGlossText}</small>:null')
    expect(source).toContain('const factsQueryGlossChip=queryGlossText?<small className="ebay-market-term-translation ebay-market-query-translation">中文：{queryGlossText}</small>:null')
    expect(source.match(/<span className="ebay-market-label-row">核心商品词/g)).toHaveLength(2)
  })
  it('候选市场词显示核对原则与商品事实边界', () => {
    expect(source).toContain('候选市场词核对原则')
    expect(source).toContain('根据核心商品词扩展')
    expect(source).toContain('根据原产品标题优化')
    expect(source).toContain('根据原产品页内容补充')
    expect(source).toContain('根据检索已成交市场数据补充')
    expect(source).toContain('市场热度不代表商品具备该属性')
    expect(css).toContain('.ebay-market-term-principles')
    expect(css).toMatch(/\.ebay-market-term-principles ol\s*\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/)
  })
  it('标题对比区显示新旧中文直译', () => {
    expect(source.match(/ebay-title-comparison-translation/g)).toHaveLength(2)
    expect(source).toContain('selectedTitleChinese||')
    expect(source).toContain('titleVariantTranslations[selectedTitle]||')
    expect(css).toContain('.ebay-title-comparison .ebay-title-chinese')
  })
})
