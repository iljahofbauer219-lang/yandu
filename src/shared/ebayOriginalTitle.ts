/**
 * eBay 刊登标题的原文口径。
 *
 * 页面 DOM 的标题容器可能被译文或页面提示文字污染（整块 textContent 会把「译文 + 提示 + 原文」拼成一串），
 * 因此原文标题一律优先取 eBay 自带的结构化数据（JSON-LD Product.name），DOM 文本只作回落；
 * eBay 标题硬上限 80 字符，超出即判不可信，不得落库。
 */
export const EBAY_TITLE_MAX_LENGTH = 80

export interface EbayTitleCandidates {
  structuredName?: string | null
  domText?: string | null
}

const clean = (value: unknown) => String(value ?? '').replace(/\s+/g, ' ').trim()

export function pickEbayOriginalTitle(candidates: EbayTitleCandidates): string {
  const structured = clean(candidates.structuredName)
  if (structured) return structured
  return clean(candidates.domText)
}

export function isPlausibleEbayTitle(title: string): boolean {
  const value = clean(title)
  return value.length > 0 && value.length <= EBAY_TITLE_MAX_LENGTH
}
