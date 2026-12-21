import { describe, expect, it } from 'vitest'
import { describeEbayFitmentPlan, planEbayFitment } from '../ebayFitmentPlan'

/**
 * 适用性（Compatibility）计划解析（2026-12-16 用户拍板：自动填写要按描述真实内容把「适用性」也设好）。
 * 只从标题与描述的原文里解析品牌/车型/年份/车款关键词，解析不出来就返回 null（写页绝不编造型号）；
 * 落笔前由渲染层弹「适用性确认清单」，确认后才写。
 */
const TITLE = '4PCS Running Boards Side Steps For 2024-2026 Toyota Tacoma Double Cab Crew Cab'
const DESC = [
  'Brand : XINHUIYING',
  'Vehicle Service Type：For 2024-2025 Toyota Tacoma Double/Crew Cab(4 Full Size Doors)',
  'Material: Carbon Steel'
].join('\n')

describe('planEbayFitment · 从标题与描述解析适用性', () => {
  it('品牌/车型/年份并集/车款关键词全部来自原文', () => {
    const plan = planEbayFitment({ title: TITLE, descriptionText: DESC })
    expect(plan).not.toBeNull()
    expect(plan!.make).toBe('Toyota')
    expect(plan!.model).toBe('Tacoma')
    expect(plan!.years).toEqual([2024, 2025, 2026])
    expect(plan!.trimKeywords).toEqual(['Crew Cab', '4-Door'])
    expect(plan!.evidence).toContain('Toyota')
  })

  it('没有车型线索时返回 null（绝不编造型号）', () => {
    expect(planEbayFitment({ title: '4PCS Running Boards Black Steel', descriptionText: 'Material: Carbon Steel\nPackage Include: 4 x Steps' })).toBeNull()
  })

  it('泛词（cars/trucks/most）不当作品牌或车型', () => {
    expect(planEbayFitment({ title: 'Universal Floor Mats', descriptionText: 'Fits most cars and trucks' })).toBeNull()
    expect(planEbayFitment({ title: 'Universal Floor Mats', descriptionText: 'Fits Cars And Trucks' })).toBeNull()
  })

  it('带连字符的车型名照原样解析', () => {
    const plan = planEbayFitment({ title: 'For 2024 Ford F-150 Extended Cab', descriptionText: '' })
    expect(plan!.make).toBe('Ford')
    expect(plan!.model).toBe('F-150')
    expect(plan!.trimKeywords).toEqual(['Extended Cab'])
  })

  it('没有车厢/车门线索时 trimKeywords 为空数组（写页按品牌+车型+年份全选）', () => {
    expect(planEbayFitment({ title: 'For 2024 Toyota Tacoma', descriptionText: '' })!.trimKeywords).toEqual([])
  })

  it('年份取并集、去重、升序，只收合理区间', () => {
    const plan = planEbayFitment({ title: 'For 1998-2002 Toyota Corolla', descriptionText: 'Fits 2024-2025 Toyota Corolla' })
    expect(plan!.years).toEqual([1998, 1999, 2000, 2001, 2002, 2024, 2025])
  })

  it('兼容写法：compatible with 后面带冒号也认', () => {
    const plan = planEbayFitment({ title: 'Side Steps', descriptionText: 'Compatible with: Toyota Tacoma 2024' })
    expect(plan!.make).toBe('Toyota')
    expect(plan!.model).toBe('Tacoma')
    expect(plan!.years).toEqual([2024])
  })

  it('只有品牌与车型、没有年份时不给出计划（eBay 适用性必须选年份）', () => {
    expect(planEbayFitment({ title: 'For Toyota Tacoma Crew Cab', descriptionText: '' })).toBeNull()
  })

  it('后面出现的别的品牌车型不改写首次命中的品牌车型，也不混进年份', () => {
    const plan = planEbayFitment({ title: 'For 2024 Toyota Tacoma', descriptionText: 'Fits 2010 Ford F-150' })
    expect(plan!.make).toBe('Toyota')
    expect(plan!.model).toBe('Tacoma')
    expect(plan!.years).toEqual([2024])
  })
})

describe('describeEbayFitmentPlan · 中文确认清单文案', () => {
  it('点名品牌、车型、年份与车款关键词', () => {
    const text = describeEbayFitmentPlan(planEbayFitment({ title: TITLE, descriptionText: DESC })!)
    expect(text).toContain('Toyota')
    expect(text).toContain('Tacoma')
    expect(text).toContain('2024')
    expect(text).toContain('Crew Cab')
    expect(text).toContain('4-Door')
  })

  it('没有车款关键词时明说按品牌+车型+年份全选，不留空', () => {
    const text = describeEbayFitmentPlan(planEbayFitment({ title: 'For 2024 Toyota Tacoma', descriptionText: '' })!)
    expect(text).toContain('全选')
  })
})
