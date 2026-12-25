import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 目录同步网格卡标题守卫：eBay 卡片标题节点把原文与无障碍后缀拼在一起
 * （<span class="su-styled-text primary default">原文</span><span class="clipped">在新窗口或标签中打开</span>），
 * 旧实现按「最长候选优先」取标题节点 textContent，实测产出 86–90 字符的中文后缀标题并被无条件标为已验证。
 * 现在页面脚本只回传候选（已剥无障碍后缀），主进程用共享纯函数定标题并按 80 字符上限过滤。
 */
const ws = readFileSync(path.join(__dirname, '..', '..', '..', 'main', 'browser', 'BrowserWorkspace.ts'), 'utf8')

describe('readEbayDirectoryProducts · 网格卡标题只取原文', () => {
  const start = ws.indexOf('async readEbayDirectoryProducts(')
  const body = ws.slice(start, ws.indexOf('private async inspectGigaCloudLogin(', start))

  it('页面脚本剥掉无障碍后缀并回传候选，不再按最长候选取标题', () => {
    expect(start).toBeGreaterThan(-1)
    expect(body).toContain("clone.querySelectorAll('.clipped,")
    expect(body).toContain('a11yFreeText(card.querySelector(')
    expect(body).toContain('const titleCandidates={cardTitleText:')
    expect(body).not.toContain('titleCandidates.sort((a,b)=>b.length-a.length)[0]')
    expect(body).not.toContain('const title=titleCandidates')
  })

  it('主进程侧用共享纯函数定标题，标题不可信即跳过该商品', () => {
    expect(ws).toContain("import { isPlausibleEbayTitle, pickEbayGridOriginalTitle, pickEbayOriginalTitle, resolveEbayPluginItemTitle } from '../../shared/ebayOriginalTitle'")
    expect(body).toContain('const title=pickEbayGridOriginalTitle(titleCandidates)')
    expect(body).toContain('if(!title)continue')
    expect(body).toContain("originalTitle:title,translatedTitle:'',originalTitleVerified:true,titleSource:'EBAY_STORE_LINK'")
  })
})
