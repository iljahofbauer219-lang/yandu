import { describe, expect, it } from 'vitest'
import { planStaleDraftHeal } from '../staleDraftHeal'

const local = { id: 'lp-1', listingId: 'PALLET-wh-1', title: 'Tailgate Ramp', publishRef: { kind: 'draft', id: 'draft-9' }, draftSavedAt: '2026-12-01' }
const draft = { id: 'dr-1', listingId: 'PALLET-wh-1', returnedAt: null }
const base = { readOk: true, draftRows: [], listings: [], localProducts: [local], drafts: [draft] }

describe('eBay 后台草稿删除后的阶段回退规划', () => {
  it('读取失败一律不动（fail-safe）', () => {
    expect(planStaleDraftHeal({ ...base, readOk: false })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('草稿仍在 eBay 后台→不动', () => {
    expect(planStaleDraftHeal({ ...base, draftRows: [{ id: 'draft-9' }] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
    expect(planStaleDraftHeal({ ...base, draftRows: [{ url: 'https://www.ebay.com/lstng?draftId=draft-9' }] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('已上架（同标题 ACTIVE listing）→不动', () => {
    expect(planStaleDraftHeal({ ...base, listings: [{ title: 'Tailgate Ramp', status: 'ACTIVE', itemId: '123456' }] })).toEqual({ staleLocalIds: [], draftIdsToClear: [] })
  })
  it('草稿缺失且未上架→删本地行回优品＋清同源草稿 ref', () => {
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
