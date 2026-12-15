import { describe, expect, it } from 'vitest'
import { planOrphanPublishDrafts } from '../ebayOrphanDrafts'
import type { EbayDraftRow } from '../ebayDraftDedup'

const TITLE = 'Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4 Square Bumpers 15 16'
const row = (over: Partial<EbayDraftRow>): EbayDraftRow => ({ draftId: '', title: '', quantity: null, href: '', updatedText: '', order: 0, ...over })
const ebayRow = row({ draftId: '5280843373201', title: TITLE, href: 'https://www.ebay.com/sl/list?mode=AddItem&draft_id=5280843373201', updatedText: '2026年12月14日 8:45' })
const draft = { id: 'dr-1', listingId: 'PALLET-3e7f9289', title: TITLE, returnedAt: null, publishRef: null }
const base = { rows: [ebayRow], drafts: [draft], localListingIds: [] as string[], claimedDraftIds: [] as string[] }

describe('优品草稿在 eBay 后台仍有草稿、却没进线上发布时的找回规划', () => {
  it('未打回、无本地行、后台有同标题草稿 → 给出可复用的后台草稿号与续作链接', () => {
    expect(planOrphanPublishDrafts(base)).toEqual([
      { draftId: 'dr-1', listingId: 'PALLET-3e7f9289', title: TITLE, ebayDraftId: '5280843373201', ebayDraftUrl: ebayRow.href, updatedText: '2026年12月14日 8:45' }
    ])
  })
  it('eBay 列表把标题截断成前缀时仍命中（截断不等于草稿没了）', () => {
    expect(planOrphanPublishDrafts({ ...base, rows: [{ ...ebayRow, title: TITLE.slice(0, 60) }] }).map(item => item.ebayDraftId)).toEqual(['5280843373201'])
  })
  it('优品草稿的备选标题（来源标题）命中时也算', () => {
    expect(planOrphanPublishDrafts({ ...base, drafts: [{ ...draft, title: '别的优化标题', altTitle: TITLE }] }).map(item => item.draftId)).toEqual(['dr-1'])
  })
  it('已有本地行的优品草稿不参与（那条走线上发布核验）', () => {
    expect(planOrphanPublishDrafts({ ...base, localListingIds: ['PALLET-3e7f9289'] })).toEqual([])
  })
  it('已打回本地的草稿不参与', () => {
    expect(planOrphanPublishDrafts({ ...base, drafts: [{ ...draft, returnedAt: '2026-12-14T00:00:00.000Z' }] })).toEqual([])
  })
  it('已上架（listing 态 ref）的草稿不参与', () => {
    expect(planOrphanPublishDrafts({ ...base, drafts: [{ ...draft, publishRef: { kind: 'listing' } }] })).toEqual([])
  })
  it('后台草稿已被核实通过的本地行占用时不重复提示', () => {
    expect(planOrphanPublishDrafts({ ...base, claimedDraftIds: ['5280843373201'] })).toEqual([])
  })
  it('两条优品草稿命中同一条后台草稿 → 都不猜', () => {
    expect(planOrphanPublishDrafts({ ...base, drafts: [draft, { ...draft, id: 'dr-2', listingId: 'PALLET-other' }] })).toEqual([])
  })
  it('后台有两条同标题草稿 → 不猜', () => {
    expect(planOrphanPublishDrafts({ ...base, rows: [ebayRow, { ...ebayRow, draftId: '5280843373202' }] })).toEqual([])
  })
  it('标题对不上 → 不提示', () => {
    expect(planOrphanPublishDrafts({ ...base, rows: [{ ...ebayRow, title: 'Intercooler Hose-Hose and Clamp Kit BD DIESEL 1045215' }] })).toEqual([])
  })
  it('后台草稿行没有草稿号 → 不提示（无法复用就不指路）', () => {
    expect(planOrphanPublishDrafts({ ...base, rows: [{ ...ebayRow, draftId: '' }] })).toEqual([])
  })
  it('一行草稿都没读到时一律不提示', () => {
    expect(planOrphanPublishDrafts({ ...base, rows: [] })).toEqual([])
  })
})
