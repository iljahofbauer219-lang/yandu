/**
 * 市场词中文释义接线守卫（main.ts / preload / renderer）：
 * 释义必须走既有 qwen-mt-flash 翻译通道并落进已持久化的市场研究快照，
 * 模型失败回退英文时不得当成中文写库或显示。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const main = readFileSync(path.resolve(__dirname, '../main.ts'), 'utf8')
const preload = readFileSync(path.resolve(__dirname, '../../preload/preload.ts'), 'utf8')
const globals = readFileSync(path.resolve(__dirname, '../../renderer/global.d.ts'), 'utf8')
const app = readFileSync(path.resolve(__dirname, '../../renderer/App.tsx'), 'utf8')

describe('市场词中文释义主进程接线', () => {
  it('导入可信判定与写回快照的纯函数', () => {
    expect(main).toContain("import { applyEbayMarketTermTranslations, isReliableChineseTranslation, markEbayMarketTermsUnavailable } from '../shared/ebayMarketTermTranslation'")
  })

  it('复用既有翻译服务翻译成中文', () => {
    expect(main).toContain('async function translateEbayMarketTerms(')
    expect(main).toContain("await translationService.translateTexts(unique,'Chinese'")
  })

  it('只有可信中文才写入结果映射', () => {
    expect(main).toContain('if(isReliableChineseTranslation(term,zh))result[term]=zh')
  })

  it('翻译带上商品语境，孤立单词按该商品含义译出', () => {
    expect(main).toContain('async function translateEbayMarketTerms(terms:string[],context:{query:string;categoryName:string})')
    expect(main).toContain('当前商品核心词：${context.query}')
    expect(main).toContain('平台类目：${context.categoryName}')
    const handler = main.slice(main.indexOf("ipcMain.handle('ebay:market-research:translate'"))
    const readSnapshot = handler.indexOf('database.getEbayMarketResearch(storeId,listingId)')
    expect(readSnapshot).toBeGreaterThan(-1)
    expect(readSnapshot).toBeLessThan(handler.indexOf('fillEbayMarketTermTranslations('))
  })

  it('翻译失败不得中断市场数据读取', () => {
    expect(main).toContain('marketResearchLog(`translate failed')
  })

  it('启动时一次性补齐所有缺释义的快照，不必逐个打开 AI优化', () => {
    expect(main).toContain('async function backfillEbayMarketTermTranslations(')
    expect(main).toContain('database.listEbayMarketResearch()')
    expect(main).toContain('stats.filter(item=>!item.zh)')
    expect(main).toContain('...(snapshot.queryZh?[]:[snapshot.query])')
    expect(main).toContain('void backfillEbayMarketTermTranslations()')
    expect(main).toContain('marketResearchLog(`backfill')
  })

  it('模型不肯译的词记入 zhUnavailable，启动与界面都不再重复付费重译', () => {
    expect(main).toContain('markEbayMarketTermsUnavailable(')
    const fn = main.slice(main.indexOf('async function translateEbayMarketTerms('), main.indexOf('async function backfillEbayMarketTermTranslations('))
    expect(fn).toContain('return null')
    expect(app).toContain('zhUnavailable')
  })

  it('注册翻译并落库的 IPC', () => {
    expect(main).toContain("ipcMain.handle('ebay:market-research:translate'")
    expect(main).toContain('database.saveEbayMarketResearch(')
  })
})

describe('渲染层与 preload 接线', () => {
  it('preload 暴露翻译入口', () => {
    expect(preload).toContain("translateMarketResearchTerms: (storeId:string,listingId:string,terms:string[]):Promise<{translations:Record<string,string>;snapshot?:EbayMarketResearchSnapshot}> => ipcRenderer.invoke('ebay:market-research:translate',storeId,listingId,terms)")
  })

  it('渲染层类型声明与 preload 同名同参', () => {
    expect(globals).toContain('translateMarketResearchTerms(storeId:string,listingId:string,terms:string[]):Promise<{translations:Record<string,string>;snapshot?:EbayMarketResearchSnapshot}>')
  })

  it('界面优先显示落库中文，缺失才回落本地词典', () => {
    expect(app).toContain('item.zh||ebayMarketTermTranslation(item.term)')
  })

  it('界面会对缺中文的快照补翻译', () => {
    expect(app).toContain('window.desktop.ebay.translateMarketResearchTerms(')
  })
})
