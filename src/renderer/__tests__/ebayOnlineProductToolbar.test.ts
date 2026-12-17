import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-16 截图红黄两框）：线上产品页红框两处「作用不大」删除——顶部 4 块统计卡
 * 与「导入Listings报表」按钮；黄框工具条（搜索／在线商品／API同步／目录状态／同步目录／同步产品）
 * 排版优化成紧凑一行，六项功能必须全部保留。
 *
 * 2026-12-17 追加口径（用户红黄两框）：红框搜索框收窄到 320px 上限，不再随窗口吃掉剩余宽度；
 * 黄框目录状态改单行胶囊——三条信息同行、圆点分隔、与右侧按钮同高，信息一条不少。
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

  it('搜索框收窄到 320px 上限，释放的宽度交给目录同步组并保持贴右', () => {
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report { grid-template-columns:minmax(190px,320px) 150px auto minmax(0,1fr); align-items:center; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report>.ebay-library-sync { margin:0; justify-content:flex-end; }')
    expect(css).not.toContain('grid-template-columns:minmax(190px,1fr) 150px auto auto')
  })

  it('目录状态改单行胶囊：三条信息同行、圆点分隔、与右侧按钮同高', () => {
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report .ebay-library-sync-status { display:flex; align-items:center; gap:8px; min-width:0; height:40px; padding:0 12px; border:0; border-radius:10px; background:#f5f9f9; text-align:left; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report .ebay-library-sync-status b { font-size:11px; line-height:14px; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report .ebay-library-sync-status small { margin:0; font-size:8px; line-height:12px; }')
    expect(css).toContain(".ebay-toolbar.ebay-toolbar-report .ebay-library-sync-status small::before { content:'·'; margin-right:8px; color:#c3cccd; }")
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report .ebay-library-sync-status em { margin:0; padding:2px 6px; font-size:8px; line-height:12px; border-radius:6px; }')
  })

  it('窄窗口折行时目录同步组整行铺开，API同步按钮不被挤成孤行也不被撑宽', () => {
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report { grid-template-columns:minmax(160px,320px) 150px auto; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report>button { grid-column:auto; justify-self:start; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report>.ebay-library-sync { grid-column:1/-1; }')
  })
})
