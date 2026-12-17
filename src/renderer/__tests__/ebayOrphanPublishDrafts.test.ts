import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * eBay 后台仍有草稿、却没进「线上发布」的优品草稿：主进程算孤儿草稿、渲染层给中文提示＋恢复入口。
 * 恢复一律走既有「进入发布」（按优品草稿重建本地版本并复用原草稿），绝不重复新建。
 */
const ROOT = path.resolve(__dirname, '../../..')
const mainSource = readFileSync(path.join(ROOT, 'src/main/main.ts'), 'utf8')
const appSource = readFileSync(path.join(ROOT, 'src/renderer/App.tsx'), 'utf8')
const preloadSource = readFileSync(path.join(ROOT, 'src/preload/preload.ts'), 'utf8')
const globalSource = readFileSync(path.join(ROOT, 'src/renderer/global.d.ts'), 'utf8')

describe('草稿栏没读完/读到空列表时，自愈一律不动数据', () => {
  it('heal 只在读成功且读完时执行', () => {
    const seg = mainSource.split('async function verifyStorePublishDrafts(storeId:string,allowDisplayCache=false){')[1]?.split("ipcMain.handle('ebay:local-products:verify-publish-drafts'")[0] ?? ''
    expect(seg).toContain('readOk:read.pageOk')
    expect(seg).toContain('readComplete:read.pageOk&&read.complete')
    expect(seg).toContain('readFresh:fresh')
  })
})

describe('孤儿草稿找回接线', () => {
  it('主进程提供孤儿草稿查询，并复用刚核实过的草稿栏读取结果', () => {
    expect(mainSource).toContain("ipcMain.handle('ebay:local-products:orphan-publish-drafts'")
    expect(mainSource).toContain('planOrphanPublishDrafts(')
  })
  it('preload 与类型声明同步暴露该能力', () => {
    expect(preloadSource).toContain('orphanPublishDrafts:')
    expect(globalSource).toContain('orphanPublishDrafts(storeId:string)')
  })
  it('渲染层按店铺保存孤儿草稿，并在优品卡给出完整中文提示与恢复按钮', () => {
    expect(appSource).toContain('window.desktop.ebay.orphanPublishDrafts(storeId)')
    expect(appSource).toContain('eBay 后台已有该商品的草稿')
    expect(appSource).toContain('不会重复新建')
    expect(appSource).toContain('继续编辑这条 eBay 草稿')
  })
  it('恢复入口仍是既有「进入发布」（复用原草稿，不新建）', () => {
    expect(appSource).toContain('openPublishEditorFromDraft(draft)')
  })
})
