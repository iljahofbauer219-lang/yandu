import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-14 截图）：「① 产品原图」缩略图底下的标识只有「主图／细节」两种，且文字不美观。
 * 查因结论：标识文案表共 10 种（App.tsx ebayImageSourceRoleLabels），面板标签取 sourceLabels 未漏角色，
 * 是这批原图的角色数据本身为「首图 HERO、其余 DETAIL」。本守卫只钉「标识呈现」：专用类 + 居中胶囊 + 主图强调，
 * 不改角色口径、不改图片尺寸与网格列数。
 */
const panel = readFileSync(path.resolve(process.cwd(), 'src/renderer/EbayImageStagePanel.tsx'), 'utf8')
const css = readFileSync(path.resolve(process.cwd(), 'src/renderer/ebay-image-stage-panel.css'), 'utf8')
const labelRule = css.match(/\.ebay-stage-source-item \.ebay-stage-source-label\{[^}]*\}/)?.[0] || ''

describe('产品原图标识呈现', () => {
  it('两处标识都挂专用类，并按角色给主图加强调', () => {
    const hits = panel.match(/className=\{`ebay-stage-source-label\$\{props\.sourceRoles\[index\]==='HERO'\?' is-hero':''\}`\}/g) || []
    expect(hits.length).toBe(2)
  })
  it('标识文案口径不变：仍取 sourceLabels，缺省回落「原图 N」', () => {
    const hits = panel.match(/\{props\.sourceLabels\[index\] \|\| `原图 \$\{index \+ 1\}`\}/g) || []
    expect(hits.length).toBe(2)
  })
  it('标识居中、单行不换行、超长省略', () => {
    expect(labelRule).toContain('margin:6px auto')
    expect(labelRule).toContain('text-align:center')
    expect(labelRule).toContain('white-space:nowrap')
    expect(labelRule).toContain('text-overflow:ellipsis')
  })
  it('标识只用主题 token，不写死颜色', () => {
    expect(labelRule).toContain('var(--')
    expect(labelRule).not.toMatch(/#[0-9a-f]{3,6}/i)
  })
  it('主图标识有专属强调样式', () => {
    const heroRule = css.match(/\.ebay-stage-source-item \.ebay-stage-source-label\.is-hero\{[^}]*\}/)?.[0] || ''
    expect(heroRule).toContain('var(--tiffany')
    expect(heroRule).toContain('var(--accent-contrast)')
  })
  it('不改图片尺寸与网格列数', () => {
    expect(css).toContain('grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));')
    expect(css).toContain('.ebay-stage-source-item .ebay-stage-thumb{width:100%;aspect-ratio:1;overflow:hidden;border-radius:8px}')
  })
})
