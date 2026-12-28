import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const root = path.resolve(__dirname, '../../..')
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8')

describe('线上产品「本 APP 上传口径 + 同步确认门禁」接线守卫', () => {
  const main = read('src/main/main.ts')
  const preload = read('src/preload/preload.ts')
  const globals = read('src/renderer/global.d.ts')
  const appTsx = read('src/renderer/App.tsx')
  const ws = read('src/main/browser/BrowserWorkspace.ts')

  it('上架落位 landEbayPublishedListing 保留既有刮取/落库/归类调用并回写台账与云端局部 upsert', () => {
    const start = main.indexOf('async function landEbayPublishedListing(')
    expect(start).toBeGreaterThan(-1)
    const body = main.slice(start, start + 1800)
    expect(body).toContain('workspace.readEbayActiveListingRow(`ebay:${storeId}`,itemId,hints)')
    expect(body).toContain('database.upsertEbayListing(storeId,listing)')
    expect(body).toContain('classifyAgainstStoreTree({title:row.title,sourceCategory:\'\',description:\'\',tree})')
    expect(body).toContain('database.updateEbayListingCategory(storeId,itemId,result.categoryId)')
    expect(main).toContain('recordUploadLedger')
    expect(main).toContain('upsertListingScopedToCloud')
  })

  it('API 同步 ebay:sync 走店铺全集 scoped-sync 局部 upsert，不再整店标 ENDED', () => {
    const start = main.indexOf("ipcMain.handle('ebay:sync'")
    const end = main.indexOf("ipcMain.handle('compliance:workspace'", start)
    expect(start).toBeGreaterThan(-1)
    const body = main.slice(start, end)
    expect(body).toContain('syncListingsScopedFromEbay')
    expect(body).not.toContain('saveListingsFromEbay')
    expect(body).not.toContain('database.saveEbayListings(')
  })

  it('目录产品同步 ebay:category-products:sync 不按台账预过滤商品，scopeListingIds 置空并同时传云端与本机', () => {
    const start = main.indexOf("ipcMain.handle('ebay:category-products:sync'")
    expect(start).toBeGreaterThan(-1)
    const body = main.slice(start, start + 12000)
    expect(body).toContain('const scopedProducts=[...productMap.values()]')
    expect(body).toContain('const scopeListingIds: string[] | undefined = undefined')
    expect(body).not.toContain('filterEbayListingsByAppScope')
    expect(body).toContain('scopeListingIds')
  })

  it('清理非本 APP listing 必须走专用 IPC 且带口令、SKU 完整标志与预期数量校验，绝不动本地产品', () => {
    const start = main.indexOf("ipcMain.handle('ebay:listings:cleanup-non-app'")
    expect(start).toBeGreaterThan(-1)
    const body = main.slice(start, start + 2600)
    expect(body).toContain('确认清理非本 APP 商品')
    expect(body).toContain('skuScanComplete')
    expect(body).toContain('computeEbayNonAppListingCleanupDiff')
    expect(body).toContain('cleanupNonAppListings')
    expect(body).not.toContain('removeEbayLocalProduct')
  })

  it('BrowserWorkspace 提供后台只读 Seller Hub SKU 底表补抓，风控/登录/未完成绝不返回半成品集合', () => {
    expect(ws).toContain('readEbayActiveSkuMapBackground(accountId:string)')
    expect(ws).toContain('buildEbayActiveSkuFetchPageScript(')
    expect(ws).toContain('evaluateEbayActiveSkuPage(')
    expect(ws).toContain('this.runEbayBackgroundScrape(accountId,')
  })

  it('preload 与 global.d.ts 暴露台账、SKU 底表只读接口，渲染层三个同步入口均有事前确认文案', () => {
    for (const key of ['uploadLedger', 'scanActiveSkuMap', 'cleanupNonAppListings']) {
      expect(preload).toContain(key)
      expect(globals).toContain(key)
    }
    expect(appTsx).toContain('buildEbayLibraryApiSyncConfirmMessage')
    expect(appTsx).toContain('buildEbayLibraryCategorySyncConfirmMessage')
    expect(appTsx).toContain('buildEbayLibraryProductSyncConfirmMessage')
  })
})
