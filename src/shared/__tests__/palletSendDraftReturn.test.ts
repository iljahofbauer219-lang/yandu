import { describe, expect, it } from 'vitest'
import { planPalletSendDraft } from '../palletSendDraftReturn'

const base = { hasUnreturnedDraft: false, draftEnteredEbay: false, localRowExists: false, localEnteredEbay: false }

describe('送eBay 遇未打回优品草稿 · 阶段归位规划', () => {
  it('没有未打回草稿：照常送入，不动任何草稿', () => {
    expect(planPalletSendDraft(base)).toBe('none')
  })
  it('草稿从未进 eBay 后台且尚无本地行：标记草稿已打回，产品落本地产品', () => {
    expect(planPalletSendDraft({ ...base, hasUnreturnedDraft: true })).toBe('mark-returned')
  })
  it('本地行已存在但草稿未进 eBay 后台（两处都不列的中间态）：标记草稿已打回，自愈为本地产品可见', () => {
    expect(planPalletSendDraft({ ...base, hasUnreturnedDraft: true, localRowExists: true })).toBe('mark-returned')
  })
  it('草稿已存入 eBay 草稿栏且尚无本地行：拒绝重复送入，不建本地行', () => {
    expect(planPalletSendDraft({ ...base, hasUnreturnedDraft: true, draftEnteredEbay: true })).toBe('block')
  })
  it('草稿已上架（publishRef）且尚无本地行：拒绝重复送入', () => {
    expect(planPalletSendDraft({ ...base, hasUnreturnedDraft: true, draftEnteredEbay: true })).toBe('block')
  })
  it('既有本地行已进线上发布：原样返回既有行，不动草稿（不把线上发布的产品拉回本地）', () => {
    expect(planPalletSendDraft({ ...base, hasUnreturnedDraft: true, localRowExists: true, localEnteredEbay: true })).toBe('keep')
  })
  it('既有本地行已进线上发布且草稿也进过 eBay：仍保持线上发布环节', () => {
    expect(planPalletSendDraft({ ...base, hasUnreturnedDraft: true, draftEnteredEbay: true, localRowExists: true, localEnteredEbay: true })).toBe('keep')
  })
})
