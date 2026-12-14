/**
 * 标题阶段草稿落库接线守卫（主进程／契约／桥接）：
 * 每个来源（原标优化／数据优化）各存一行，重进流程按指纹判定新鲜，避免退出后重新付费生成。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const database = readFileSync('src/main/database/AppDatabase.ts', 'utf8')
const main = readFileSync('src/main/main.ts', 'utf8')
const preload = readFileSync('src/preload/preload.ts', 'utf8')
const globals = readFileSync('src/renderer/global.d.ts', 'utf8')
const contracts = readFileSync('src/shared/contracts.ts', 'utf8')

describe('标题阶段草稿 · 落库与接线', () => {
  it('契约提供草稿记录与入参类型', () => {
    expect(contracts).toContain('export interface EbayTitleStageDraft {')
    expect(contracts).toContain('export type EbayTitleStageDraftInput=')
    expect(contracts).toContain('translations:Record<string,string>')
  })

  it('数据库按商品＋来源各存一行草稿', () => {
    expect(database).toContain('CREATE TABLE IF NOT EXISTS ebay_title_stage_drafts (')
    expect(database).toContain('UNIQUE(store_id, listing_id, source)')
    expect(database).toContain('getEbayTitleStageDrafts(storeId:string,listingId:string)')
    expect(database).toContain('saveEbayTitleStageDraft(input:EbayTitleStageDraftInput)')
  })

  it('保存走 upsert，不产生重复行', () => {
    const fn = database.slice(database.indexOf('saveEbayTitleStageDraft('), database.indexOf('saveEbayTitleStageDraft(') + 1200)
    expect(fn).toContain('ON CONFLICT(store_id,listing_id,source) DO UPDATE')
  })

  it('主进程暴露草稿读写 IPC', () => {
    expect(main).toContain("ipcMain.handle('ebay:title-stage-draft:list'")
    expect(main).toContain("ipcMain.handle('ebay:title-stage-draft:save'")
    expect(main).toContain('getEbayTitleStageDrafts(storeId,listingId)')
    expect(main).toContain('saveEbayTitleStageDraft(input)')
  })

  it('桥接与渲染层类型声明同步', () => {
    expect(preload).toContain("ipcRenderer.invoke('ebay:title-stage-draft:list'")
    expect(preload).toContain("ipcRenderer.invoke('ebay:title-stage-draft:save'")
    expect(globals).toContain('titleStageDrafts(storeId:string,listingId:string):Promise<EbayTitleStageDraft[]>')
    expect(globals).toContain('saveTitleStageDraft(input:EbayTitleStageDraftInput):Promise<EbayTitleStageDraft>')
  })
})
