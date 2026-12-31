import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { hubTabsForScope } from '../PalletWarehousePage'
import { matchCatalogFilter } from '../warehouseCatalogData'

describe('入库处理紧凑工具栏', () => {
  const source = readFileSync('src/renderer/erp/PalletWarehousePage.tsx', 'utf8')
  const css = readFileSync('src/renderer/styles.css', 'utf8')
  it('仅入库处理合并工具栏并移除多余筛选和统计', () => {
    expect(source).toContain("hubTab === '入库处理' ? 'pallet-toolbar inbound-toolbar-compact' : 'pallet-toolbar'")
    expect(source).toContain("{hubTab !== '入库处理' && !isAllWarehouse && !isAllMine && !isRegionMine && <select value={status}")
    expect(source).toContain("hubTab !== '入库处理' && !isAllWarehouse && !isAllMine && !isRegionMine && <div className=\"candidate-zone-summary\">")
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

const FILTER_PARAM_NAMES = ['items', 'hubTab', 'selected', 'query', 'scope', 'membershipFilter', 'myPalletIds', 'sentFilter', 'ebaySentIds', 'activeRegion']

// 抽取源码 visible 函数体执行：注入共享目录筛选函数，避免把依赖闭包写进测试
function makeCatalogFilter(body: string, arity: number) {
  const params = FILTER_PARAM_NAMES.slice(0, arity)
  const fn = new Function(...params, 'matchCatalogFilter', body.replace(' as PalletWarehouseItem[]', ''))
  return (...args: unknown[]) => fn(...params.map((_, index) => args[index]), matchCatalogFilter)
}

describe('全部货源加入状态筛选', () => {
  const source = readFileSync('src/renderer/erp/PalletWarehousePage.tsx', 'utf8')
  it('全部产品按真实加入关系筛选，并与搜索和目录联动', () => {
    const body = source.match(/const visible = useMemo\(\(\) => \{([\s\S]*?)\n  \}, \[/)?.[1]
    expect(body).toBeTruthy()
    const filter = makeCatalogFilter(body!, 9)
    const items = [{ id: 'a', warehouseProductId: 'wp-a', title: '商品甲', itemCode: 'A', category: '家具' }, { id: 'b', warehouseProductId: 'wp-b', title: '商品乙', itemCode: 'B', category: '汽车' }]
    const ids = new Set(['wp-a'])
    const run = (mode: string, query = '', selected = 'ALL', scope = 'warehouse') => filter(items, '全部产品', selected, query, scope, mode, ids).map((i: { id: string }) => i.id)
    expect(run('ALL')).toEqual(['a', 'b'])
    expect(run('ADDED')).toEqual(['a'])
    expect(run('NOT_ADDED')).toEqual(['b'])
    expect(run('ADDED', '商品乙')).toEqual([])
    expect(run('ADDED', '', '汽车')).toEqual([])
    ids.add('wp-b')
    expect(run('NOT_ADDED')).toEqual([])
    ids.delete('wp-a')
    expect(run('ADDED')).toEqual(['b'])
    expect(run('ADDED', '', 'ALL', 'mine')).toEqual(['a', 'b'])
  })
  it('仅总货盘全部产品删除批次统计并提供三状态按钮', () => {
    expect(source).toContain("const isAllWarehouse = scope === 'warehouse' && hubTab === '全部产品'")
    expect(source).toContain('!isAllWarehouse && !isAllMine && !isRegionMine && <select value={batchId}')
    expect(source).toContain("hubTab !== '入库处理' && !isAllWarehouse && !isAllMine && !isRegionMine && <select value={status}")
    expect(source).toContain("hubTab !== '入库处理' && !isAllWarehouse && !isAllMine && !isRegionMine && <div className=\"candidate-zone-summary\">")
    for (const text of ['全部货源', '已加入货盘', '未加入货盘']) expect(source).toContain(`label: '${text}'`)
    expect(source).toContain('setMembershipFilter(filter.key)')
    expect(source).toContain('myPalletIds, membershipFilter')
  })
})

describe('我的货盘抄送状态筛选', () => {
  const source = readFileSync('src/renderer/erp/PalletWarehousePage.tsx', 'utf8')
  it('按送入eBay真实记录筛选，支持搜索目录及状态更新', () => {
    const body = source.match(/const visible = useMemo\(\(\) => \{([\s\S]*?)\n  \}, \[/)?.[1]
    const filter = makeCatalogFilter(body!, 9)
    const items = [{ id: 'a', warehouseProductId: 'wp-a', title: '商品甲', itemCode: 'A', category: '家具' }, { id: 'b', warehouseProductId: 'wp-b', title: '商品乙', itemCode: 'B', category: '汽车' }]
    const ids = new Set(['wp-a'])
    const run = (mode: string, query = '', selected = 'ALL', scope = 'mine', sentIds: Set<string> | undefined = ids) => filter(items, '全部产品', selected, query, scope, 'ALL', new Set(), mode, sentIds).map((item: { id: string }) => item.id)
    expect(run('ALL')).toEqual(['a', 'b'])
    expect(run('SENT')).toEqual(['a'])
    expect(run('NOT_SENT')).toEqual(['b'])
    expect(run('SENT', '商品乙')).toEqual([])
    expect(run('SENT', '', '汽车')).toEqual([])
    ids.add('wp-b')
    expect(run('NOT_SENT')).toEqual([])
    ids.clear()
    expect(run('SENT')).toEqual([])
    expect(run('SENT', '', 'ALL', 'warehouse')).toEqual(['a', 'b'])
    expect(filter(items, '全部产品', 'ALL', '', 'mine', 'ALL', new Set(), 'NOT_SENT', undefined)).toEqual(items)
  })
  it('仅我的货盘全部产品使用紧凑工具栏和抄送按钮', () => {
    expect(source).toContain("const isAllMine = scope === 'mine' && hubTab === '全部产品'")
    expect(source).toContain("isAllMine ? '我的货盘 · 入选产品'")
    expect(source).toContain('isAllWarehouse || isAllMine')
    expect(source).toContain('!isAllWarehouse && !isAllMine && !isRegionMine && <select value={batchId}')
    for (const label of ['全部产品', '已抄送产品', '未抄送产品']) expect(source).toContain(`label: '${label}'`)
    expect(source).toContain('setSentFilter(filter.key)')
    expect(source).toContain('sentFilter, ebaySentIds])')
  })
})

describe('我的地区货盘工具栏', () => {
  const source = readFileSync('src/renderer/erp/PalletWarehousePage.tsx', 'utf8')
  it('标题总数读取我的货盘而非空的全部产品结果', () => {
    expect(source).toContain("const isRegionMine = scope === 'mine' && hubTab === '地区货盘'")
    expect(source).toContain("isRegionMine ? '我的货盘 · 地区货盘'")
    expect(source).toContain('isRegionMine ? items.length : visible.length')
    expect(source).toContain('!isAllMine && !isRegionMine && <select value={batchId}')
    expect(source).toContain('region-toolbar-switch')
  })
  it('地区结果与搜索目录联动且批量操作共用结果', () => {
    const body = source.match(/const visible = useMemo\(\(\) => \{([\s\S]*?)\n  \}, \[/)?.[1]
    const filter = makeCatalogFilter(body!, 10)
    const items = [{ id: 'a', title: '商品甲', itemCode: 'A', category: '汽车', region: '美国货盘' }, { id: 'b', title: '商品乙', itemCode: 'B', category: '家具', region: '英国货盘' }]
    const run = (region: string, query = '', category = 'ALL') => filter(items, '地区货盘', category, query, 'mine', 'ALL', new Set(), 'ALL', new Set(), region)
    expect(run('美国货盘')).toEqual([items[0]])
    expect(run('英国货盘')).toEqual([items[1]])
    expect(run('美国货盘', '商品乙')).toEqual([])
    expect(run('美国货盘', '', '家具')).toEqual([])
    expect(source).toContain("if (scope === 'warehouse' && hubTab === '地区货盘') return items.filter(entry => entry.region === activeRegion)")
    expect(source).toContain('<div className="product-grid" ref={listGridRef}>{activePageItems.map(item => renderStoredCard(item))}</div>')
  })
})

describe('我的货盘其他页签单行工具栏', () => {
  const source = readFileSync('src/renderer/erp/PalletWarehousePage.tsx', 'utf8')
  const css = readFileSync('src/renderer/styles.css', 'utf8')
  it('仅即将到货和下架产品启用，保留原有筛选统计与批量管理', () => {
    expect(source).toContain("const isSecondaryMine = scope === 'mine' && (hubTab === '即将到货' || hubTab === '下架产品')")
    expect(source).toContain("isSecondaryMine ? 'pallet-toolbar inbound-toolbar-compact secondary-toolbar-compact'")
    expect(source).toContain('{isSecondaryMine && toolbarSummary}')
    expect(source).toContain('{!isSecondaryMine && toolbarSummary}')
    for (const text of ['全部采集批次', '全部状态', '已下架', '可恢复', '当前显示', '采集方式']) expect(source).toContain(text)
    expect(source).toContain('setBatchMode(!batchMode)')
  })
  it('六列单行排列，统计紧凑展示而不删除', () => {
    expect(css).toContain('.pallet-catalog-page .secondary-toolbar-compact')
    expect(css).toContain('.secondary-toolbar-compact .candidate-filterbar>select:nth-of-type(2)')
    expect(css).toMatch(/\.secondary-toolbar-compact \.candidate-zone-summary\s*\{[^}]*grid-column:6;[^}]*grid-row:1;/)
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
