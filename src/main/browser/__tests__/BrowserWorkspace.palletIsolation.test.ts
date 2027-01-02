import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  BaseWindow: class {},
  BrowserWindow: class {},
  WebContentsView: class {},
  WebContents: class {},
  clipboard: { readText: () => '', writeText: () => undefined }
}))

import { BrowserWorkspace } from '../BrowserWorkspace'

type WorkspaceHost = Record<string, unknown>
const prototype = BrowserWorkspace.prototype as unknown as WorkspaceHost
const source = readFileSync(path.resolve(process.cwd(), 'src/main/browser/BrowserWorkspace.ts'), 'utf8')
const countOf = (needle: string) => source.split(needle).length - 1

describe('货盘浏览器按平台隔离（开页归属与跨域转通用）', () => {
  it('openTab 支持非激活开页（通用浏览器收留跨域链接不抢视图）', () => {
    expect(source).toContain('async openTab(platform: Platform, url: string, initialTitle?: string, group?: string, activate = true)')
    expect(source).toContain('if (activate) {')
  })

  it('openTab 与 newTab 的 window-open/将导航均接货盘归属闸', () => {
    expect(countOf("const disposition = palletNavigationTarget(nextUrl, platform === 'web' ? group : undefined)")).toBeGreaterThanOrEqual(4)
    expect(countOf("if (disposition === 'own') void this.openTab(platform, nextUrl, undefined, group)")).toBeGreaterThanOrEqual(2)
    expect(countOf("else if (disposition === 'general') this.openInGeneralBrowser(nextUrl)")).toBeGreaterThanOrEqual(2)
    expect(countOf("if (disposition === 'general') { event.preventDefault(); this.openInGeneralBrowser(nextUrl); return }")).toBeGreaterThanOrEqual(2)
  })

  it('货盘页签锁定本平台登记域（地址栏 navigate 复用 domains 闸）', () => {
    expect(countOf("const ownDomains = platform === 'web' && group ? platformDomainsForCode(group) : []")).toBeGreaterThanOrEqual(2)
    expect(countOf('if (ownDomains.length) tab.domains = ownDomains')).toBeGreaterThanOrEqual(2)
  })

  it('跨域链接开 IE浏览 通用页签且不激活', () => {
    expect(source).toContain('private openInGeneralBrowser(url: string)')
    expect(source).toContain("this.openTab('ie', url, undefined, undefined, false)")
  })

  it('openInGeneralBrowser 行为：以非激活参数转 ie 通用页签', async () => {
    const openTab = vi.fn(async () => 'general-tab-id')
    const host: WorkspaceHost = { openTab }
    const method = prototype.openInGeneralBrowser as (url: string) => void
    method.call(host, 'https://example.com/')
    expect(openTab).toHaveBeenCalledWith('ie', 'https://example.com/', undefined, undefined, false)
  })

  it('货盘页签地址栏跨平台域名被拒，本平台域名放行', async () => {
    const loadURL = vi.fn(async () => undefined)
    const view = { webContents: { loadURL, isDestroyed: () => false, getURL: () => 'https://www.saleyee.com/' } }
    const host: WorkspaceHost = {
      detailTabs: new Map([['t1', { id: 't1', platform: 'web', group: 'SALEYEE_NA', domains: ['saleyee.com'], view }]]),
      activeTabId: 't1',
      emitTabs: () => undefined,
      emitState: () => undefined,
      getCurrentView: () => view,
      isAllowedUrl: prototype.isAllowedUrl
    }
    const navigate = prototype.navigate as (platform: string, rawUrl: string) => Promise<void>
    expect(() => navigate.call(host, 'web', 'https://www.gigab2b.com/')).toThrow('当前标签只允许访问对应平台域名')
    await expect(navigate.call(host, 'web', 'https://www.saleyee.com/goods-p1.html')).resolves.toBeUndefined()
    expect(loadURL).toHaveBeenCalledWith('https://www.saleyee.com/goods-p1.html')
  })
})