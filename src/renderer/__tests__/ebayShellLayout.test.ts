import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/renderer/ui-readability.css', 'utf8')
const studio = readFileSync('src/renderer/image-studio.css', 'utf8')
const source = readFileSync('src/renderer/App.tsx', 'utf8')

// 顶栏两行：店铺条（Logo/标题/店铺按钮）与业务页签条；AI优化 页签不得单独改写它们的尺寸
const BAND_SELECTORS=/ebay-store-bar|ebay-business-nav|ebay-platform-identity|ebay-store-scopes/

describe('eBay平台外壳紧凑布局', () => {
  it('顶栏与业务页签各页签共用同一套基线，optimize 页签不单独缩小', () => {
    const optimizeRules=css.split('}').filter(rule=>rule.includes('ebay-optimize-shell'))
    const bandRules=optimizeRules.filter(rule=>BAND_SELECTORS.test(rule))
    expect(bandRules).toEqual([])
    // 共用基线仍在：Logo 盒 64px、身份区 190px、店铺按钮 176×36、页签 min-width 150px
    expect(studio).toMatch(/\.ebay-platform-identity>span\.has-site-logo\s*\{[^}]*width:64px/)
    expect(css).toMatch(/\.ebay-platform-identity\s*\{[^}]*width:190px/)
    expect(css).toMatch(/\.ebay-platform-identity>span\s*\{[^}]*width:32px/)
    expect(css).toMatch(/\.ebay-store-scopes button\s*\{[^}]*min-width:176px[^}]*height:36px/)
    expect(css).toMatch(/\.ebay-business-nav button\s*\{[^}]*min-width:150px/)
    expect(css).toMatch(/\.ebay-business-nav b\s*\{[^}]*font-size:14px/)
  })
  it('移除详情检查结果整行，左侧任务栏保持紧凑对齐', () => {
    expect(source).not.toContain('eBay详情页检查结果')
    expect(source).not.toContain('ebay-compliance-strip')
    expect(css).not.toContain('.ebay-optimize-shell>.ebay-workspace>.ebay-compliance-strip')
    expect(css).toMatch(/\.ebay-optimize-shell \.ebay-optimize-layout\s*\{[^}]*grid-template-columns:210px/)
    expect(css).toMatch(/\.ebay-optimize-shell \.ebay-optimize-layout>aside>button\s*\{[^}]*min-height:44px/)
  })
})
