import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { areAllListKeysSelected, toggleListPageKeys } from '../../shared/listSelection'

const read = (rel: string) => readFileSync(path.resolve(process.cwd(), rel), 'utf8')
const app = read('src/renderer/App.tsx')
const sliceBetween = (startMark: string, endMark: string) => {
  const start = app.indexOf(startMark)
  const end = app.indexOf(endMark, start + startMark.length)
  expect(start, startMark).toBeGreaterThan(-1)
  expect(end, endMark).toBeGreaterThan(start)
  return app.slice(start, end)
}

describe('全 App 商品列表分页栏推广守卫', () => {
  it('货盘采集与 AI发布各列表使用规则写定的独立存储键', () => {
    const keys = [
      "listPageSizeStorageKey('collect-tasks-preview')",
      "listPageSizeStorageKey('collect-candidates:SUPPLY')",
      "listPageSizeStorageKey('collect-candidates:MARKET')",
      "listPageSizeStorageKey('collect-selection')",
      "listPageSizeStorageKey('collect-comparison:crossborder')",
      "listPageSizeStorageKey('collect-comparison:supply')",
      'listPageSizeStorageKey(`collect-review:${view}`)',
      "listPageSizeStorageKey('collect-review:market-opportunity')",
      "listPageSizeStorageKey('publishing:warehouse-products')",
      "listPageSizeStorageKey('publishing:platform-selections')",
      "listPageSizeStorageKey('publishing:media-queue')",
      "listPageSizeStorageKey('publishing:ozon-publish')",
      "listPageSizeStorageKey('publishing:ozon-products')",
      "listPageSizeStorageKey('publishing:ozon-issues')",
      "listPageSizeStorageKey('ebay-local')",
      "listPageSizeStorageKey('ebay-premium')",
      "listPageSizeStorageKey('ebay-publish-schedule')",
    ]
    for (const key of keys) expect(app, key).toContain(key)
  })

  it('预采集全选只作用当前页、翻页保留已选并剔除被筛除 URL', () => {
    expect(app).toContain('const previewSlice=previewPg.paginate(visiblePreviewItems)')
    expect(app).toContain('previewSlice.items.map(item=>')
    expect(app).toContain('toggleListPageKeys(current,previewPageUrls,checked)')
    expect(app).toContain('return new Set([...current].filter(url=>allowed.has(url)))')
    expect(app).toContain("checked={item.source==='PLUGIN'||previewSelectedUrls.has(item.url)}")
    expect(app).not.toContain('setPreviewSelectedUrls(new Set(regularPreviewItems.map(item=>item.url)))')
  })

  it('采集候选批量全选当前页、显示已选总数可清空并清理超出可见全集的勾选', () => {
    const barStart = app.indexOf('<div className="candidate-batchbar">')
    expect(barStart).toBeGreaterThan(-1)
    const bar = app.slice(barStart, barStart + 1100)
    expect(bar).toContain('toggleListPageKeys(current,candidatePageKeys,event.target.checked)')
    expect(bar).toContain('全选当前页')
    expect(bar).toContain('已选 <b>{selectedCandidateKeys.size}</b> 个')
    expect(bar).toContain('清空勾选')
    expect(bar).not.toContain('new Set(visibleCandidateKeys)')
    expect(app).toContain('supplyCandidateSlice.items.map(product=>')
    expect(app).toContain('marketCandidateSlice.items.map(product=>')
    expect(app).toContain('return new Set([...current].filter(key => allowed.has(key)))')
  })

  it('优选、AI比价只切主列表且不加商品勾选框，货源子列表跟随父行', () => {
    const selection = sliceBetween('function SelectionWorkspace(', 'type GenerationPlan =')
    expect(selection).toContain("{slice.items.map(item=>")
    expect(selection).toContain('visible.length===0?<EmptyState')
    expect(selection).not.toContain('toggleListPageKeys')

    const crossCompare = sliceBetween('function ComparisonWorkspace(', 'type CatalogPath =')
    expect(crossCompare).toContain('{slice.items.map(record=>')
    expect(crossCompare).toContain('record.suppliers')
    expect(crossCompare).not.toContain('toggleListPageKeys')

    const supplyCompare = sliceBetween('function SupplyPlatformComparisonWorkspace(', 'function MarketOpportunityWarehouse(')
    expect(supplyCompare).toContain('{slice.items.map(item=>')
    expect(supplyCompare).toContain('visible.length>0&&<ListPaginationBar')
  })

  it('正式入库按 view 动态分键并对下架全集切片渲染', () => {
    const review = sliceBetween('function SupplyWarehouseWorkspace(', "const imageProductionStorageKey=")
    expect(review).toContain("listPageSizeStorageKey(`collect-review:${view}`)")
    expect(review).toContain("reviewPg.paginate(view==='DELISTED'?delistedProducts:visible)")
    expect(review.split('{reviewSlice.items.map(item=>').length - 1).toBe(2)
    expect(review).not.toContain('{delistedProducts.map(')
    expect(review).not.toContain('{visible.map(item=>')
  })

  it('AI发布 6 组只做分页切片，Ozon 详情首条保持全集口径', () => {
    const publishing = sliceBetween('function PublishingWorkspace(', 'function PlatformSelectionLibrary(')
    expect(publishing).toContain('const current=visible[0]')
    expect(publishing).toContain('ozonPublishSlice.items.map(item=>')
    expect(publishing).toContain('ozonProductsSlice.items.map(item=>')
    expect(publishing).toContain('ozonIssuesSlice.items.map(item=>')

    const selectionLib = sliceBetween('function PlatformSelectionLibrary(', 'function PlatformMediaQueue(')
    expect(selectionLib).toContain('warehouseSlice.items.map(item=>')
    expect(selectionLib).toContain('selectionSlice.items.map(item=>')
    expect(selectionLib).toContain('disabled={selectedIds.has(item.id)}')

    const mediaQueue = sliceBetween('function PlatformMediaQueue(', 'function PublishSimplePanel')
    expect(mediaQueue).toContain('slice.items.map(item=>')
  })

  it('跨页勾选纯函数：全选本页保留他页已选、取消本页只删本页', () => {
    const selected = new Set(['other-1'])
    const pageKeys = ['p1', 'p2', 'p3']
    const added = toggleListPageKeys(selected, pageKeys, true)
    expect([...added].sort()).toEqual(['other-1', 'p1', 'p2', 'p3'])
    expect(areAllListKeysSelected(added, pageKeys)).toBe(true)
    const removed = toggleListPageKeys(added, pageKeys, false)
    expect([...removed]).toEqual(['other-1'])
  })
})
