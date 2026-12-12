import type { EbayMarketKeywordStat, EbayMarketResearchSnapshot } from './contracts'

const phraseTranslations:Record<string,string>={
  'tailgate lift assist system':'尾门升降辅助系统',
  'utility trailer':'多功能拖车',
}

const wordTranslations:Record<string,string>={
  tailgate:'尾门',
  lift:'升降',
  assist:'辅助',
  system:'系统',
  trailer:'拖车',
  ramp:'坡道',
  sided:'双侧',
  utility:'多功能',
  pounds:'磅',
  black:'黑色',
  yellow:'黄色',
}

const separatelyTranslatedWords=new Set(['pounds','black','yellow'])

/** 本地兜底词典：命不中就返回空串，界面据此判定「无可信中文释义」，不再用占位词顶替 */
export function ebayMarketTermTranslation(term:string):string{
  const normalized=term.trim().toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ')
  if(!normalized)return ''
  const phrase=phraseTranslations[normalized]
  if(phrase)return phrase
  const words=normalized.split(' ')
  if(words.some(word=>!/^\d+$/.test(word)&&!wordTranslations[word]))return ''
  return words.map((word,index)=>{
    if(/^\d+$/.test(word))return `${index?' ':''}${word} `
    return `${index&&separatelyTranslatedWords.has(word)?' ':''}${wordTranslations[word]}`
  }).join('').replace(/\s+/g,' ').trim()
}

/** 纯数字/年份区间/尺寸/功率电压等规格词：本身无需翻译，界面保留原文、不显示中文行 */
export function isEbayMarketTermNumericSpec(term:string):boolean{
  const cleaned=term.trim().toLowerCase().replace(/[\s'’.,x×\-–/]+/g,'')
  return /^\d+(?:v|w|ah|wh|lb|lbs|kg|mm|cm|in|inch|ft|pcs)?$/.test(cleaned)
}

/** 界面释义取值：落库中文优先；规格词或模型保留原文的词返回 null（不显示中文行）；词典也无映射时同样不显示中文行，交由失败提示与重试入口承接 */
export function ebayMarketTermDisplayGloss(term:string,zh:string|undefined,unavailable:Set<string>):string|null{
  if(zh)return zh
  if(isEbayMarketTermNumericSpec(term)||unavailable.has(term.trim().toLowerCase()))return null
  return ebayMarketTermTranslation(term)||null
}

/** 翻译服务失败时会原样回退英文，必须判定为不可信，避免把英文当中文释义写库或显示 */
export function isReliableChineseTranslation(source:string,translated:string):boolean{
  const from=(source||'').trim()
  const to=(translated||'').trim()
  if(!from||!to)return false
  if(to.toLowerCase()===from.toLowerCase())return false
  return /[\u4e00-\u9fff]/.test(to)
}

/** 记录模型不肯给出中文的词（品牌/型号/纯数字等），避免每次启动或开页重复付费重译 */
export function markEbayMarketTermsUnavailable(snapshot:EbayMarketResearchSnapshot,terms:string[]):EbayMarketResearchSnapshot{
  const existing=snapshot.zhUnavailable||[]
  const seen=new Set(existing.map(term=>term.trim().toLowerCase()))
  const added=[...new Set(terms.map(term=>term.trim()).filter(Boolean))].filter(term=>!seen.has(term.toLowerCase()))
  if(!added.length)return snapshot
  return {...snapshot,zhUnavailable:[...existing,...added]}
}

/** 把翻译结果写回市场研究快照；新译文覆盖旧值，无任何变化时返回同一个快照引用 */
export function applyEbayMarketTermTranslations(snapshot:EbayMarketResearchSnapshot,translations:Record<string,string>):EbayMarketResearchSnapshot{
  const lookup=new Map<string,string>()
  for(const [term,zh] of Object.entries(translations||{})){
    if(isReliableChineseTranslation(term,zh))lookup.set(term.trim().toLowerCase(),zh.trim())
  }
  if(!lookup.size)return snapshot
  const key=(term:string)=>term.trim().toLowerCase()
  const fill=(list:EbayMarketKeywordStat[])=>{
    const next=list.map(item=>{const zh=lookup.get(key(item.term));return zh&&zh!==item.zh?{...item,zh}:item})
    return next.some((item,index)=>item!==list[index])?next:list
  }
  const keywords=fill(snapshot.keywords)
  const combinations=fill(snapshot.combinations)
  const coreVariants=snapshot.coreVariants?fill(snapshot.coreVariants):snapshot.coreVariants
  const queryZh=lookup.get(key(snapshot.query))||snapshot.queryZh
  if(keywords===snapshot.keywords&&combinations===snapshot.combinations&&coreVariants===snapshot.coreVariants&&queryZh===snapshot.queryZh)return snapshot
  return {...snapshot,keywords,combinations,coreVariants,queryZh}
}
