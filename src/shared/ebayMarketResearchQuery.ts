/**
 * 核心商品词归一与长度上限：
 * 翻译服务对单次输入有 8192 字符上限，核心商品词若不受限会稳定触发超长拒绝，
 * 因此请求侧一律先归一：折叠空白、去首尾空白、截到上限。
 */
export const EBAY_MARKET_QUERY_MAX_LENGTH=120

export function normalizeEbayMarketQuery(raw:string):string{
  return String(raw||'').replace(/\s+/g,' ').trim().slice(0,EBAY_MARKET_QUERY_MAX_LENGTH)
}
