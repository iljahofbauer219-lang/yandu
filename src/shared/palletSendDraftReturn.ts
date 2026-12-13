// 「我的货盘 → 送eBay」遇到同 listingId 未打回优品草稿时的阶段归位规划（纯函数）：
// 本地产品与优品仓库按阶段互斥列示，本地行与未打回草稿并存会让产品在两处都不列。
// 草稿与既有本地行都没进过 eBay 后台（无 publishRef / draftSavedAt）→ 把草稿标记已打回，产品落本地产品；
// 任一方已进 eBay 后台 → 属线上发布/已上架环节，送eBay 不得把它拉回本地：既有行原样返回，无行则拒绝并给中文原因。
export type PalletSendDraftAction = 'none' | 'mark-returned' | 'keep' | 'block'
export interface PalletSendDraftState {
  hasUnreturnedDraft: boolean
  draftEnteredEbay: boolean
  localRowExists: boolean
  localEnteredEbay: boolean
}

export function planPalletSendDraft(state: PalletSendDraftState): PalletSendDraftAction {
  if (!state.hasUnreturnedDraft) return 'none'
  if (state.draftEnteredEbay || state.localEnteredEbay) return state.localRowExists ? 'keep' : 'block'
  return 'mark-returned'
}
