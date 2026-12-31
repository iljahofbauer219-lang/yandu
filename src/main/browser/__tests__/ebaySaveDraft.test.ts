import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 保存草稿须区别于最终提交（2026-11-16）：串联 预填→自动填写→固定填写 完成后，
 * 自动点 eBay「保存草稿稍后再完成」把产品存入 eBay 草稿栏；由「手动发布」在无草稿时触发。
 * 绝不点最终「刊登」提交。主进程按文案匹配点击（避开刊登/预览）。
 */
const ws = readFileSync(path.resolve(process.cwd(), 'src/main/browser/BrowserWorkspace.ts'), 'utf8')
const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
const preload = readFileSync(path.resolve(process.cwd(), 'src/preload/preload.ts'), 'utf8')
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')

describe('eBay 保存草稿 · 主进程点击通道', () => {
  it('发布成功后写回 listing 态并迁移：定时列表/全选/到点调度排除已上架，自动同步目录与产品', () => {
    const pub = ws.split('async publishEbayCurrentListing(')[1]?.split('async saveEbayCurrentDraft(')[0] ?? ''
    expect(pub, '刊登成功要回传 itemId 供写回 listing 态').toContain('itemId')
    expect(main, 'publish IPC 接受本地产品 id').toContain("ipcMain.handle('ebay:publish-current-listing', async (_event, localProductId?:string)")
    expect(main, 'PUBLISHED 写回 listing 态').toContain("kind:'listing'")
    expect(preload, 'preload 透传 id').toContain('publishCurrentListing: (localProductId?:string)')
    expect(app, '定时候选须远端核实成功，排除已上架且有未打回同源草稿').toContain("return verified&&product.publishRef?.kind!=='listing'&&optimizationDrafts.some(draft=>!draft.returnedAt&&draft.listing.listingId===product.listingId)?[{...product,publishRef:verified.ref}]:[]")
    expect(app).toContain('const scheduledCandidates=publishDraftsReady?localProducts.flatMap(product=>{')
    expect(app).toContain('const verified=publishDraftVerification.rows.find(row=>row.localProductId===product.id)')
    expect(app, '列表渲染用候选集分页切片').toContain('scheduledCandidates.length?pagedScheduledCandidates.map(product=>{')
    expect(main, '到点调度跳过已上架（主进程）').toContain("if(product.publishRef?.kind==='listing')continue")
    expect(main, '自动发布传产品 id（主进程内部函数）').toContain('publishCurrentListingInternal(id,runTabId||undefined)')
    expect(app, '成功后同步目录与产品').toContain('void syncStoreCategories(activeStore,true)')
  })
  it('数量等 text-name 写入须 focus→写→input/change/focusout→blur，回读不一致重试一次', () => {
    const block = ws.split("if(t.control==='text-name'){")[1]?.split("if(t.control==='volume-pricing'){")[0] ?? ''
    expect(block, '写入前聚焦').toContain('el.focus()')
    expect(block, '写入后失焦同步 eBay 自定义 textbox 模型').toContain('el.blur()')
    expect(block, '补 focusout 事件').toContain("new Event('focusout',{bubbles:true})")
    expect(block, '回读不一致重试一次').toContain('if(clean(el.value)!==want){write();await wait(300)}')
    expect(block, '重试后仍不一致才记跳过').toContain('（写入后回读不一致）')
  })
  it('保存草稿锁定填写所用页签，不再回落任意 lstng 页签存错页', () => {
    expect(ws, '填写时记录页签').toContain('this.lastFillTabId=tab.id')
    expect(ws, '字段声明').toContain('private lastFillTabId:string|null=null')
    const save = ws.split('async saveEbayCurrentDraft(')[1]?.split('async fillCurrentEbayTab(')[0] ?? ''
    expect(save, '保存优先用填写页签').toContain('this.lastFillTabId?this.detailTabs.get(this.lastFillTabId):undefined')
  })
  it('BrowserWorkspace 有 saveEbayCurrentDraft，按「保存草稿稍后再完成/Save draft」文案匹配', () => {
    expect(ws).toContain('async saveEbayCurrentDraft(')
    expect(ws).toContain('保存草稿稍后再完成')
    expect(ws).toContain('Save draft')
  })
  it('点击匹配排除最终刊登与预览，绝不提交', () => {
    expect(ws).toContain('刊登')
    expect(ws).toContain('预览')
    expect(ws).toMatch(/!\/[^/]*刊登[^/]*\/[a-z]*\.test/)
  })
  it('main 注册 ebay:save-current-draft，preload 暴露 saveCurrentDraft', () => {
    expect(main).toContain("ipcMain.handle('ebay:save-current-draft'")
    expect(preload).toContain('saveCurrentDraft')
    expect(preload).toContain('ebay:save-current-draft')
  })
})

describe('eBay 保存草稿 · 渲染器手动发布触发', () => {
  it('手动发布串联后保存草稿（无草稿时建草稿并回写真实草稿号）', () => {
    expect(app).toContain('const manualPublishLocal=async(product:EbayLocalProduct)=>{')
    const seg = app.split('const manualPublishLocal=')[1]?.split('const sendBackToPremium=')[0] ?? ''
    expect(seg).toContain('window.desktop.ebay.saveCurrentDraft(product.id)')
  })
  it('已有草稿引用时手动发布只开续作页，不重复保存草稿', () => {
    expect(app).toContain("product.publishRef?.kind==='draft'?void viewPublishDraft(product):void manualPublishLocal(product)")
  })
})