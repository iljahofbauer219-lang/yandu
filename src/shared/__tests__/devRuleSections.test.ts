import { describe, expect, it } from 'vitest'
import { appendDevRuleSection, parseDevRuleSections, replaceDevRuleSection } from '../devRuleSections'

const SAMPLE = [
  '# 开发规则：示例页',
  '',
  '> 顶部说明：文件头固定保留。',
  '',
  '## 1. 第一节 流程',
  '',
  '- 第一条：必须先读规则。',
  '- 第二条：不得跳步。',
  '',
  '### 1.1 子标题不拆卡',
  '子节内容',
  '',
  '## 2. 第二节 门禁',
  '',
  '门禁正文原样保留  ',
  '',
  '## 8. 第八节 禁止事项',
  '',
  '- 严禁伪造事实。'
].join('\n')

describe('devRuleSections 按 ## 大节拆分与定点回写', () => {
  it('解析出 preamble 与 3 个 ## 章节，### 子标题留在所属章节正文内', () => {
    const { preamble, sections } = parseDevRuleSections(SAMPLE)
    expect(preamble).toContain('# 开发规则：示例页')
    expect(preamble).toContain('> 顶部说明：文件头固定保留。')
    expect(sections.map(s => s.heading)).toEqual(['1. 第一节 流程', '2. 第二节 门禁', '8. 第八节 禁止事项'])
    expect(sections[0].body).toContain('### 1.1 子标题不拆卡')
    expect(sections[1].body).toBe('门禁正文原样保留')
  })

  it('单节替换只改动目标区间，文件头与其他章节逐字节一致', () => {
    const { sections } = parseDevRuleSections(SAMPLE)
    const target = sections[1]
    const next = replaceDevRuleSection(SAMPLE, 1, '2. 第二节 门禁（修订）', '- 新门禁 A\n- 新门禁 B')
    const parsedNext = parseDevRuleSections(next)
    expect(parsedNext.preamble).toBe(parseDevRuleSections(SAMPLE).preamble)
    expect(parsedNext.sections[0].body).toBe(sections[0].body)
    expect(next.slice(0, target.start)).toBe(SAMPLE.slice(0, target.start))
    expect(next.slice(next.indexOf('## 8. 第八节'))).toBe(SAMPLE.slice(SAMPLE.indexOf('## 8. 第八节')))
    expect(parsedNext.sections[1].heading).toBe('2. 第二节 门禁（修订）')
    expect(parsedNext.sections[1].body).toBe('- 新门禁 A\n- 新门禁 B')
  })

  it('最后一节替换不丢文末换行也不影响前文', () => {
    const next = replaceDevRuleSection(SAMPLE, 2, '8. 第八节 禁止事项', '- 严禁虚构。')
    expect(parseDevRuleSections(next).sections).toHaveLength(3)
    expect(parseDevRuleSections(next).sections[2].body).toBe('- 严禁虚构。')
    expect(next.startsWith(SAMPLE.slice(0, parseDevRuleSections(SAMPLE).sections[2].start))).toBe(true)
  })

  it('非法下标、空正文、换行标题一律拒绝', () => {
    expect(() => replaceDevRuleSection(SAMPLE, 5, 'x', 'y')).toThrow()
    expect(() => replaceDevRuleSection(SAMPLE, -1, 'x', 'y')).toThrow()
    expect(() => replaceDevRuleSection(SAMPLE, 0, '标题', '   ')).toThrow(/正文/)
    expect(() => replaceDevRuleSection(SAMPLE, 0, '第一行\n第二行', '正文')).toThrow()
  })

  it('追加新规则：自动续最大编号、剥离重复序号、标题留空自动生成短标题', () => {
    const appended = appendDevRuleSection(SAMPLE, '发布后回读核对', '保存后必须回读 eBay 状态再提示成功。')
    expect(appended.heading).toBe('9. 发布后回读核对')
    const parsed = parseDevRuleSections(appended.content)
    expect(parsed.sections).toHaveLength(4)
    expect(parsed.sections[3].heading).toBe('9. 发布后回读核对')
    expect(parsed.sections[3].body).toBe('保存后必须回读 eBay 状态再提示成功。')
    expect(appended.content.slice(0, SAMPLE.indexOf('## 8. 第八节'))).toBe(SAMPLE.slice(0, SAMPLE.indexOf('## 8. 第八节')))

    const dupNum = appendDevRuleSection(appended.content, '9. 重复编号', '正文')
    expect(dupNum.heading).toBe('10. 重复编号')

    const autoTitle = appendDevRuleSection(SAMPLE, '', '- 每次修改前先跑双类型检查并保留测试证据')
    expect(autoTitle.heading.startsWith('9. ')).toBe(true)
    expect(autoTitle.heading.length).toBeLessThanOrEqual(25)

    expect(() => appendDevRuleSection(SAMPLE, '空正文', '  ')).toThrow(/正文/)
  })
})
