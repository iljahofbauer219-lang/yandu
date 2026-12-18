import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 已上架转出：主进程回收入口（写 listing ref＋移除本地行，与自动链同口径、幂等）＋
 * 对账兜底（仅 draft ref 行；对账与读回全部走后台视图，不导航用户开着的页签）＋
 * 自动链改共用 shared 正向证据函数。
 */
const read = (...parts: string[]) => readFileSync(path.join(__dirname, '..', '..', '..', ...parts), 'utf8')
const main = read('main', 'main.ts')
const ws = read('main', 'browser', 'BrowserWorkspace.ts')
const preload = read('preload', 'preload.ts')

describe('migrate-published · 回收入口', () => {
  const start = main.indexOf("ipcMain.handle('ebay:local-products:migrate-published'")
  const body = main.slice(start, start + 1200)
  it('编号门禁＋写 listing ref＋移除本地行＋行缺失幂等 no-op', () => {
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain("if(!/^\\d{6,}$/.test(itemId))throw new Error('上架编号不合格，未执行转出')")
    expect(body).toContain("database.setEbayLocalProductPublishRef(localProductId,{kind:'listing',id:itemId,at:new Date().toISOString()})")
    expect(body).toContain('removeEbayLocalProduct(localProductId)')
    expect(body).toContain('if(!product)return {migrated:false')
  })
})

describe('reconcile-published · 对账兜底', () => {
  const start = main.indexOf("ipcMain.handle('ebay:local-products:reconcile-published'")
  const body = main.slice(start, start + 2600)
  it('仅 draft/listing ref 行参与；listing ref 直接落位清理；draft 命中后写 ref＋移除；逐行回收', () => {
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain("item.publishRef?.kind==='draft'||item.publishRef?.kind==='listing'")
    expect(body).toContain("for(const row of rows.filter(item=>item.publishRef?.kind==='listing'))")
    expect(body).toContain('await landEbayPublishedListing(storeId,itemId,ebayLocalProductLandHints(row))\n    removeEbayLocalProduct(row.id)')
    expect(body).toContain('workspace.reconcileEbayPublishedDrafts(`ebay:${storeId}`')
    expect(body).toContain("database.setEbayLocalProductPublishRef(row.id,{kind:'listing',id:hit.itemId,at:new Date().toISOString()})")
    expect(body).toContain('removeEbayLocalProduct(row.id)\n    await landEbayPublishedListing(storeId,hit.itemId,ebayLocalProductLandHints(row))')
  })
})

describe('reconcileEbayPublishedDrafts · 对账全走后台视图，不拉走用户开着的页', () => {
  const start = ws.indexOf('async reconcileEbayPublishedDrafts(')
  const body = ws.slice(start, ws.indexOf('async readEbayActiveListingRow(', start))
  it('整批标题一次刮在售栏；用户页签零导航零还原', () => {
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain('this.findEbayListingIdsByTitles(rows.map(row=>row.title),accountId,{withDrafts:false})')
    expect(body).not.toContain('loadURL(before)')
    expect(body).not.toContain('tab.view.webContents')
  })
})

describe('自动发布链共用正向证据单一真值', () => {
  it('publishEbayCurrentListing 改调 shared 函数，旧内联判定删除', () => {
    expect(ws).toContain("import { buildEbayDraftContinueUrl, readEbayPublishedLanding } from '../../shared/ebayListingTarget'")
    expect(ws).toContain('const {published,itemId}=readEbayPublishedLanding(url,body)')
    expect(ws).not.toContain('const published=/')
  })
  it('点完「刊登」地址不变时读正文取证：轮询里读正文，已是确认面板则幂等不再提交', () => {
    const start = ws.indexOf('async publishEbayCurrentListing(')
    const body = ws.slice(start, ws.indexOf('async saveEbayCurrentDraft(', start))
    expect(body).toContain('body=await this.readEbayPublishBody(tab)')
    expect(body).toContain('if(readEbayPublishedLanding(url,body).published)break')
    expect(body).toContain('该 eBay 刊登页已是上架成功页（未重复提交）')
    expect(body).toContain('物品刊登已上线')
  })
  it('调度开的草稿页贯穿标题门→刊登：页签 id 透传，不落到别的刊登页', () => {
    expect(ws).toContain('private resolveEbayListingTab(tabId?:string)')
    expect(ws).toContain('async readEbayCurrentTitle(tabId?:string)')
    expect(ws).toContain('async publishEbayCurrentListing(tabId?:string)')
    expect(ws).toContain('const ready=await this.readEbayCurrentTitle(tab.id)')
    expect(ws).toContain('return tab.id')
  })
})

describe('preload 登记两个新 IPC', () => {
  it('migratePublished/reconcilePublished 签名与通道名', () => {
    expect(preload).toContain("migratePublished: (storeId:string, localProductId:string, itemId:string):Promise<{migrated:boolean;title:string;itemId:string}> => ipcRenderer.invoke('ebay:local-products:migrate-published',storeId,localProductId,itemId)")
    expect(preload).toContain("reconcilePublished: (storeId:string,excludeIds?:string[]):Promise<Array<{localProductId:string;title:string;itemId:string}>> => ipcRenderer.invoke('ebay:local-products:reconcile-published',storeId,excludeIds)")
    expect(read('renderer', 'global.d.ts')).toContain('reconcilePublished(storeId:string,excludeIds?:string[]):Promise<Array<{localProductId:string;title:string;itemId:string}>>')
  })
})

describe('转出落位 · 会话店铺无 OAuth 也能进线上产品与目录', () => {
  it('landEbayPublishedListing：刮在售行→upsert→既有分类器归类', () => {
    const start = main.indexOf('async function landEbayPublishedListing(')
    const body = main.slice(start, start + 1800)
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain('workspace.readEbayActiveListingRow(`ebay:${storeId}`,itemId,hints)')
    expect(body).toContain('database.upsertEbayListing(storeId,listing)')
    expect(body).toContain('classifyAgainstStoreTree({title:row.title,sourceCategory:\'\',description:\'\',tree})')
    expect(body).toContain('database.updateEbayListingCategory(storeId,itemId,result.categoryId)')
  })
  it('两 handler 回收后都 await 落位', () => {
    expect(main).toContain('removeEbayLocalProduct(localProductId)\n  await landEbayPublishedListing(storeId,itemId,ebayLocalProductLandHints(product))')
    expect(main).toContain('removeEbayLocalProduct(row.id)\n    await landEbayPublishedListing(storeId,hit.itemId,ebayLocalProductLandHints(row))')
  })
  it('readEbayActiveListingRow：走后台视图＋按 itm 链接定位行', () => {
    const start = ws.indexOf('async readEbayActiveListingRow(')
    const body = ws.slice(start, ws.indexOf('ensureEbayScopeViewBounds(', start))
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain('this.runEbayBackgroundScrape(accountId,')
    expect(body).toContain('this.ensureEbayBackgroundView(accountId).webContents')
    expect(body).toContain("a[href*=\"/itm/\"]")
    expect(body).not.toContain('loadURL(before)')
    expect(body).not.toContain('tab.view.webContents')
  })
  it('在售栏首页没命中（新刊登/长期在线物品排末页）→ 回落物品页直读标题价格图，库存按本地行回填', () => {
    const start = ws.indexOf('async readEbayActiveListingRow(')
    const body = ws.slice(start, ws.indexOf('ensureEbayScopeViewBounds(', start))
    expect(body).toContain('await contents.loadURL(`https://www.ebay.com/itm/${itemId}`)')
    expect(body, '物品页标题取原文浮层与页面标题（JSON-LD 与 DOM 文本只作回落，实体解码在共享纯函数）').toContain("const originalOverlayText=clean((document.querySelector('.x-item-title__infoOverlay_content')||{}).textContent||'');")
    expect(body, '物品页价格优先取美元展示价').toContain('US\\\\s*\\\\$\\\\s*([0-9][0-9,.]*)')
    expect(body, '物品页图片取结构化数据/og:image').toContain('og:image')
    expect(body, '库存与刊登价按本地行回填').toContain('if(!(row.quantity>0)&&hints?.quantity)row.quantity=hints.quantity')
    expect(body, '落位仍走后台视图，不动用户页签').not.toContain('.view.webContents.loadURL')
    expect(main, '本地行发布用值做兜底来源').toContain('function ebayLocalProductLandHints(product:EbayLocalProduct|undefined)')
    expect(main, '币种与店铺不一致时改用本地行发布价').toContain('const mismatch=rowCurrency!==expectedCurrency')
  })
  it('空 ref 行按 listings 在架对账清理（下载到本地重建的已上架行不再滞留），排除在优化行', () => {
    const start = main.indexOf("ipcMain.handle('ebay:local-products:reconcile-published'")
    const body = main.slice(start, start + 4200)
    expect(body).toContain("const activeIds=new Set(database.getEbayListings(storeId).filter(item=>item.status==='ACTIVE').map(item=>item.listingId))")
    expect(body).toContain('const bareRows=database.getEbayLocalProducts().filter(item=>item.storeId===storeId&&!item.publishRef&&activeIds.has(item.listingId)&&!(excludeIds||[]).includes(item.id))')
    expect(body).toContain("database.setEbayLocalProductPublishRef(row.id,{kind:'listing',id:row.listingId,at:new Date().toISOString()})")
    expect(body).toContain('ipcMain.handle(\'ebay:local-products:reconcile-published\', async (_event, storeId:string, excludeIds?:string[])')
  })
})