import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')

describe('线上产品三同步入口 · 事前确认与本 APP 口径渲染层门禁', () => {
  it('API 同步 syncStore：先弹 API 确认，取消直接 return 不设 busy，确认后走本 APP 过滤并如实汇报跳过数', () => {
    const body = app.split('const syncStore=async(store:EbayStore)=>')[1]?.split('\n')[0] ?? ''
    expect(body).toContain('window.confirm(buildEbayLibraryApiSyncConfirmMessage(')
    expect(body.indexOf('window.confirm(buildEbayLibraryApiSyncConfirmMessage(')).toBeLessThan(body.indexOf('window.desktop.ebay.sync(store.id)'))
    expect(body).toContain("window.confirm(buildEbayLibraryApiSyncConfirmMessage({storeName:store.name,ledgerCount})))return")
    expect(body).toContain('result.fetchedTotal')
    expect(body).toContain('result.skippedNonApp')
    expect(body).toContain('同步完成：')
  })

  it('同步目录 syncStoreCategories：仅手动（!automatic）弹确认，后台自动同步静默不弹窗', () => {
    const body = app.split('const syncStoreCategories=async(')[1]?.split('\n')[0] ?? ''
    expect(body).toContain('if(!automatic&&!window.confirm(buildEbayLibraryCategorySyncConfirmMessage({storeName:store.name})))return')
    expect(body.indexOf('window.confirm(')).toBeLessThan(body.indexOf('window.desktop.ebay.syncCategories('))
  })

  it('同步产品下载方向 syncDirectoryProducts：开始前弹 DOWNLOAD 确认，取消不改同步状态', () => {
    const seg = app.split('const syncDirectoryProducts=async(')[1]?.split('const controlDirectoryProductSync=')[0] ?? ''
    expect(seg).toContain("direction:'DOWNLOAD'")
    expect(seg.indexOf('window.confirm(buildEbayLibraryProductSyncConfirmMessage(')).toBeLessThan(seg.indexOf('window.desktop.ebay.syncDirectoryProducts('))
  })

  it('同步产品上传方向 confirmDirectoryProductUpload：UPLOAD 确认后跳线上发布页走发布门禁，不直写 eBay', () => {
    const seg = app.split('const confirmDirectoryProductUpload=async(')[1]?.split('const syncDirectoryProducts=')[0] ?? ''
    expect(seg).toContain("direction:'UPLOAD'")
    expect(seg).toContain('window.confirm(buildEbayLibraryProductSyncConfirmMessage(')
    expect(seg).toContain("setActiveTab('publish')")
    expect(seg).not.toContain('window.desktop.ebay.sync(')
    expect(seg).not.toContain('publishCurrentListing')
  })
})
