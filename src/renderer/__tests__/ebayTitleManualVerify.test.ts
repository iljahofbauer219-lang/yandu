/**
 * 未核实词人工核认守卫（跨层）：
 * 渲染层逐词核认/撤销并落盘，主进程保存决策时按同一口径复审；
 * 核认只放行未核实词，其余阻断仍由审计拦截。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')
const main = readFileSync('src/main/main.ts', 'utf8')
const css = readFileSync('src/renderer/ui-readability.css', 'utf8')

describe('标题优化 · 未核实词人工核认', () => {
  it('渲染层两处审计都带上该标题的人工核认词', () => {
    expect(app).toContain('titleManualVerified[selectedTitle]||[]')
    expect(app).toContain('titleManualVerified[variant.title]||[]')
  })

  it('主进程复审与渲染层同口径，不会把已核认的标题再打回', () => {
    expect(main).toContain('input.manuallyVerifiedTerms||[]')
  })

  it('确认采用时把人工核认词一并交给主进程留痕', () => {
    expect(app).toContain('manuallyVerifiedTerms:titleManualVerified[selectedTitle]||[]')
  })

  it('核认状态按店铺＋商品落盘，重启后仍在', () => {
    expect(app).toContain('ebayTitleManualVerifyKey')
    expect(app).toContain('readEbayTitleManualVerify')
    expect(app).toContain('saveEbayTitleManualVerify')
    const load = app.slice(app.indexOf('setTitleManualVerified(readEbayTitleManualVerify('), app.indexOf('setTitleManualVerified(readEbayTitleManualVerify(') + 200)
    expect(load).toContain('activeStore.id')
    expect(load).toContain('selectedListing.listingId')
  })

  it('核认可单条勾选与撤销', () => {
    const fn = app.slice(app.indexOf('const toggleTitleManualVerify='), app.indexOf('const toggleTitleManualVerify=') + 600)
    expect(fn).toContain('terms.includes(term)')
    expect(fn).toContain('terms.filter(item=>item!==term)')
    expect(fn).toContain('saveEbayTitleManualVerify(')
  })

  it('卡片与页脚都给出核认按钮，页脚只列尚未核认的词', () => {
    expect(app).toContain('我已核实')
    expect(app).toContain('撤销核认')
    expect(app).toContain('已人工核实：')
    expect(app).toContain('renderTitleManualVerify(variant.title,audit)')
    expect(app).toContain('renderTitleManualVerify(selectedTitle,selectedTitleAudit)')
    expect(app).toContain('selectedTitleAudit?.pendingUnverifiedTerms.length')
  })

  it('核认按钮有专属样式', () => {
    expect(css).toContain('.ebay-title-manual-verify')
  })
})
