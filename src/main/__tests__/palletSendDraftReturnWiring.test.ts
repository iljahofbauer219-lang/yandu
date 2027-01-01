import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../../..')
const mainSource = readFileSync(path.join(ROOT, 'src/main/main.ts'), 'utf8')
const seg = mainSource.split('async function sendMyPalletToEbay(')[1]?.split('async function readEbayProductByUrl(')[0] ?? ''

describe('送eBay 遇未打回优品草稿 · 主进程接线守卫', () => {
  it('模块已导入', () => {
    expect(mainSource).toContain("import { planPalletSendDraft } from '../shared/palletSendDraftReturn'")
  })
  it('按 planPalletSendDraft 判定，草稿未进 eBay 后台时标记已打回', () => {
    expect(seg).toContain('planPalletSendDraft({')
    expect(seg).toContain('hasUnreturnedDraft: Boolean(draft)')
    expect(seg).toContain('draftEnteredEbay: Boolean(draft?.publishRef || draft?.draftSavedAt)')
    expect(seg).toContain('localRowExists: Boolean(existing)')
    expect(seg).toContain('localEnteredEbay: Boolean(existing?.publishRef || existing?.draftSavedAt)')
    expect(seg).toContain('saveEbayOptimizationDraft({ ...draft, returnedAt: capturedAt })')
  })
  it('已进 eBay 后台且无本地行时拒绝重复送入并给全文中文原因', () => {
    expect(seg).toContain("if (draftAction === 'block') throw new Error(")
    expect(seg).toContain('该产品已在优品仓库并已存入 eBay 草稿')
    expect(seg).toContain('打回本地')
  })
  it('草稿标记先于「既有本地行直接返回」，既有行也能自愈为本地产品可见', () => {
    const markIndex = seg.indexOf('saveEbayOptimizationDraft({ ...draft, returnedAt: capturedAt })')
    const returnMatch = seg.match(/if \(existing\) \{[\s\S]*?return existing\s*\}/)
    const returnIndex = returnMatch?.index ?? -1
    expect(returnMatch?.[0]).toContain('setEbayLocalProductOwner(existing.id, ownerUserId)')
    expect(markIndex).toBeGreaterThan(-1)
    expect(returnIndex).toBeGreaterThan(markIndex)
  })
})
