/**
 * 「eBay保存发布」图片不上传（刊登页 0/25）根因守卫：
 * ① 后台下载只回渲染器内存、从不落库；② 保存落库用旧快照行整行覆盖，把刚下载好的 localPath/DOWNLOADED 抹回 FAILED；
 * ③ prepare 的媒体清单为空时整段跳过且零提示。三处都必须钉住，任一回退都会让刊登页空图且用户看不到原因。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const main = readFileSync(path.resolve(__dirname, '../main.ts'), 'utf8')
const workspace = readFileSync(path.resolve(__dirname, '../browser/BrowserWorkspace.ts'), 'utf8')
const app = readFileSync(path.resolve(__dirname, '../../renderer/App.tsx'), 'utf8')

const slice = (source: string, from: string, to: string) => {
  const start = source.indexOf(from)
  expect(start, `${from} 必须存在`).toBeGreaterThan(-1)
  const rest = source.slice(start)
  const end = rest.indexOf(to, from.length)
  return end === -1 ? rest : rest.slice(0, end)
}

describe('下载结果必须落库', () => {
  it('media-download 成功后按 remoteUrl 回填快照并写库，不再只回渲染器内存', () => {
    const seg = slice(main, 'async function downloadEbayLocalProductMediaFiles', '\nfunction withEbayLocalMediaFileSizes')
    expect(seg).toContain('applyEbayDownloadedMedia(product.snapshot.media,result.media)')
    expect(seg).toContain('if(upgraded)database.saveEbayLocalProductSnapshot(')
    expect(seg).toContain('return result')
  })
})

describe('保存落库不得抹掉本地文件', () => {
  it('updateEbayLocalProduct 用 mergeEbaySavedMedia，且合并在「至少 1 张本地图」校验之前', () => {
    const seg = slice(main, 'function updateEbayLocalProduct', '\n// 环节迁移')
    expect(seg).toContain('const media=mergeEbaySavedMedia(product.snapshot.media,changes.media)')
    expect(seg.indexOf('mergeEbaySavedMedia(')).toBeLessThan(seg.indexOf('至少需要 1 张已保存到本地的商品图片'))
    expect(seg).toContain('ebayImageRuleRows(media.filter(')
    expect(seg).not.toContain('sourceMedia.get(media.id)||media')
  })
})

describe('prepare 前补齐未落盘的图', () => {
  it('快照有未落盘图片行时先补下载再路由，重试分支也用补齐后的行', () => {
    const seg = slice(main, 'async function prepareLocalProductRevisionOnce', "ipcMain.handle('ebay:local-products:prepare-revision'")
    expect(seg).toContain('await downloadEbayLocalProductMediaFiles(product.id,missingMedia.map(item=>item.remoteUrl))')
    expect(seg.indexOf('downloadEbayLocalProductMediaFiles(')).toBeLessThan(seg.indexOf('resolveEbayDraftIdentity(ready)'))
    expect(seg).toContain('resolveEbayDraftIdentity({...ready,publishRef:null})')
  })
})

describe('媒体清单为空或写入失败必须中文点名', () => {
  it('清单为空但快照有图片行时给原因，不再静默跳过整段', () => {
    expect(workspace).toContain('图片未写入：${pendingImageRows.length} 张商品图还没有可用的本机文件')
    expect(workspace).toContain('重新下载失败图片')
  })
  it('选了本机图但刊登页计数仍为 0 时点名，异常也不再只写 console', () => {
    expect(workspace).toContain('但刊登页计数仍为 0（上传口未就绪或 eBay 未收下）')
    expect(workspace).toContain('写入刊登页媒体控件失败（${error instanceof Error?error.message:')
  })
})

describe('保存发布前收敛后台下载', () => {
  it('preparePublishEditorInSellerHub 先补齐缺本机文件的图再落库', () => {
    const seg = slice(app, 'const preparePublishEditorInSellerHub=async()=>{', '\n  const readSpecificsFor')
    const downloadAt = seg.indexOf('downloadLocalProductMedia(product.id,pendingMedia.map(item=>item.remoteUrl))')
    const saveAt = seg.indexOf('updateLocalProduct(product.id,draft)')
    expect(downloadAt).toBeGreaterThan(-1)
    expect(saveAt).toBeGreaterThan(downloadAt)
    expect(seg).toContain('applyEbayDownloadedMedia(draft.media,downloaded.media)')
  })
})