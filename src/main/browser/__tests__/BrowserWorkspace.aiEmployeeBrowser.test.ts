import { describe, expect, it, vi } from 'vitest'

const addChildView = vi.fn()
const removeChildView = vi.fn()

vi.mock('electron', () => {
  class FakeWebContentsView {
    webContents = {
      getURL: () => 'https://www.ebay.com/',
      loadURL: vi.fn(async () => undefined),
      isDestroyed: () => false,
      close: vi.fn(),
      on: () => undefined,
      once: () => undefined,
      setUserAgent: () => undefined,
      getUserAgent: () => 'Mozilla/5.0 Electron/43.0.0',
      setWindowOpenHandler: () => undefined,
      session: { setUserAgent: async () => undefined, webRequest: { onHeadersReceived: () => undefined } }
    }
    setBackgroundColor = () => undefined
    setBounds = vi.fn()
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
  addChildView.mockClear()
  removeChildView.mockClear()
  const attachedViews: any[] = []
  const win = {
    contentView: {
      addChildView: (view: any) => { attachedViews.push(view); addChildView(view) },
      removeChildView: (view: any) => {
        const i = attachedViews.indexOf(view)
        if (i >= 0) attachedViews.splice(i, 1)
        removeChildView(view)
      }
    }
  }
  const shellContents = { send: vi.fn(), on: vi.fn() }
  const ws = new BrowserWorkspace(win as never, shellContents as never) as unknown as Record<string, any>
  return { ws, attachedViews }
}

const bounds = { x: 68, y: 180, width: 1372, height: 684 }

function seedPlatformView(ws: Record<string, any>, id = 'tab-web-1') {
  const view = {
    setBounds: vi.fn(),
    webContents: { getURL: () => 'https://www.ebay.com/', isDestroyed: () => false, loadURL: vi.fn(async () => undefined) }
  }
  ws.detailTabs.set(id, { id, platform: 'web', scopeId: '', view })
  ws.browserVisible = true
  ws.rendererAllowsBrowser = true
  ws.active = 'web'
  ws.activeTabId = id
  return view
}

describe('BrowserWorkspace AI员工 1688 原生视图归属与弹窗抑制', () => {
  it('showAiEmployeeBrowser 独立挂载不占用共享 attached，平台 hide() 不会误摘 1688 视图', () => {
    const { ws, attachedViews } = makeWorkspace()
    ws.showAiEmployeeBrowser(bounds)
    const aiView = ws.aiEmployeeView
    expect(aiView).not.toBeNull()
    expect(attachedViews).toEqual([aiView])
    expect(ws.aiEmployeeAttached).toBe(true)
    expect(ws.attached).toBeNull()

    ws.hide()
    expect(attachedViews).toEqual([aiView])
    expect(ws.aiEmployeeAttached).toBe(true)

    ws.hideAiEmployeeBrowser()
    expect(attachedViews).toEqual([])
    expect(ws.aiEmployeeAttached).toBe(false)
  })

  it('平台 attachView 与 setBounds 不覆盖/缩放 AI 员工视图；显式 hideAiEmployeeBrowser 只摘 1688 不动平台视图', () => {
    const { ws, attachedViews } = makeWorkspace()
    ws.showAiEmployeeBrowser(bounds)
    const aiView = ws.aiEmployeeView
    aiView.setBounds.mockClear()

    const platformView = seedPlatformView(ws)
    attachedViews.push(platformView)
    ws.attached = platformView
    expect(attachedViews).toEqual(expect.arrayContaining([platformView, aiView]))

    ws.setBounds({ x: 10, y: 20, width: 800, height: 500 })
    expect(aiView.setBounds).not.toHaveBeenCalled()

    ws.hideAiEmployeeBrowser()
    expect(attachedViews).not.toContain(aiView)
    expect(attachedViews).toContain(platformView)
  })

  it('平台视图附着时再次 showAiEmployeeBrowser 后，hideAiEmployeeBrowser 仍能可靠摘下 1688 原生视图', () => {
    const { ws, attachedViews } = makeWorkspace()
    const platformView = seedPlatformView(ws)
    ws.attachView(platformView)
    expect(attachedViews).toEqual([platformView])

    ws.showAiEmployeeBrowser(bounds)
    const aiView = ws.aiEmployeeView
    expect(attachedViews).toContain(aiView)

    ws.hideAiEmployeeBrowser()
    expect(attachedViews).not.toContain(aiView)
    expect(attachedViews).toContain(platformView)
    expect(ws.attached).toBe(platformView)
  })

  it('弹窗抑制期间摘下 1688 原生视图且不污染 attached，最后 token 归零恢复，全程 attached 保持 null', () => {
    const { ws, attachedViews } = makeWorkspace()
    ws.showAiEmployeeBrowser(bounds)
    const aiView = ws.aiEmployeeView

    ws.setModalSuppression('m1', true)
    expect(attachedViews).toEqual([])
    expect(ws.aiEmployeeAttached).toBe(false)
    expect(ws.attached).toBeNull()

    ws.showAiEmployeeBrowser(bounds)
    expect(attachedViews).toEqual([])

    ws.setModalSuppression('m1', false)
    expect(attachedViews).toEqual([aiView])
    expect(ws.aiEmployeeAttached).toBe(true)
    expect(ws.attached).toBeNull()
  })

  it('弹窗抑制期间显式 hideAiEmployeeBrowser（如预填切回首页）后，抑制归零不得复活 1688 视图', () => {
    const { ws, attachedViews } = makeWorkspace()
    ws.showAiEmployeeBrowser(bounds)
    ws.setModalSuppression('m', true)

    ws.hideAiEmployeeBrowser()
    ws.setModalSuppression('m', false)

    expect(attachedViews).toEqual([])
    expect(ws.aiEmployeeAttached).toBe(false)
    expect(ws.attached).toBeNull()
  })

  it('平台视图与 AI 员工视图并存时弹窗抑制摘两者并各自恢复，平台 hide() 只取消平台恢复', () => {
    const { ws, attachedViews } = makeWorkspace()
    const platformView = seedPlatformView(ws)
    ws.attachView(platformView)
    ws.showAiEmployeeBrowser(bounds)
    const aiView = ws.aiEmployeeView
    expect(attachedViews).toEqual(expect.arrayContaining([platformView, aiView]))

    ws.setModalSuppression('m', true)
    expect(attachedViews).toEqual([])

    ws.hide()
    ws.setModalSuppression('m', false)
    expect(attachedViews).toEqual([aiView])
    expect(ws.aiEmployeeAttached).toBe(true)
    expect(ws.attached).toBeNull()
  })

  it('切页隐藏弹窗随 PagePortal 卸载（期间 hideAiEmployeeBrowser）后切回重挂弹窗：showAiEmployeeBrowser 在抑制期登记期望，关弹窗后恢复 1688', () => {
    const { ws, attachedViews } = makeWorkspace()
    ws.showAiEmployeeBrowser(bounds)
    const aiView = ws.aiEmployeeView

    ws.setModalSuppression('drawer-1', true)
    ws.hideAiEmployeeBrowser()
    ws.setModalSuppression('drawer-1', false)
    expect(attachedViews).toEqual([])

    ws.setModalSuppression('drawer-2', true)
    ws.showAiEmployeeBrowser(bounds)
    expect(attachedViews).toEqual([])

    ws.setModalSuppression('drawer-2', false)
    expect(attachedViews).toEqual([aiView])
    expect(ws.aiEmployeeAttached).toBe(true)
    expect(ws.attached).toBeNull()
  })
})
