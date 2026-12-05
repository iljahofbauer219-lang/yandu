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
  const catalogHeading = app.match(/<div className="catalog-heading">[\s\S]*?<\/div>/)?.[0] ?? ''
  const warehouseHeading = candidateHeading(app)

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
