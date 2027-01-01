import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 目录库与候选页标题区瘦身：
 * 产品目录库左栏删掉英文小标 PRODUCT CATALOG 与副标题「大健云仓三级目录 · 支持人工调整」；
 * 候选页删掉标题行上方的小标「采集候选」，并把「AI候选」改名为「采集候选」。
 */
const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), 'utf8')

/** 采集候选页标题卡（合并筛选条后带 candidate-heading-merged 标记），取其起始片段 */
const candidateHeading = (app: string) => {
  const marker = '<div className="warehouse-page-heading candidate-heading-merged">'
  const start = app.indexOf(marker)
  if (start < 0) return ''
  return app.slice(start, app.indexOf('</div>', start) + 6)
}

describe('目录库与候选页标题区', () => {
  const app = read('src/renderer/App.tsx')
  const styles = read('src/renderer/styles.css')
  const catalogComponent = app.slice(app.indexOf('function ThreeLevelCatalog('), app.indexOf('const catalogSelectionMatches'))
  const catalogHeading = catalogComponent.match(/<div className=\{alignHeading[^>]*>[\s\S]*?<\/div>/)?.[0] ?? ''
  const warehouseHeading = candidateHeading(app)

  it('目录标题和折叠按钮属于同一对齐行', () => {
    expect(catalogHeading).toContain('catalog-heading-row')
    expect(catalogHeading).toContain('<h2>产品目录库</h2>')
    expect(catalogHeading).toContain('<PanelCollapseButton panel={panel}/>')
    expect(catalogHeading).toContain('alignHeading&&panel')
    expect(catalogComponent).toContain('alignHeading = false')
    expect(catalogComponent).toContain('!alignHeading&&panel')
    const catalogs = app.match(/<ThreeLevelCatalog\b[^>]*>/g) ?? []
    expect(catalogs.filter(tag => tag.includes('alignHeading'))).toHaveLength(2)
    expect(catalogs.find(tag => tag.includes('railLabel="产品目录"'))).toContain('alignHeading')
    expect(catalogs.find(tag => tag.includes('alignHeading'))).toContain('railLabel="候选目录"')
  })

  it('正式入库工具栏合为单行，保留状态切换和搜索，删除显示计数', () => {
    const source = app.slice(app.indexOf('function SupplyWarehouseWorkspace('))
    const header = source.slice(0, source.indexOf("{(view!=='DELISTED')"))
    expect(header).toContain('warehouse-heading-compact')
    expect(header).not.toContain('当前显示')
    expect(header).not.toContain('warehouse-toolbar')
    expect(header).toContain('onClick={onOpenCatalog}')
    expect(header).toContain('onChange={event=>setQuery(event.target.value)}')
    for (const state of ['FORMAL', 'NOT_DOWNLOADED', 'DELISTED', 'ALL']) {
      expect(header).toContain(`setView('${state}')`)
    }
    expect(header).not.toContain('NOT_COPIED')
    expect(styles).toContain('.supply-warehouse-page .warehouse-heading-compact')
  })

  it('正式入库搜索限宽，四个状态等分并具备清晰交互样式', () => {
    expect(styles).toContain('grid-template-columns:auto clamp(140px,calc(100vw - 1000px),260px) minmax(0,1fr)')
    expect(styles).toMatch(/\.warehouse-heading-compact \.candidate-view-switch \{[^}]*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/)
    expect(styles).toMatch(/\.warehouse-heading-compact \.candidate-view-switch button \{[^}]*font-size:11px/)
    expect(styles).toContain('.warehouse-heading-compact .candidate-view-switch button.active')
    expect(styles).toContain('.warehouse-heading-compact .candidate-view-switch button:hover:not(.active)')
    expect(styles).toContain('.warehouse-heading-compact .candidate-view-switch button:focus-visible')
  })

  it('供应链候选卡移除状态和类目标签行，保留商品事实与操作', () => {
    const card = app.slice(app.indexOf('function SupplyCandidateCard('), app.indexOf('function SupplyImageBadges('))
    expect(card).not.toContain('product-tags')
    expect(card).not.toContain('exactCatalog')
    expect(card).toContain('candidate-source-facts')
    expect(card).toContain('onClick={onPrefer}')
    expect(card).toContain('onClick={onReread}')
    expect(card).toContain('onClick={onEliminate}')
    expect(card).toContain('onClick={onRestore}')
    expect(card).toContain('onClick={onPurge}')
  })

  it('无入库编辑权限时隐藏下载、地区、重读和更新产品入口，查看与原址保留', () => {
    const warehouse = app.slice(app.indexOf('function SupplyWarehouseWorkspace('), app.indexOf('const imageProductionStorageKey'))
    expect(warehouse).toContain('{canEdit&&<label className="warehouse-region-select">')
    expect(warehouse).toContain('{canEdit&&<button disabled={rereadingKeys.has(')
    expect(warehouse).toContain('{canEdit&&<button disabled={downloadingIds.has(item.id)}')
    expect(warehouse).toContain('{canEdit&&<button disabled={downloadingIds.has(item.id)} onClick={()=>onDownload(item)}>更新产品</button>}')
    expect(warehouse).toContain('onClick={()=>onOpenSource(item)}')
    expect(warehouse).toContain('onClick={()=>onOpenDownload(item.id)}>查看页面</button>')
  })

  it('候选卡与优选闸口的重读入口也遵守入库编辑权限', () => {
    const card = app.slice(app.indexOf('function SupplyCandidateCard('), app.indexOf('function SupplyImageBadges('))
    expect(card).toContain('canEdit: boolean')
    expect(card).toContain('{canEdit&&<button disabled={Boolean(product.candidateDeletedAt)||rereading}')
    const dialog = read('src/renderer/FactsGateDialog.tsx')
    expect(dialog).toContain('canEdit: boolean')
    expect(dialog).toContain('{canEdit&&<button type="button" className="gate-reread"')
    expect(app).toContain('canEdit={erpCanEdit} onToggle=')
    expect(app).toContain('missing={factsGate.missing} canEdit={erpCanEdit}')
  })

  it('产品目录库标题区删掉英文小标 PRODUCT CATALOG，主标题保留', () => {
    expect(catalogHeading, '英文小标已删').not.toContain('PRODUCT CATALOG')
    expect(catalogHeading, '主标题保留').toContain('产品目录库')
  })

  it('产品目录库标题区删掉副标题', () => {
    expect(catalogHeading, '副标题前缀已删').not.toContain('大健云仓三级目录')
    expect(catalogHeading, '副标题后缀已删').not.toContain('支持人工调整')
  })

  it('候选页标题行上方的小标「采集候选」删掉', () => {
    expect(warehouseHeading, '候选页小标已删').not.toMatch(/<small>采集候选<\/small>/)
  })

  it('「AI候选」改名为「采集候选」', () => {
    expect(warehouseHeading, '新文案已就位').toContain('· 采集候选')
    expect(warehouseHeading, '旧文案已清除').not.toContain('AI候选')
  })

  it('样式层不再保留已删元素的专属规则，共享规则保留', () => {
    expect(styles, 'catalog-heading 的 p 专属规则已清理').not.toContain('.catalog-heading p')
    expect(styles, '优选产品主标题规则保留').toContain('.selection-heading b')
  })
})
