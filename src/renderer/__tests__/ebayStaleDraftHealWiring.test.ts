import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../../..')
const mainSource = readFileSync(path.join(ROOT, 'src/main/main.ts'), 'utf8')
const appSource = readFileSync(path.join(ROOT, 'src/renderer/App.tsx'), 'utf8')

describe('eBay 后台草稿删除→回优品＋送eBay 复位 接线守卫', () => {
  it('verify 读取成功回调按 pageOk 触发 heal 规划并 save-then-remove', () => {
    const seg = mainSource.split('async function verifyStorePublishDrafts(storeId:string,allowDisplayCache=false){')[1]?.split('ipcMain.handle(\'ebay:local-products:verify-publish-drafts\'')[0] ?? ''
    expect(seg).toContain('planStaleDraftHeal({')
    expect(seg).toContain('readOk:read.pageOk')
    expect(seg).toContain('saveEbayOptimizationDraft(')
    expect(seg).toContain('publishRef:null')
    expect(seg).toContain('draftSavedAt:null')
    expect(seg).toContain('removeEbayLocalProduct(localId)')
  })
  it('显示缓存只供 renderer 核实使用，自动发布仍新鲜读取，缓存结果禁止 heal', () => {
    expect(mainSource).toContain('async function verifyStorePublishDrafts(storeId:string,allowDisplayCache=false)')
    expect(mainSource).toContain("ipcMain.handle('ebay:local-products:verify-publish-drafts', (_event, storeId:string) => verifyStorePublishDrafts(storeId,true))")
    expect(mainSource).toContain('const verified=await verifyStorePublishDrafts(cfg.storeId)')
    const seg = mainSource.split('async function verifyStorePublishDrafts(storeId:string,allowDisplayCache=false){')[1]?.split('ipcMain.handle(\'ebay:local-products:verify-publish-drafts\'')[0] ?? ''
    expect(seg).toContain('readFresh:fresh')
  })
  it('verify 成功后刷新本地行与优品草稿，heal 结果即时可见', () => {
    const seg = appSource.split("setPublishDraftVerification({storeId,inputKey:publishDraftInputKey,status:'ready',rows,error:''})")[1]?.slice(0, 400) ?? ''
    expect(seg).toContain('window.desktop.ebay.localProducts(storeId).then(setLocalProducts)')
    expect(seg).toContain('window.desktop.ebay.optimizationDrafts(storeId).then(setOptimizationDrafts)')
  })
  it('核验覆盖 local 页签（线上发布/优品/本地产品三页签同源）', () => {
    expect(appSource).toContain("activeTab!=='publish'&&activeTab!=='premium'&&activeTab!=='local'")
  })
  it('货盘已送态在货盘仓库页也刷新（我的货盘/货盘仓库同源）', () => {
    expect(appSource).toContain("if(page!=='ai-hub-my-pallet'&&page!=='ai-hub-warehouse')return")
  })
})
