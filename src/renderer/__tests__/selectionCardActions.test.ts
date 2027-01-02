import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')
const css = readFileSync('src/renderer/styles.css', 'utf8')
describe('正式入库卡片操作', () => {
  const supply = app.slice(app.indexOf("{(view!=='DELISTED')"), app.indexOf("{view==='DELISTED'&&"))
  it('删除冗余标签而保留事实、来源、地区和下载结果', () => {
    expect(supply).not.toContain('product-tags')
    for (const marker of ['SupplyFactsDl', 'sourceTextFor(item.sourceUrl)', 'warehouse-region-row', 'onRereadSource(item)', 'warehouse-download-note']) expect(supply).toContain(marker)
  })
  it('六个操作保持原顺序、回调及禁用条件，合为三列网格', () => {
    expect(supply).toContain('className="warehouse-card-actions"')
    const actions = supply.slice(supply.indexOf('className="warehouse-card-actions"'))
    const handlers = ['onCopyPallet(item)', 'openDelist([item])', 'onReturnPreferred(item)', 'onDownload(item)', 'onOpenDownload(item.id)', 'onOpenSource(item)']
    let previous = -1
    for (const handler of handlers) { const index = actions.indexOf(handler); expect(index).toBeGreaterThan(previous); previous = index }
    expect(actions).toContain("disabled={!canEdit||!item.region||downloads[item.id]?.status!=='DOWNLOADED'}")
    expect(actions).toContain('{canEdit&&<button disabled={downloadingIds.has(item.id)} onClick={()=>onDownload(item)}>{downloadLabel(item)}</button>}')
    expect(actions).toContain("copiedIds.includes(item.id)?'已抄送':copyRejected?'重新抄送':'抄送货盘'")
    expect(actions).toContain('downloadLabel(item)')
    expect(css).toMatch(/\.supply-warehouse-page \.warehouse-card-actions \{[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)[^}]*gap:var\(--yd-space-2\)/)
    for (const state of [':focus-visible', ':disabled', ':hover:not(:disabled)', '.copied']) expect(css).toContain(`.warehouse-card-actions button${state}`)
  })
  it('被驳回抄送卡带 copy-rejected 修饰类与暖金边框 CSS 变量', () => {
    expect(supply).toContain("const copyRejected=!copiedIds.includes(item.id)&&rejectedIds.includes(item.id)")
    expect(supply).toContain("${copyRejected?' copy-rejected':''}")
    expect(css).toMatch(/\.supply-warehouse-page \.product-card\.copy-rejected \{[^}]*border:1px solid var\(--yd-copy-rejected-border\)/)
    expect(css).toContain('--yd-copy-rejected-border:#d4a23a')
  })
})

const workspace = app.slice(app.indexOf('function SelectionWorkspace('), app.indexOf('type GenerationPlan ='))

describe('优选卡片精简与操作按钮', () => {
  const filters = [
    ['导航计数', app.match(/const activeSelectionItems=(.+)/)?.[1], 'warehouseSelectionItems'],
    ['列表及目录', workspace.match(/const activeItems = (.+)/)?.[1], 'items']
  ] as const
  for (const [label, expression, parameter] of filters) {
    it(`${label}排除淘汰及已通过商品，保留待复核并支持重新启用`, () => {
      expect(expression).toBeTruthy()
      const filter = new Function(parameter, `return ${expression}`) as (items: { id: string; decision: string }[]) => { id: string; decision: string }[]
      const items = [{ id: '861654', decision: 'PENDING' }, { id: 'approved', decision: 'APPROVED' }, { id: 'pending', decision: 'PENDING' }]
      expect(filter(items).map(item => item.id)).toEqual(['861654', 'pending'])
      items[0].decision = 'REJECTED'
      expect(filter(items).map(item => item.id)).toEqual(['pending'])
      expect(filter(JSON.parse(JSON.stringify(items))).map(item => item.id)).toEqual(['pending'])
      items[0].decision = 'PENDING'
      expect(filter(items).map(item => item.id)).toEqual(['861654', 'pending'])
    })
  }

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

  it('补齐按钮并入头部右侧操作组，右侧面板整体原生滚动且分页排在商品末尾', () => {
    const heading = workspace.slice(workspace.indexOf('<div className="selection-main">'), workspace.indexOf('{visible.length===0?'))
    expect(heading).toContain('selection-heading-actions')
    expect(heading).toContain('selection-reread-btn')
    expect(heading).toContain('onClick={()=>onBatchRereadMissing()}')
    expect(heading).not.toContain('marginBottom')
    expect(workspace).not.toContain('selection-batch-reread-bar')
    expect(css).toMatch(/\.selection-workbench \.selection-main\s*\{[^}]*overflow-y:auto;[^}]*overflow-x:hidden;/)
    expect(css).toMatch(/\.selection-workbench \.selection-grid\s*\{[^}]*flex:none;[^}]*overflow:visible;/)
    expect(css).not.toMatch(/\.selection-workbench \.selection-grid\s*\{[^}]*flex:1 1 0/)
    expect(css).toMatch(/\.selection-workbench \.list-pagination\s*\{[^}]*margin-top:12px;/)
    expect(css).not.toMatch(/\.selection-workbench \.selection-grid::-webkit-scrollbar/)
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
