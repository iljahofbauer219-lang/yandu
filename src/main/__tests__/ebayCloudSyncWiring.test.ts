import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const root = path.resolve(__dirname, '../../..')
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8')

function sliceBetween(source: string, start: string, end: string): string {
  const i = source.indexOf(start)
  expect(i, `missing start anchor: ${start}`).toBeGreaterThanOrEqual(0)
  const j = source.indexOf(end, i + start.length)
  expect(j, `missing end anchor: ${end}`).toBeGreaterThan(i)
  return source.slice(i, j)
}

describe('eBay 跨机云同步桌面端接线守卫', () => {
  const main = read('src/main/main.ts')
  const preload = read('src/preload/preload.ts')
  const globals = read('src/renderer/global.d.ts')
  const appTsx = read('src/renderer/App.tsx')
  const imagePanel = read('src/renderer/EbayImageStagePanel.tsx')

  it('主进程装配 EbayCloudSyncService 单例并注册会话/状态/listing-sync-states IPC', () => {
    expect(main).toContain('new EbayCloudSyncService(')
    expect(main).toContain('mediaRootDir:')
    expect(main).toContain("ipcMain.on('ebay:cloud-session'")
    expect(main).toContain("ipcMain.handle('ebay:cloud-sync:status'")
    expect(main).toContain("ipcMain.handle('ebay:listing-sync-states:list'")
    expect(main).toContain("ipcMain.handle('ebay:listing-sync-states:save'")
  })

  it('本机移除 listings:remove-local 只清本机缓存，零云端请求', () => {
    const seg = sliceBetween(main, "ipcMain.handle('ebay:listings:remove-local'", "ipcMain.handle('ebay:listings:details:sync'")
    expect(seg).toContain('removeListingLocalCache')
    expect(seg).not.toContain('DELETE')
    expect(seg).not.toContain('.request(')
  })

  it('本地产品更新/删除/移出环节、草稿读写与标题/描述草稿走云同步服务优先', () => {
    expect(sliceBetween(main, "ipcMain.handle('ebay:local-products:update'", "ipcMain.handle('ebay:local-products:seed-from-premium'")).toContain('.updateLocalProduct(')
    expect(sliceBetween(main, "ipcMain.handle('ebay:local-products:remove'", "ipcMain.handle('ebay:local-products:remove-from-stage'")).toContain('.removeLocalProduct(')
    expect(sliceBetween(main, "ipcMain.handle('ebay:local-products:remove-from-stage'", 'function ebayLocalProductLandHints')).toContain('.stageRemoveLocalProduct(')
    expect(sliceBetween(main, "ipcMain.handle('ebay:listings:list'", "ipcMain.handle('ebay:local-products:snapshots'")).toContain('.listListings(')
    expect(sliceBetween(main, "ipcMain.handle('ebay:local-products:list'", "ipcMain.handle('ebay:local-products:snapshots'")).toContain('.listLocalProducts(')
    expect(sliceBetween(main, "ipcMain.handle('ebay:optimization-drafts:list'", "ipcMain.handle('ebay:optimization-drafts:validate'")).toContain('.saveOptimizationDraft(')
    expect(sliceBetween(main, "ipcMain.handle('ebay:title-stage-draft:list'", "ipcMain.handle('ebay:translate:content'")).toContain('.saveTitleStageDraft(')
    expect(sliceBetween(main, "ipcMain.handle('ebay:title-decision:confirm'", "ipcMain.handle('ebay:categories:get'")).toContain('.saveTitleDecision(')
    expect(sliceBetween(main, "ipcMain.handle('ebay:content-optimization:get'", "ipcMain.handle('ebay:title-stage-draft:list'")).toContain('.saveContentOptimization(')
  })

  it('定时发布开关留本机，锁后 try 首行做云端复核且带 typeof 防护', () => {
    const seg = sliceBetween(main, 'function startEbayBackgroundScheduler', "ipcMain.handle('ebay:read-current-settings'")
    const lockIdx = seg.indexOf('scheduledRunningMain.set(id,true)')
    const guardIdx = seg.indexOf("typeof ebayCloudSyncService!=='undefined'")
    const reviewIdx = seg.indexOf('shouldSkipScheduledPublish(product)')
    const chainIdx = seg.indexOf('await runScheduledPublishChain(')
    expect(lockIdx).toBeGreaterThan(0)
    expect(guardIdx).toBeGreaterThan(lockIdx)
    expect(reviewIdx).toBeGreaterThan(guardIdx)
    expect(chainIdx).toBeGreaterThan(reviewIdx)
    expect(seg).toContain('finally{scheduledRunningMain.set(id,false)}')
  })

  it('preload 桥接会话推送并桥接云同步状态与 listingSyncStates，global.d.ts 与 App 会话推送齐备', () => {
    expect(preload).toContain("ipcRenderer.send('ebay:cloud-session'")
    expect(preload).toContain('pushEbayCloudSession')
    for (const key of ['cloudSyncStatus', 'listingSyncStates', 'saveListingSyncState']) {
      expect(preload).toContain(key)
      expect(globals).toContain(key)
    }
    expect(appTsx).toContain('pushEbayCloudSession(')
    expect(appTsx).toContain('getCachedProfile')
    expect(appTsx).toContain('getTokens')
  })

  it('渲染层接入离线 banner、联网恢复重拉、409「载入最新」与商品级状态云端同步', () => {
    expect(appTsx).toContain('cloudSyncStatus(')
    expect(appTsx).toContain('listingSyncStates(')
    expect(appTsx).toContain('saveListingSyncState(')
    expect(appTsx).toContain('isEbayVersionConflictError')
    expect(appTsx).toContain('载入最新')
    expect(appTsx).toContain('ebayOfflineBanner')
    expect(imagePanel).toContain('onPersisted')
  })
})
