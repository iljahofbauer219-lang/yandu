export interface StoredSourceUrlPair {
  sourceUrl: string
  url: string
}

/** 只收本商品原图、且转存地址确实变了的转存结果；已有同一映射不重复计数 */
export function mergeStoredSourceUrls(
  rawUrls: string[],
  pairs: StoredSourceUrlPair[],
  current: Record<string, string> = {}
): { remap: Record<string, string>; applied: number } {
  const allowed = new Set(rawUrls.filter(Boolean))
  const remap: Record<string, string> = { ...current }
  let applied = 0
  for (const pair of pairs) {
    const sourceUrl = pair?.sourceUrl || ''
    const url = pair?.url || ''
    if (!sourceUrl || !url || sourceUrl === url) continue
    if (!allowed.has(sourceUrl)) continue
    if (remap[sourceUrl] === url) continue
    remap[sourceUrl] = url
    applied++
  }
  return { remap, applied }
}

/** 按新地址迁移并去重，保序 */
export function swapSourceUrls(urls: string[], remap: Record<string, string>): string[] {
  return [...new Set(urls.map(url => remap[url] || url))]
}

/** 角色标注按新地址迁移；新旧地址撞在一起时以已是新地址的条目为准 */
export function swapCurationKeys<T>(curation: Record<string, T>, remap: Record<string, string>): Record<string, T> {
  const next: Record<string, T> = {}
  for (const [key, value] of Object.entries(curation)) {
    if (remap[key]) continue
    next[key] = value
  }
  for (const [key, value] of Object.entries(curation)) {
    const target = remap[key]
    if (!target || target in next) continue
    next[target] = value
  }
  return next
}

/** 合规事实（尺寸/视觉审核/图文页图集）仍按原地址取，由转存地址反查原地址 */
export function originalSourceUrl(url: string, remap: Record<string, string>): string {
  for (const [source, target] of Object.entries(remap)) {
    if (target === url) return source
  }
  return url
}
