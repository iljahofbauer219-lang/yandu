import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 2026-12-16 口径：红框两处（顶部 4 块统计卡与「导入Listings报表」按钮）删除不复活。
 * 2026-12-30 最新口径（覆盖 2026-12-16「在线商品下拉保留」）：删除固定「在线商品」下拉，
 * 保留「API同步」「同步目录」「同步产品」；新增「线上全部产品 / 本地上传产品 / 平台下载产品」
 * 三来源分类键（带数量、互斥切换、默认全部），分类键与对应来源商品卡片外框按蓝/橙分色。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const css = readFileSync(path.resolve(process.cwd(), 'src/renderer/image-studio.css'), 'utf8')

describe('线上产品工具条 · 删红框与来源三分类筛选', () => {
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

  it('在线商品固定下拉删除，API同步与目录同步/产品同步全部保留', () => {
    expect(app).toContain('placeholder="搜索标题、SKU、Item ID"')
    expect(app).not.toContain('<option>在线商品</option>')
    expect(app).toContain("'API同步'")
    expect(app).toContain('ebay-library-sync')
    expect(app).toContain("'同步目录'")
    expect(app).toContain('同步产品')
  })

  it('三来源分类键带数量互斥切换，复用上架台账精确认定纯函数', () => {
    expect(app).toContain('线上全部产品 <em>{listings.length}</em>')
    expect(app).toContain('本地上传产品 <em>{appUploadListingCount}</em>')
    expect(app).toContain('平台下载产品 <em>{platformDownloadListingCount}</em>')
    expect(app).toContain("useState<EbayLibrarySourceFilter>('ALL')")
    expect(app).toContain('window.desktop.ebay.uploadLedger(storeScope)')
    expect(app).toContain('isEbayListingInAppScope(item,libraryAppScope)')
    expect(app).toContain('categoryMatches(item)&&librarySourceMatches(item)')
    expect(app).toContain("title={librarySourceFilter!=='ALL'&&listings.length>0?'当前来源分类暂无商品'")
  })

  it('商品卡片带来源类名，分类键与卡片外框同色系分色', () => {
    expect(app).toContain("isLibraryAppUpload(item)?'is-app-upload':'is-platform-download'")
    expect(css).toContain('--yd-ebay-source-app:#2f6fed; --yd-ebay-source-platform:#d9822b;')
    expect(css).toContain('.ebay-listing-grid .ebay-online-product-card.is-app-upload { border-width:1.5px; border-color:var(--yd-ebay-source-app); }')
    expect(css).toContain('.ebay-listing-grid .ebay-online-product-card.is-platform-download { border-width:1.5px; border-color:var(--yd-ebay-source-platform); }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report .ebay-library-source-tabs .ebay-library-source-app { border-color:var(--yd-ebay-source-app); }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report .ebay-library-source-tabs .ebay-library-source-platform { border-color:var(--yd-ebay-source-platform); }')
  })

  it('统计卡死 CSS 一并清掉', () => {
    expect(css).not.toContain('ebay-inline-check-summary')
  })

  it('搜索框弹性收窄，来源键与 API同步依次排列，目录同步组保持贴右且不收缩', () => {
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report { grid-template-columns:minmax(150px,220px) auto auto minmax(0,1fr); align-items:center; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report>.ebay-library-sync { margin:0; min-width:max-content; justify-content:flex-end; }')
    expect(css).not.toContain('grid-template-columns:minmax(190px,1fr) 150px auto auto')
  })

  it('目录状态改单行胶囊：三条信息同行不折行、圆点分隔、与右侧按钮同高', () => {
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report .ebay-library-sync-status { display:flex; align-items:center; flex-shrink:0; gap:8px; min-width:0; height:40px; padding:0 12px; border:0; border-radius:10px; background:#f5f9f9; text-align:left; white-space:nowrap; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report .ebay-library-sync-status b { font-size:11px; line-height:14px; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report .ebay-library-sync-status small { margin:0; font-size:8px; line-height:12px; }')
    expect(css).toContain(".ebay-toolbar.ebay-toolbar-report .ebay-library-sync-status small::before { content:'·'; margin-right:8px; color:#c3cccd; }")
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report .ebay-library-sync-status em { margin:0; padding:2px 6px; font-size:8px; line-height:12px; border-radius:6px; }')
  })

  it('窄窗口折行时目录同步组整行铺开，来源键与 API同步按钮不被挤成孤行', () => {
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report { grid-template-columns:minmax(160px,320px) auto auto; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report>button { grid-column:auto; justify-self:start; }')
    expect(css).toContain('.ebay-toolbar.ebay-toolbar-report>.ebay-library-sync { grid-column:1/-1; }')
  })

  it('列表底部 1688 风格分页：默认 100、档位+自定义条数、localStorage 记忆与过滤条件重置页码', () => {
    expect(app).toContain('paginateEbayListings(visibleListings,libraryPage,libraryPageSize)')
    expect(app).toContain('{pagedLibraryListings.map(item=>{')
    expect(app).not.toContain('{visibleListings.map(item=>{')
    expect(app).toContain('useEffect(()=>{setLibraryPage(1)},[storeScope,activeTab,selectedCategoryId,librarySourceFilter,search,libraryPageSize])')
    expect(app).toContain('readStoredEbayLibraryPageSize(window.localStorage.getItem(EBAY_LIBRARY_PAGE_SIZE_STORAGE_KEY))')
    expect(app).toContain('window.localStorage.setItem(EBAY_LIBRARY_PAGE_SIZE_STORAGE_KEY,String(next))')
    expect(app).toContain('<section ref={librarySectionRef}>')
    expect(app).toContain('{libraryPaginationBar}</>:<EbayEmpty')
    expect(app).toContain('aria-label="线上产品分页"')
    expect(app).toContain('共 {libraryPageSlice.total} 条 / 共 {libraryPageSlice.totalPages} 页')
    expect(app).toContain('buildEbayLibraryPageNumbers(libraryPageSlice.page,libraryPageSlice.totalPages)')
    expect(app).toContain('EBAY_LIBRARY_PAGE_SIZE_OPTIONS.map')
    expect(app).toContain('>设置</button>')
    expect(app).toContain('>知道了</button>')
    expect(css).toContain('.ebay-library-pagination { display:flex; flex-direction:row; flex-wrap:wrap; overflow-y:visible;')
    expect(css).toContain('.ebay-library-layout .ebay-library-pagination .ebay-library-page-number.active { border-color:var(--tiffany); background:var(--tiffany); color:#fff; font-weight:700; }')
  })
})
