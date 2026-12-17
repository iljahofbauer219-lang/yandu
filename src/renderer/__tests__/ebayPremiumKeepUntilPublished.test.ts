import { readFileSync } from 'node:fs'
import path from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-15 三张截图）：优品仓库的产品只有真正进了 eBay 后台（在售或草稿，即出现在「线上发布」）
 * 才从优品仓库消失；点「进入发布」后中途退出、eBay 后台什么都没留下的产品必须仍在优品仓库。
 * 核验未落定（进行中/结果已过期/别的店铺）期间，仍按「本地行已进过 eBay 后台」的证据让位，避免已发布产品闪现；
 * 核验落定后一律以 eBay 后台真相为准，读取失败一律保留在优品仓库。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const candidates = app.match(/  const publishDraftsReady=[\s\S]*?\n  \}\):\[\]/)?.[0]
const premium = app.match(/  const premiumStageDrafts=[^\n]+/)?.[0]

const localProducts = [
  // 进入发布后中途退出：本地行在，但从未在 eBay 后台留下草稿
  { id: 'midway', listingId: 'midway' },
  // 真在 eBay 后台草稿：本地行带 publishRef/draftSavedAt
  { id: 'published', listingId: 'published', publishRef: { kind: 'draft', id: 'remote' }, draftSavedAt: '2026-12-15' },
  // 本地行有后台证据，但核验落定后后台已查不到这条草稿
  { id: 'evidence', listingId: 'evidence', publishRef: { kind: 'draft', id: 'gone' }, draftSavedAt: '2026-12-14' },
  { id: 'plain', listingId: 'plain' },
]
const optimizationDrafts = [
  { listing: { listingId: 'midway' } },
  { listing: { listingId: 'published' } },
  { listing: { listingId: 'evidence' } },
  { listing: { listingId: 'premiumOnly' } },
  { listing: { listingId: 'returned' }, returnedAt: '2026-12-01' },
  { listing: { listingId: 'listed' }, publishRef: { kind: 'listing', id: '123456' } },
]
const ref = { kind: 'draft', id: 'remote', url: 'https://www.ebay.com/lstng?draftId=remote' }

type Verification = { storeId: string; inputKey: string; status: string; rows: unknown[] }
const evaluate = (verification: Verification) => runInNewContext(
  `${candidates};\n${premium};\n({ scheduledCandidates, premiumStageDrafts })`,
  { localProducts, localProductsReady: true, optimizationDrafts, activeStore: { id: 'store' }, publishDraftInputKey: 'current', publishDraftVerification: verification },
) as { scheduledCandidates: Array<Record<string, unknown>>; premiumStageDrafts: Array<{ listing: { listingId: string } }> }
const stageIds = (verification: Verification) => evaluate(verification).premiumStageDrafts.map(draft => draft.listing.listingId)
const settledReady = (rows: unknown[]): Verification => ({ storeId: 'store', inputKey: 'current', status: 'ready', rows })
const failed: Verification = { storeId: 'store', inputKey: 'current', status: 'failed', rows: [] }
const checking: Verification = { storeId: 'store', inputKey: 'current', status: 'checking', rows: [] }
const staleKey: Verification = { storeId: 'store', inputKey: 'stale', status: 'ready', rows: [] }
const otherStore: Verification = { storeId: 'other-store', inputKey: 'current', status: 'ready', rows: [] }

describe('优品仓库 · 未真正进 eBay 后台的产品不得消失', () => {
  it('派生片段可取出（候选块与优品行）', () => {
    expect(candidates, 'publishDraftsReady 块存在').toBeTruthy()
    expect(premium, 'premiumStageDrafts 行存在').toBeTruthy()
  })
  it('进入发布后中途退出（后台无草稿）：任何核验态都仍留在优品仓库', () => {
    for (const verification of [settledReady([]), settledReady([{ localProductId: 'published', ref }]), failed, checking, staleKey, otherStore]) {
      const result = evaluate(verification)
      expect(result.scheduledCandidates.map(product => product.id)).not.toContain('midway')
      expect(result.premiumStageDrafts.map(draft => draft.listing.listingId)).toContain('midway')
    }
  })
  it('真正进了 eBay 后台草稿：从优品仓库消失并出现在线上发布', () => {
    const result = evaluate(settledReady([{ localProductId: 'published', ref }]))
    expect(result.scheduledCandidates).toEqual([{ ...localProducts[1], publishRef: ref }])
    expect(result.premiumStageDrafts.map(draft => draft.listing.listingId)).not.toContain('published')
  })
  it('后台重新核实时继续显示上次成功候选，不再每分钟清空商品', () => {
    const result = evaluate({ storeId: 'store', inputKey: 'current', status: 'refreshing', rows: [{ localProductId: 'published', ref }] })
    expect(result.scheduledCandidates).toEqual([{ ...localProducts[1], publishRef: ref }])
    expect(result.premiumStageDrafts.map(draft => draft.listing.listingId)).not.toContain('published')
  })
  it('已上架（listing 态）与已打回本地：仍不在优品仓库', () => {
    const ids = stageIds(settledReady([]))
    expect(ids).not.toContain('listed')
    expect(ids).not.toContain('returned')
  })
  it('核验落定后后台查不到该草稿：即便本地行有后台证据也回到优品仓库', () => {
    expect(stageIds(settledReady([{ localProductId: 'published', ref }]))).toContain('evidence')
    expect(stageIds(settledReady([]))).toContain('evidence')
  })
  it('核验未落定（进行中/结果过期/别的店铺）：本地行已进过 eBay 后台的产品不闪现', () => {
    for (const verification of [checking, staleKey, otherStore]) {
      const ids = stageIds(verification)
      expect(ids).not.toContain('published')
      expect(ids).not.toContain('evidence')
    }
  })
  it('读取失败 fail-safe：有后台证据的产品也保留在优品仓库', () => {
    const ids = stageIds(failed)
    expect(ids).toContain('published')
    expect(ids).toContain('evidence')
  })
})

describe('优品仓库 · 派生口径字面守卫', () => {
  it('只按「线上发布当前列出」移出，不再无条件排除同 listingId 本地行', () => {
    expect(premium).toContain('!scheduledCandidates.some(product=>Boolean(product.listingId)&&product.listingId===draft.listing.listingId)')
    expect(premium).not.toContain('&&!localProducts.some(product=>Boolean(product.listingId)&&product.listingId===draft.listing.listingId)&&')
  })
  it('核验落定判据单独成常量：结果过期与进行中都不算落定', () => {
    expect(app).toContain("const publishDraftSettled=publishDraftVerification.storeId===activeStore?.id&&publishDraftVerification.inputKey===publishDraftInputKey&&publishDraftVerification.status!=='checking'")
  })
})
