import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/renderer/ui-readability.css', 'utf8')
const source = readFileSync('src/renderer/App.tsx', 'utf8')

describe('eBay平台外壳紧凑布局', () => {
  it('压缩店铺栏和页签高度，保留控件可读尺寸', () => {
    expect(css).toMatch(/\.ebay-platform-page\.ebay-optimize-shell>\.ebay-store-bar\s*\{[^}]*padding:var\(--yd-space-2\)/)
    expect(css).toMatch(/\.ebay-optimize-shell>\.ebay-business-nav\s*\{[^}]*height:48px/)
    expect(css).toContain('.ebay-optimize-shell .ebay-store-scopes button')
    expect(css).toContain('min-height:34px')
  })
  it('移除详情检查结果整行，左侧任务栏保持紧凑对齐', () => {
    expect(source).not.toContain('eBay详情页检查结果')
    expect(source).not.toContain('ebay-compliance-strip')
    expect(css).not.toContain('.ebay-optimize-shell>.ebay-workspace>.ebay-compliance-strip')
    expect(css).toMatch(/\.ebay-optimize-shell \.ebay-optimize-layout\s*\{[^}]*grid-template-columns:210px/)
    expect(css).toMatch(/\.ebay-optimize-shell \.ebay-optimize-layout>aside>button\s*\{[^}]*min-height:44px/)
  })
})
