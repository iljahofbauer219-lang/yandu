import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 目录树面板紧凑化守卫：
 * 1) 类目行「名称 → 计数」必须紧贴（消除名称与计数 chip 之间的大块空白带）；
 * 2) 采集候选 / 优选产品 / 货盘仓库 / 我的货盘 四页的目录树左栏列宽统一取共享变量；
 * 3) 左栏收窄出的宽度由右侧商品卡网格吃掉——网格列宽走弹性值，不再固定 280px 留出空带。
 */
const root = resolve(__dirname, '../..')
const styles = readFileSync(resolve(root, 'renderer/styles.css'), 'utf8')
const studio = readFileSync(resolve(root, 'renderer/image-studio.css'), 'utf8')

describe('目录树面板紧凑化', () => {
  it('类目行名称紧贴计数 chip，不再被 flex:1 撑出空白带', () => {
    expect(styles, '类目名不再撑满整行').toContain('.catalog-group button span { flex:0 1 auto;')
    expect(styles, '目录行名称与计数之间有固定小间距').toMatch(/\.catalog-all,\.catalog-group button \{[^}]*gap:6px/)
    expect(styles, '全部产品行的计数同样紧贴名称').toMatch(/\.catalog-all \{ justify-content:flex-start;/)
    expect(styles, '旧的撑满写法已下线').not.toContain('.catalog-group button span { flex:1;')
  })

  it('四页目录树左栏列宽统一取共享变量', () => {
    expect(styles, '共享目录树列宽变量').toContain('--side-panel-w-catalog-tree:240px')
    expect(styles, '采集候选左栏走共享目录树变量').toContain('.candidate-page { flex:1; min-height:0; display:grid; grid-template-columns:var(--side-panel-w-catalog-tree)')
    expect(styles, '优选产品左栏走共享目录树变量').toContain('.selection-workbench { flex:1; min-height:0; display:grid; grid-template-columns:var(--side-panel-w-catalog-tree)')
    expect(styles, '货盘仓库左栏走共享目录树变量').toContain('.warehouse-catalog-layout { flex:1; min-height:0; display:grid; grid-template-columns:var(--side-panel-w-catalog-tree)')
    expect(styles, '我的货盘左栏走共享目录树变量').toContain('.pallet-catalog-page { grid-template-columns:var(--side-panel-w-catalog-tree)')
    expect(styles, '旧的 330px 面板变量已下线').not.toContain('--side-panel-w:330px')
    expect(styles, '窄屏断点不再把目录树撑回 270px').not.toMatch(/\.(candidate-page|warehouse-catalog-layout|selection-workbench)[^{]*\{[^}]*grid-template-columns:270px/)
  })

  it('右侧商品卡网格吃满主区宽度，不再固定 280px 留出空带', () => {
    expect(styles, '商品网格走弹性列宽').toMatch(/\.product-grid \{[^}]*repeat\(auto-fill,minmax\(260px,1fr\)\)/)
    expect(styles, '选品网格走弹性列宽').toMatch(/\.selection-grid \{[^}]*repeat\(auto-fill,minmax\(260px,1fr\)\)/)
    expect(studio, '入库网格走弹性列宽').toMatch(/\.warehouse-product-grid \{[^}]*repeat\(auto-fill,minmax\(260px,1fr\)\)/)
    expect(styles, '商品卡宽度跟随列宽').toMatch(/\.product-card \{ width:100%;/)
    expect(styles, '选品卡宽度跟随列宽').toMatch(/\.selection-card \{[^}]*width:100%;/)
    expect(styles, '商品图随卡片宽度自适应').toMatch(/\.product-image \{[^}]*aspect-ratio:1/)
    expect(styles, '选品图随卡片宽度自适应').toMatch(/\.selection-image \{[^}]*aspect-ratio:1/)
    expect(styles, '商品信息区跟随卡片宽度').toMatch(/\.product-info \{ width:100%;/)
  })
})
