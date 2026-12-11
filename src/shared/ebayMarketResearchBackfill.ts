/** 启动批量补齐市场快照的目标筛选：已有快照的不重跑，无核心词或核心词无语义的不浪费检索 */
export interface EbayMarketBackfillProduct {
  listingId:string
  title:string
  coreTermEn:string
}

export interface EbayMarketBackfillSkip {
  listingId:string
  title:string
  reason:string
}

export function selectEbayMarketResearchBackfillTargets(products:EbayMarketBackfillProduct[],existingListingIds:Set<string>):{targets:EbayMarketBackfillProduct[];skipped:EbayMarketBackfillSkip[]}{
  const targets:EbayMarketBackfillProduct[]=[]
  const skipped:EbayMarketBackfillSkip[]=[]
  for(const product of products){
    if(existingListingIds.has(product.listingId))continue
    const query=(product.coreTermEn||'').trim()
    if(!query){skipped.push({listingId:product.listingId,title:product.title,reason:'缺少核心商品词，无法代表商品检索'});continue}
    if(/^unknown item$/i.test(query)){skipped.push({listingId:product.listingId,title:product.title,reason:'核心商品词为 Unknown Item，标题也无语义，检索无意义'});continue}
    targets.push(product)
  }
  return {targets,skipped}
}
