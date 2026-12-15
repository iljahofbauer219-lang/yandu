/**
 * 一次「eBay保存发布」流程自己开出的刊登页签里，哪些是多余的、该关掉。
 * 只认调用方传进来的页签号：用户手动开的页签永远不会出现在清单里。
 */
export function redundantEbayFlowTabIds(tabIds:Array<string|null|undefined>,keepTabId:string|null|undefined):string[]{
  const keep=typeof keepTabId==='string'?keepTabId:''
  const seen=new Set<string>()
  const redundant:string[]=[]
  for(const tabId of tabIds){
    if(typeof tabId!=='string'||!tabId||tabId===keep||seen.has(tabId))continue
    seen.add(tabId)
    redundant.push(tabId)
  }
  return redundant
}
