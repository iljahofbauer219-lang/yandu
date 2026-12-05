import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const read = (rel: string) => readFileSync(path.resolve(process.cwd(), rel), 'utf8')
const app = read('src/renderer/App.tsx')
const styles = read('src/renderer/styles.css')

// 采集候选页 filterbar 片段（该类名在 App.tsx 中唯一）
const start = app.indexOf('candidate-filterbar')
const end = app.indexOf('candidate-batchbar')
const filterbar = app.slice(start, end)

describe('采集候选：状态筛选改为「已删除 N」显性入口', () => {
  it('filterbar 不再渲染状态 select', () => {
    expect(filterbar, '状态 select 已移除').not.toContain('全部状态')
    expect(filterbar, '不再按状态改写筛选').not.toContain('setCandidateStatus(event.target.value')
    expect(filterbar, '仍保留全部采集批次').toContain('全部采集批次')
    expect(filterbar, '仍保留批量管理').toContain('批量管理')
  })

  it('改为「已删除 N」入口与「返回全部」出口', () => {
    expect(filterbar, '已删除入口').toContain('candidate-deleted-entry')
    expect(filterbar, '已删除文案').toContain('已删除 ')
    expect(filterbar, '返回全部出口').toContain('返回全部')
    expect(filterbar, '进入已删除视图').toContain("setCandidateStatus('DELETED')")
    expect(filterbar, '退回全部').toContain("setCandidateStatus('ALL')")
    expect(filterbar, '布局按有无入口切换列').toContain('has-deleted-entry')
  })

  it('已删除计数与候选池同口径', () => {
    expect(app, '已删除计数已定义').toContain('const deletedCandidateCount')
    expect(app, '计数走 candidateDeletedAt').toContain('Boolean(product.candidateDeletedAt)')
  })

  it('已删除视图的批量恢复/彻底删除能力保留', () => {
    expect(app).toContain("candidateStatus==='DELETED'?'restore':'purge'")
    expect(app).toContain('恢复已选')
    expect(app).toContain('彻底删除')
  })

  it('采集候选页与我的货盘页的 filterbar 列宽互不影响', () => {
    expect(app, '采集候选页带区分类').toContain('candidate-pool-page')
    expect(styles, '采集候选页默认三列').toMatch(/\.candidate-pool-page \.candidate-filterbar \{[^}]*grid-template-columns:minmax\(260px,1fr\) 260px 100px/)
    expect(styles, '有已删除入口时四列').toMatch(/\.candidate-pool-page \.candidate-filterbar\.has-deleted-entry \{[^}]*grid-template-columns:minmax\(260px,1fr\) 260px 150px 100px/)
    expect(styles, '已删除入口按钮样式').toMatch(/\.candidate-deleted-entry \{[^}]*height:36px/)
  })
})
