import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const read = (rel: string) => readFileSync(path.resolve(process.cwd(), rel), 'utf8')
const app = read('src/renderer/App.tsx')
const pallet = read('src/renderer/erp/PalletWarehousePage.tsx')
const styles = read('src/renderer/styles.css')

describe('目录树层级语义：点一级只展开，点二级才展示三级', () => {
  it('App.tsx：一级类目点击只展开，不自动选中首个二级', () => {
    expect(app, '一级点击不得把首个二级写进三级面板').not.toMatch(/setSelectedSubcategory\([^)]*children\[0\]/)
    expect(app, '一级点击应清空三级面板').toContain("setExpanded(open?'':group.name);setSelectedSubcategory('')")
  })

  it('App.tsx：二级类目点击才打开三级面板，并给出可点击暗示', () => {
    expect(app, '二级点击仍写入三级面板').toContain('setSelectedSubcategory(child)')
    expect(app, '二级行带 › 暗示').toContain('catalog-sub-chevron')
    expect(app, '二级行带展开态').toContain('aria-expanded={selectedSubcategory===child}')
  })

  it('App.tsx：三级面板仅在存在三级类目时渲染', () => {
    expect(app, '无三级类目时不弹空面板').toContain('tertiaryList.length>0')
  })

  it('PalletWarehousePage：与 App.tsx 同一口径（一级不弹三级，二级才弹）', () => {
    expect(pallet, '一级点击不得把首个二级写进三级面板').not.toMatch(/setSelectedSubcategory\([^)]*children\[0\]/)
    expect(pallet, '一级点击应清空三级面板').toContain("setExpanded(open ? '' : group.name); setSelectedSubcategory('')")
    expect(pallet, '二级行带 › 暗示').toContain('catalog-sub-chevron')
    expect(pallet, '二级行带展开态').toContain('aria-expanded={selectedSubcategory===child}')
  })

  it('styles.css：二级 › 绝对定位右对齐，不挤占名称与计数间距', () => {
    expect(styles, '二级行需相对定位承载 ›').toMatch(/\.catalog-group>div button \{[^}]*position:relative/)
    expect(styles, '› 需绝对定位到行尾').toMatch(/\.catalog-group>div button \.catalog-sub-chevron \{[^}]*position:absolute/)
    expect(styles, '› 不参与 flex 排版').toMatch(/\.catalog-group>div button \.catalog-sub-chevron \{[^}]*width:auto/)
  })
})
