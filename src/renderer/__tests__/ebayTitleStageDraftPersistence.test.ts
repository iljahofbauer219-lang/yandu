/**
 * 标题阶段草稿守卫（渲染层）：
 * 生成的标题方案与中文直译按商品＋来源落库；重进流程优先恢复正式审核记录、草稿兜底；
 * 中文直译只补没译过的标题，切卡或重进都不再重复付费；过期草稿只提示不自动重生成。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')

const restoreSlice = () => {
  const start = app.indexOf('const freshDrafts=(stageDrafts||[])')
  return app.slice(start, app.indexOf('}).catch(reason=>setEbayError(readableError(reason,\'市场数据读取失败\')))', start))
}
const translationEffectSlice = () => {
  const start = app.indexOf('const pendingTitles=pendingEbayTitleVariantTranslations(')
  return app.slice(start, start + 1200)
}

describe('标题阶段草稿 · 渲染层', () => {
  it('生成结果与中文直译按商品＋来源落库', () => {
    expect(app).toContain("from '../shared/ebayTitleStageDraft'")
    expect(app).toContain('const persistTitleStageDraft=')
    expect(app).toContain('window.desktop.ebay.saveTitleStageDraft(')
    const effect = app.slice(app.indexOf('persistTitleStageDraft(titleResult,selectedTitle,titleVariantTranslations)'), app.indexOf('persistTitleStageDraft(titleResult,selectedTitle,titleVariantTranslations)') + 300)
    expect(effect).toContain('titleResult')
    expect(effect).toContain('titleVariantTranslations')
    expect(effect).toContain('titleSourceTab')
  })

  it('重进流程读取草稿并按指纹判定新鲜', () => {
    expect(app).toContain('window.desktop.ebay.titleStageDrafts(')
    const restore = restoreSlice()
    expect(restore).toContain('isEbayTitleStageDraftFresh(')
    expect(restore).toContain('buildEbayTitleStageDraftFingerprint(')
    expect(restore).toContain('titleDraftStore.current[draft.source]')
  })

  it('草稿兜底恢复标题方案、直译与详情内容', () => {
    const restore = restoreSlice()
    expect(restore).toContain('const activeDraft=usableDrafts.find(draft=>draft.source===titleSourceTab)')
    expect(restore).toContain('setTitleResult(activeDraft.result)')
    expect(restore).toContain('freshDrafts.map(draft=>draft.translations||{})')
    expect(restore).toContain('contentRecord.selectedTitle===restoredTitle')
  })

  it('正式审核记录优先于草稿', () => {
    const restore = restoreSlice()
    expect(restore).toContain('const restoredTitle=currentDecision?decision.selectedTitle:(activeDraft?.selectedTitle||\'\')')
    expect(restore.indexOf('if(currentDecision){')).toBeLessThan(restore.indexOf('}else if(activeDraft){'))
  })

  it('过期草稿只提示、不自动重生成', () => {
    const restore = restoreSlice()
    expect(restore).toContain('上次生成的标题方案已过期')
    expect(restore).toContain('会调用模型')
    expect(restore).not.toContain('void optimizeTitleFromFacts()')
    expect(restore).not.toContain('void optimizeTitle()')
  })

  it('中文直译只补没译过的标题', () => {
    expect(app).toContain('pendingEbayTitleVariantTranslations(')
    const effect = translationEffectSlice()
    expect(effect).toContain('if(!pendingTitles.length){setTitleVariantTranslationLoading(false);return}')
    expect(effect).toContain('segments:pendingTitles.map(')
  })

  it('没有新译文时不写状态，避免重复触发付费请求', () => {
    expect(app).toContain('if(Object.keys(translations).length)setTitleVariantTranslations(current=>({...current,...translations}))')
  })

  it('已有方案时生成按钮标明会调用模型', () => {
    expect(app).toContain('重新生成两套标题方案（会调用模型）')
    expect(app).toContain('重新生成六套标题方案（会调用模型）')
  })
})
