/**
 * 标题阶段草稿指纹与直译待补清单（纯函数，真实行为）：
 * 退出流程后重进不重复花钱的前提是「草稿可判定新鲜」与「只补没译过的标题」。
 */
import { describe, expect, it } from 'vitest'
import { buildEbayTitleStageDraftFingerprint, isEbayTitleStageDraftFresh, pendingEbayTitleVariantTranslations } from '../ebayTitleStageDraft'

describe('标题阶段草稿指纹', () => {
  it('同一输入指纹稳定，首尾与多余空白不影响', () => {
    const a = buildEbayTitleStageDraftFingerprint({ originalTitle: '  Jersey Display Frame   16x20 ', source: 'ORIGINAL_FACTS' })
    const b = buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame 16x20', source: 'ORIGINAL_FACTS' })
    expect(a).toBe(b)
  })

  it('原标题变化即过期', () => {
    const stored = buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame', source: 'ORIGINAL_FACTS' })
    const current = buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame 16x20', source: 'ORIGINAL_FACTS' })
    expect(isEbayTitleStageDraftFresh(stored, current)).toBe(false)
  })

  it('来源不同即过期', () => {
    const stored = buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame', source: 'ORIGINAL_FACTS' })
    const current = buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame', source: 'MARKET' })
    expect(isEbayTitleStageDraftFresh(stored, current)).toBe(false)
  })

  it('市场快照变化即过期', () => {
    const stored = buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame', source: 'MARKET', researchSnapshotId: 'snap-1' })
    const current = buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame', source: 'MARKET', researchSnapshotId: 'snap-2' })
    expect(isEbayTitleStageDraftFresh(stored, current)).toBe(false)
    expect(isEbayTitleStageDraftFresh(stored, buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame', source: 'MARKET', researchSnapshotId: 'snap-1' }))).toBe(true)
  })

  it('原标优化草稿不受市场快照影响', () => {
    const stored = buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame', source: 'ORIGINAL_FACTS', researchSnapshotId: '' })
    const current = buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame', source: 'ORIGINAL_FACTS', researchSnapshotId: 'snap-9' })
    expect(isEbayTitleStageDraftFresh(stored, current)).toBe(true)
  })

  it('无草稿指纹一律视为不新鲜', () => {
    const current = buildEbayTitleStageDraftFingerprint({ originalTitle: 'Jersey Display Frame', source: 'ORIGINAL_FACTS' })
    expect(isEbayTitleStageDraftFresh(undefined, current)).toBe(false)
    expect(isEbayTitleStageDraftFresh('', current)).toBe(false)
  })
})

describe('中文直译待补清单', () => {
  const variants = [{ title: 'A' }, { title: 'B' }, { title: 'C' }]

  it('只返回尚未缓存直译的标题', () => {
    expect(pendingEbayTitleVariantTranslations(variants, { B: '乙' }).map(item => item.title)).toEqual(['A', 'C'])
  })

  it('全部已缓存时为空，不再发起付费请求', () => {
    expect(pendingEbayTitleVariantTranslations(variants, { A: '甲', B: '乙', C: '丙' })).toEqual([])
  })

  it('缓存值为空串或空白时仍算未译', () => {
    expect(pendingEbayTitleVariantTranslations(variants, { A: '甲', B: '   ', C: '丙' }).map(item => item.title)).toEqual(['B'])
  })

  it('重复标题只请求一次', () => {
    expect(pendingEbayTitleVariantTranslations([{ title: 'A' }, { title: 'A' }], {}).map(item => item.title)).toEqual(['A'])
  })

  it('没有方案时为空', () => {
    expect(pendingEbayTitleVariantTranslations([], {})).toEqual([])
  })
})
