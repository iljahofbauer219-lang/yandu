import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const read = (rel: string) => readFileSync(path.resolve(process.cwd(), rel), 'utf8')
const app = read('src/renderer/App.tsx')
const styles = read('src/renderer/styles.css')

/** 找出 <div> 标签的匹配结束位置（返回闭合 </div> 之后的索引） */
function matchDivEnd(text: string, openIdx: number): number {
  let depth = 0
  let i = openIdx
  while (i < text.length) {
    if (text.startsWith('<div', i)) { depth++; i += 4; continue }
    if (text.startsWith('</div>', i)) {
      depth--
      i += 6
      if (depth === 0) return i
      continue
    }
    i++
  }
  return -1
}

const cardMarker = 'className="warehouse-page-heading candidate-heading-merged"'
const cardOpen = app.indexOf(cardMarker)
const cardEnd = cardOpen >= 0 ? matchDivEnd(app, app.lastIndexOf('<div', cardOpen)) : -1
const inCard = (needle: string) => {
  const idx = app.indexOf(needle)
  return idx > -1 && idx > cardOpen && idx < cardEnd
}

describe('采集候选页：筛选条并入标题卡，纵向让位给商品展示', () => {
  it('标题卡成为合并后的单块容器', () => {
    expect(cardOpen, '标题卡带合并标记').toBeGreaterThan(-1)
    expect(cardEnd, '标题卡有闭合').toBeGreaterThan(cardOpen)
    expect(app, '标题卡包裹筛选条而非并列').toContain('className="warehouse-page-heading candidate-heading-merged"')
  })

  it('标题、筛选控件、计数条、视图切换同在标题卡内', () => {
    expect(inCard('className="candidate-heading-title-row"'), '标题在卡内').toBe(true)
    expect(inCard('candidate-filterbar'), '筛选条在卡内').toBe(true)
    expect(inCard('candidate-heading-bottom'), '底部带在卡内').toBe(true)
    expect(inCard('candidate-zone-summary'), '计数条在卡内').toBe(true)
    expect(inCard('candidate-heading-switch'), '视图切换在卡内').toBe(true)
  })

  it('批量操作条仍在标题卡之外', () => {
    const idx = app.indexOf('candidate-batchbar')
    expect(idx, '批量条存在').toBeGreaterThan(-1)
    expect(idx, '批量条位于合并卡之后').toBeGreaterThan(cardEnd)
  })

  it('计数条与视图切换并进同一条底部带，不再各占一行', () => {
    const bandOpen = app.indexOf('className="candidate-heading-bottom"')
    expect(bandOpen, '存在底部带容器').toBeGreaterThan(-1)
    const bandEnd = matchDivEnd(app, app.lastIndexOf('<div', bandOpen))
    const summary = app.indexOf('candidate-zone-summary')
    const viewSwitch = app.indexOf('candidate-heading-switch')
    expect(summary, '计数条在底部带内').toBeGreaterThan(bandOpen)
    expect(summary, '计数条在底部带内').toBeLessThan(bandEnd)
    expect(viewSwitch, '视图切换在底部带内').toBeGreaterThan(bandOpen)
    expect(viewSwitch, '视图切换在底部带内').toBeLessThan(bandEnd)
    expect(styles, '底部带左右分列').toMatch(/\.candidate-pool-page \.warehouse-page-heading \.candidate-heading-bottom \{[^}]*display:flex[^}]*justify-content:space-between/)
  })

  it('合并后的标题卡按两行网格排布', () => {
    expect(styles, '合并卡用网格分区').toMatch(/\.candidate-pool-page \.warehouse-page-heading \{[^}]*grid-template-areas:\s*"title filters"\s*"bottom bottom"/)
    expect(styles, '卡内筛选条去掉下留白').toMatch(/\.candidate-pool-page \.warehouse-page-heading \.candidate-filterbar \{[^}]*padding-bottom:0/)
    expect(styles, '卡内计数条去掉下边框').toMatch(/\.candidate-pool-page \.warehouse-page-heading \.candidate-zone-summary \{[^}]*border-bottom:0/)
    expect(styles, '卡内视图切换去掉下外边距').toMatch(/\.candidate-pool-page \.warehouse-page-heading \.candidate-view-switch \{[^}]*margin-bottom:0/)
    expect(styles, '合并卡内边距收紧').toMatch(/\.candidate-pool-page \.warehouse-page-heading \{[^}]*padding:10px 15px/)
  })

  it('计数chip不折行、卡片上下留白收紧，纵向空间全部让给商品卡', () => {
    expect(styles, '计数chip不折行').toMatch(/\.candidate-pool-page \.warehouse-page-heading \.candidate-zone-summary span \{[^}]*white-space:nowrap/)
    expect(styles, '计数chip不被压缩').toMatch(/\.candidate-pool-page \.warehouse-page-heading \.candidate-zone-summary span \{[^}]*flex:none/)
    expect(styles, 'chip内数字不另起一行').toMatch(/\.candidate-pool-page \.warehouse-page-heading \.candidate-zone-summary span b \{[^}]*display:inline/)
    expect(styles, '候选页主列上留白收紧').toMatch(/\.candidate-pool-page \.candidate-catalog-main \{[^}]*padding-top:10px/)
    expect(styles, '合并卡下间距收紧').toMatch(/\.candidate-pool-page \.warehouse-page-heading \{[^}]*margin-bottom:6px/)
  })

  it('窄窗口回落三行排布，不横向溢出', () => {
    expect(styles, '窄窗口改三行分区').toMatch(/@media \(max-width:1350px\)[\s\S]*?\.candidate-pool-page \.warehouse-page-heading \{[^}]*grid-template-areas:"title views" "filters filters" "stats stats"/)
    expect(styles, '窄窗口底部带展开为网格子项').toMatch(/@media \(max-width:1350px\)[\s\S]*?\.candidate-pool-page \.warehouse-page-heading \.candidate-heading-bottom \{[^}]*display:contents/)
    expect(styles, '窄窗口筛选条占满整行').toMatch(/@media \(max-width:1350px\)[\s\S]*?grid-template-areas:"title views" "filters filters" "stats stats"/)
  })

  it('我的货盘页的同类筛选条不受影响', () => {
    expect(styles, '我的货盘仍是四列含状态列').toMatch(/\.candidate-page \.candidate-filterbar \{[^}]*grid-template-columns:minmax\(260px,1fr\) 260px 150px 100px/)
    expect(app, '我的货盘页仍渲染状态 select').toContain('全部状态')
  })
})
