import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 自动发布收尾守卫：刊登成功后自动点掉「物品刊登已上线」面板上的红色「完成」，并关掉自动发布自己开的页签。
 * 三条硬约束钉死：
 *  ① 只点文案精确为「完成」/Done 的按钮，绝不误点标题或链接；点之前必须已取得正向上架证据；
 *  ② 只关自动发布自己开的页签，用户手动打开/正在看的 eBay 页签全程不关不导航；
 *  ③ 关闭前编号/标题/价格/库存必须已落库；证据缺失/验证码时保留页面并给完整中文错误＋动作按钮。
 */
const ws = readFileSync(path.resolve(process.cwd(), 'src/main/browser/BrowserWorkspace.ts'), 'utf8')
const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const run = readFileSync(path.resolve(process.cwd(), 'src/shared/scheduledPublishRun.ts'), 'utf8')

const body = (source: string, marker: string, length = 2400) => {
  const start = source.indexOf(marker)
  expect(start).toBeGreaterThan(-1)
  return source.slice(start, start + length)
}

describe('自动发布专用页签 · 不劫持用户正在看的 eBay 页', () => {
  it('续作草稿改走自己开的专用页签，不再复用用户当前页', () => {
    const fn = body(ws, 'async openEbaySavedDraftForRun(')
    expect(fn).toContain('openEbayRunTab')
    expect(fn).not.toContain('item.view===this.attached')
    expect(fn).not.toContain('tabs.find(')
  })
  it('专用页签与店铺页签同登录分区、不 attach 到窗口、脱离窗口也不降频', () => {
    const fn = body(ws, 'private async openEbayRunTab(')
    expect(fn).toContain('persist:login:${accountId}')
    expect(fn).toContain('backgroundThrottling:false')
    expect(fn).toContain('view.setBounds({x:0,y:0,width:1280,height:900})')
    expect(fn).not.toContain('this.attachView(')
    expect(fn).not.toContain('this.activeTabId=')
  })
  it('只有被标记的页签允许自动关闭，用户手动开的页签永不被自动关', () => {
    const close = body(ws, 'closeEbayRunTab(tabId:string){')
    expect(close).toContain('this.ebayRunTabIds.has(tabId)')
    expect(close).toContain('this.closeTab(tabId)')
    const mark = body(ws, 'markEbayRunTab(tabId:string){')
    expect(mark).toContain('this.ebayRunTabIds.add(tabId)')
  })
  it('调度链指定了页签就只认那张页：读标题与刊登都不退回用户页', () => {
    expect(ws).toContain('private resolveEbayRunTab(tabId:string):DetailTab')
    expect(body(ws, 'async readEbayCurrentTitle(')).toContain('tabId?this.resolveEbayRunTab(tabId):this.resolveEbayListingTab()')
    expect(body(ws, 'async publishEbayCurrentListing(')).toContain('tabId?this.resolveEbayRunTab(tabId):this.resolveEbayListingTab()')
  })
})

describe('自动发布 · 点掉确认面板上的红色「完成」', () => {
  const fn = body(ws, 'async dismissEbayPublishedConfirm(')
  it('点之前必须已有正向上架证据（验证码/错误页一律不点）', () => {
    expect(fn).toContain('readEbayPublishedLanding(url,body).published')
    expect(fn.indexOf('readEbayPublishedLanding(url,body).published')).toBeLessThan(fn.indexOf('hit.click()'))
  })
  it('只认文案精确为「完成」/Done 的按钮，不误点标题或链接', () => {
    expect(fn).toContain("text==='完成'")
    expect(fn).toContain('/^done$/i.test(text)')
    expect(fn).not.toContain('完成物品刊登')
  })
  it('点完核对确认面板是否真的消失，如实回报', () => {
    expect(fn).toContain('panelGone')
    expect(fn).toContain('物品刊登已上线')
  })
})

describe('自动发布收尾 · 先落库再点「完成」再关页签', () => {
  it('落位（编号/标题/价格/库存）必须 await 完成后才允许关页签', () => {
    expect(run).toContain('afterPublished:(itemId?:string)=>void|Promise<void>')
    expect(run).toContain('await deps.afterPublished(pub.itemId)')
    expect(body(main, 'afterPublished:async(publishedItemId?:string)=>')).toContain('await landEbayPublishedListing(')
  })
  it('调度链成功后依次点「完成」并关掉自己开的页签', () => {
    const tail = body(main, '// 收尾（证据成立、编号/标题/价格/库存已落库之后）')
    expect(tail).toContain('dismissEbayPublishedConfirm(runTabId)')
    expect(tail).toContain('closeEbayRunTab(runTabId)')
    expect(tail.indexOf('dismissEbayPublishedConfirm(runTabId)')).toBeLessThan(tail.indexOf('closeEbayRunTab(runTabId)'))
  })
  it('prepare 只打开核实后的真实草稿并登记专用页签，不再无草稿自动新建', () => {
    const scheduler = body(main, 'function startEbayBackgroundScheduler()', 9000)
    expect(scheduler).toContain('const verified=await verifyStorePublishDrafts(cfg.storeId)')
    expect(main).toContain('const verified=await verifyEbayPublishDrafts(products,async()=>read)')
    expect(scheduler).toContain('const ref=verified.find(row=>row.localProductId===id)?.ref')
    expect(scheduler).toContain("if(!ref)throw new Error('eBay 后台没有该商品对应的草稿")
    expect(scheduler.indexOf('if(!ref)throw')).toBeLessThan(scheduler.indexOf('openEbaySavedDraftForRun('))
    expect(scheduler).toContain('runTabId=await workspace!.openEbaySavedDraftForRun(`ebay:${cfg.storeId}`,ref.id,ref.url);workspace!.markEbayRunTab(runTabId)')
    expect(scheduler).not.toContain('prepareLocalProductRevisionInternal(id)')
  })
  it('失败路径保留页面：执行链失败分支不关页签', () => {
    const failIndex = main.indexOf('自动发布执行失败')
    expect(failIndex).toBeGreaterThan(-1)
    const catchBlock = main.slice(failIndex, failIndex + 600)
    expect(catchBlock).toContain('markScheduleFailure')
    expect(catchBlock).not.toContain('closeEbayRunTab')
  })
})

describe('自动发布失败 · 完整中文错误＋动作按钮', () => {
  it('定时发布行把完整失败原因显示出来（不再只藏在 hover 提示里）', () => {
    expect(app).toContain('ebay-scheduled-fail-detail')
    expect(app).toContain("{sch.lastError||'自动发布失败但未取得原因，请到 eBay 页面人工核对'}")
  })
  it('失败行给出动作按钮，把用户带到 eBay 页面人工核对', () => {
    expect(app).toContain('打开 eBay 核对')
    expect(app).toContain('onClick={()=>void viewPublishDraft(product)}')
  })
})
