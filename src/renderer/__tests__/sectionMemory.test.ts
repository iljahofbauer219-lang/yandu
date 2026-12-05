import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { SECTION_HOME_PAGES, createSectionPageMemory, resolveSectionTarget, sectionOfPage } from '../sectionMemory'

/**
 * 一级栏目界面记忆：切到别的栏目再回来时，回到本栏目上次所在界面（货盘采集 → 采集候选 不被清掉）；
 * 「栏目首页」按钮把当前栏目退回它的一级落地页，方便重新选操作。
 */
const read = (file: string) => readFileSync(path.resolve(process.cwd(), file), 'utf8')

describe('一级栏目归属', () => {
  it('子页面归属到所属一级栏目', () => {
    expect(sectionOfPage('ai-collect')).toBe('ai-collect')
    expect(sectionOfPage('tasks')).toBe('ai-collect')
    expect(sectionOfPage('ozon')).toBe('ai-collect')
    expect(sectionOfPage('comparison')).toBe('ai-collect')
    expect(sectionOfPage('review')).toBe('ai-collect')
    expect(sectionOfPage('ebay')).toBe('ai-crossborder')
    expect(sectionOfPage('ebay-search-collect')).toBe('ai-search-collect')
    expect(sectionOfPage('online-advisor')).toBe('ai-advisor')
    expect(sectionOfPage('ai-employee-workspace')).toBe('ai-employee')
    expect(sectionOfPage('image-studio')).toBe('ai-art')
    expect(sectionOfPage('system-admin')).toBe('ai-hq')
    expect(sectionOfPage('compliance-knowledge')).toBe('ai-planet')
  })
  it('栏目首页是真正的一级落地页', () => {
    expect(SECTION_HOME_PAGES['ai-collect']).toBe('ai-collect')
    expect(SECTION_HOME_PAGES['ai-hub-warehouse']).toBe('ai-hub-warehouse')
    expect(SECTION_HOME_PAGES['ai-hub-my-pallet']).toBe('ai-hub-my-pallet')
    expect(SECTION_HOME_PAGES['ai-advisor']).toBe('online-advisor')
  })
})

describe('栏目界面记忆', () => {
  it('各栏目各记各的上次所在页，互不串台', () => {
    const memory = createSectionPageMemory()
    memory.record('ozon')
    memory.record('ai-hub-warehouse')
    expect(memory.lastPageOf('ai-collect')).toBe('ozon')
    expect(memory.lastPageOf('ai-hub-warehouse')).toBe('ai-hub-warehouse')
    expect(memory.lastPageOf('ai-hq')).toBeUndefined()
  })
  it('回到栏目时用上次所在页，越权时退回栏目首页', () => {
    const memory = createSectionPageMemory()
    memory.record('ozon')
    expect(resolveSectionTarget('ai-collect', memory)).toBe('ozon')
    expect(resolveSectionTarget('ai-collect', memory, page => page !== 'ozon')).toBe('ai-collect')
    expect(resolveSectionTarget('ai-hq', memory)).toBe('ai-hq')
  })
})

describe('App 接线', () => {
  it('侧边栏点栏目时恢复上次界面，不再一律回栏目首页', () => {
    const app = read('src/renderer/App.tsx')
    expect(app).toContain("import { createSectionPageMemory, resolveSectionTarget, sectionOfPage } from './sectionMemory'")
    expect(app).toContain('const sectionMemoryRef = useRef(createSectionPageMemory())')
    expect(app).toContain('sectionMemoryRef.current.record(page)')
    expect(app).toContain('resolveSectionTarget(')
    expect(app).not.toContain("setPage(item.page==='ai-advisor'?'online-advisor':item.page)")
  })
  it('侧边栏高亮按栏目归属，子页面也点亮所属栏目', () => {
    const app = read('src/renderer/App.tsx')
    expect(app).toContain('active={sectionOfPage(page)===item.page}')
  })
  it('选品流程页签行最左有「栏目首页」入口', () => {
    const app = read('src/renderer/App.tsx')
    expect(app).toContain('栏目首页')
    expect(app).toContain('className="section-home-entry"')
    expect(app).toContain('aria-label="回到货盘采集栏目首页"')
    expect(app).toContain("onClick={()=>setPage('ai-collect')}")
  })
})

describe('货盘仓库页签行「栏目首页」', () => {
  it('回到本栏目首个页签（入库处理 / 全部产品）', () => {
    const page = read('src/renderer/erp/PalletWarehousePage.tsx')
    expect(page).toContain('栏目首页')
    expect(page).toContain('className="section-home-entry"')
    expect(page).toContain('hubTabsForScope(scope)[0]')
  })
})

describe('「栏目首页」按钮样式', () => {
  it('走既有品牌变量，不硬编码颜色，随主题走', () => {
    const css = read('src/renderer/section-nav.css')
    expect(css).toContain('.section-home-entry')
    expect(css).toContain('var(--yd-content-brand-wash)')
    expect(css).toContain('var(--yd-content-brand-ink)')
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,6}\b(?!;)/)
  })
  it('贴页签行左缘放置，不挤动居中的页签组', () => {
    const css = read('src/renderer/section-nav.css')
    expect(css).toMatch(/\.selection-module-nav button\.section-home-entry\s*\{[^}]*position:\s*absolute/)
    expect(css).toMatch(/\.selection-module-nav button\.section-home-entry\s*\{[^}]*left:\s*20px/)
    expect(css).toMatch(/\.selection-module-nav button\.section-home-entry\s*\{[^}]*min-height:\s*34px/)
  })
  it('样式文件已被渲染层加载', () => {
    expect(read('src/renderer/main.tsx')).toContain("import './section-nav.css'")
  })
})
