import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  MOCK_CATEGORIES,
  MOCK_TERTIARY_CATALOG,
  PENDING_CATEGORY,
  buildCatalogTree,
  canonicalCatalogCategory,
  countCatalogCategory,
  countCatalogSubcategory,
  isCatalogBaselineCategory,
  matchCatalogFilter,
  resolveCatalogCategory,
} from '../warehouseCatalogData'
import { recommendCatalogPath } from '../PalletWarehousePage'

const BASELINE_ORDER = ['汽车用品', '汽摩及配件', '五金工具', '办公文化', '居家日用品', '服饰配件、饰品', '运动户外', '日用餐厨饮具', '收纳清洁用具', '家装建材', '家用电器', '数码、电脑', '家纺家饰', '箱包皮具', '个护/家清', '美容护肤/彩妆', '玩具', '宠物及园艺', '灯饰照明', '电工电气', '安全、防护', '新能源', PENDING_CATEGORY]
const REMOVED_TOP_CATEGORIES = ['汽车配件与运输', '花园与户外', '家具', '宠物用品', '家居用品与装饰', '卫浴与水龙头', '照明', '旅行用品']
const NEW_1688_GROUPS: [string, number][] = [['服饰配件、饰品', 37], ['运动户外', 52], ['日用餐厨饮具', 10], ['收纳清洁用具', 6], ['家装建材', 35]]
// 批2 截图序 12 个一级（数码/电脑、安全/防护各为单个合并一级），二级数量对齐 target-tree-batch2 权威快照
const BATCH2_GROUPS: [string, number][] = [['家用电器', 12], ['数码、电脑', 18], ['家纺家饰', 30], ['箱包皮具', 25], ['个护/家清', 16], ['美容护肤/彩妆', 20], ['玩具', 21], ['宠物及园艺', 19], ['灯饰照明', 30], ['电工电气', 31], ['安全、防护', 44], ['新能源', 11]]

describe('目录树基线收敛：22 个基线一级 + 末位待分目录', () => {
  it('静态基线为 22 项（原 10 项 + 批2 新增 12 项同序），旧名与被删项均不在表内', () => {
    expect(MOCK_CATEGORIES.map(group => group.name)).toEqual(BASELINE_ORDER.slice(0, 22))
    for (const name of REMOVED_TOP_CATEGORIES) expect(MOCK_CATEGORIES.some(group => group.name === name)).toBe(false)
    expect(canonicalCatalogCategory('五金、工具')).toBe('五金工具')
    expect(canonicalCatalogCategory('办公、文化')).toBe('办公文化')
  })

  it('居家日用品二级按 1688 清单收敛为 7 项同序，旧二级及其三级映射已移除', () => {
    const home = MOCK_CATEGORIES.find(group => group.name === '居家日用品')!
    expect(home.children).toEqual(['居家日用', '挡风、遮阳、防雨工具', '打火机及烟具', '保暖贴/怀炉/保暖用品', '酒店用品', '秤', 'USB新奇特'])
    for (const removed of ['收纳用品', '清洁用具', '厨房日用']) {
      expect(home.children).not.toContain(removed)
      expect(removed in MOCK_TERTIARY_CATALOG).toBe(false)
    }
  })

  it('居家日用品旧二级即使残留于商品数据也不会再派生回目录树', () => {
    const tree = buildCatalogTree([
      { category: '居家日用品', subcategory: '收纳用品', tertiaryCategory: '收纳箱' },
      { category: '居家日用品', subcategory: '清洁用具', tertiaryCategory: '拖把' },
      { category: '居家日用品', subcategory: '厨房日用', tertiaryCategory: '厨房置物架' },
      { category: '居家日用品', subcategory: '居家日用', tertiaryCategory: '冰箱贴' },
    ])
    const home = tree.categories.find(group => group.name === '居家日用品')!
    expect(home.children).toEqual(MOCK_CATEGORIES.find(group => group.name === '居家日用品')!.children)
    expect(home.children).toHaveLength(7)
    for (const removed of ['收纳用品', '清洁用具', '厨房日用']) expect(tree.tertiary[removed]).toBeUndefined()
  })

  it('空数据源也返回基线 22 项 + 末位待分目录，待分目录无二级', () => {
    const tree = buildCatalogTree([])
    expect(tree.categories.map(group => group.name)).toEqual(BASELINE_ORDER)
    expect(tree.categories[tree.categories.length - 1]).toEqual({ name: PENDING_CATEGORY, children: [] })
    expect(tree.tertiary).toEqual(MOCK_TERTIARY_CATALOG)
  })

  it('被删类目与未知类目不再生成数据派生一级节点，旧名也不产生双节点', () => {
    const sources = [
      ...REMOVED_TOP_CATEGORIES.map(category => ({ category, subcategory: '零部件', tertiaryCategory: '绞盘' })),
      { category: '五金、工具', subcategory: '电动工具', tertiaryCategory: '电钻' },
      { category: '办公、文化', subcategory: '书写工具' },
      { category: '砚都定制类目', subcategory: '定制二级', tertiaryCategory: '定制三级' },
      { category: '  ', subcategory: '空白类目二级' },
      {},
    ]
    const tree = buildCatalogTree(sources)
    expect(tree.categories.map(group => group.name)).toEqual(BASELINE_ORDER)
    expect(tree.categories.find(group => group.name === PENDING_CATEGORY)?.children).toEqual([])
  })

  it('基线类目的二级/三级仍按数据首现序追加且不重复', () => {
    const staticSubs = MOCK_CATEGORIES.find(group => group.name === '汽车用品')!.children.length
    const staticCount = (MOCK_TERTIARY_CATALOG['车身及附件'] || []).length
    const tree = buildCatalogTree([
      { category: '汽车用品', subcategory: '定制汽车配件', tertiaryCategory: '定制三级' },
      { category: '汽车用品', subcategory: '定制汽车配件', tertiaryCategory: '定制三级' },
    ])
    const group = tree.categories.find(entry => entry.name === '汽车用品')!
    expect(group.children).toHaveLength(staticSubs + 1)
    const options = tree.tertiary['定制汽车配件'] || []
    expect(options.map(option => option.name)).toEqual(['定制三级'])
    expect(options[0].icon.endsWith('.png')).toBe(true)
    expect((tree.tertiary['车身及附件'] || []).length).toBe(staticCount)
  })

  it('一级归类判定与计数按收敛口径：旧名归新名，被删/空/未知归待分目录', () => {
    const items = [
      { category: '家具' },
      { category: '汽车配件与运输' },
      { category: '五金、工具' },
      { category: '五金工具' },
      { category: '' },
      {},
      { category: '陌生新类目' },
      { category: '汽车用品' },
    ]
    expect(isCatalogBaselineCategory('五金、工具')).toBe(true)
    expect(isCatalogBaselineCategory('家具')).toBe(false)
    expect(resolveCatalogCategory('家具')).toBe(PENDING_CATEGORY)
    expect(countCatalogCategory(items, '五金工具')).toBe(2)
    expect(countCatalogCategory(items, '汽车用品')).toBe(1)
    expect(countCatalogCategory(items, PENDING_CATEGORY)).toBe(5)
    expect(countCatalogCategory(items, '五金、工具')).toBe(0)
    expect(countCatalogSubcategory([{ category: '五金、工具', subcategory: '电动工具' }], '五金工具', '电动工具')).toBe(1)
  })

  it('matchCatalogFilter：ALL 全量、待分目录命中兜底商品、旧名商品能被新名一级命中', () => {
    const items = [
      { category: '家具', subcategory: '卧室家具' },
      { category: '五金、工具', subcategory: '电动工具' },
      { category: '汽车用品', subcategory: '车灯' },
      { category: '' },
    ]
    expect(items.filter(item => matchCatalogFilter(item, 'ALL'))).toHaveLength(4)
    expect(items.filter(item => matchCatalogFilter(item, PENDING_CATEGORY)).map(item => item.category)).toEqual(['家具', ''])
    expect(items.filter(item => matchCatalogFilter(item, '五金工具'))).toEqual([items[1]])
    expect(items.filter(item => matchCatalogFilter(item, '车灯'))).toEqual([items[2]])
  })

  it('推荐路径只产出基线一级类目，不再推荐已删的家具/花园与户外', () => {
    expect(recommendCatalogPath({ category: '五金、工具', subcategory: '电动工具' })?.category).toBe('五金工具')
    expect(recommendCatalogPath({ category: '家具', subcategory: '卧室家具' })?.category ?? '').not.toBe('家具')
    expect(recommendCatalogPath({ title: 'wooden furniture chair', category: '' })?.category ?? '').not.toBe('家具')
    expect(recommendCatalogPath({ title: 'garden camping tent', category: '花园与户外' })?.category ?? '').not.toBe('花园与户外')
  })

  it('新增 5 个 1688 一级：二级数量对齐快照、三级合计 1746 且图标非空（PNG 或 📦 兜底）', () => {
    for (const [name, count] of NEW_1688_GROUPS) {
      const group = MOCK_CATEGORIES.find(entry => entry.name === name)!
      expect(group.children, name).toHaveLength(count)
    }
    const subs = NEW_1688_GROUPS.flatMap(([name]) => MOCK_CATEGORIES.find(entry => entry.name === name)!.children)
    let total = 0
    let emoji = 0
    for (const sub of subs) {
      const options = MOCK_TERTIARY_CATALOG[sub]
      expect(options, sub).toBeTruthy()
      expect(options.length, sub).toBeGreaterThan(0)
      for (const option of options) {
        expect(option.icon.length, `${sub}/${option.name}`).toBeGreaterThan(0)
        if (option.icon === '📦') emoji++
        else expect(option.icon.endsWith('.png'), `${sub}/${option.name}`).toBe(true)
      }
      total += options.length
    }
    expect(total).toBe(1746)
    expect(emoji).toBeGreaterThan(0)
    expect(MOCK_TERTIARY_CATALOG['客厅家具']).toHaveLength(39)
    expect(MOCK_TERTIARY_CATALOG['卧室家具']).toHaveLength(32)
    expect(MOCK_TERTIARY_CATALOG['卧室家具'][0].name).toBe('实木床')
  })

  it('批2 新增 12 个一级：登记序紧接原 10 项之后、二级数量对齐快照、三级合计 2729 且图标为 PNG 或 📦 无 base64', () => {
    const names = MOCK_CATEGORIES.map(group => group.name)
    // 新一级按截图序追加：占位索引 10..21，待分目录仍在末位
    expect(names.slice(10, 22)).toEqual(BATCH2_GROUPS.map(([name]) => name))
    expect(names).toHaveLength(22)
    const subs: string[] = []
    for (const [name, count] of BATCH2_GROUPS) {
      const group = MOCK_CATEGORIES.find(entry => entry.name === name)!
      expect(group.children, name).toHaveLength(count)
      subs.push(...group.children)
    }
    let total = 0
    let emoji = 0
    for (const sub of subs) {
      const options = MOCK_TERTIARY_CATALOG[sub]
      expect(options, sub).toBeTruthy()
      expect(options.length, sub).toBeGreaterThan(0)
      for (const option of options) {
        expect(option.icon.length, `${sub}/${option.name}`).toBeGreaterThan(0)
        expect(option.icon.startsWith('data:image'), `${sub}/${option.name}`).toBe(false)
        if (option.icon === '📦') emoji++
        else expect(option.icon.endsWith('.png'), `${sub}/${option.name}`).toBe(true)
      }
      total += options.length
    }
    expect(total).toBe(2729)
    expect(emoji).toBe(87)
  })

  it('三级图标渲染分支兼容 Vite 内联 data URL，不得把 base64 串当文本渲染（源码守卫）', () => {
    const page = readFileSync(path.resolve(process.cwd(), 'src/renderer/erp/PalletWarehousePage.tsx'), 'utf8')
    expect(page).toContain("option.icon.endsWith('.png') || option.icon.startsWith('data:image/')")
  })

  it('两页目录面板同读单源：页面筛选与归类判定走共享收敛函数（源码守卫）', () => {
    const page = readFileSync(path.resolve(process.cwd(), 'src/renderer/erp/PalletWarehousePage.tsx'), 'utf8')
    expect(page).toContain('buildCatalogTree(masterItems)')
    expect(page).toContain('catalogTree.categories.map')
    expect(page).not.toContain('MOCK_CATEGORIES.map')
    expect(page).not.toContain('MOCK_CATEGORIES.some')
    expect(page).toContain('const assignedInCatalog = isCatalogBaselineCategory(snapshot.category)')
    expect(page).toContain('if (!matchCatalogFilter(item, selected)) return false')
    expect(page).toContain('className="pending-origin-fact"')
  })
})
