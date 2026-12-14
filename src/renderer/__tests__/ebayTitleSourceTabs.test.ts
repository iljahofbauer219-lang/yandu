/**
 * 标题优化双选项卡守卫（渲染层）：
 * 红框位『原标优化』＝原标题＋下载页事实两条方案；黄框位『数据优化』＝现市场检索区整体原样；
 * 切换保留双方草稿；确认链复用但新鲜度按来源分流；中文直译按标题累积不重复付费。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')
const css = readFileSync('src/renderer/ui-readability.css', 'utf8')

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
    expect(current).toContain(".source==='ORIGINAL_FACTS'")
    expect(current).toContain('factsKey')
  })

  it('审核区按来源显示市场词口径与来源芯片', () => {
    expect(app).toContain('不依赖市场词')
    expect(app).toContain('来源：')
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

  it('审核区标注本次生成实际采用的事实源', () => {
    expect(app).toContain('titleResult.factsSource')
  })
})
