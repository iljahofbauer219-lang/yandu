import { describe, expect, it } from 'vitest'
import { planStaleDraftHeal } from '../staleDraftHeal'

const TITLE = 'Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4 Square Bumpers 15 16'
const local = { id: 'lp-1', listingId: 'PALLET-wh-1', title: TITLE, publishRef: { kind: 'draft', id: 'draft-9' }, draftSavedAt: '2026-12-01' }
const draft = { id: 'dr-1', listingId: 'PALLET-wh-1', returnedAt: null }
const otherRow = { id: 'draft-other', title: 'Intercooler Hose-Hose and Clamp Kit BD DIESEL 1045215' }
const base = { readOk: true, readComplete: true, readFresh: true, draftRows: [otherRow], listings: [], localProducts: [local], drafts: [draft] }

describe('eBay 后台草稿删除后的阶段回退规划', () => {
  it('显示缓存即使读取成功且完整也绝不 heal，只有本轮新鲜读取才有资格', () => {
    expect(planStaleDraftHeal({ ...base, readFresh: false })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('读取失败一律不动（fail-safe）', () => {
    expect(planStaleDraftHeal({ ...base, readOk: false })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('草稿栏没读完（多页未读完/分页控件看不懂）一律不动', () => {
    expect(planStaleDraftHeal({ ...base, readComplete: false })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('一行草稿都没读到时不动：空列表证明不了任何草稿被删', () => {
    expect(planStaleDraftHeal({ ...base, draftRows: [] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('草稿仍在 eBay 后台→不动', () => {
    expect(planStaleDraftHeal({ ...base, draftRows: [{ id: 'draft-9' }] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
    expect(planStaleDraftHeal({ ...base, draftRows: [{ url: 'https://www.ebay.com/lstng?draftId=draft-9' }] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('eBay 列表把标题截断成前缀时仍算「草稿还在」→不动', () => {
    expect(planStaleDraftHeal({ ...base, draftRows: [{ id: 'draft-other', title: TITLE.slice(0, 60) }] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('跟踪的草稿号对不上但同标题草稿还在→不动（宁可留着也不误删）', () => {
    expect(planStaleDraftHeal({ ...base, draftRows: [{ id: 'draft-777', title: TITLE }] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('已上架（同标题 ACTIVE listing）→不动', () => {
    expect(planStaleDraftHeal({ ...base, listings: [{ title: TITLE, status: 'ACTIVE', itemId: '123456' }] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('读完整、草稿确实不在后台且未上架→删本地行回优品＋清同源草稿 ref', () => {
    expect(planStaleDraftHeal(base)).toEqual({ staleLocalIds: ['lp-1'], draftIdsToClear: ['dr-1'] })
  })
  it('无 ref 无 draftSavedAt 的本地行不参与 heal', () => {
    expect(planStaleDraftHeal({ ...base, localProducts: [{ ...local, publishRef: null, draftSavedAt: null }] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('已打回本地（returnedAt）草稿不清', () => {
    expect(planStaleDraftHeal({ ...base, drafts: [{ ...draft, returnedAt: '2026-12-02' }] })).toEqual({ staleLocalIds: ['lp-1'], draftIdsToClear: [] })
  })
  it('listing 态 ref 不参与 heal（已上架让位另链）', () => {
    expect(planStaleDraftHeal({ ...base, localProducts: [{ ...local, publishRef: { kind: 'listing', id: '123456' } }] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
})
