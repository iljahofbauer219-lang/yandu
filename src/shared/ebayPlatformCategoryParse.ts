import type { EbayPlatformCategoryOption } from './contracts'
import { isEbayResearchCategoryUsable } from './ebayMarketResearchParse'

/** 页面脚本文本里解析出的一条原始推荐：只带真叶 ID 与完整面包屑，不带任何合成值 */
export interface EbayPlatformCategoryRecommendation {
  categoryId: string
  path: string
  leaf: boolean
}

const cleanText = (value: string): string => value.replace(/\s+/g, ' ').trim()

const RECOMMENDATION_MARKER = '"categoryRecommendation"'
const OPTIONS_MARKER = '"options":['
const LEGACY_MARKER = '"CategoryViewModel"'

/**
 * 现网真源：CATEGORY_RECOMMENDATION.categoryRecommendation.options[]，
 * 形如 {"value":33655,"label":{"textSpans":[{"text":"eBay Motors > …"}]},"leaf":true}（value 为数字、无引号）。
 * 只认显式 leaf:true 的真叶项，绝不产出合成 ID。
 */
function parseRecommendationOptions(scriptText: string): EbayPlatformCategoryRecommendation[] {
  const markerIndex = scriptText.indexOf(RECOMMENDATION_MARKER)
  if (markerIndex < 0) return []
  const optionsIndex = scriptText.indexOf(OPTIONS_MARKER, markerIndex)
  if (optionsIndex < 0) return []
  const segments = scriptText.slice(optionsIndex + OPTIONS_MARKER.length).split('"value":').slice(1)
  const parsed: EbayPlatformCategoryRecommendation[] = []
  for (const segment of segments) {
    const idMatch = segment.match(/^\s*"?(\d{1,9})"?/)
    if (!idMatch) continue
    const leafMatch = segment.match(/"leaf"\s*:\s*(true|false)/)
    if (leafMatch?.[1] !== 'true') continue
    // 只取本项自己的 leaf 之前的面包屑，避免把数组之后的无关 JSON 拼进来
    const head = segment.slice(0, leafMatch.index ?? segment.length)
    const path = [...head.matchAll(/"text":"([^"]*)"/g)].map(hit => cleanText(hit[1])).sort((a, b) => b.length - a.length)[0] || ''
    if (!path) continue
    parsed.push({ categoryId: idMatch[1], path, leaf: true })
  }
  return parsed
}

/** 旧结构兜底：CategoryViewModel 的字符串 value＋含「>」的面包屑 text */
function parseLegacyCategoryViewModels(scriptText: string): EbayPlatformCategoryRecommendation[] {
  const parsed: EbayPlatformCategoryRecommendation[] = []
  let cursor = -1
  for (;;) {
    cursor = scriptText.indexOf(LEGACY_MARKER, cursor + 1)
    if (cursor < 0) break
    const chunk = scriptText.slice(cursor, cursor + 3000)
    const idMatch = chunk.match(/"value":"(\d{2,9})"/)
    const path = [...chunk.matchAll(/"text":"([^"]*)"/g)].map(hit => hit[1]).find(text => text.includes('>'))
    if (!idMatch || !path) continue
    parsed.push({ categoryId: idMatch[1], path: cleanText(path), leaf: true })
  }
  return parsed
}

/** 页面脚本文本 → 推荐候选。没有任何可用标记时返回空数组，调用方据此报中文错误而不是写脏数据 */
export function parseEbayPlatformCategoryRecommendations(scriptText: string): EbayPlatformCategoryRecommendation[] {
  const text = String(scriptText || '')
  if (!text) return []
  const recommended = parseRecommendationOptions(text)
  if (recommended.length) return recommended
  return parseLegacyCategoryViewModels(text)
}

const MAX_OPTIONS = 40

/** 推荐候选 → 下拉选项：首条为最佳匹配置顶，其余按推荐顺序；非数字 ID、缺路径、重复 ID 一律丢弃 */
export function toEbayPlatformCategoryOptions(recommendations: EbayPlatformCategoryRecommendation[]): EbayPlatformCategoryOption[] {
  const options: EbayPlatformCategoryOption[] = []
  const seen = new Set<string>()
  for (const item of recommendations || []) {
    const categoryId = String(item?.categoryId || '').trim()
    if (!isEbayResearchCategoryUsable(categoryId)) continue
    const name = cleanText(String(item?.path || ''))
    if (!name || seen.has(categoryId)) continue
    seen.add(categoryId)
    options.push({ categoryId, name, soldCount: options.length === 0 ? 999999 : 0 })
    if (options.length >= MAX_OPTIONS) break
  }
  return options
}
