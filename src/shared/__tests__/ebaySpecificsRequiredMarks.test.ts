import { describe, expect, it } from 'vitest'
import {
  ebayMenuCaptureState, parseEbayItemSpecificsSection,
  type EbayItemSpecificsRawRow
} from '../ebayItemSpecificsModel'

/**
 * 现网中文界面的必填标记与候选总数（2026-12-16 用户红框取证）：
 * ① 中文原生状态下必填/附加记号不在标签文字里（没有 *、也没有 required-field 类），
 *    只在标签旁提示按钮的 aria-controls/aria-describedby 里（Brand 是 [0[REQUIRED]]，其余 22 行是 [N[ADDITIONAL]]）；
 * ② 组标题中文写「必填」，旧判据只认英文 required/essential，中文界面必填行整片漏判；
 * ③ 面板头部中文是「显示 50 个选项（共 10187 个所有选项选项）」，只认英文 out of N options 时总数读成 0，
 *    旧码拿已渲染条数冒充总数 → 白名单假闭合，把真值挡在门外；总数读不到必须保持不闭合；
 * ④ 中文面板占位「搜索或输入您自己的内容」＝ eBay 自行输入项，旧判据只认英文 Enter your own。
 */
const row = (patch: Partial<EbayItemSpecificsRawRow>): EbayItemSpecificsRawRow => ({
  name: 'attributes.Brand', id: '', tag: 'BUTTON', controlClass: 'se-expand-button__button',
  labelText: 'Brand', labelClass: 'summary__attributes--label', text: '', value: '',
  placeholder: '', panelPlaceholder: '', maxLength: '', valueText: '', y: 0, ...patch
})

const section = (rows: EbayItemSpecificsRawRow[], groups: Array<{ text: string; y: number }> = []) =>
  parseEbayItemSpecificsSection({ rows, groups, toggles: [], customAction: '', collapsed: undefined })

describe('必填标记 · 现网中文界面的 aria 记号', () => {
  it('标签旁提示按钮的 [0[REQUIRED]] 记号即必填并归 ESSENTIAL（中文界面没有 * 与 required-field）', () => {
    const slot = section([row({ requirementMarks: 'c20-@infoTip [0[REQUIRED]]' })]).slots[0]
    expect(slot.required).toBe(true)
    expect(slot.group).toBe('ESSENTIAL')
  })

  it('[N[ADDITIONAL]] 记号是附加项，不算必填', () => {
    const slot = section([row({ name: 'attributes.Color', labelText: 'Color', requirementMarks: '[22[ADDITIONAL]]' })]).slots[0]
    expect(slot.required).toBe(false)
    expect(slot.group).toBe('OPTIONAL')
  })

  it('没有 aria 记号时仍按旧判据：中文组标题「必填」归 ESSENTIAL 且算必填', () => {
    const slot = section([row({ y: 40 })], [{ text: '必填', y: 0 }]).slots[0]
    expect(slot.group).toBe('ESSENTIAL')
    expect(slot.required).toBe(true)
  })

  it('没有记号、组标题是「其他（可选）」时不算必填', () => {
    const slot = section([row({ name: 'attributes.Color', labelText: 'Color', y: 40 })], [{ text: '其他（可选）', y: 0 }]).slots[0]
    expect(slot.required).toBe(false)
    expect(slot.group).toBe('OPTIONAL')
  })

  it('英文必填判据一字未改：标签带 * 或 required-field 类仍算必填', () => {
    expect(section([row({ labelText: 'Brand *' })]).slots[0].required).toBe(true)
    expect(section([row({ labelClass: 'summary__attributes--label required-field' })]).slots[0].required).toBe(true)
  })

  it('控件 aria-invalid=true 也算必填（中文界面没有 * 与 required-field）', () => {
    expect(section([row({ ariaInvalid: 'true' })]).slots[0].required).toBe(true)
    expect(section([row({ ariaInvalid: 'false' })]).slots[0].required).toBe(false)
  })
})

describe('候选总数 · 读不到就绝不闭合白名单', () => {
  const menuRow = (patch: Partial<EbayItemSpecificsRawRow>) => row({
    name: 'attributes.Color', labelText: 'Color', panelPlaceholder: '搜索或输入您自己的内容',
    menuButtonFound: true, menuPanelFound: true, ...patch
  })

  it('中文头部读不到总数（记 0）时，捕获 50 条也不闭合', () => {
    const slot = section([menuRow({ menuOptions: ['Beige', 'Black'], menuOptionsTotal: 0 })]).slots[0]
    expect(slot.menuOptionsTotal).toBe(0)
    expect(slot.menuOptionsComplete).toBe(false)
  })

  it('总数与捕获数相等才闭合', () => {
    const slot = section([menuRow({ menuOptions: ['Beige', 'Black'], menuOptionsTotal: 2 })]).slots[0]
    expect(slot.menuOptionsComplete).toBe(true)
  })

  it('虚拟化大列表只捕获一页时不闭合', () => {
    const slot = section([menuRow({ menuOptions: ['Beige', 'Black'], menuOptionsTotal: 10184 })]).slots[0]
    expect(slot.menuOptionsComplete).toBe(false)
  })
})

describe('自行输入判据 · 中文占位', () => {
  it('中文「搜索或输入您自己的内容」占位＋面板无候选＝ eBay 自行输入', () => {
    expect(ebayMenuCaptureState({ menuButtonFound: true, menuPanelFound: true, menuOptions: [], panelPlaceholder: '搜索或输入您自己的内容' }))
      .toEqual({ issue: 'NO_LIST', freeText: true })
  })

  it('中文「搜索」占位仍是捕获失败，不冒充自行输入', () => {
    expect(ebayMenuCaptureState({ menuButtonFound: true, menuPanelFound: true, menuOptions: [], panelPlaceholder: '搜索' }))
      .toEqual({ issue: 'NO_LIST', freeText: false })
  })

  it('英文口径不变：Enter your own 算自行输入，Search or enter your own 不算', () => {
    expect(ebayMenuCaptureState({ menuButtonFound: true, menuPanelFound: true, menuOptions: [], panelPlaceholder: 'Enter your own' }).freeText).toBe(true)
    expect(ebayMenuCaptureState({ menuButtonFound: true, menuPanelFound: true, menuOptions: [], panelPlaceholder: 'Search or enter your own' }).freeText).toBe(false)
  })
})
