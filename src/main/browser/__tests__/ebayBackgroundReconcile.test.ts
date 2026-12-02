import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-02 截图红框）：打开 eBay 店铺浏览页时右上「页面加载中」芯片反复闪、
 * 底层 eBay 页面被不断重复打开。
 * 根因：已上架对账链路（reconcile → findEbayActiveListingIdByTitle）直接复用用户当前可见页签
 * 做在售/草稿搜索，每轮十几到几十秒内反复 loadURL，把用户正在看的页面拉走。
 * 修复：对账与在售行读取改走不 attach 的后台视图（同一登录分区），同店铺串行，对账在飞时跳过新轮次；
 * 整批标题一次加载列表页、一次 DOM 扫描全匹配（不得随行数增长重复加载页面）。
 */
const workspaceSource = fs.readFileSync(path.join(__dirname, '../BrowserWorkspace.ts'), 'utf8')
const mainSource = fs.readFileSync(path.join(__dirname, '../../main.ts'), 'utf8')

const sliceMethod = (source: string, start: string, end: string) => {
  const from = source.indexOf(start)
  expect(from).toBeGreaterThan(-1)
  const to = source.indexOf(end, from + start.length)
  expect(to).toBeGreaterThan(from)
  return source.slice(from, to)
}

describe('后台对账不打扰用户可见页签', () => {
  it('后台视图：同登录分区、不 attach、给足尺寸', () => {
    const body = sliceMethod(workspaceSource, 'private ensureEbayBackgroundView', 'private runEbayBackgroundScrape')
    expect(body).toContain('partition:`persist:login:${accountId}`')
    expect(body).toContain('view.setBounds({x:0,y:0,width:1280,height:900})')
    expect(body).not.toContain('attachView')
    expect(body).not.toContain('this.attached')
  })
  it('在售/草稿搜索走后台视图：不再对页签 loadURL', () => {
    const body = sliceMethod(workspaceSource, 'async findEbayListingIdsByTitles', '对账兜底')
    expect(body).toContain('ensureEbayBackgroundView(scopeId).webContents')
    expect(body).not.toContain('.view.webContents.loadURL')
    expect(body).not.toContain('this.attached')
  })
  it('对账与在售行读取均无用户页签导航、无地址还原', () => {
    const reconcile = sliceMethod(workspaceSource, 'async reconcileEbayPublishedDrafts', '刮在售栏指定 itemId')
    expect(reconcile).toContain('findEbayListingIdsByTitles(rows.map(row=>row.title),accountId,{withDrafts:false})')
    expect(reconcile).not.toContain('loadURL')
    expect(reconcile).not.toContain('findEbayActiveListingIdByTitle')
    const readRow = sliceMethod(workspaceSource, 'async readEbayActiveListingRow', '后台调度/读回用视图保尺寸')
    expect(readRow).toContain('ensureEbayBackgroundView(accountId).webContents')
    expect(readRow).not.toContain('.view.webContents.loadURL')
    expect(readRow).not.toContain('this.attached')
  })
  it('批量刮取：列表页只加载一次、一次 DOM 扫描匹配全部标题', () => {
    const batch = sliceMethod(workspaceSource, 'async findEbayListingIdsByTitles', '对账兜底')
    expect(batch).toContain('const wants=')
    expect(batch).toContain('for(const want of wants)')
    // 列表页加载点唯一（在售 + 草稿各一次），不得随标题数增长
    expect((batch.match(/contents\.loadURL\(/g) || []).length).toBe(1)
    expect((batch.match(/await scan\(/g) || []).length).toBe(2)
    expect(batch).toContain("'https://www.ebay.com/sh/lst/active'")
    expect(batch).toContain("'https://www.ebay.com/sh/lst/drafts'")
  })
  it('批量刮取：列表已渲染且连续无命中即早停，不空等满额轮询', () => {
    const batch = sliceMethod(workspaceSource, 'async findEbayListingIdsByTitles', '对账兜底')
    expect(batch).toContain('listed:links.length')
    expect(batch).toContain('miss=added?0:miss+1')
    expect(batch).toContain('if((parsed.listed||0)>0&&miss>=3)break')
    // 轮询上限 7 轮（≤6.3s/页），不得回到 10 轮满额等待
    expect(batch).toContain('attempt<7&&pending.size')
    expect(batch).not.toContain('attempt<10&&pending.size')
  })
  it('单标题入口委托批量入口，标题归一口径统一', () => {
    const single = sliceMethod(workspaceSource, 'async findEbayActiveListingIdByTitle', '对账兜底')
    expect(single).toContain('await this.findEbayListingIdsByTitles([title],accountId)')
    expect(single).toContain('this.ebayTitleKey(title)')
    expect(workspaceSource).toContain('private ebayTitleKey(title:string)')
  })
  it('对账只消费在售 itemId：草稿页扫描可关闭，单标题入口仍保留草稿命中', () => {
    const batch = sliceMethod(workspaceSource, 'async findEbayListingIdsByTitles', '对账兜底')
    expect(batch).toContain('if(options?.withDrafts!==false)')
    const reconcile = sliceMethod(workspaceSource, 'async reconcileEbayPublishedDrafts', '刮在售栏指定 itemId')
    expect(reconcile).toContain('withDrafts:false')
    // 单标题入口走渲染层找回草稿流程（App.tsx 用 found.draftId），必须保留草稿扫描
    const single = sliceMethod(workspaceSource, 'async findEbayActiveListingIdByTitle', '对账兜底')
    expect(single).not.toContain('withDrafts:false')
  })
  it('全文件不再有对店铺页签的在售/草稿 loadURL', () => {
    expect(workspaceSource).not.toContain(".view.webContents.loadURL('https://www.ebay.com/sh/lst/")
    expect(workspaceSource).not.toContain('loadURL(before)')
  })
  it('同店铺后台刮取串行：两路刮取都走队列', () => {
    expect(workspaceSource).toContain('private runEbayBackgroundScrape<T>')
    const queue = sliceMethod(workspaceSource, 'private runEbayBackgroundScrape', '店铺作用域会话 id')
    expect(queue).toContain('ebayBackgroundScrapeChains')
    const batch = sliceMethod(workspaceSource, 'async findEbayListingIdsByTitles', '对账兜底')
    expect(batch).toContain('runEbayBackgroundScrape(scopeId')
    const readRow = sliceMethod(workspaceSource, 'async readEbayActiveListingRow', '后台调度/读回用视图保尺寸')
    expect(readRow).toContain('runEbayBackgroundScrape(accountId')
  })
})

describe('对账节拍不再叠加', () => {
  it('reconcile-published IPC 在飞守卫', () => {
    expect(mainSource).toContain('const reconcileInFlight=new Set<string>()')
    const body = sliceMethod(mainSource, "ipcMain.handle('ebay:local-products:reconcile-published'", "ipcMain.handle('ebay:listings:remove-local'")
    expect(body).toContain('if(reconcileInFlight.has(storeId))return []')
    expect(body).toContain('reconcileInFlight.add(storeId)')
    expect(body).toContain('finally{reconcileInFlight.delete(storeId)}')
  })
  it('后台调度找在架也走后台视图（带店铺作用域）', () => {
    expect(mainSource).toContain('workspace.findEbayActiveListingIdByTitle(product.title,`ebay:${cfg.storeId}`)')
  })
})
