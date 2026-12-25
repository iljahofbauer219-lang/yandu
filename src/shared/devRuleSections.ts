export interface DevRuleSection {
  index: number
  heading: string
  body: string
  start: number
  end: number
}

export interface DevRuleSectionParseResult {
  preamble: string
  sections: DevRuleSection[]
}

export function parseDevRuleSections(markdown: string): DevRuleSectionParseResult {
  const text = typeof markdown === 'string' ? markdown : ''
  const re = /^## (?!#)(.+)$/gm
  const marks: Array<{ heading: string; start: number; bodyStart: number }> = []
  let match: RegExpExecArray | null
  while ((match = re.exec(text)) !== null) {
    const lineEnd = text.indexOf('\n', match.index)
    const nextLine = lineEnd === -1 ? text.length : lineEnd + 1
    marks.push({ heading: match[1].trim(), start: match.index, bodyStart: nextLine })
  }
  const sections: DevRuleSection[] = marks.map((mark, index) => {
    const end = index + 1 < marks.length ? marks[index + 1].start : text.length
    return { index, heading: mark.heading, body: text.slice(mark.bodyStart, end).trim(), start: mark.start, end }
  })
  const preamble = sections.length > 0 ? text.slice(0, sections[0].start) : text
  return { preamble, sections }
}

function cleanSingleLineHeading(heading: unknown): string {
  if (typeof heading !== 'string') throw new Error('规则标题必须是文本')
  const trimmed = heading.trim()
  if (!trimmed) throw new Error('规则标题不能为空')
  if (/[\r\n]/.test(trimmed)) throw new Error('规则标题不能包含换行')
  return trimmed
}

function cleanBodyText(body: unknown): string {
  if (typeof body !== 'string') throw new Error('规则正文必须是文本')
  const trimmed = body.trim()
  if (!trimmed) throw new Error('规则正文不能为空')
  return trimmed
}

export function replaceDevRuleSection(markdown: string, sectionIndex: unknown, heading: unknown, body: unknown): string {
  if (typeof sectionIndex !== 'number' || !Number.isInteger(sectionIndex) || sectionIndex < 0) throw new Error('无效的规则章节序号')
  const { sections } = parseDevRuleSections(markdown)
  const target = sections[sectionIndex]
  if (!target) throw new Error('未找到要保存的规则章节，请重新读取后再试')
  const cleanHeading = cleanSingleLineHeading(heading)
  const cleanBody = cleanBodyText(body)
  const isLast = sectionIndex === sections.length - 1
  const replacement = `## ${cleanHeading}\n\n${cleanBody}${isLast ? '\n' : '\n\n'}`
  return markdown.slice(0, target.start) + replacement + markdown.slice(target.end)
}

export function deriveDevRuleSectionTitle(body: string): string {
  const firstLine = body.split(/\r?\n/).map(line => line.replace(/^[#>*\-\s]+/, '').trim()).find(Boolean) ?? ''
  const short = firstLine.slice(0, 16).replace(/[，,、；;：:\s]+$/g, '').trim()
  return short || '补充规则'
}

export function appendDevRuleSection(markdown: string, title: unknown, body: unknown): { content: string; heading: string; sectionIndex: number } {
  if (title !== undefined && title !== null && typeof title !== 'string') throw new Error('规则标题必须是文本')
  if (typeof title === 'string' && /[\r\n]/.test(title.trim())) throw new Error('规则标题不能包含换行')
  const cleanBody = cleanBodyText(body)
  const { sections } = parseDevRuleSections(markdown)
  const cleanTitle = (typeof title === 'string' ? title.trim() : '').replace(/^\d+[.、]\s*/, '') || deriveDevRuleSectionTitle(cleanBody)
  const maxNum = sections.reduce((max, sec) => {
    const m = /^(\d+)[.、\s]/.exec(sec.heading)
    return m ? Math.max(max, Number(m[1])) : max
  }, 0)
  const nextNum = Math.max(maxNum + 1, sections.length + 1)
  const heading = `${nextNum}. ${cleanTitle}`
  const trimmedEnd = markdown.replace(/\s+$/g, '')
  const content = (trimmedEnd ? `${trimmedEnd}\n\n` : '') + `## ${heading}\n\n${cleanBody}\n`
  return { content, heading, sectionIndex: sections.length }
}
