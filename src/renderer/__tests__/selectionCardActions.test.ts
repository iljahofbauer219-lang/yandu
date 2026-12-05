import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')
const css = readFileSync('src/renderer/styles.css', 'utf8')
const workspace = app.slice(app.indexOf('function SelectionWorkspace('), app.indexOf('type GenerationPlan ='))

describe('优选卡片精简与操作按钮', () => {
  it('标题、待复核数量和搜索合并，删除状态筛选及显示计数', () => {
    const heading = workspace.slice(workspace.indexOf('<div className="selection-main">'), workspace.indexOf('{visible.length===0?'))
    expect(heading).toContain('selection-heading-compact')
    expect(heading).toContain('{warehouseName} · 优选产品')
    expect(heading).toContain("count('PENDING')")
    expect(heading).toContain('placeholder="搜索商品标题、ID或平台"')
    expect(heading).not.toContain('<select')
    expect(heading).not.toContain('当前显示')
    expect(workspace).not.toContain('setDecision')
    expect(workspace).not.toContain("decision === 'ALL'")
    expect(workspace).toContain("item.decision !== 'APPROVED'")
    expect(workspace).not.toContain('请切换目录、状态或清除搜索条件。')
    expect(css).toMatch(/\.selection-workbench \.selection-heading-compact \{[^}]*grid-template-columns:auto auto minmax\(0,1fr\)/)
  })

  it('删除黄框说明和标签，保留参数、来源及三级类目选择器', () => {
    expect(workspace).not.toContain('<p>{item.recommendation||item.reason}</p>')
    expect(workspace).not.toContain('selection-tags')
    expect(workspace).not.toContain('riskBadge(item.riskFlags)')
    expect(workspace).toContain('<SupplyFactsDl')
    expect(workspace).toContain('sourceTextFor(item.sourceUrl)')
    expect(workspace).toContain('selection-category-selects')
    expect(workspace).toContain('void categorize(item,item.category,subcategory,event.target.value)')
  })

  it('保留候选、通过、淘汰的顺序和操作回调，添加固定语义样式', () => {
    const actions = workspace.slice(workspace.indexOf('<div className="selection-decisions">'))
    expect(actions).toContain('onClick={()=>void onReturnCandidate(item)}>候选</button>')
    expect(actions).toContain("onClick={()=>void decide(item,'APPROVED')}>通过</button>")
    expect(actions).toContain("onClick={()=>{setEliminateTarget(item);setEliminateError('')}}>淘汰</button>")
    expect(actions.indexOf('>候选</button>')).toBeLessThan(actions.indexOf('>通过</button>'))
    expect(actions.indexOf('>通过</button>')).toBeLessThan(actions.indexOf('>淘汰</button>'))
    expect(actions).toContain('className="candidate"')
    expect(actions).toContain('approve-action')
    expect(actions).toContain('reject-action')
  })

  it('三等分填满卡片，颜色使用现有令牌，并提供交互状态', () => {
    expect(css).toMatch(/\.selection-workbench \.selection-decisions \{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/)
    expect(css).toMatch(/\.selection-workbench \.selection-decisions \.approve-action \{[^}]*background:var\(--yd-brand\)/)
    expect(css).toMatch(/\.selection-workbench \.selection-decisions \.reject-action \{[^}]*background:var\(--yd-danger-soft\)/)
    expect(css).toContain('.selection-workbench .selection-decisions button:focus-visible')
    expect(css).toContain('.selection-workbench .selection-decisions button:disabled')
    expect(css).toContain('.selection-workbench .selection-decisions .approve-action:hover:not(:disabled)')
  })
})
