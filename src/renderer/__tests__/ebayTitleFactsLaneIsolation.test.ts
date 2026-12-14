/**
 * 标题方案不得跨来源串台：
 * 「原标优化」只认原标两套、「数据优化」只认市场六套；
 * 恢复、渲染、落库三处都必须按来源校验，来源不符的历史数据一律不恢复、不渲染、不落库。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')

const restoreSlice = () => {
  const start = app.indexOf('const freshDrafts=(stageDrafts||[])')
  return app.slice(start, app.indexOf("}).catch(reason=>setEbayError(readableError(reason,'市场数据读取失败')))", start))
}
const persistSlice = () => {
  const start = app.indexOf('const persistTitleStageDraft=')
  return app.slice(start, start + 800)
}
const reviewSlice = () => {
  const start = app.indexOf('<section className="ebay-title-review"')
  return app.slice(start, app.indexOf('<div className="ebay-title-comparison">', start))
}

describe('标题方案来源隔离', () => {
  it('审核记录恢复按来源过滤，缺 source 的旧记录按数据优化', () => {
    expect(app).toContain("from '../shared/ebayTitleSourceVariants'")
    expect(app).toContain('const decisionSource=ebayTitleDecisionSource(decision)')
    expect(restoreSlice()).toContain('const currentDecision=decision&&decisionSource===titleSourceTab&&ebayTitleVariantsMatchSource(decisionSource,decision.variants)')
    expect(app).not.toContain('hasCurrentEbayTitleVariants')
  })

  it('草稿恢复前校验方案与来源一致，串源草稿不恢复并给出来源提示', () => {
    expect(restoreSlice()).toContain('ebayTitleVariantsMatchSource(draft.source,draft.result?.variants)')
    expect(restoreSlice()).toContain('来源不一致')
  })

  it('落库前校验方案与来源一致，串源结果不落库', () => {
    expect(persistSlice()).toContain('if(!ebayTitleVariantsMatchSource(titleSourceTab,result.variants))return')
  })

  it('审核区只渲染当前来源的方案', () => {
    expect(app).toContain('const visibleTitleVariants=')
    expect(reviewSlice()).toContain('visibleTitleVariants.map(')
    expect(reviewSlice()).not.toContain('titleResult.variants.map(')
  })

  it('已确认徽标按来源判定，跨来源记录不算已确认', () => {
    const current = app.slice(app.indexOf('const titleDecisionCurrent='), app.indexOf('const titleDecisionCurrent=') + 500)
    expect(current).toContain('titleDecisionSource===titleSourceTab')
  })
})
