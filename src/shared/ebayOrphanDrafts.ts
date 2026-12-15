import { ebayDraftTitleMatches, type EbayDraftRow } from './ebayDraftDedup'

/**
 * 孤儿草稿找回（纯函数）：优品草稿未打回、本地没有对应行，但 eBay 后台草稿栏里确实还有同标题草稿。
 * 这类草稿不会出现在「线上发布」（候选只从本地行派生），需要给出提示与恢复入口，
 * 恢复一律走既有「进入发布」复用这条草稿，绝不重复新建。
 * 只提示「确实读到的那一行」，读不全也不会误报；歧义一律不猜。
 */
export interface OrphanPublishDraftCandidate {
  id: string
  listingId: string
  title: string
  /** 备选标题（来源标题）：eBay 草稿可能仍是优化前标题 */
  altTitle?: string
  returnedAt?: string | null
  publishRef?: { kind: string } | null
}
export interface OrphanPublishDraftInput {
  rows: EbayDraftRow[]
  drafts: OrphanPublishDraftCandidate[]
  /** 仍有本地行的 listingId：这些走线上发布核验，不参与找回 */
  localListingIds: string[]
  /** 已被核实通过的本地行占用的后台草稿号 */
  claimedDraftIds: string[]
}
export interface OrphanPublishDraft {
  draftId: string
  listingId: string
  title: string
  ebayDraftId: string
  ebayDraftUrl: string
  updatedText: string
}

export function planOrphanPublishDrafts(input: OrphanPublishDraftInput): OrphanPublishDraft[] {
  const rows = [...new Map(input.rows.filter(row => row.draftId).map(row => [row.draftId, row])).values()]
  if (!rows.length) return []
  const local = new Set(input.localListingIds.filter(Boolean))
  const claimed = new Set(input.claimedDraftIds.filter(Boolean))
  const matched: OrphanPublishDraft[] = []
  for (const draft of input.drafts) {
    if (draft.returnedAt) continue
    if (draft.publishRef?.kind === 'listing') continue
    if (local.has(draft.listingId)) continue
    const candidates = rows.filter(row => !claimed.has(row.draftId) &&
      (ebayDraftTitleMatches(row.title, draft.title) || (draft.altTitle ? ebayDraftTitleMatches(row.title, draft.altTitle) : false)))
    if (candidates.length !== 1) continue
    const row = candidates[0]
    matched.push({ draftId: draft.id, listingId: draft.listingId, title: draft.title, ebayDraftId: row.draftId, ebayDraftUrl: row.href, updatedText: row.updatedText })
  }
  // 两条优品草稿指向同一条后台草稿：无法判断该归谁，一律不指路
  const owners = new Map<string, number>()
  for (const item of matched) owners.set(item.ebayDraftId, (owners.get(item.ebayDraftId) || 0) + 1)
  return matched.filter(item => owners.get(item.ebayDraftId) === 1)
}
