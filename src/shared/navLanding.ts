// 导航落地判定：ERR_ABORTED 兜底与重试只认「与请求同目标」的落地，
// 停在首页/类目/他商品等任何其它允许页都不得被当作导航成功（地址栏与视图脱同步根因）。
const keyOf = (url: string) => {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return ''
    const host = parsed.hostname.replace(/^www\./, '')
    const route = parsed.searchParams.get('route') || ''
    const id = parsed.searchParams.get('product_id') || parsed.searchParams.get('product_category_id') || parsed.searchParams.get('category_id') || parsed.searchParams.get('path') || ''
    return `${host}|${parsed.pathname}|${route}|${id}`
  } catch {
    return ''
  }
}

export function isExpectedLanding(current: string, requested: string) {
  const landed = keyOf(current)
  return Boolean(landed) && landed === keyOf(requested)
}