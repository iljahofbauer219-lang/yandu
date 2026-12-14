import type { EbayMarketKeywordStat, EbayTitleAudit } from './contracts'

const connectorTerms=new Set(['a','an','and','for','in','of','on','the','to','with'])

function words(value:string) {
  return value.toLowerCase().replace(/&/g,' and ').match(/[a-z0-9]+/g)||[]
}

export function auditEbayTitle(title:string,originalTitle:string,confirmedTerms:EbayMarketKeywordStat[],verifiedFacts:string[]=[],manuallyVerifiedTerms:string[]=[]):EbayTitleAudit {
  const titleWords=words(title)
  const originalWords=new Set(words(originalTitle))
  const marketWords=new Set(confirmedTerms.flatMap(item=>words(item.term)))
  const factWords=new Set(verifiedFacts.flatMap(item=>words(item)))
  const allowedWords=new Set([...originalWords,...marketWords,...factWords,...connectorTerms])
  const counts=new Map<string,number>()
  titleWords.forEach(word=>counts.set(word,(counts.get(word)||0)+1))
  const duplicateTerms=[...counts].filter(([word,count])=>count>1&&!connectorTerms.has(word)).map(([word])=>word)
  const unverifiedTerms=[...new Set(titleWords.filter(word=>!allowedWords.has(word)))]
  // 人工核认只放行「未核实词」这一项：审计仍如实列出未核实词，核认过的另列，剩下未核认的继续阻断
  const manualWords=new Set(manuallyVerifiedTerms.flatMap(item=>words(item)))
  const manuallyVerifiedHits=unverifiedTerms.filter(word=>manualWords.has(word))
  const pendingUnverifiedTerms=unverifiedTerms.filter(word=>!manualWords.has(word))
  const first=titleWords[0]||'',last=titleWords.at(-1)||''
  const danglingConnector=connectorTerms.has(first)||connectorTerms.has(last)
  const normalizedTitle=` ${titleWords.join(' ')} `
  const confirmedTermHits=confirmedTerms.filter(item=>{
    const term=words(item.term).join(' ')
    return term&&normalizedTitle.includes(` ${term} `)
  }).map(item=>item.term)
  const totalWeight=confirmedTerms.reduce((sum,item)=>sum+Math.max(1,item.count),0)
  const hitWeight=confirmedTerms.filter(item=>confirmedTermHits.includes(item.term)).reduce((sum,item)=>sum+Math.max(1,item.count),0)
  const coverageScore=totalWeight?Math.round(hitWeight/totalWeight*100):0
  const characterCount=title.trim().length
  const withinLimit=characterCount>=20&&characterCount<=80
  const passed=withinLimit&&!duplicateTerms.length&&!danglingConnector&&!pendingUnverifiedTerms.length&&(confirmedTerms.length?confirmedTermHits.length>0:true)
  return {characterCount,withinLimit,duplicateTerms,danglingConnector,confirmedTermHits,unverifiedTerms,manuallyVerifiedTerms:manuallyVerifiedHits,pendingUnverifiedTerms,coverageScore,passed}
}
