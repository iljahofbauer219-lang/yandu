import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 货盘采集「采集工作台」左栏要跟搜索采集「eBay 工作台」左栏同宽同款：
 * 两侧都取同一列宽变量 --side-panel-w-catalog（220px），采集侧不再硬编码 400px；
 * 窄栏后密集控件与预采集网址行要有窄版版式，不能溢出或被挤成零宽。
 */
const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), 'utf8')

describe('采集工作台左栏与 eBay 工作台同宽', () => {
  it('采集工作台左栏列宽取自共享目录列宽变量，不再硬编码 400px', () => {
    const base = read('src/renderer/styles.css')
    const collect = read('src/renderer/ai-collect.css')
    expect(base, '目录左栏宽度单一来源').toContain('--side-panel-w-catalog:220px')
    const rule = collect.match(/div\.workspace\s*\{[^}]*\}/)?.[0] ?? ''
    expect(rule, '采集工作台左栏走共享列宽变量').toMatch(/grid-template-columns:\s*var\(--side-panel-w-catalog\)/)
    expect(collect, '不再出现 400px 硬编码').not.toContain('400px')
  })

  it('eBay 工作台左栏与采集工作台复用同一列宽变量（两页红框同宽）', () => {
    const studio = read('src/renderer/image-studio.css')
    expect(studio, 'eBay 左栏列宽走目录同一变量').toContain('.ebay-browser-layout { flex:1; min-height:0; display:grid; grid-template-columns:var(--side-panel-w-catalog)')
  })

  it('窄窗口仍能折叠为单列，不被高优先级选择器顶掉', () => {
    const collect = read('src/renderer/ai-collect.css')
    expect(collect, '900px 断点恢复单列').toMatch(/@media \(max-width:900px\)\s*\{\s*div\.workspace\s*\{[^}]*grid-template-columns:\s*1fr/)
  })

  it('窄栏下筛选条件的下拉框可收缩，不再撑破标签宽度', () => {
    const collect = read('src/renderer/ai-collect.css')
    expect(collect, '窄栏下拉框允许收缩到列宽内').toMatch(/div\.workspace \.field-row select \{[^}]*min-width:\s*0/)
  })

  it('窄栏下预采集网址行改为整行版式，网址不再被挤成零宽', () => {
    const collect = read('src/renderer/ai-collect.css')
    expect(collect, '窄栏网址行有独立版式').toContain('div.workspace .collection-preview-row')
    expect(collect, '窄栏网址行整行换行').toMatch(/div\.workspace \.collection-preview-row \{[^}]*flex-wrap:\s*wrap/)
    expect(collect, '窄栏主区独占一行').toContain('div.workspace .collection-preview-row .row-main')
  })
})
