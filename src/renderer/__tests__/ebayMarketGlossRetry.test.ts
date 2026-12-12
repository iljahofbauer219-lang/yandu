/**
 * 界面释义失败交互守卫：
 * 释义取不到时不得显示「中文：待核对」，必须自动重试；重试耗尽给完整中文提示 + 「重新获取释义」动作入口。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const app = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
const css = readFileSync(path.resolve(__dirname, '../ui-readability.css'), 'utf8')

describe('市场词释义失败提示与重试（渲染层）', () => {
  it('释义请求失败自动重试，重试耗尽给中文提示与重试入口', () => {
    expect(app).toContain('const GLOSS_MAX_ATTEMPTS=3')
    expect(app).toContain('for(let attempt=1;attempt<=GLOSS_MAX_ATTEMPTS;attempt+=1)')
    expect(app).toContain('中文释义获取失败')
    expect(app).toContain('重新获取释义')
    expect(app).toContain('setQueryGlossFailure(')
    expect(app).toContain('setTermsGlossFailure(')
  })

  it('界面不再把「待核对」当中文释义显示', () => {
    expect(app).not.toContain('中文：待核对')
  })

  it('释义请求异常不再被静默吞掉', () => {
    expect(app).not.toContain('translateMarketResearchGloss(storeId,listingId,[term]).then')
    expect(app).not.toContain('translateMarketResearchTerms(activeStore.id,selectedListing.listingId,pending).then')
    expect(app).toContain('describeEbayGlossFailure(reason)')
  })

  it('核心商品词输入与请求都受长度上限约束，失败提示不会塞进超长原文', () => {
    expect(app).toContain('maxLength={EBAY_MARKET_QUERY_MAX_LENGTH}')
    expect(app).toContain('normalizeEbayMarketQuery(researchQuery)')
    const template = app.slice(app.indexOf('setQueryGlossFailure(`核心商品词'), app.indexOf('setQueryGlossFailure(`核心商品词') + 300)
    expect(template).toContain('${term}')
    expect(template).not.toContain('${researchQuery}')
  })

  it('释义已补齐时清掉上一轮失败提示，不留过期横幅', () => {
    expect(app).toContain("if(researchQueryGloss||isEbayMarketTermNumericSpec(researchQuery)||marketUnavailable.has(researchQueryKey)){setQueryGlossFailure('');return}")
    expect(app).toContain("if(!pending.length){setTermsGlossFailure('');return}")
  })

  it('失败提示条复用市场检索区样式，全文可见不截断', () => {
    expect(css).toContain('.ebay-market-gloss-error')
    expect(css).toMatch(/\.ebay-market-gloss-error span\{[^}]*word-break:break-word/)
    expect(css).toMatch(/\.ebay-market-gloss-error button\{[^}]*cursor:pointer/)
  })
})
