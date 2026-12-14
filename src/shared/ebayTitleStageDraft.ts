import type { EbayTitleStageSource } from './contracts'

export interface EbayTitleStageDraftFingerprintInput {
  originalTitle:string
  source:EbayTitleStageSource
  researchSnapshotId?:string
}

/** 草稿新鲜度指纹：原标题或所依据的市场快照变了即视为过期，过期草稿只提示、不自动重新生成 */
export function buildEbayTitleStageDraftFingerprint(input:EbayTitleStageDraftFingerprintInput):string {
  const originalTitle=String(input.originalTitle||'').trim().replace(/\s+/g,' ')
  const researchSnapshotId=input.source==='MARKET'?String(input.researchSnapshotId||'').trim():''
  return `${input.source}|${originalTitle}|${researchSnapshotId}`
}

export function isEbayTitleStageDraftFresh(stored:string|undefined|null,current:string):boolean {
  return Boolean(stored)&&stored===current
}

/** 还没译过的标题：已缓存的不再请求、重复标题只算一次，避免为同一句标题重复付费 */
export function pendingEbayTitleVariantTranslations<T extends {title:string}>(variants:T[],cached:Record<string,string>):T[] {
  const seen=new Set<string>()
  return variants.filter(variant=>{
    const title=variant.title.trim()
    if(!title||seen.has(title)||String(cached[variant.title]||'').trim())return false
    seen.add(title)
    return true
  })
}
