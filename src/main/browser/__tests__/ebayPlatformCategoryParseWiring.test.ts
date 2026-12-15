import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 2026-12-15 实机取证：eBay prelist/identify 的候选 DOM 与服务端 JSON 都变了，
 * 旧提取器两处失配 → options 恒为 0 → 报「未返回任何平台类目候选」并把原因归给核心商品词。
 * 接线守卫：候选改由主进程解析页面 JSON；不再用只剩「未选择任何物品」的 category-button 选择器；
 * 不再回落 sug- 合成脏 ID；错误文案改成完整中文并点名动作。
 */
const ws = readFileSync(path.resolve(process.cwd(), 'src/main/browser/BrowserWorkspace.ts'), 'utf8')
const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
const seg = ws.split('async readEbayPlatformCategories(')[1]?.split('\n  async setEbayDeliveryCountry(')[0] ?? ''

describe('eBay 平台类目读取 · 接线', () => {
  it('页面脚本只回传脚本文本片段，候选由主进程纯函数解析', () => {
    expect(seg).toContain('recommendationChunk')
    expect(seg).toContain('parseEbayPlatformCategoryRecommendations')
    expect(seg).toContain('toEbayPlatformCategoryOptions')
    expect(seg).toContain('const options=toEbayPlatformCategoryOptions(parseEbayPlatformCategoryRecommendations(result.recommendationChunk))')
  })
  it('不再用 category-button 选择器取候选（现网只剩「未选择任何物品」）', () => {
    expect(seg).not.toContain('category-button')
  })
  it('绝不回落 sug- 合成脏 ID', () => {
    expect(ws).not.toContain('sug-\\${index}')
    expect(seg).not.toContain('sug-')
  })
  it('错误文案不再归因核心商品词，且是完整中文并点名动作', () => {
    expect(seg).toContain('未能从 eBay 识别出可用的推荐类目')
    expect(seg).toContain('请点「重新获取」重试')
    expect(ws).not.toContain('请更换更通用的核心商品词后重试')
    expect(ws).not.toContain('页面摘要：')
  })
  it('登录失效与安全验证分支、核心词门禁、prelist 入口保持不变', () => {
    expect(seg).toContain('eBay登录会话已失效，请先返回店铺采集完成登录')
    expect(seg).toContain('eBay要求安全验证，请先在店铺采集浏览器中完成人工验证')
    expect(seg).toContain('请先填写核心商品词')
    expect(seg).toContain('https://www.ebay.com/sl/prelist/identify?sr=sug&title=')
    expect(seg).toContain('if(!view.webContents.isDestroyed())view.webContents.close()')
  })
  it('市场研究侧仍走同一读取函数（修好后自动恢复按类目检索）', () => {
    expect(main).toContain('await workspace.readEbayPlatformCategories(`ebay:${store.id}`,query)')
  })
})
