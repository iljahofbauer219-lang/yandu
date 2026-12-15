// eBay 后台草稿被人工删除后的阶段回退规划（纯函数）：
// 仅当核实读取成功且草稿栏确实读完整（逐页读完、无看不懂的分页）、
// 且该本地行的草稿在 eBay 草稿行与同标题 ACTIVE listing 中均缺失时，才判定为「远端已删」→ 删本地行回优品仓库。
// 读取失败/没读完/一行都没读到/草稿仍在/已上架一律不动（fail-safe：宁可留着也不误删仍在后台的草稿）。
import { ebayDraftTitleMatches } from './ebayDraftDedup'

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
  /** 草稿栏是否逐页读完；翻页失败、分页控件看不懂一律为 false */
  readComplete: boolean
  draftRows: StaleDraftHealDraftRow[]
  listings: StaleDraftHealListing[]
  localProducts: StaleDraftHealLocal[]
  drafts: StaleDraftHealDraft[]
}
export interface StaleDraftHealPlan { staleLocalIds: string[]; draftIdsToClear: string[] }

export function planStaleDraftHeal(input: StaleDraftHealInput): StaleDraftHealPlan {
  const empty: StaleDraftHealPlan = { staleLocalIds: [], draftIdsToClear: [] }
  if (!input.readOk || !input.readComplete) return empty
  // 空列表证明不了任何草稿被删：骨架没渲染完、分页没读到、店铺被切走都会读成空
  if (!input.draftRows.length) return empty
  const staleLocalIds: string[] = []
  const draftIdsToClear: string[] = []
  for (const product of input.localProducts) {
    const ref = product.publishRef
    const tracked = ref?.kind === 'listing' ? false : ((ref?.kind === 'draft' && (ref.id || ref.url)) || product.draftSavedAt)
    if (!tracked) continue
    const refId = ref?.kind === 'draft' ? String(ref.id || '') : ''
    // 跟踪号对不上时仍按标题认草稿：eBay 列表会截断标题，且草稿号可能因重建而变；
    // 只要后台还有同标题草稿就一律不动，绝不把仍在后台的草稿当成已删。
    const inDrafts = input.draftRows.some(row =>
      (refId && String(row.id || '') === refId) ||
      (refId && String(row.url || '').includes(refId)) ||
      ebayDraftTitleMatches(String(row.title || ''), product.title))
    if (inDrafts) continue
    const listed = input.listings.some(listing => String(listing.status || '').toUpperCase() === 'ACTIVE' && String(listing.title || '') === product.title)
    if (listed) continue
    staleLocalIds.push(product.id)
    const draft = input.drafts.find(entry => entry.listingId === product.listingId && !entry.returnedAt)
    if (draft) draftIdsToClear.push(draft.id)
  }
  return { staleLocalIds, draftIdsToClear }
}
