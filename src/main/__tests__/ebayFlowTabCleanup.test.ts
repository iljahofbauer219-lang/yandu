/**
 * 一次「eBay保存发布」只留一个刊登页签（2026-12-15 用户拍板）：
 * refDeleted 重建若没能复用第一张页签（页签已毁/店铺不符）而另起了新页签，
 * 第一张就成了残留空页——本次流程自己开出的多余刊登页签一律关掉，用户手动开的页签永不自动关。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const main = readFileSync(path.resolve(__dirname, '../main.ts'), 'utf8')
const start = main.indexOf('async function prepareLocalProductRevisionOnce(')
const end = main.indexOf("ipcMain.handle('ebay:local-products:prepare-revision'", start)
const seg = main.slice(start, end)

describe('prepare 流程 · 关掉本次流程自己开出的多余刊登页签', () => {
  it('流程函数段可定位（守卫锚点没漂）', () => {
    expect(start).toBeGreaterThan(0)
    expect(end).toBeGreaterThan(start)
  })
  it('重建后按清单关闭多余页签，且在返回结果之前关完', () => {
    expect(seg).toContain('redundantEbayFlowTabIds([result.tabId,retry.tabId],retry.tabId)')
    expect(seg).toContain('workspace!.closeTab(tabId)')
    expect(seg.indexOf('redundantEbayFlowTabIds(')).toBeLessThan(seg.indexOf('return retry'))
  })
  it('只关本次流程自己返回的页签号：清单入参只有 result.tabId 与 retry.tabId', () => {
    expect(seg).toMatch(/for\(const tabId of redundantEbayFlowTabIds\(\[result\.tabId,retry\.tabId\],retry\.tabId\)\)/)
  })
  it('重建仍复用第一次页签（既有口径一字未改）', () => {
    expect(seg).toContain('retryIdentity.product,section,result.tabId)')
  })
  it('同产品并发仍合并成一次准备（既有口径一字未改）', () => {
    expect(main).toContain('return ebayPrepareFlight.run(localProductId, () => prepareLocalProductRevisionOnce(localProductId))')
  })
})
