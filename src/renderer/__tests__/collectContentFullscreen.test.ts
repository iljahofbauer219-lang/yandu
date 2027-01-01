import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { COLLECT_CONTENT_FULLSCREEN_PAGES, isCollectContentFullscreenPage } from '../collectContentFullscreen'

const root = join(__dirname, '..')
const app = readFileSync(join(root, 'App.tsx'), 'utf8')
const panelCss = readFileSync(join(root, 'panel-collapse.css'), 'utf8')
const toggleTsx = readFileSync(join(root, 'BrowserFullscreen.tsx'), 'utf8')

describe('采集三页内容区全屏', () => {
  it('仅作用于采集候选/优选产品/正式入库，不含 AI采集、AI比价与淘汰产品', () => {
    expect([...COLLECT_CONTENT_FULLSCREEN_PAGES]).toEqual(['ozon', 'comparison', 'review'])
    for (const page of ['ozon', 'comparison', 'review']) expect(isCollectContentFullscreenPage(page)).toBe(true)
    for (const page of ['tasks', 'sourcing', 'eliminated', 'ebay', 'catalog']) expect(isCollectContentFullscreenPage(page)).toBe(false)
  })

  it('顶栏在「收起」左侧挂载独立全屏开关，不改 browserFullscreen', () => {
    const actionsStart = app.indexOf('<div className="app-titlebar-actions">')
    const actionsEnd = app.indexOf('<WindowTitleControls />', actionsStart)
    const actions = app.slice(actionsStart, actionsEnd)
    expect(actions).toContain('{isCollectContentFullscreenPage(page)&&<BrowserFullscreenToggle fullscreen={collectContentFullscreenActive}')
    expect(actions.indexOf('{isCollectContentFullscreenPage(page)&&<BrowserFullscreenToggle')).toBeLessThan(actions.indexOf('<TitlebarPanelToggle />'))
    expect(app).toContain('const [collectContentFullscreen, setCollectContentFullscreen] = useState(false)')
    expect(app).toContain('useEffect(() => { setCollectContentFullscreen(false) }, [page])')
    expect(app).toContain('collectContentFullscreenActive')
    expect(app).not.toContain('browserFullscreen, setCollectContentFullscreen')
  })

  it('外壳与三页栅格进入全屏时收成单列并隐藏主导航与左目录/展开轨', () => {
    expect(app).toContain('collectContentFullscreenActive?\' collect-content-fullscreen\':\'\'')
    expect(panelCss).toMatch(/\.app-shell\.collect-content-fullscreen\s*\{[^}]*grid-template-columns:minmax\(0,1fr\);[^}]*grid-template-areas:"titlebar" "main";/)
    expect(panelCss).toMatch(/\.app-shell\.collect-content-fullscreen > \.sidebar\s*\{[^}]*display:none;/)
    expect(panelCss).toMatch(/\.app-shell\.collect-content-fullscreen \.candidate-page[^{]*\{[^}]*grid-template-columns:minmax\(0,1fr\);/)
    expect(panelCss).toMatch(/\.app-shell\.collect-content-fullscreen \.selection-workbench[^{]*\{[^}]*grid-template-columns:minmax\(0,1fr\);/)
    expect(panelCss).toMatch(/\.app-shell\.collect-content-fullscreen \.warehouse-catalog-layout[^{]*\{[^}]*grid-template-columns:minmax\(0,1fr\);/)
    expect(panelCss).toContain('.app-shell.collect-content-fullscreen .selection-workbench > .panel-expand-rail')
    expect(panelCss).toContain('.app-shell.collect-content-fullscreen .warehouse-catalog-layout > .catalog-panel')
  })

  it('复用 BrowserFullscreenToggle 并支持非浏览器页自定义提示文案且保留默认提示', () => {
    expect(toggleTsx).toContain("title ?? (fullscreen ? '恢复原来界面' : '浏览器铺满顶栏以下的整个窗口')")
    expect(toggleTsx).toContain("{fullscreen ? '退出全屏' : '全屏'}")
  })
})
