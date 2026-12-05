import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 标题区瘦身（三页）：我的货盘 / 优选产品 / 正式入库
 * 统一口径：标题区只留主标题，删掉标题上方的小标与标题下方的说明行，
 * 并清理仅服务于已删元素的死样式。
 */
const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), 'utf8')

describe('我的货盘 / 优选产品 / 正式入库 标题区', () => {
  const app = read('src/renderer/App.tsx')
  const pallet = read('src/renderer/erp/PalletWarehousePage.tsx')
  const styles = read('src/renderer/styles.css')
  const imageStudio = read('src/renderer/image-studio.css')
  const readability = read('src/renderer/ui-readability.css')
  const palletHeading = pallet.match(/<div className="warehouse-page-heading">[\s\S]*?<\/div>/)?.[0] ?? ''
  const selectionHeading = app.match(/<div className="selection-heading selection-heading-compact">[\s\S]*?<\/div>/)?.[0] ?? ''
  const stockHeading = app.match(/<div className="stock-workspace-heading">[\s\S]*?<\/div>/)?.[0] ?? ''
  const warehouseHeadings = app.match(/<div className="warehouse-heading(?: warehouse-heading-compact)?">[\s\S]*?<\/div>/g) ?? []

  it('我的货盘标题区删掉「我的货盘 / 货盘仓库」小标，主标题保留', () => {
    expect(palletHeading, '小标已删').not.toContain('我的货盘<')
    expect(palletHeading, '小标分支已删').not.toMatch(/<small>\{scope === 'mine'/)
    expect(palletHeading, '主标题保留').toContain('我的入选 · 货盘仓库选入')
  })

  it('优选产品标题区删掉英文小标 AI SELECTION WORKSPACE，主标题保留', () => {
    expect(selectionHeading, '英文小标已删').not.toContain('AI SELECTION WORKSPACE')
    expect(selectionHeading, '主标题保留').toContain('{warehouseName} · 优选产品')
  })

  it('优选产品标题区删掉说明行「当前选品决策只影响本仓库」', () => {
    expect(selectionHeading, '说明行已删').not.toContain('当前选品决策只影响本仓库')
  })

  it('正式入库标题区删掉英文小标 AI STOCK WORKSPACE，主标题保留', () => {
    expect(stockHeading, '英文小标已删').not.toContain('AI STOCK WORKSPACE')
    expect(stockHeading, '主标题保留').toContain('AI入库工作区')
  })

  it('正式入库标题区删掉说明行「管理已入选商品，并进入商品视觉生产流程」', () => {
    expect(stockHeading, '说明行已删').not.toContain('管理已入选商品，并进入商品视觉生产流程')
  })

  it('正式入库页（供应货源仓）标题区删掉英文小标，主标题保留', () => {
    expect(app, '供应货源仓小标已删').not.toContain('SUPPLY PRODUCT WAREHOUSE')
    expect(app, '主标题保留').toContain('产品库</h2>')
  })

  it('正式入库页（市场机会仓）标题区删掉英文小标与说明行，主标题保留', () => {
    expect(app, '市场机会仓小标已删').not.toContain('MARKET OPPORTUNITY WAREHOUSE')
    expect(app, '市场机会仓说明行已删').not.toContain('不作为实物库存')
    expect(app, '主标题保留').toContain('机会产品库</h2>')
  })

  it('正式入库页两个仓库分支的标题区都不再含 small 小标', () => {
    expect(warehouseHeadings.length, '两个 warehouse-heading 标题区都在').toBeGreaterThanOrEqual(2)
    for (const heading of warehouseHeadings) expect(heading, '标题区已无 small').not.toContain('<small>')
  })

  it('样式层清理仅服务于已删元素的专属规则', () => {
    expect(styles, 'selection-heading small 专属规则已清理').not.toContain('.selection-heading small')
    expect(styles, 'selection-heading span 专属规则已清理').not.toContain('.selection-heading span')
    expect(imageStudio, 'stock-workspace-heading 小标规则已清理').not.toContain('.stock-workspace-heading>div>small')
    expect(imageStudio, 'stock-workspace-heading 说明行规则已清理').not.toContain('.stock-workspace-heading p')
    expect(imageStudio, 'warehouse-heading 小标规则已清理').not.toContain('.warehouse-heading small')
    expect(imageStudio, 'warehouse-heading 说明行规则已清理').not.toContain('.warehouse-heading p')
    expect(readability, '可读性层 warehouse-heading 小标规则已清理').not.toContain('.warehouse-heading small')
    expect(readability, '可读性层 warehouse-heading 说明行规则已清理').not.toContain('.warehouse-heading p')
  })

  it('仍在使用的标题规则保留', () => {
    expect(styles, 'selection-heading 主标题规则保留').toContain('.selection-heading b')
    expect(styles, 'warehouse-page-heading 规则保留（比价页仍在用）').toContain('.warehouse-page-heading small')
    expect(imageStudio, 'stock-workspace-heading 主标题规则保留').toContain('.stock-workspace-heading h2')
  })
})
