import { describe, expect, it } from 'vitest'
import { parseEbayDescriptionFacts } from '../ebaySpecificsDescriptionFacts'
import { planEbaySpecificsFill } from '../ebaySpecificsFillPlan'
import type { EbayItemSpecificSlot } from '../ebayItemSpecificsModel'

/**
 * 描述键值行 → 类目属性真值（2026-12-16 用户拍板「根据描述真实内容来自动填写」）。
 * 根因：本地 itemSpecifics 为空时规则档整片判「本地没有该属性的记录」，而描述里明明写着
 * 「Brand : XINHUIYING」这类键值行。回落只认描述里的原文真值，且仍过同一套白名单/长度/Yes-No 判据，
 * 绝不因为来源变了就绕过校验；人工值仍然不覆盖。
 */
const slot = (patch: Partial<EbayItemSpecificSlot>): EbayItemSpecificSlot => ({
  name: '', group: 'ESSENTIAL', groupLabel: 'Required', control: 'MENU', required: false, placeholder: '',
  placeholderShown: '', maxLength: 0, value: '', suggested: '', counter: '', meta: '', metaKind: '', options: [], y: 0, ...patch
})

const BRAND = slot({ name: 'Brand', required: true, menuOptions: ['Unbranded'], menuOptionsTotal: 10184, menuOptionsComplete: false })

describe('描述键值行 → 事实', () => {
  it('中英文冒号都认，首现优先、同名不重复', () => {
    expect(parseEbayDescriptionFacts('Brand : XINHUIYING\nBrand：Other\nMaterial: Carbon Steel')).toEqual([
      { name: 'Brand', value: 'XINHUIYING' },
      { name: 'Material', value: 'Carbon Steel' }
    ])
  })

  it('网址行、超长值行与没有冒号的行一律不收', () => {
    expect(parseEbayDescriptionFacts(`https://example.com/a\nBrand: X\nNote: ${'x'.repeat(1200)}`)).toEqual([{ name: 'Brand', value: 'X' }])
  })

  it('长值不靠解析器截断：现网 800 字上限的槽位由槽位自己的长度判据点名', () => {
    expect(parseEbayDescriptionFacts(`California Prop 65 Warning: ${'x'.repeat(801)}`))
      .toEqual([{ name: 'California Prop 65 Warning', value: 'x'.repeat(801) }])
  })

  it('空描述回空数组（绝不凭空造事实）', () => {
    expect(parseEbayDescriptionFacts('')).toEqual([])
    expect(parseEbayDescriptionFacts('   \n  ')).toEqual([])
  })
})

describe('规则档回落描述事实', () => {
  it('本地没有该属性时用描述键值行的真值，来源标 DESCRIPTION', () => {
    const plan = planEbaySpecificsFill([BRAND], { title: 'Running Boards', descriptionText: 'Brand : XINHUIYING', local: [] })
    expect(plan.fills).toEqual([{ name: 'Brand', value: 'XINHUIYING', source: 'DESCRIPTION' }])
    expect(plan.skipped).toEqual([])
  })

  it('本地有值时本地优先，不被描述覆盖', () => {
    const plan = planEbaySpecificsFill([BRAND], { title: '', descriptionText: 'Brand : XINHUIYING', local: [{ name: 'Brand', value: 'Unbranded' }] })
    expect(plan.fills).toEqual([{ name: 'Brand', value: 'Unbranded', source: 'ENUM_MATCH' }])
  })

  it('本地记了空值、描述有真值时仍按描述填', () => {
    const plan = planEbaySpecificsFill([BRAND], { title: '', descriptionText: 'Brand : XINHUIYING', local: [{ name: 'Brand', value: '' }] })
    expect(plan.fills).toEqual([{ name: 'Brand', value: 'XINHUIYING', source: 'DESCRIPTION' }])
  })

  it('两边都没有时保持原中文原因（值为空 / 本地没有该属性的记录）', () => {
    const empty = planEbaySpecificsFill([BRAND], { title: '', descriptionText: '', local: [{ name: 'Brand', value: '' }] })
    expect(empty.fills).toEqual([])
    expect(empty.skipped[0].reason).toBe('值为空')
    const none = planEbaySpecificsFill([BRAND], { title: '', descriptionText: '', local: [] })
    expect(none.fills).toEqual([])
    expect(none.skipped[0].reason).toBe('本地没有该属性的记录')
  })

  it('描述事实同样过白名单与长度判据，不绕校验', () => {
    const color = slot({ name: 'Color', group: 'OPTIONAL', menuOptions: ['Black', 'Red'], menuOptionsTotal: 2, menuOptionsComplete: true })
    const plan = planEbaySpecificsFill([color], { title: '', descriptionText: 'Color: Purple', local: [] })
    expect(plan.fills).toEqual([])
    expect(plan.skipped[0].reason).toContain('白名单')
    const limited = slot({ name: 'California Prop 65 Warning', group: 'OPTIONAL', control: 'TEXTAREA', maxLength: 800 })
    const tooLong = planEbaySpecificsFill([limited], { title: '', descriptionText: `California Prop 65 Warning: ${'x'.repeat(801)}`, local: [] })
    expect(tooLong.fills).toEqual([])
    expect(tooLong.skipped[0].reason).toContain('800')
  })

  it('人工值仍然不覆盖（描述也抢不走）', () => {
    const plan = planEbaySpecificsFill([BRAND], { title: '', descriptionText: 'Brand : XINHUIYING', local: [] }, [{ name: 'Brand', value: 'Unbranded', source: 'MANUAL' }])
    expect(plan.fills).toEqual([])
    expect(plan.skipped[0].reason).toContain('人工')
  })

  it('描述里的中文键同样走别名映射（颜色→Color）', () => {
    const color = slot({ name: 'Color', group: 'OPTIONAL', menuOptions: ['Black', 'Red'], menuOptionsTotal: 2, menuOptionsComplete: true })
    const plan = planEbaySpecificsFill([color], { title: '', descriptionText: '颜色：Black', local: [] })
    expect(plan.fills).toEqual([{ name: 'Color', value: 'Black', source: 'DESCRIPTION' }])
  })
})
