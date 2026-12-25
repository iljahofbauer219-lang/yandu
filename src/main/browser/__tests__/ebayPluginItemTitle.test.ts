import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// 守卫：采集插件物品页分支不得再就地信 JSON-LD name（中文态即译文）标 originalTitleVerified；
// 候选回传主进程由共享纯函数 resolveEbayPluginItemTitle 定标题并过 80 字符闸口（2026-12-25 用户口径）。
const workspace = fs.readFileSync(path.resolve(__dirname, '../BrowserWorkspace.ts'), 'utf8')
const contracts = fs.readFileSync(path.resolve(__dirname, '../../../shared/contracts.ts'), 'utf8')

const extractBody = (() => {
  const start = workspace.indexOf('const extract=(anchor,card)=>{')
  return workspace.slice(start, workspace.indexOf('const isResearchPage', start))
})()

const structuredTitleOf = (() => {
  const start = workspace.indexOf('const structuredTitleOf=()=>{')
  return workspace.slice(start, workspace.indexOf('const imageOf', start))
})()

describe('采集插件物品页标题原文优先接线', () => {
  it('物品页分支回传原文候选与机翻标记，不再就地取 JSON-LD 当原文', () => {
    expect(extractBody).toContain('const isItemPage=!anchor&&/\\/itm\\//.test(location.pathname)')
    expect(extractBody).toContain('titleCandidates=isItemPage?{')
    expect(extractBody).toContain("originalOverlayText:clean(document.querySelector('.x-item-title__infoOverlay_content')?.textContent)")
    expect(extractBody).toContain('titleNodePresent:Boolean(document.querySelector(')
    expect(extractBody).toContain('machineTranslated')
    expect(extractBody).toContain("const originalTitleVerified=isItemPage?false:Boolean(linkOriginalTitle)")
    expect(extractBody).toContain("const originalTitle=isItemPage?'':(linkOriginalTitle||fallbackTitle)")
  })

  it('domText 取叶子标题节点，不取整容器拼接串（译文+提示+原文）', () => {
    expect(extractBody).toContain('domText:clean((document.querySelector(\'.x-item-title__mainTitle\')||document.querySelector(\'h1\')||document.querySelector(\'[data-testid="x-item-title"]\'))?.textContent)')
  })

  it('structuredTitleOf 只认 JSON-LD，不再回落带后缀的 og:title', () => {
    expect(structuredTitleOf).toContain('application/ld+json')
    expect(structuredTitleOf).not.toContain('og:title')
  })

  it('主进程用共享纯函数定标题并过 80 字符闸口，候选不落库', () => {
    expect(workspace).toContain('resolveEbayPluginItemTitle(')
    expect(workspace).toContain('isPlausibleEbayTitle(')
    const normalize = workspace.slice(workspace.indexOf('private normalizeEbayPluginTitle'), workspace.indexOf('async startEbayPlugin'))
    expect(normalize).toContain('titleCandidates')
    expect(normalize).toContain('machineTranslated')
    expect(normalize).toContain('delete rest.titleCandidates')
  })

  it('契约登记候选与机翻标记（可选字段，旧数据兼容）', () => {
    expect(contracts).toContain('titleCandidates?: EbayTitleCandidates')
    expect(contracts).toContain('machineTranslated?: boolean')
  })
})