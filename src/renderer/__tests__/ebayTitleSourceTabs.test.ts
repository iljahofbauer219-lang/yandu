/**
 * 标题优化双选项卡守卫（渲染层）：
 * 红框位『原标优化』＝原标题＋下载页事实两条方案；黄框位『数据优化』＝现市场检索区整体原样；
 * 切换保留双方草稿；确认链复用但新鲜度按来源分流；中文直译按标题累积不重复付费。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')
const css = readFileSync('src/renderer/ui-readability.css', 'utf8')
const studioCss = readFileSync('src/renderer/image-studio.css', 'utf8')

const factsPanelSlice = () => {
  const start = app.indexOf('ebay-title-facts-panel')
  return app.slice(start, app.indexOf("titleSourceTab==='MARKET'&&<section", start))
}
const selectedHeaderSlice = () => {
  const start = app.indexOf('ebay-selected-title-pair', app.indexOf("activeTab==='optimize'&&"))
  return app.slice(start, app.indexOf("optimizeMode==='image'&&complianceReport", start))
}
const reviewHeaderSlice = () => {
  const start = app.indexOf('<section className="ebay-title-review"')
  return app.slice(start, app.indexOf('ebay-title-variants', start))
}

describe('标题优化 · 原标优化／数据优化选项卡', () => {
  it('选项卡条落在选中商品卡与市场区之间，两卡可切换', () => {
    expect(app).toContain('className="ebay-title-source-tabs"')
    expect(app).toContain('原标优化')
    expect(app).toContain('数据优化')
    expect(app).toContain('switchTitleSourceTab(')
    expect(css).toContain('.ebay-title-source-tabs')
  })

  it('市场检索区整体只在数据优化卡渲染，原标优化卡不依赖市场快照', () => {
    expect(app).toContain("{titleSourceTab==='MARKET'&&")
    expect(app).toContain("{titleSourceTab==='ORIGINAL_FACTS'&&")
    expect(app).toContain('ebay-title-facts-panel')
  })

  it('切换保留双方草稿： outgoing 存档、incoming 读回', () => {
    const fn = app.slice(app.indexOf('const switchTitleSourceTab='), app.indexOf('const switchTitleSourceTab=') + 900)
    expect(fn).toContain('titleDraftStore.current[titleSourceTab]')
    expect(fn).toContain('titleDraftStore.current[next]')
    expect(fn).toContain('setTitleResult(')
    expect(fn).toContain('setSelectedTitle(')
  })

  it('原标优化走独立生成 IPC，确认链复用但带来源与事实指纹', () => {
    expect(app).toContain('window.desktop.ebay.optimizeTitleFromFacts(')
    expect(app).toContain("source:'ORIGINAL_FACTS'")
    expect(app).toContain('factsKey:')
    const current = app.slice(app.indexOf('const titleDecisionCurrent='), app.indexOf('const titleDecisionCurrent=') + 500)
    expect(current).toContain("titleDecisionSource==='ORIGINAL_FACTS'")
    expect(current).toContain('factsKey')
  })

  it('审核区按来源显示市场词口径，不再挂来源芯片', () => {
    expect(app).toContain('不依赖市场词')
    expect(reviewHeaderSlice()).not.toContain('来源：')
  })

  it('中文直译按标题累积合并，切卡不重复付费重译', () => {
    expect(app).toContain('setTitleVariantTranslations(current=>({...current,...translations}))')
  })

  it('原标优化审计词表含生成所用的下载页事实，不用空的本地快照误判未核实', () => {
    expect(app).toContain('titleAuditVerifiedFacts')
    expect(app).toContain('titleResult?.facts')
    const audit = app.slice(app.indexOf('const selectedTitleAudit='), app.indexOf('const selectedTitleAudit=') + 260)
    expect(audit).toContain('titleAuditVerifiedFacts')
  })

  it('面板显示本次实际事实源与条数，不再只报本地快照', () => {
    expect(app).toContain('formatEbayTitleFactsSummary(')
    expect(app).toContain('window.desktop.ebay.titleFactsPreview(')
    const panel = app.slice(app.indexOf('ebay-title-facts-panel'), app.indexOf('ebay-title-facts-panel') + 2600)
    expect(panel).toContain('formatEbayTitleFactsSummary(')
    expect(app).not.toContain('本地快照属性')
  })

  it('事实源为空或读取失败时禁用生成并给重试入口', () => {
    expect(app).toContain("titleFactsPreview.source==='NONE'")
    expect(app).toContain('重试读取')
    expect(app).toContain('loadTitleFactsPreview(')
  })

  it('审核区不再标注事实源芯片（用户要求简洁）', () => {
    expect(reviewHeaderSlice()).not.toContain('ebay-title-source-chip')
    expect(app).not.toContain('titleResult.factsSource')
  })

  it('核心商品词输入与事实源摘要同处第一行，面板不再有第二行', () => {
    const panel = factsPanelSlice()
    const firstRow = panel.slice(panel.indexOf('<div className="ebay-market-controls">'), panel.indexOf('<div className="ebay-market-actions">'))
    expect(firstRow).toContain('核心商品词')
    expect(firstRow).toContain('value={researchQuery}')
    expect(firstRow).toContain('onChange={event=>updateResearchQuery(event.target.value)}')
    expect(panel).not.toContain('runMarketResearch(')
    expect(panel).not.toContain('ebay-title-facts-query')
    expect(css).not.toContain('.ebay-title-facts-query')
    expect(css).toContain('.ebay-title-facts-panel .ebay-market-controls')
  })

  it('事实源摘要与核心商品词标签顶部对齐，不随行底对齐', () => {
    expect(css).toMatch(/\.ebay-title-facts-panel \.ebay-title-facts-summary\{[^}]*align-self:start/)
  })

  it('原标优化卡不再显示两套策略说明行', () => {
    const panel = factsPanelSlice()
    expect(panel).not.toContain('原标精简型＝')
    expect(panel).not.toContain('ebay-band-local-note')
  })

  it('选中商品头不再显示已选优化标题／中文直译标签与本地快照统计行', () => {
    const header = selectedHeaderSlice()
    expect(header).not.toContain('已选优化标题')
    expect(header).not.toContain('<small className="ebay-title-label">中文直译</small>')
    expect(header).not.toContain('ebay-selected-source-meta')
    expect(header).not.toContain('完整度')
    expect(header).toContain('ebay-title-translation')
    expect(header).toContain('{!selectedTitle&&<small className="ebay-title-label">eBay 原文</small>}')
  })

  it('审核区头不再显示 PHASE 4 与生成说明', () => {
    const review = reviewHeaderSlice()
    expect(review).not.toContain('PHASE 4')
    expect(review).not.toContain('基于原标题与产品下载页内容生成')
  })

  it('原标优化卡输入核心商品词不触发付费释义请求', () => {
    const anchor = app.indexOf('输入词与已检索快照不一致时停稳 0.7s 自动补翻译')
    const effect = app.slice(anchor, anchor + 400)
    expect(effect).toContain("if(titleSourceTab!=='MARKET')return")
  })

  it('进入标题优化默认停在原标优化选项卡', () => {
    expect(app).toContain("useState<'ORIGINAL_FACTS'|'MARKET'>('ORIGINAL_FACTS')")
  })

  it('原标优化生成完成默认选中「原标精简型」，不再默认搜索适配型', () => {
    expect(app).toContain('const pickDefaultFactsTitleVariant=')
    const helper = app.slice(app.indexOf('const pickDefaultFactsTitleVariant='), app.indexOf('const pickDefaultFactsTitleVariant=') + 320)
    expect(helper).toContain("item.id==='ORIGINAL_TRIM'")
    const fn = app.slice(app.indexOf('const optimizeTitleFromFacts='), app.indexOf('const optimizeTitleFromFacts=') + 1400)
    expect(fn).toContain('pickDefaultFactsTitleVariant(result)')
    expect(fn).not.toContain("item.id==='FIT_SEARCH'")
  })

  it('从审核记录恢复时保留已确认的选中标题，仅在缺省时回落到原标精简型', () => {
    const anchor = 'const currentDecision=decision&&decisionSource===titleSourceTab&&ebayTitleVariantsMatchSource('
    const restore = app.slice(app.indexOf(anchor), app.indexOf(anchor) + 1800)
    expect(restore).toContain('decision.selectedTitle||pickDefaultFactsTitleVariant(')
  })

  it('原标优化卡核心商品词也带中文释义，且与标签同行、不另占一行', () => {
    const panel = factsPanelSlice()
    expect(panel).toContain('<span className="ebay-market-label-row">核心商品词{factsQueryGlossChip}</span>')
    expect(panel).not.toContain('researchQueryGlossPending)return null')
    expect(css).toContain('.ebay-market-label-row')
  })

  it('数据优化卡释义同样并入标签行，不再挂在控件末尾', () => {
    const market = app.slice(app.indexOf("{titleSourceTab==='MARKET'&&<section"), app.indexOf('{queryGlossFailure&&', app.indexOf("{titleSourceTab==='MARKET'&&<section")))
    expect(market).toContain('<span className="ebay-market-label-row">核心商品词{marketQueryGlossChip}</span>')
    expect(market).not.toContain('ebay-market-query-translation">中文：{gloss}')
  })

  it('事实源摘要行只留条数与读取时间，来源细节进悬停提示', () => {
    const panel = factsPanelSlice()
    expect(panel).toContain('title={titleFactsPreview?formatEbayTitleFactsSourceDetail(titleFactsPreview):undefined}')
    expect(app).toContain('formatEbayTitleFactsSourceDetail')
  })

  it('原标优化卡显示释义不发起付费释义请求', () => {
    const anchor = app.indexOf('输入词与已检索快照不一致时停稳 0.7s 自动补翻译')
    const effect = app.slice(anchor, anchor + 400)
    expect(effect).toContain("if(titleSourceTab!=='MARKET')return")
    expect(app).toContain('const factsQueryGlossChip=queryGlossText?')
  })

  it('删除文案后清掉其专属样式与死代码', () => {
    expect(css).not.toContain('.ebay-selected-source-meta')
    expect(css).not.toContain('.ebay-title-source-chip')
    expect(studioCss).not.toContain('.ebay-selected-source-meta')
    expect(app).not.toContain('selectedCompliantMedia')
    expect(app).not.toContain('selectedMinimumLongestEdge')
    expect(app).not.toContain('selectedReadableMedia')
  })
})
