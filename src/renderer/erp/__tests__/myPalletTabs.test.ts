import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { hubTabsForScope } from '../PalletWarehousePage'

describe('入库处理紧凑工具栏', () => {
  const source = readFileSync('src/renderer/erp/PalletWarehousePage.tsx', 'utf8')
  const css = readFileSync('src/renderer/styles.css', 'utf8')
  it('仅入库处理合并工具栏并移除多余筛选和统计', () => {
    expect(source).toContain("hubTab === '入库处理' ? 'pallet-toolbar inbound-toolbar-compact' : 'pallet-toolbar'")
    expect(source).toContain("{hubTab !== '入库处理' && <select value={status}")
    expect(source).toContain("{hubTab !== '入库处理' && <div className=\"candidate-zone-summary\">")
    expect(source).not.toContain('<span>待确认 <b>{inboundItems.filter')
    expect(source).not.toContain('<span>采集源 <b>{new Set(inboundItems.map')
    for (const handler of ['setQuery(event.target.value)', 'setBatchId(event.target.value)', 'setBatchMode(!batchMode)', 'setInboundFilter(filter.key)']) expect(source).toContain(handler)
  })
  it('搜索限宽、三状态等宽并保留交互态', () => {
    expect(css).toContain('.pallet-catalog-page .inbound-toolbar-compact')
    expect(css).toMatch(/\.inbound-toolbar-compact \.candidate-view-switch\s*\{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/)
    for (const state of ['button.active', 'button:hover:not(.active)', 'button:focus-visible']) expect(css).toContain(`.inbound-toolbar-compact .candidate-view-switch ${state}`)
  })
})

describe('我的货盘顶栏页签精简', () => {
  it('货盘仓库保留全部九页签且顺序不变', () => {
    expect([...hubTabsForScope('warehouse')]).toEqual(['入库处理', '全部产品', '地区货盘', '新品速递', '热销产品', '时节热品', '限时促销', '即将到货', '下架产品'])
  })

  it('我的货盘仅留四页签', () => {
    expect([...hubTabsForScope('mine')]).toEqual(['全部产品', '地区货盘', '即将到货', '下架产品'])
  })

  it('被删五签在我的货盘无残留', () => {
    const mine = hubTabsForScope('mine')
    for (const removed of ['入库处理', '新品速递', '热销产品', '时节热品', '限时促销']) expect(mine).not.toContain(removed)
  })
})
