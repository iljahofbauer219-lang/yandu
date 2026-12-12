import { describe, expect, it } from 'vitest'
import { buildEbayDraftContinueUrl, ebayPublishRefFromUrl, resolveEbayListingTarget } from '../ebayListingTarget'
import { withEbayDraftUrl } from '../ebayDraftDedup'
import { isEbayListingFormUrl } from '../ebayDeliveryCountry'

describe('草稿继续完成页路由 · ReturnURL 指回草稿栏', () => {
  it('与用户真机给定网址逐字一致', () => {
    expect(buildEbayDraftContinueUrl('5329376346020')).toBe('https://www.ebay.com/lstng?draftId=5329376346020&mode=AddItem&ReturnURL=https%3A%2F%2Fwww.ebay.com%2Fsh%2Flst%2Fdrafts')
  })

  it('draftId 走 encodeURIComponent，不裸拼', () => {
    expect(buildEbayDraftContinueUrl('a b&c')).toContain('draftId=a%20b%26c')
  })

  it('resolver 草稿复用分支与构造器同串（prepare 复用草稿也直链继续完成页）', () => {
    const target = resolveEbayListingTarget({ publishRef: { kind: 'draft', id: '5329376346020' } })
    expect(target.kind).toBe('add')
    expect(target.url).toBe(buildEbayDraftContinueUrl('5329376346020'))
  })

  it('revise 分支 ReturnURL 仍指在架栏，不受本次改动影响', () => {
    const target = resolveEbayListingTarget({ publishRef: { kind: 'listing', id: '189035181453' } })
    expect(target.url).toBe('https://www.ebay.com/sl/list?mode=ReviseItem&itemId=189035181453&ReturnURL=https%3A%2F%2Fwww.ebay.com%2Fsh%2Flst%2Factive')
  })

  it('新 URL 仍能反解出 draft 引用，发布去重链不断', () => {
    expect(ebayPublishRefFromUrl(buildEbayDraftContinueUrl('5329376346020'))).toEqual({ kind: 'draft', id: '5329376346020' })
  })

  it('新 URL 仍被认作刊登编辑页，收货地切换不自动刷新口径不断', () => {
    expect(isEbayListingFormUrl(buildEbayDraftContinueUrl('5315018936621'))).toBe(true)
  })
})
describe('续作 URL 归一 · 双页签根因（sl/list?draft_id 会另起新草稿）', () => {
  const staleUrl = 'https://www.ebay.com/sl/list?mode=AddItem&draft_id=5273856897803&ReturnURL=https%3A%2F%2Fwww.ebay.com%2Fsh%2Flst%2Fdrafts&DraftURL=https%3A%2F%2Fwww.ebay.com%2Fsh%2Flst%2Fdrafts'

  it('resolver 草稿分支不认库里残留的 sl/list?draft_id 形态，一律直链继续完成页', () => {
    const target = resolveEbayListingTarget({ publishRef: { kind: 'draft', id: '5273856897803', url: staleUrl } })
    expect(target.kind).toBe('add')
    expect(target.url).toBe(buildEbayDraftContinueUrl('5273856897803'))
    expect(target.url).not.toContain('/sl/list')
  })

  it('withEbayDraftUrl 落库时把草稿 ref 的 url 归一为继续完成页形态', () => {
    const next = withEbayDraftUrl({ kind: 'draft', id: '5273856897803', url: staleUrl, at: '2026-12-12T00:00:00.000Z' })
    expect(next.url).toBe(buildEbayDraftContinueUrl('5273856897803'))
  })

  it('在架刊登 ref 与非数字草稿号不受归一影响', () => {
    const listing = { kind: 'listing' as const, id: '189035181453', url: 'https://www.ebay.com/sl/list?mode=ReviseItem&itemId=189035181453' }
    expect(withEbayDraftUrl(listing)).toEqual(listing)
    expect(withEbayDraftUrl({ kind: 'draft', id: '', url: '' }, { kind: 'draft', id: '', url: 'https://keep.example/x' }).url).toBe('https://keep.example/x')
  })
})
