import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ views: [] as any[] }))

vi.mock('electron', () => {
  class FakeWebContentsView {
    webContents = {
      getURL: vi.fn(() => ''),
      loadURL: vi.fn(async () => undefined),
      reload: vi.fn(),
      isDestroyed: vi.fn(() => false),
      isLoading: vi.fn(() => false),
      close: vi.fn(),
      on: vi.fn(),
      once: vi.fn(),
      setUserAgent: vi.fn(),
      getUserAgent: vi.fn(() => 'Mozilla/5.0 Electron/43.0.0'),
      setWindowOpenHandler: vi.fn(),
      executeJavaScript: vi.fn(async () => ({ ok: true })),
      navigationHistory: {
        canGoBack: vi.fn(() => true),
        goBack: vi.fn(),
        canGoForward: vi.fn(() => true),
        goForward: vi.fn()
      },
      session: { setUserAgent: async () => undefined, webRequest: { onHeadersReceived: () => undefined } }
    }
    setBackgroundColor = vi.fn()
    setBounds = vi.fn()
    constructor() {
      mocks.views.push(this)
    }
  }
  return {
    app: { on: () => undefined },
    BaseWindow: class {},
    BrowserWindow: class {},
    WebContentsView: FakeWebContentsView,
    WebContents: class {},
    clipboard: { readText: () => '', writeText: () => undefined }
  }
})

import { BrowserWorkspace } from '../BrowserWorkspace'

function makeWorkspace() {
  mocks.views.length = 0
  const attachedViews: any[] = []
  const win = {
    contentView: {
      addChildView: (view: any) => {
        if (!attachedViews.includes(view)) attachedViews.push(view)
      },
      removeChildView: (view: any) => {
        const i = attachedViews.indexOf(view)
        if (i >= 0) attachedViews.splice(i, 1)
      }
    }
  }
  const shellContents = { send: vi.fn(), on: vi.fn() }
  const ws = new BrowserWorkspace(win as never, shellContents as never) as unknown as Record<string, any>
  return { ws, attachedViews }
}

const bounds = { x: 68, y: 180, width: 1372, height: 684 }

const rejectingLoad = (message: string) => vi.fn(() => {
  const promise = Promise.reject(new Error(message))
  promise.catch(() => undefined)
  return promise
})

describe('BrowserWorkspace AI员工 1688 导航与视图惰性生命周期', () => {
  it('视图未创建时 back/forward/reload/getUrl/extract 不隐式实例化原生视图，提取提示指向商品页签', async () => {
    const { ws } = makeWorkspace()
    expect(ws.aiEmployeeView).toBeNull()

    ws.aiEmployeeBack()
    ws.aiEmployeeForward()
    ws.aiEmployeeReload()
    expect(ws.aiEmployeeGetUrl()).toBe('')
    const extracted = await ws.aiEmployeeExtractInfo()
    expect(extracted.ok).toBe(false)
    expect(extracted.message).toContain('商品')
    expect(extracted.message).not.toContain('右侧浏览器')

    expect(ws.aiEmployeeView).toBeNull()
    expect(mocks.views.length).toBe(0)
  })

  it('aiEmployeeNavigate 补全协议并 trim；拒绝 javascript:/file: 等非 http(s) 协议与非法 URL 且不调用 loadURL', async () => {
    const { ws } = makeWorkspace()
    ws.showAiEmployeeBrowser(bounds)
    const view = ws.aiEmployeeView
    view.webContents.getURL.mockReturnValue('https://www.1688.com/')
    view.webContents.loadURL.mockClear()

    const okRes = await ws.aiEmployeeNavigate('  detail.1688.com/offer/123.html  ')
    expect(okRes).toMatchObject({ ok: true })
    expect(view.webContents.loadURL).toHaveBeenCalledWith('https://detail.1688.com/offer/123.html')

    view.webContents.loadURL.mockClear()
    for (const bad of ['javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,hi', 'about:blank', 'https://']) {
      const res = await ws.aiEmployeeNavigate(bad)
      expect(res, `应拒绝 ${bad}`).toMatchObject({ ok: false })
      expect(typeof res.message).toBe('string')
    }
    expect(view.webContents.loadURL).not.toHaveBeenCalled()
  })

  it('aiEmployeeNavigate loadURL 拒绝时捕获返回 ok:false 不向上抛；ERR_ABORTED 视为取消不报失败', async () => {
    const { ws } = makeWorkspace()
    ws.showAiEmployeeBrowser(bounds)
    const view = ws.aiEmployeeView
    view.webContents.getURL.mockReturnValue('https://www.1688.com/')

    view.webContents.loadURL = rejectingLoad('net::ERR_NAME_NOT_RESOLVED')
    const failRes = await ws.aiEmployeeNavigate('https://nonexistent-host.invalid/')
    expect(failRes).toMatchObject({ ok: false })
    expect(failRes.message).toBeTruthy()

    view.webContents.loadURL = rejectingLoad('ERR_ABORTED (-3) loading \'https://detail.1688.com/offer/1.html\'')
    const abortedRes = await ws.aiEmployeeNavigate('https://detail.1688.com/offer/2.html')
    expect(abortedRes).toMatchObject({ ok: true })
  })

  it('收起态先 navigate 后 60ms showAiEmployeeBrowser：目标 URL 尚未 commit 时不得被默认首页覆盖', async () => {
    const { ws } = makeWorkspace()
    const navRes = await ws.aiEmployeeNavigate('detail.1688.com/offer/456.html')
    expect(navRes).toMatchObject({ ok: true })

    const view = ws.aiEmployeeView
    expect(view).not.toBeNull()
    view.webContents.getURL.mockReturnValue('')

    ws.showAiEmployeeBrowser(bounds)
    expect(ws.aiEmployeeAttached).toBe(true)
    expect(view.webContents.loadURL).toHaveBeenCalledTimes(1)
    expect(view.webContents.loadURL).toHaveBeenNthCalledWith(1, 'https://detail.1688.com/offer/456.html')
  })

  it('baseline: 从未导航时 showAiEmployeeBrowser 加载 1688 默认首页一次，重复 show 不重复加载', () => {
    const { ws } = makeWorkspace()
    ws.showAiEmployeeBrowser(bounds)
    const view = ws.aiEmployeeView
    expect(view.webContents.loadURL).toHaveBeenCalledTimes(1)
    expect(view.webContents.loadURL).toHaveBeenCalledWith('https://www.1688.com/')

    view.webContents.getURL.mockReturnValue('https://www.1688.com/')
    ws.showAiEmployeeBrowser(bounds)
    expect(view.webContents.loadURL).toHaveBeenCalledTimes(1)
  })

  it('源码守卫：AI 员工浏览器区块无裸 void loadURL 且包含 ERR_ABORTED 容错', () => {
    const source = readFileSync(path.resolve(__dirname, '../BrowserWorkspace.ts'), 'utf8')
    const start = source.indexOf('// ---------- AI员工工作台内嵌浏览器')
    const end = source.indexOf('// ---------- Amazon 竞品链接')
    expect(start).toBeGreaterThan(-1)
    expect(end).toBeGreaterThan(start)
    const section = source.slice(start, end)
    expect(section).not.toMatch(/void\s+[^\n]*\.loadURL\(/)
    expect(section).toContain('ERR_ABORTED')
  })
})
