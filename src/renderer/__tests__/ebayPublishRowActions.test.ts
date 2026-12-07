import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 线上发布行按钮精简（2026-12-03 用户拍板）：删掉「草稿发布」「草稿查看」两个按钮，其余按钮一律保留。
 * 「手动发布」承接两者：已有 eBay 草稿引用→开草稿栏原链接的「继续完成草稿」页（不重填、不重复建草稿）；
 * 没有草稿引用→prepare＋自动填写＋固定填写＋保存草稿（回写真实草稿号，到点自动发布续作这条草稿直接刊登）。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')

const rowActions = app.split('<div className="ebay-scheduled-actions">')[1]?.split('</div>')[0] ?? ''

describe('线上发布行 · 删两按钮、其余保留', () => {
  it('「草稿发布」「草稿查看」按钮已删除', () => {
    expect(rowActions, '行内控件块不得再有草稿发布').not.toContain('草稿发布')
    expect(rowActions, '行内控件块不得再有草稿查看').not.toContain('草稿查看')
    expect(app).not.toContain('>草稿发布</button>')
    expect(app).not.toContain('>草稿查看</button>')
  })
  it('其余按钮保留（打回优品/重新优化/本地版本/手动发布/自动发布）', () => {
    expect(rowActions, '行内控件块要含 打回优品').toContain('打回优品')
    for (const anchor of ['>重新优化</button>', '>本地版本</button>', '>手动发布</button>', "sch.enabled?'自动发布·开':'自动发布'"]) {
      expect(rowActions, '行内控件块要含 ' + anchor).toContain(anchor)
    }
  })
})

describe('手动发布 · 按有无草稿引用分流', () => {
  it('有草稿引用→开既有草稿续作页，不重填不保存', () => {
    expect(rowActions).toContain("product.publishRef?.kind==='draft'?void viewPublishDraft(product):void manualPublishLocal(product)")
    const seg = app.split('const viewPublishDraft=')[1]?.split('\n')[0] ?? ''
    expect(seg).toContain('window.desktop.browser.navigate')
    expect(seg).not.toContain('fillCurrentTab')
    expect(seg).not.toContain('saveCurrentDraft')
    expect(seg).not.toContain('prepareLocalProductRevision')
  })
  it('无草稿引用→prepare＋自动填写→固定填写→保存草稿并回写草稿号', () => {
    const seg = app.split('const manualPublishLocal=')[1]?.split('const sendBackToPremium=')[0] ?? ''
    expect(seg).toContain('window.desktop.ebay.prepareLocalProductRevision(product.id)')
    expect(seg.indexOf("runCurrentTabFill('auto',product.id)")).toBeLessThan(seg.indexOf("runCurrentTabFill('fixed',product.id)"))
    expect(seg.indexOf("runCurrentTabFill('fixed',product.id)")).toBeLessThan(seg.indexOf('window.desktop.ebay.saveCurrentDraft(product.id)'))
    expect(seg).toContain('window.desktop.ebay.saveCurrentDraft(product.id)')
  })
})

describe('自动发布到点 · 有草稿开草稿+刊登，不重填', () => {
  const body = main.slice(main.indexOf('function startEbayBackgroundScheduler()'), main.indexOf('function startEbayBackgroundScheduler()') + 9000)
  it('不再因已在草稿栏而跳过到点发布', () => {
    expect(body, '已草稿跳过分支必须移除').not.toContain("if(product.draftSavedAt&&entry?.mode!=='once')")
    expect(body, '跳过日志口径必须移除').not.toContain('跳过重复自动发布')
  })
  it('有草稿引用走轻量链路：开草稿原链接＋跳过填写＋直接刊登', () => {
    expect(body).toContain('const savedDraft=true')
    expect(body).toContain('const verified=await verifyStorePublishDrafts(cfg.storeId)')
    expect(main).toContain('const verified=await verifyEbayPublishDrafts(products,async()=>read)')
    expect(body).toContain('const ref=verified.find(row=>row.localProductId===id)?.ref')
    expect(body).toContain("if(!ref)throw new Error('eBay 后台没有该商品对应的草稿")
    expect(body.indexOf('if(!ref)throw')).toBeLessThan(body.indexOf('openEbaySavedDraftForRun('))
    expect(body).toContain('openEbaySavedDraftForRun(`ebay:${cfg.storeId}`,ref.id,ref.url)')
    expect(body).not.toContain('prepareLocalProductRevisionInternal(id)')
    expect(body).toContain('skipFill:savedDraft')
    expect(body).toContain('publishCurrentListingInternal(id,runTabId||undefined)')
  })
})
