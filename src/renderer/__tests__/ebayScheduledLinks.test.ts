import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 本地定时发布列表的「优化版本/发布版本」须与优品仓库卡片「重新优化/优化成功/打回本地/进入发布」同链路：
 * 有优品草稿时走草稿链路（openOptimizedVersion / openPublishEditorFromDraft），无草稿回落本地编辑/本地发布种子。
 * 钉住命名函数提取与列表两按钮的草稿优先接线。
 */
const source = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')

describe('本地定时发布列表 · 优化版本/发布版本 与优品卡片同链路', () => {
  it('提取 openOptimizedVersion 命名函数（优品卡片复用）', () => {
    expect(source).toContain('const openOptimizedVersion=(draft:EbayOptimizationDraft)=>{')
    expect(source).toContain("onClick={()=>openOptimizedVersion(draft)}>{fullyReady?'优化成功':'重新优化'}")
  })
  it('列表优化版本：有草稿走 openOptimizedVersion，无草稿回落 openLocalEditor', () => {
    expect(source).toContain('if(draft)openOptimizedVersion(draft);else selectForOptimization(product)')
  })
  it('列表发布版本：有草稿走 openPublishEditorFromDraft，无草稿回落 openPublishVersion', () => {
    expect(source).toContain('onClick={()=>openPublishVersion(product)}>本地版本')
  })
})

describe('AI优化成功 · 落优品仓库而非留线上发布', () => {
  const start = source.indexOf('const saveToPremium=')
  const body = source.slice(start, source.indexOf('const tabs=', start))
  it('保存成功后移除同 listingId 本地行并刷新本地列表（优品互斥过滤放行）', () => {
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain('localProducts.find(')
    expect(body).toContain('removeLocalProduct(')
    expect(body).toContain('window.desktop.ebay.localProducts(')
  })
  it('保存成功导航优品仓库', () => {
    expect(body).toContain("setActiveTab('premium')")
  })
})

describe('本地定时发布 · 已存草稿轻量两步（开草稿+刊登，跳重填）', () => {
  it('到点链改主进程调度：savedDraft 判定＋skipFill＋轻量开页走 workspace 不附着法', () => {
    const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
    expect(main).toContain('const savedDraft=true')
    expect(main).toContain('skipFill:savedDraft')
    expect(main).toContain('prepare:async()=>{runTabId=await workspace!.openEbaySavedDraftForRun(`ebay:${cfg.storeId}`,ref.id,ref.url)')
    expect(main).toContain('startEbayBackgroundScheduler()')
    expect(source).not.toContain('const due=dueScheduledPublish(')
  })
  it('openEbaySavedDraftForRun 与草稿查看同走共享构造器＋loadURL 不附着＋等标题就绪', () => {
    const ws = readFileSync(path.resolve(process.cwd(), 'src/main/browser/BrowserWorkspace.ts'), 'utf8')
    const start = ws.indexOf('async openEbaySavedDraftForRun(')
    expect(start).toBeGreaterThan(-1)
    const body = ws.slice(start, start + 1200)
    expect(body).toContain('buildEbayDraftContinueUrl(draftId)')
    expect(body).toContain('tab.view.webContents.loadURL(')
    expect(body).not.toContain('this.show(')
    expect(body).toContain('readEbayCurrentTitle(tab.id)')
  })
  it('执行链 skipFill 时跳过 fillAuto/fillFixed（模块层守卫）', () => {
    const run = readFileSync(path.resolve(process.cwd(), 'src/shared/scheduledPublishRun.ts'), 'utf8')
    expect(run).toContain('if(!deps.skipFill){await deps.fillAuto();guard();await deps.fillFixed();guard()}')
  })
})

describe('本地定时发布列表 · 打回优品', () => {
  const start = source.indexOf('const sendBackToPremium=')
  const body = source.slice(start, start + 3400)
  it('行内按钮位于重新优化左侧，带打回中禁用态', () => {
    expect(start).toBeGreaterThan(-1)
    expect(source).toContain("?'打回中…':'打回优品'}</button>")
    expect(source.indexOf('打回优品\'}</button>')).toBeLessThan(source.indexOf('>重新优化</button>'))
  })
  it('有草稿保留合规快照作底、无草稿新建：都先落草稿再退出本地定时发布', () => {
    expect(body).toContain('const existing=optimizationDrafts.find(item=>item.listing.listingId===product.listingId)')
    expect(body).toContain('const base=existing?{...existing}:{}')
    expect(body).toContain('await window.desktop.ebay.removeLocalProduct(product.id)')
    expect(body).toContain('setLocalProducts(await window.desktop.ebay.localProducts(product.storeId))')
  })
  it('草稿图用服务器原 URL（本地媒体目录随移除清理，不能引用 localPath），失败中文点名', () => {
    expect(body).toContain("map(item=>item.remoteUrl||'')")
    expect(body).not.toContain('cross-media://local/')
    expect(body).toContain("reportEbayFailure(reason,'打回优品失败')")
  })
  it('落库前先存草稿：存草稿失败时不得移除本地产品行', () => {
    expect(body.indexOf('saveOptimizationDraft(')).toBeLessThan(body.indexOf('removeLocalProduct(product.id)'))
  })
  it('落库后切优品仓库并按 Item ID 定位卡片', () => {
    expect(body).toContain("setActiveTab('premium')")
    expect(body).toContain('scrollIntoView')
    expect(body).toContain('setOptimizationDrafts(await window.desktop.ebay.optimizationDrafts(product.storeId))')
  })
})

describe('优品草稿落库 · 会话令牌与错误面', () => {
  const backPremiumStart = source.indexOf('const sendBackToPremium=')
  const backLocalStart = source.indexOf('const sendPremiumBackToLocal=')
  const backPremium = source.slice(backPremiumStart, backPremiumStart + 3400)
  const backLocal = source.slice(backLocalStart, backLocalStart + 2600)
  it('打回优品/打回本地产品都经 runWithSessionRetry 传会话令牌（缺令牌会报 SERVER_SESSION_EXPIRED）', () => {
    expect(backPremium).toContain('runWithSessionRetry(token=>window.desktop.ebay.saveOptimizationDraft(')
    expect(backLocal).toContain('runWithSessionRetry(token=>window.desktop.ebay.saveOptimizationDraft(')
  })
  it('后台找回在线商品回写 publishRef 也传令牌', () => {
    expect(source).toContain('runWithSessionRetry(token=>window.desktop.ebay.saveOptimizationDraft({...premium,publishRef:')
  })
  it('会话失效错误中文化并带「重新登录」动作按钮，不外露英文技术码', () => {
    expect(source).toContain('应用登录会话已过期，请重新登录砚都跨境后重试')
    expect(source).toContain("label:'重新登录砚都跨境'")
    expect(source).toContain('SESSION_EXPIRED_EVENT')
  })
})

describe('本地产品环节排除已进优品仓库的产品', () => {
  it('派生 localStageProducts：有同 listingId 未打回优品草稿者不列本地环节', () => {
    expect(source).toContain('const localStageProducts=localProducts.filter(product=>!optimizationDrafts.some(draft=>!draft.returnedAt&&draft.listing.listingId===product.listingId))')
  })
  it('本地页签树/计数/卡 grid 全部改走派生列表，不动 localProducts state', () => {
    expect(source).toContain('const localListings=localStageProducts.map(product=>product.snapshot.sourceListing)')
    expect(source).toContain('const visibleLocalProducts=localStageProducts.filter(')
    expect(source).toContain('全部产品 <em>{localStageProducts.length}</em>')
    expect(source).toContain('缺少本地图片 <em>{localStageProducts.filter(')
  })
})

describe('自动发布调度 · 已存 eBay 草稿续作直发（不再跳过）', () => {
  const mainSrc = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
  const line = mainSrc.split('dueScheduledPublish(map,')[1]?.split('},15000)')[0] ?? ''
  it('跳过分支已移除：有草稿到点一律走轻量链路续作原草稿并直接刊登', () => {
    expect(line).not.toContain("if(product.draftSavedAt&&entry?.mode!=='once'){")
    expect(line).not.toContain('已在 eBay 草稿栏，跳过重复自动发布')
    expect(line).toContain('const savedDraft=true')
    expect(line).toContain('skipFill:savedDraft')
    expect(line).toContain('prepare:async()=>{runTabId=await workspace!.openEbaySavedDraftForRun(`ebay:${cfg.storeId}`,ref.id,ref.url)')
    expect(line).toContain('publish:()=>publishCurrentListingInternal(id,runTabId||undefined)')
  })
  it('跳过态行内可见：scheduleStatus=skipped 渲染「已在草稿·跳过」chip（publish 页签无左栏槽位）', () => {
    expect(source).toContain("st==='skipped'?<span className=\"ebay-scheduled-skip\"")
    expect(source).toContain('已在草稿·跳过</span>')
    const css = readFileSync(path.resolve(process.cwd(), 'src/renderer/styles.css'), 'utf8')
    expect(css).toContain('.ebay-scheduled-skip{')
  })
  it('再次执行成功清跳过留痕', () => {
    expect(line).toContain("lastRunAt:new Date().toISOString(),lastSkippedAt:''")
  })
})