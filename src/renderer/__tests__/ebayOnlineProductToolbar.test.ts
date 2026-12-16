import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-16 截图红黄两框）：线上产品页红框两处「作用不大」删除——顶部 4 块统计卡
 * 与「导入Listings报表」按钮；黄框工具条（搜索／在线商品／API同步／目录状态／同步目录／同步产品）
 * 排版优化成紧凑一行，六项功能必须全部保留。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const css = readFileSync(path.resolve(process.cwd(), 'src/renderer/image-studio.css'), 'utf8')

describe('线上产品工具条 · 删红框与黄框排版', () => {
  it('红框两处从渲染层删除', () => {
    expect(app).not.toContain('ebay-inline-check-summary')
    expect(app).not.toContain('导入Listings报表')
    expect(app).not.toContain('importReport')
  })

  it('因此变死的渲染层计算一并清掉，仍被别处引用的保留', () => {
    expect(app).not.toContain('titleIssues')
    expect(app).not.toContain('healthRows')
    expect(app).toContain('const imageIssues=')
  })

  it('黄框六项功能全部保留', () => {
    expect(app).toContain('placeholder="搜索标题、SKU、Item ID"')
    expect(app).toContain('<option>在线商品</option>')
    expect(app).toContain("'API同步'")
    expect(app).toContain('ebay-library-sync')
    expect(app).toContain("'同步目录'")
    expect(app).toContain('同步产品')
  })

  it('统计卡死 CSS 一并清掉', () => {
    expect(css).not.toContain('ebay-inline-check-summary')
  })

  it('工具条改四列一行，目录同步组并入同一行且不留多余外边距', () => {
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report { grid-template-columns:minmax(190px,1fr) 150px auto auto; align-items:center; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report>.ebay-library-sync { margin:0; }')
  })

  it('窄窗口折行时目录同步组整行铺开，API同步按钮不被挤成孤行', () => {
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report { grid-template-columns:minmax(160px,1fr) 150px auto; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report>button { grid-column:auto; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report>.ebay-library-sync { grid-column:1/-1; }')
  })
})
