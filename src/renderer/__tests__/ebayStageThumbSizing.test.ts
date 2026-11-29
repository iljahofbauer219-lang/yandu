import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-11-29 21:49/21:50 截图）：AI优化重生成场景图预览与图片排序缩略图撑满栏宽（约700-1400px），
 * 不美观浏览不便。根因＝lightbox 轮缩略图包进 .ebay-stage-thumb 按钮后 `.ebay-stage-order-row > img`(56px)
 * 与 gen-item img 规则失配，img 无约束按原图尺寸撑开。修复＝按容器补限尺寸：排序 56px、生成/保留/源图
 * ≤200px 方形（contain 不变形），看大图仍走 lightbox。纯 CSS、不引库。
 */
const css = readFileSync(path.resolve(process.cwd(), 'src/renderer/ebay-image-stage-panel.css'), 'utf8')

describe('生成预览与排序缩略图限尺寸', () => {
  it('排序行缩略图 56px 方形 cover', () => {
    expect(css).toContain('.ebay-stage-order-row .ebay-stage-thumb{width:56px;height:56px;max-width:56px;aspect-ratio:auto;border-radius:6px;overflow:hidden}')
  })
  it('生成/保留/源图缩略图 ≤200px 方形且不变形', () => {
    expect(css).toContain('.ebay-stage-simple-gen-cell .ebay-stage-thumb,.ebay-stage-gen-cell .ebay-stage-thumb,.ebay-stage-gen-item .ebay-stage-thumb{width:100%;max-width:200px;aspect-ratio:1;overflow:hidden;border-radius:8px}')
    expect(css).toContain('.ebay-stage-simple-gen-cell .ebay-stage-thumb img,.ebay-stage-gen-item .ebay-stage-thumb img{object-fit:contain}')
    expect(css).toContain('.ebay-stage-source-item .ebay-stage-thumb{width:100%;aspect-ratio:1;overflow:hidden;border-radius:8px}')
  })
  it('按钮内 img 统一受约束（补 > img 失配）且 lightbox 原大保留', () => {
    expect(css).toContain('.ebay-stage-thumb img{width:100%;height:100%;object-fit:cover;display:block;background:#fff}')
    expect(css).toContain('.ebay-image-lightbox img{max-width:90vw;max-height:90vh;object-fit:contain')
  })
})
