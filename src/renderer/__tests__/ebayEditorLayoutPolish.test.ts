import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const editor = readFileSync('src/renderer/EbayLocalListingEditor.tsx', 'utf8')
const css = readFileSync('src/renderer/ebay-local-listing-editor.css', 'utf8')

describe('本地编辑器四区排版美化', () => {
  it('媒体区段头合并计数与上传按钮，缩略图等宽圆角网格', () => {
    expect(editor).toContain('ebay-media-head-actions')
    expect(css).toContain('.ebay-media-head-actions')
    expect(css).not.toContain('grid-column:span 3')
    expect(css).toMatch(/\.ebay-photo-strip\{[^}]*repeat\(auto-fill,minmax\(120px,1fr\)\)/)
  })

  it('标题 SKU 行标签与开关同行，类目/标题卡片节奏统一', () => {
    expect(css).toMatch(/\.ebay-sku-row\{[^}]*flex-direction:row/)
    expect(css).toMatch(/\.ebay-revise-column\{[^}]*gap:14px/)
  })

  it('定价三字段横排自适应，描述段控件柔和', () => {
    expect(css).toMatch(/#ebay-revise-pricing \.ebay-band-main\{[^}]*grid-template-columns:repeat\(auto-fit,minmax\(140px,1fr\)\)/)
    expect(css).toMatch(/#ebay-revise-pricing \.ebay-band-main>label:last-child\{[^}]*grid-column:1\/-1/)
  })

  it('类目段上下两行：平台下拉占满整行可完整展示，店铺类别下移', () => {
    expect(css).toContain('#ebay-revise-category .ebay-revise-cols{grid-template-columns:minmax(0,1fr)')
    expect(css).toContain('#ebay-revise-category .ebay-revise-custom-dropdown{flex:1 1 420px}')
    expect(css).toMatch(/#ebay-revise-category \.ebay-revise-custom-dropdown-trigger\{[^}]*height:auto/)
    expect(css).toMatch(/#ebay-revise-category \.ebay-revise-custom-dropdown-trigger span\{[^}]*white-space:normal/)
    expect(editor.indexOf('ebay-category-coreterms')).toBeLessThan(editor.indexOf('data-ebay-col="right"'))
  })

  it('底部操作栏吸顶、左提示右按钮，滚动条自绘', () => {
    expect(css).toMatch(/\.ebay-revise-footer\{[^}]*position:sticky/)
    expect(css).toMatch(/\.ebay-revise-footer\{[^}]*justify-content:space-between/)
    expect(css).toContain('.ebay-revise-body::-webkit-scrollbar')
  })
})
