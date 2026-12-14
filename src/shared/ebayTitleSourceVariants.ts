import type { EbayTitleStageSource, EbayTitleVariant } from './contracts'

/** 各来源的方案 id 集合：与主进程生成侧策略一一对应（生成不足即抛错，故不符只可能是历史串源数据） */
export const EBAY_TITLE_SOURCE_VARIANT_IDS:Record<EbayTitleStageSource,ReadonlyArray<EbayTitleVariant['id']>>={
  ORIGINAL_FACTS:['ORIGINAL_TRIM','FIT_SEARCH'],
  MARKET:['SEARCH','PARAMETER','BENEFIT','SCENARIO','INTENT','BALANCED']
}

/** 方案集合必须恰好等于该来源的策略集合：跨来源、旧版缺项、重复项一律判为不匹配 */
export function ebayTitleVariantsMatchSource(source:EbayTitleStageSource,variants:ReadonlyArray<{id:string}>|undefined|null):boolean {
  const allowed=EBAY_TITLE_SOURCE_VARIANT_IDS[source]
  if(!allowed||!variants||variants.length!==allowed.length)return false
  const ids=new Set(variants.map(variant=>variant.id))
  return allowed.every(id=>ids.has(id))
}

/** 审核记录的来源：source 字段上线前的旧记录一律是数据优化 */
export function ebayTitleDecisionSource(decision:{source?:string}|null|undefined):EbayTitleStageSource {
  return decision?.source==='ORIGINAL_FACTS'?'ORIGINAL_FACTS':'MARKET'
}
