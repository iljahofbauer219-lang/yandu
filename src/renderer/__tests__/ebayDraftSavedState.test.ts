import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 草稿完成态（2026-11-16）：保存成功后持久化 draftSavedAt（重启不丢）；仅当 eBay 侧草稿被删除（refDeleted）才清位。
 * 2026-12-03 起「草稿发布/草稿查看」两按钮下线，改为「手动发布」按草稿引用分流：有引用→开既有草稿续作页，无引用→建草稿。
 */
const contracts = readFileSync(path.resolve(process.cwd(), 'src/shared/contracts.ts'), 'utf8')
const db = readFileSync(path.resolve(process.cwd(), 'src/main/database/AppDatabase.ts'), 'utf8')
const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
const preload = readFileSync(path.resolve(process.cwd(), 'src/preload/preload.ts'), 'utf8')
const globalDts = readFileSync(path.resolve(process.cwd(), 'src/renderer/global.d.ts'), 'utf8')
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const css = readFileSync(path.resolve(process.cwd(), 'src/renderer/styles.css'), 'utf8')

describe('草稿发布完成态 · 持久化契约与库', () => {
  it('EbayLocalProduct 增 draftSavedAt；DB 建列/映射/ setter 齐备', () => {
    expect(contracts).toContain('draftSavedAt?:string|null')
    expect(db).toContain("ensureColumn('ebay_local_products', 'draft_saved_at'")
    expect(db).toContain('draftSavedAt:String(row.draft_saved_at||\'\')||null')
    expect(db).toContain('setEbayLocalProductDraftSaved(localProductId:string, at:string|null)')
  })
  it('save-current-draft 成功置位；prepare 判 eBay 草稿已删（refDeleted）清位', () => {
    expect(main).toContain("ipcMain.handle('ebay:save-current-draft', async (_event, localProductId?:string)")
    expect(main).toContain("if(result.status==='SAVED'&&localProductId)database.setEbayLocalProductDraftSaved(localProductId,new Date().toISOString())")
    const refSeg = main.split('if(result.refDeleted){')[1]?.split('if(result.publishRef)')[0] ?? ''
    expect(refSeg).toContain('database.setEbayLocalProductDraftSaved(product.id,null)')
  })
  it('preload/global.d.ts 的 saveCurrentDraft 接受 localProductId', () => {
    expect(preload).toContain('saveCurrentDraft: (localProductId?:string)')
    expect(globalDts).toContain('saveCurrentDraft(localProductId?:string)')
  })
})

describe('草稿完成态 · 手动发布按草稿引用分流', () => {
  it('草稿发布/草稿查看按钮已删，异色类随之移除', () => {
    expect(app).not.toContain('>草稿发布</button>')
    expect(app).not.toContain('>草稿查看</button>')
    expect(app).not.toContain("className={product.draftSavedAt?'draft-saved':''}")
    expect(css).not.toContain('.ebay-scheduled-row button.draft-saved{')
  })
  it('保存草稿成功后回拉本地产品使按钮立即进入完成态', () => {
    const seg = app.split('const manualPublishLocal=')[1]?.split('const sendBackToPremium=')[0] ?? ''
    expect(seg).toContain('window.desktop.ebay.saveCurrentDraft(product.id)')
    expect(seg).toContain('setLocalProducts(await window.desktop.ebay.localProducts(product.storeId))')
  })
  it('已有草稿引用时手动发布仅打开既有草稿（viewPublishDraft），无草稿引用保持原串联', () => {
    expect(app).toContain("product.publishRef?.kind==='draft'?void viewPublishDraft(product):void manualPublishLocal(product)")
  })
  it('viewPublishDraft 只打开不填写不保存（无 fillCurrentTab/saveCurrentDraft）', () => {
    const seg = app.split('const viewPublishDraft=')[1]?.split('\n')[0] ?? ''
    expect(seg).toContain('window.desktop.browser.navigate')
    expect(seg).not.toContain('fillCurrentTab')
    expect(seg).not.toContain('saveCurrentDraft')
  })
  it('未置位串联含自动填写→固定填写且顺序正确（manualPublishLocal）', () => {
    const seg = app.split('const manualPublishLocal=')[1]?.split('const sendBackToPremium=')[0] ?? ''
    expect(seg.indexOf("runCurrentTabFill('auto',product.id)")).toBeLessThan(seg.indexOf("runCurrentTabFill('fixed',product.id)"))
  })
})