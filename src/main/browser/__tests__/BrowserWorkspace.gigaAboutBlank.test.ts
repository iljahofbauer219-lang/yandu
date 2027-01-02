import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  app: { getPath: () => '', on: () => undefined },
  BaseWindow: class {},
  BrowserWindow: class {},
  WebContentsView: class {},
  WebContents: class {},
  clipboard: { readText: () => '', writeText: () => undefined }
}))

import { BrowserWorkspace } from '../BrowserWorkspace'
import { isGigaCloudPageUrl } from '../../../shared/supplyPlatformSessions'

const wsSource = readFileSync(path.resolve(__dirname, '../BrowserWorkspace.ts'), 'utf8')
type WorkspaceHost = Record<string, unknown>
const prototype = BrowserWorkspace.prototype as unknown as WorkspaceHost
const runEnsure = prototype.runEnsureGigaCloudLogin as (
  this: WorkspaceHost,
  username: string,
  password: string,
  allowAutoLogin: boolean,
  activationVersion: number
) => Promise<{ loginStatus: string; url: string; autoLoginAttempted: boolean; message: string } | null>

function makeHost(initialUrl: string) {
  let currentUrl = initialUrl
  const loadURL = vi.fn(async (url: string) => { currentUrl = url })
  const view = {
    webContents: {
      isDestroyed: () => false,
      getURL: () => currentUrl,
      loadURL,
      session: {
        cookies: {
          get: vi.fn(async () => [
            { name: 'login_flag', value: '1' },
            { name: 'OCSESSID', value: 'sess-1' }
          ])
        }
      }
    }
  }
  const host: WorkspaceHost = {
    supplyViews: new Map([['GIGACLOUD', view]]),
    isActivationCurrent: () => true,
    sleep: async () => undefined,
    inspectGigaCloudLogin: vi.fn(async () => {
      const onGiga = isGigaCloudPageUrl(currentUrl)
      return { status: onGiga ? 'ONLINE' : 'UNKNOWN', message: onGiga ? '大健云仓会话有效，无需重复登录' : '暂时无法确认登录状态，未执行自动登录', url: currentUrl, loginUrl: '' }
    })
  }
  return { host, view, loadURL, getUrl: () => currentUrl }
}

describe('大健云仓会话恢复：about:blank 不凭 cookie 误判在线', () => {
  it('isGigaCloudPageUrl 只认 gigab2b 域 http(s) 页面，排除 about:blank 与其它站', () => {
    expect(isGigaCloudPageUrl('about:blank')).toBe(false)
    expect(isGigaCloudPageUrl('')).toBe(false)
    expect(isGigaCloudPageUrl('https://www.gigab2b.com/')).toBe(true)
    expect(isGigaCloudPageUrl('https://www.gigab2b.com/index.php?route=common/home')).toBe(true)
    expect(isGigaCloudPageUrl('https://1688.com/')).toBe(false)
    expect(isGigaCloudPageUrl('https://evilgigab2b.com/')).toBe(false)
  })

  it('视图停在 about:blank 且 cookie 仍在时：先导航到大健首页，再以真实 gigab2b URL 恢复在线且不重复登录', async () => {
    const { host, loadURL, getUrl } = makeHost('about:blank')
    const result = await runEnsure.call(host, 'u', 'p', false, 3)
    expect(loadURL).toHaveBeenCalledWith('https://www.gigab2b.com/')
    expect(getUrl()).toBe('https://www.gigab2b.com/')
    expect(result).toMatchObject({
      loginStatus: 'ONLINE',
      url: 'https://www.gigab2b.com/',
      autoLoginAttempted: false,
      message: '已恢复原有登录会话，未重复登录'
    })
  })

  it('视图已在真实 gigab2b 内页时：不触发导航顶走，原样保留该页 URL', async () => {
    const inner = 'https://www.gigab2b.com/index.php?route=product/category&path=123'
    const { host, loadURL } = makeHost(inner)
    const result = await runEnsure.call(host, 'u', 'p', true, 4)
    expect(loadURL).not.toHaveBeenCalled()
    expect(result?.url).toBe(inner)
    expect(result?.loginStatus).toBe('ONLINE')
  })

  it('激活版本过期时：不导航并返回 null（保留并发版本取消语义）', async () => {
    const { host, loadURL } = makeHost('about:blank')
    host.isActivationCurrent = () => false
    const result = await runEnsure.call(host, 'u', 'p', false, 9)
    expect(result).toBeNull()
    expect(loadURL).not.toHaveBeenCalled()
  })

  it('源码守卫：cookie 恢复短路前必须先过 isGigaCloudPageUrl(state.url) 闸', () => {
    const start = wsSource.indexOf('private async runEnsureGigaCloudLogin(')
    const end = wsSource.indexOf('const now=Date.now()', start)
    const body = wsSource.slice(start, end)
    expect(start).toBeGreaterThan(0)
    const gateAt = body.indexOf('if(!isGigaCloudPageUrl(state.url))')
    const cookieShortAt = body.indexOf('hasStoredSession&&!explicitLoginPage')
    expect(gateAt).toBeGreaterThan(0)
    expect(cookieShortAt).toBeGreaterThan(gateAt)
    expect(body).toContain("await view.webContents.loadURL('https://www.gigab2b.com/')")
    expect(wsSource).toContain('this.bindViewFavicon(view)')
  })
})
