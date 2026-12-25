/**
 * 原标优化接线守卫（主进程／共享／桥接）：
 * facts-only 生成跳过三道市场门禁、两条策略、词表含下载页属性；确认链按来源分流新鲜度；
 * 审计无市场词口径在共享层真实断言（见 ebayTitleAudit.test.ts）。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const main = readFileSync('src/main/main.ts', 'utf8')
const service = readFileSync('src/main/services/EbayOptimizationService.ts', 'utf8')
const preload = readFileSync('src/preload/preload.ts', 'utf8')
const globals = readFileSync('src/renderer/global.d.ts', 'utf8')
const contracts = readFileSync('src/shared/contracts.ts', 'utf8')
const audit = readFileSync('src/shared/ebayTitleAudit.ts', 'utf8')

describe('原标优化 · 主进程与契约接线', () => {
  it('新增 facts-only 生成 IPC 与桥接', () => {
    expect(main).toContain("ipcMain.handle('ebay:optimize:title-from-facts'")
    expect(main).toContain('fetchProductPageFacts(')
    expect(preload).toContain('optimizeTitleFromFacts:')
    expect(globals).toContain('optimizeTitleFromFacts(')
  })

  it('facts-only 生成跳过市场门禁且只产两条策略', () => {
    const fn = service.slice(service.indexOf('async optimizeTitleFromFacts('), service.indexOf('async optimizeContent('))
    expect(fn).not.toContain('sampleCount')
    expect(fn).not.toContain('titleReadiness')
    expect(fn).toContain('factsTitleStrategies')
    expect(service).toContain("{id:'ORIGINAL_TRIM',name:'原标精简型'}")
    expect(service).toContain("{id:'FIT_SEARCH',name:'搜索适配型'}")
    expect(fn).toContain('尚无下载页内容')
  })

  it('词表在无市场词时纳入下载页属性', () => {
    const fn = service.slice(service.indexOf('function verifiedTokenSet('), service.indexOf('function keepVerifiedTitleWords('))
    expect(fn).toContain('request.itemSpecifics')
    expect(fn).toMatch(/research\?/)
  })

  it('确认链按来源分流：facts-only 不校验市场快照而校验事实指纹', () => {
    const handler = main.slice(main.indexOf("ipcMain.handle('ebay:title-decision:confirm'"), main.indexOf("ipcMain.handle('ebay:categories:get'"))
    expect(handler).toContain("input.source==='ORIGINAL_FACTS'")
    expect(handler).toContain('ebayTitleFactsKey(')
    expect(handler).toContain('factsKey')
  })

  it('契约扩展两条策略 id 与 decision 来源／指纹字段', () => {
    expect(contracts).toContain("'ORIGINAL_TRIM'")
    expect(contracts).toContain("'FIT_SEARCH'")
    expect(contracts).toContain("source?:'MARKET'|'ORIGINAL_FACTS'")
    expect(contracts).toContain('factsKey?:string')
    expect(contracts).toContain('facts?:{description:string;specifics:Array<{name:string;value:string}>}')
  })

  it('facts-only 结果回传生成所用事实，供渲染层同词表审计', () => {
    const fn = service.slice(service.indexOf('async optimizeTitleFromFacts('), service.indexOf('async optimizeContent('))
    expect(fn).toContain('facts:{description,specifics}')
  })

  it('审计无市场词时不再要求命中市场词', () => {
    expect(audit).toContain('confirmedTerms.length?confirmedTermHits.length>0:true')
  })

  it('事实源预览 IPC 与来源判定接线', () => {
    expect(main).toContain("ipcMain.handle('ebay:title:facts-preview'")
    expect(main).toContain('resolveEbayTitleFactsDetailed(')
    expect(main).toContain('probeProductPageFacts(')
    expect(preload).toContain('titleFactsPreview:')
    expect(globals).toContain('titleFactsPreview(')
  })

  it('事实源预览附带最新规格与特点，失败仍保留来源原因且不混入图文描述', () => {
    const handler = main.slice(main.indexOf("ipcMain.handle('ebay:title:facts-preview'"), main.indexOf('interface ProductPageFactBundle'))
    expect(handler).toContain('originalInfo:facts.originalInfo')
    expect(main).toContain('originalInfo:pickProductPageOriginalInfo(probed.bundle)')
    expect(main).toContain('probeProductPageFacts(record.pageUrl,palletProductId,accessToken,true)')
    expect(contracts).toContain('originalInfo?:EbayOriginalInfoPreview')
    expect(contracts).toContain('interface EbayOriginalInfoPreview')
    const preview = contracts.slice(contracts.indexOf('interface EbayOriginalInfoPreview'), contracts.indexOf('interface EbayContentOptimizationRequest'))
    expect(preview).not.toContain('descriptionText')
  })

  it('探测区分服务器页不可达与页面解析为空', () => {
    const fn = main.slice(main.indexOf('async function probeProductPageFacts('), main.indexOf('async function fetchProductPageFacts('))
    expect(fn).toContain("'PAGE_UNREACHABLE'")
    expect(fn).toContain("'PAGE_EMPTY'")
  })

  it('生成前按失败原因分层给全文中文提示，并回传本次实际事实源', () => {
    const handler = main.slice(main.indexOf("ipcMain.handle('ebay:optimize:title-from-facts'"), main.indexOf('interface ProductPageFactBundle'))
    expect(handler).toContain('describeEbayTitleFactsFailure(')
    expect(handler).toContain('factsSource:facts.source')
    expect(contracts).toContain('factsSource?:EbayTitleFactsSource')
    expect(contracts).toContain('EbayTitleFactsPreview')
  })
})
