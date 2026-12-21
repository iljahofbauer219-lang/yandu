/**
 * 适用性（Compatibility）计划解析（2026-12-16 用户拍板：自动填写要按描述真实内容把「适用性」也设好）。
 * 只从标题与描述的原文里解析品牌/车型/年份/车款关键词，解析不出来就返回 null——写页绝不编造型号；
 * 落笔前由渲染层弹「适用性确认清单」，用户确认后才写。
 */

export interface EbayFitmentPlan {
  make: string
  model: string
  years: number[]
  /** 车款树里要勾选的车款必须同时含这些关键词；空数组＝按品牌+车型+年份全选 */
  trimKeywords: string[]
  /** 命中的原文行，供确认清单点名依据 */
  evidence: string
}

/** 车辆线索触发词：后面必须紧跟年份与两个首字母大写的词（品牌/车型），否则不算 */
const TRIGGER = /\b(?:for|fits?|compatible\s+with)\b[:：]?/gi
const MAKE = /^[A-Z][A-Za-z]*$/
const MODEL = /^[A-Z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*$/
const YEAR_TOKEN = /^(?:19|20)\d{2}(?:[-–—/](?:19|20)?\d{2,4})?[,;、]?$/
const SEPARATOR = /^[-–—/,;、]+$/
const YEAR_RANGE = /\b((?:19|20)\d{2})\s*(?:[-–—/]\s*((?:19|20)\d{2}))?/g
const DOOR = /\b([2-6])\s*(?:-|\s)?(?:full[\s-]*size\s*)?doors?\b/i
/** 车厢关键词按优先级取第一个：同时出现多个时只认最具体的那一个，避免把车款树筛成空集 */
const CAB_KEYWORDS = ['Crew Cab', 'Extended Cab', 'Regular Cab', 'Double Cab', 'Quad Cab', 'King Cab', 'Access Cab', 'Standard Cab', 'Single Cab', 'SuperCab', 'SuperCrew', 'CrewMax']
/** 泛词绝不当作品牌或车型：「Fits most cars and trucks」这类不是适用性 */
const STOP_WORDS = new Set([
  'car', 'cars', 'truck', 'trucks', 'most', 'all', 'any', 'universal', 'vehicle', 'vehicles', 'auto', 'autos',
  'suv', 'suvs', 'pickup', 'sedan', 'van', 'vans', 'motorcycle', 'and', 'the', 'with', 'your', 'this', 'that',
  'these', 'those', 'new', 'oem', 'aftermarket', 'replacement', 'part', 'parts', 'accessory', 'accessories'
])

const inRange = (year: number) => year >= 1990 && year <= 2035

function vehicleFromLine(line: string): { make: string; model: string } | null {
  TRIGGER.lastIndex = 0
  let matched: RegExpExecArray | null
  while ((matched = TRIGGER.exec(line))) {
    const parts = line.slice(matched.index + matched[0].length).trim().split(/\s+/).filter(Boolean)
    let index = 0
    while (index < parts.length && (YEAR_TOKEN.test(parts[index]) || SEPARATOR.test(parts[index]))) index += 1
    const make = parts[index] || ''
    const model = parts[index + 1] || ''
    if (!MAKE.test(make) || !MODEL.test(model)) continue
    if (STOP_WORDS.has(make.toLowerCase()) || STOP_WORDS.has(model.toLowerCase())) continue
    return { make, model }
  }
  return null
}

function yearsFromLine(line: string): number[] {
  const years: number[] = []
  YEAR_RANGE.lastIndex = 0
  let matched: RegExpExecArray | null
  while ((matched = YEAR_RANGE.exec(line))) {
    const start = Number(matched[1])
    const end = matched[2] ? Number(matched[2]) : start
    if (!inRange(start) || !inRange(end) || end < start || end - start > 30) continue
    for (let year = start; year <= end; year += 1) years.push(year)
  }
  return years
}

export function planEbayFitment(input: { title?: string; descriptionText?: string }): EbayFitmentPlan | null {
  const text = `${input.title || ''}\n${input.descriptionText || ''}`
  const lines = text.split(/\r?\n/).map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean)
  let make = ''
  let model = ''
  let evidence = ''
  const years = new Set<number>()
  for (const line of lines) {
    const vehicle = vehicleFromLine(line)
    if (!vehicle) continue
    if (!make) {
      make = vehicle.make
      model = vehicle.model
      evidence = line
    } else if (vehicle.make !== make || vehicle.model !== model) continue
    for (const year of yearsFromLine(line)) years.add(year)
  }
  // eBay 适用性必须选年份；只有品牌与车型时给不出可用计划，交回人工。
  if (!make || !years.size) return null
  const cab = CAB_KEYWORDS.find(keyword => new RegExp(`\\b${keyword.replace(/\s+/g, '\\s+')}\\b`, 'i').test(text)) || ''
  const door = text.match(DOOR)
  const trimKeywords = [cab, door ? `${door[1]}-Door` : ''].filter((keyword): keyword is string => Boolean(keyword))
  return { make, model, years: [...years].sort((left, right) => left - right), trimKeywords, evidence }
}

/** 确认清单用的中文说明：点名品牌、车型、年份与车款筛选口径，并给出依据原文。 */
export function describeEbayFitmentPlan(plan: EbayFitmentPlan): string {
  const trims = plan.trimKeywords.length
    ? `只勾选名称同时含「${plan.trimKeywords.join('」与「')}」的车款`
    : '按品牌+车型+年份全选全部车款'
  return `将按描述原文写入 eBay「适用性」：品牌 ${plan.make}、车型 ${plan.model}、年份 ${plan.years.join('、')}；车款${trims}。依据原文：${plan.evidence}`
}
