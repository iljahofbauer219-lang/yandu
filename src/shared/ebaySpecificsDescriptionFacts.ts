/**
 * 描述里的「键: 值」行 → 类目属性真值（2026-12-16 用户拍板「根据描述真实内容来自动填写」）。
 * 根因：本地 itemSpecifics 为空时规则档整片判「本地没有该属性的记录」，而描述里明明写着「Brand : XINHUIYING」。
 * 这里只抄原文真值、绝不凭空造事实；值仍要过填写计划里同一套白名单/长度/Yes-No 判据，来源变了不绕过校验。
 */

/** 单行「键: 值」：中英文冒号都认，只切第一个冒号（值里再出现冒号整段都算值）。 */
const FACT_LINE = /^([^:：]{1,60})[:：]\s*(.+)$/
/**
 * 值长上限只防呆（整段散文不该被当成一个值），不代替槽位判据：
 * 现网最长的槽位上限是 800 字，超长由槽位自己的长度判据点名，解析器截断反而会吞掉真实原因。
 */
const MAX_VALUE_LENGTH = 1000

export interface EbayDescriptionFact {
  name: string
  value: string
}

export function parseEbayDescriptionFacts(descriptionText?: string): EbayDescriptionFact[] {
  const facts: EbayDescriptionFact[] = []
  const seen = new Set<string>()
  for (const rawLine of (descriptionText || '').split(/\r?\n/)) {
    const line = rawLine.replace(/\s+/g, ' ').trim()
    if (!line || /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(line) || /^www\./i.test(line)) continue
    const matched = line.match(FACT_LINE)
    if (!matched) continue
    const name = matched[1].trim()
    const value = matched[2].trim()
    if (!name || !value || value.length > MAX_VALUE_LENGTH) continue
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    facts.push({ name, value })
  }
  return facts
}
