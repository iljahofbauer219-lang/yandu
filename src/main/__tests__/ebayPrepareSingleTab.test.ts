/**
 * 一次「eBay保存发布」只留一个刊登页签（2026-12-12 用户双截图：红框空新草稿页 + 黄框已填页）：
 * ① 续作 URL 一律 lstng?draftId 形态（sl/list?draft_id 会让 eBay 另起新草稿）；
 * ② refDeleted 重建复用第一次页签（同 tabId 导航），不再 newEbayTab 开第二个；
 * ③ 落地异号中止前关闭该页签，不留空页。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const main = readFileSync(path.resolve(__dirname, '../main.ts'), 'utf8')
const ws = readFileSync(path.resolve(__dirname, '../browser/BrowserWorkspace.ts'), 'utf8')
const target = readFileSync(path.resolve(__dirname, '../../shared/ebayListingTarget.ts'), 'utf8')
const dedup = readFileSync(path.resolve(__dirname, '../../shared/ebayDraftDedup.ts'), 'utf8')

describe('续作 URL 归一', () => {
  it('resolver 草稿分支数字号直链继续完成页，不认残留 sl/list url', () => {
    expect(target).toContain("url: /^\\d{6,}$/.test(ref.id) ? buildEbayDraftContinueUrl(ref.id) : ref.url || buildEbayDraftContinueUrl(ref.id),")
  })
  it('withEbayDraftUrl 落库即归一草稿 ref url', () => {
    expect(dedup).toContain("if (next.kind === 'draft' && /^\\d{6,}$/.test(next.id)) return { ...next, url: buildEbayDraftContinueUrl(next.id) }")
  })
  it('main 三处 ref 写入都过归一（草稿栏命中 / 跟踪早退 / 保存草稿回执）', () => {
    expect(main).toContain('ref.url=/^\\d{6,}$/.test(ref.id)?buildEbayDraftContinueUrl(ref.id):choice.url')
    expect(main).toContain('publishRef:withEbayDraftUrl(tracked)')
    expect(main).toContain('database.setEbayLocalProductPublishRef(localProductId,withEbayDraftUrl(ref))')
  })
})

describe('重建复用页签 · 一次操作一个刊登页', () => {
  it('prepare 接受 reuseTabId 且同页签导航而非新开', () => {
    expect(ws).toContain('reuseTabId?:string):Promise<EbayLocalRevisionPreparationResult>')
    expect(ws).toContain('const reuse=reuseTabId?this.detailTabs.get(reuseTabId):undefined')
    expect(ws).toContain('await this.loadEbayWithDirectFallback(reuse.view.webContents,target.toString()')
    expect(ws).toContain('tabId=await this.newEbayTab(accountId,`${product.title.slice(0,42)} · ${routeLabel}`,target.url)')
  })
  it('main 重建把第一次 tabId 传进第二次 prepare', () => {
    expect(main).toContain('retryIdentity.product,section,result.tabId)')
  })
  it('落地异号中止前关闭页签，不留空的新草稿页', () => {
    const seg = ws.slice(ws.indexOf('const landedRef=ebayPublishRefFromUrl(result.url)'), ws.indexOf('const policyPendingWarnings'))
    expect(seg).toContain('this.closeTab(tabId)')
    expect(seg.indexOf('this.closeTab(tabId)')).toBeLessThan(seg.indexOf('throw new Error(`eBay 没有续作既有草稿'))
  })
})
