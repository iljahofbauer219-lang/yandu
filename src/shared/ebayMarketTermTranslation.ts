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

export function ebayMarketTermTranslation(term:string):string{
  const normalized=term.trim().toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ')
  if(!normalized)return ''
  const phrase=phraseTranslations[normalized]
  if(phrase)return phrase
  const words=normalized.split(' ')
  if(words.some(word=>!/^\d+$/.test(word)&&!wordTranslations[word]))return '待核对'
  return words.map((word,index)=>{
    if(/^\d+$/.test(word))return `${index?' ':''}${word} `
    return `${index&&separatelyTranslatedWords.has(word)?' ':''}${wordTranslations[word]}`
  }).join('').replace(/\s+/g,' ').trim()
}
