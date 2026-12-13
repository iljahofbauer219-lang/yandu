// eBay 后台草稿被人工删除后的阶段回退规划（纯函数）：
// 仅当核实读取成功（pageOk）且该本地行的草稿 ref 在 eBay 草稿行与同标题 ACTIVE listing 中均缺失时，
// 才判定为「远端已删」→ 删本地行回优品仓库；读取失败/草稿仍在/已上架一律不动（fail-safe）。
export interface StaleDraftHealLocal {
  id: string
  listingId: string
  title: string
  publishRef?: { kind: string; id?: string; url?: string } | null
  draftSavedAt?: string | null
}
export interface StaleDraftHealDraft { id: string; listingId: string; returnedAt?: string | null }
export interface StaleDraftHealListing { title?: string; status?: string; itemId?: string }
export interface StaleDraftHealDraftRow { id?: string; url?: string; title?: string }
export interface StaleDraftHealInput {
  readOk: boolean
  draftRows: StaleDraftHealDraftRow[]
  listings: StaleDraftHealListing[]
  localProducts: StaleDraftHealLocal[]
  drafts: StaleDraftHealDraft[]
}
export interface StaleDraftHealPlan { staleLocalIds: string[]; draftIdsToClear: string[] }

export function planStaleDraftHeal(input: StaleDraftHealInput): StaleDraftHealPlan {
  const empty: StaleDraftHealPlan = { staleLocalIds: [], draftIdsToClear: [] }
  if (!input.readOk) return empty
  const staleLocalIds: string[] = []
  const draftIdsToClear: string[] = []
  for (const product of input.localProducts) {
    const ref = product.publishRef
    const tracked = ref?.kind === 'listing' ? false : ((ref?.kind === 'draft' && (ref.id || ref.url)) || product.draftSavedAt)
    if (!tracked) continue
    const refId = ref?.kind === 'draft' ? String(ref.id || '') : ''
    const inDrafts = input.draftRows.some(row =>
      (refId && String(row.id || '') === refId) ||
      (refId && String(row.url || '').includes(refId)) ||
      (!refId && String(row.title || '') === product.title))
    if (inDrafts) continue
    const listed = input.listings.some(listing => String(listing.status || '').toUpperCase() === 'ACTIVE' && String(listing.title || '') === product.title)
    if (listed) continue
    staleLocalIds.push(product.id)
    const draft = input.drafts.find(entry => entry.listingId === product.listingId && !entry.returnedAt)
    if (draft) draftIdsToClear.push(draft.id)
  }
  return { staleLocalIds, draftIdsToClear }
}
