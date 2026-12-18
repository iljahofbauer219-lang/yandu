/**
 * eBay 刊登标题的原文口径。
 *
 * 实证（活体 CDP，lang=zh 物品页）：eBay 买家页会按会话语言机器翻译标题——h1 与 JSON-LD Product.name 都是译文，
 * 整块标题容器的 textContent 还会把「译文 + 页面提示文字 + 原文」拼成一串；原文只出现在
 * 原文浮层 .x-item-title__infoOverlay_content 与 document.title / og:title（带 " | eBay" 后缀）。
 * 卖家专区在售栏（/sh/lst/active）不翻译，行内标题即原文。
 *
 * 因此原文优先级：原文浮层 → document.title（剥后缀）→ JSON-LD → DOM 文本；
 * 没有物品标题节点（错误页/验证页）一律不认标题，避免把 "Error Page" 之类落库。
 * eBay 标题硬上限 80 字符，超出即判不可信，不得落库。
 */
export const EBAY_TITLE_MAX_LENGTH = 80

export interface EbayTitleCandidates {
  titleNodePresent?: boolean
  documentTitle?: string | null
  originalOverlayText?: string | null
  structuredName?: string | null
  domText?: string | null
}

const clean = (value: unknown) => String(value ?? '').replace(/\s+/g, ' ').trim()

/** JSON-LD 的标题是脚本文本，实体不会被解析器解码（15&#034; → 15"）；DOM 文本已是解码态，不再二次解码 */
const decodeEntities = (value: string) => value
  .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) => String.fromCodePoint(parseInt(code, 16)))
  .replace(/&#(\d+);/g, (_match, code: string) => String.fromCodePoint(Number(code)))
  .replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')

const stripEbaySuffix = (value: string) => value.replace(/\s*\|\s*eBay\s*$/i, '').trim()

export function pickEbayOriginalTitle(candidates: EbayTitleCandidates): string {
  const overlay = clean(candidates.originalOverlayText)
  if (overlay) return overlay
  if (!candidates.titleNodePresent) return ''
  const documentTitle = stripEbaySuffix(clean(candidates.documentTitle))
  if (documentTitle) return documentTitle
  const structured = clean(decodeEntities(clean(candidates.structuredName)))
  if (structured) return structured
  return clean(candidates.domText)
}

export function isPlausibleEbayTitle(title: string): boolean {
  const value = clean(title)
  return value.length > 0 && value.length <= EBAY_TITLE_MAX_LENGTH
}
