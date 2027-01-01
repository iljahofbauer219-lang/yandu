import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')
const mod = readFileSync('src/renderer/pageRefresh.ts', 'utf8')

describe('顶栏刷新只重拉本页数据', () => {
  it('派发模块用自定义事件且订阅以可见性门禁', () => {
    expect(mod).toContain("export const PAGE_REFRESH_EVENT = 'yd:page-refresh'")
    expect(mod).toContain('window.dispatchEvent(new Event(PAGE_REFRESH_EVENT))')
    expect(mod).toContain('useContext(PageVisibilityContext)')
    expect(mod).toContain('if (!pageVisible) return')
    expect(mod).toContain('window.addEventListener(PAGE_REFRESH_EVENT, run)')
  })

  it('顶栏刷新不再整窗 reload，改为原地派发刷新事件', () => {
    const fn = app.slice(app.indexOf('const runTitlebarRefresh = useCallback'), app.indexOf('// AI员工独立工作台'))
    expect(fn).toContain('dispatchPageRefresh()')
    expect(fn).not.toContain('location.reload')
    expect(app).toContain("import { dispatchPageRefresh, PAGE_REFRESH_EVENT, usePageRefresh } from './pageRefresh'")
    expect(app).toContain('window.addEventListener(PAGE_REFRESH_EVENT, run)')
  })

  it('App 持有数据的页面按当前页重拉服务端真源', () => {
    expect(app).toContain('const refreshAppOwnedData = () => {')
    const body = app.slice(app.indexOf('const refreshAppOwnedData = () => {'), app.indexOf('// AI员工独立工作台'))
    for (const marker of ['readSharedCandidates()', 'loadSharedSelections()', 'loadSharedWarehouse()', 'loadSharedInboundQueue()']) expect(body).toContain(marker)
  })

  it('App 内联自取数组件逐一接入原地刷新（8 处）', () => {
    for (const marker of [
      'usePageRefresh(refresh)',
      'usePageRefresh(() => { void refreshPageData() })',
      'void reloadPublishData(platform)})',
      'usePageRefresh(()=>{try{const raw=localStorage.getItem(catalogDefinitionKey)',
      'usePageRefresh(()=>{refreshImageModels();',
      'usePageRefresh(()=>{void window.desktop.ebay.status()',
      'usePageRefresh(load)',
      'usePageRefresh(refreshAmazonSettings)',
    ]) expect(app).toContain(marker)
    expect(app.split('usePageRefresh(').length - 1).toBe(8)
  })

  it('独立自取数页逐文件接入 usePageRefresh（隐藏保活实例不订阅由模块门禁保证）', () => {
    const wired: [string, number][] = [
      ['src/renderer/LlmApiKeysPage.tsx', 1],
      ['src/renderer/LinduoModelMallPage.tsx', 1],
      ['src/renderer/BailianModelMallPage.tsx', 1],
      ['src/renderer/erp/CollectWorkbench.tsx', 1],
      ['src/renderer/OnlineAdvisorExperience.tsx', 1],
      ['src/renderer/EbayVideoStudio.tsx', 1],
      ['src/renderer/EbayResearchPanels.tsx', 2],
      ['src/renderer/IEBrowserPanel.tsx', 1],
      ['src/renderer/KnowledgeHub.tsx', 1],
      ['src/renderer/SampleLibrary.tsx', 1],
      ['src/renderer/SystemAdmin.tsx', 1],
      ['src/renderer/ArticleCrawlerPanel.tsx', 1],
      ['src/renderer/AIEmployee.tsx', 1],
      ['src/renderer/ListingWorkbench.tsx', 1],
      ['src/renderer/Dashboard.tsx', 1],
      ['src/renderer/ProductLibrary.tsx', 1],
      ['src/renderer/EliminatedProductsPage.tsx', 1],
      ['src/renderer/erp/PalletWarehousePage.tsx', 1],
    ]
    for (const [file, min] of wired) {
      const src = readFileSync(file, 'utf8')
      expect(src, file).toMatch(/import\s*\{[^}]*usePageRefresh[^}]*\}\s*from\s*['"]\.\.?\/pageRefresh['"]/)
      expect(src.split('usePageRefresh(').length - 1, file).toBeGreaterThanOrEqual(min)
    }
  })
})