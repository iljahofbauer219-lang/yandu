import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// 守卫：采集插件网格分支（搜索/店铺卡）回传剥无障碍后缀的网格候选，主进程用 pickEbayGridOriginalTitle
// 定原文并过 80 闸口后才标已验证；不再因 anchor 文本为空整片落 UNVERIFIED_PAGE_TEXT 被闸口拦下。
const workspace = fs.readFileSync(path.resolve(__dirname, '../BrowserWorkspace.ts'), 'utf8')
const contracts = fs.readFileSync(path.resolve(__dirname, '../../../shared/contracts.ts'), 'utf8')

const extractBody = (() => {
  const start = workspace.indexOf('const extract=(anchor,card)=>{')
  return workspace.slice(start, workspace.indexOf('const isResearchPage', start))
})()

describe('采集插件网格分支标题原文优先接线', () => {
  it('网格卡回传剥 .clipped/a11y 后缀的候选四元组', () => {
    expect(workspace).toContain('const a11yFreeText=node=>{')
    expect(workspace).toContain("clone.querySelectorAll('.clipped,[class*=\"clipped\"],[class*=\"a11y\"],[class*=\"visually-hidden\"],[class*=\"sr-only\"]')")
    expect(extractBody).toContain('gridCandidates=anchor?{')
    expect(extractBody).toContain('cardTitleText:a11yFreeText(titleNode)')
    expect(extractBody).toContain('imageAlt:clean(image?.getAttribute(\'alt\'))')
    expect(extractBody).toContain('anchorText:a11yFreeText(anchor)')
    expect(extractBody).toContain('anchorTitleAttribute:clean(anchor?.getAttribute(\'title\'))')
  })

  it('主进程网格候选过共享纯函数与 80 闸口才标已验证，来源 EBAY_STORE_LINK', () => {
    const normalize = workspace.slice(workspace.indexOf('private normalizeEbayPluginTitle'), workspace.indexOf('async startEbayPlugin'))
    expect(normalize).toContain('pickEbayGridOriginalTitle(product.gridCandidates)')
    expect(normalize).toContain('isPlausibleEbayTitle(gridTitle)')
    expect(normalize).toContain("titleSource: 'EBAY_STORE_LINK'")
    expect(normalize).toContain('delete rest.gridCandidates')
  })

  it('契约登记网格候选（可选字段，旧数据兼容）', () => {
    expect(contracts).toContain('gridCandidates?: EbayGridTitleCandidates')
  })
})