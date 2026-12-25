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
      session: { setUserAgent: async () => undefined }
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
  const attachedViews: unknown[] = []
  const win = {
    contentView: {
      addChildView: (view: unknown) => { attachedViews.push(view); addChildView(view) },
      removeChildView: (view: unknown) => {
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

function seedAttachedView(ws: Record<string, any>, id = 'tab-ebay-1') {
  const view = {
    setBounds: vi.fn(),
    webContents: { getURL: () => 'https://www.ebay.com/', isDestroyed: () => false, loadURL: vi.fn(async () => undefined) }
  }
  ws.detailTabs.set(id, { id, platform: 'web', scopeId: 'ebay:s1', view })
  ws.browserVisible = true
  ws.rendererAllowsBrowser = true
  ws.active = 'web'
  ws.activeTabId = id
  ;(ws.attachView as (v: unknown) => void)(view)
  expect(ws.attached).toBe(view)
  return view
}

describe('BrowserWorkspace 全局模态弹窗原生视图抑制', () => {
  it('抑制开始立即摘下当前原生视图，抑制期间 show/attachView 不得重新挂载，归零恢复原视图且不重新加载', async () => {
    const { ws, attachedViews } = makeWorkspace()
    const view = seedAttachedView(ws)
    attachedViews.length = 0

    ws.setModalSuppression('m1', true)
    expect(attachedViews).toHaveLength(0)
    expect(ws.attached).toBeNull()
    expect(ws.getModalSuppressionCount()).toBe(1)

    await ws.show('web', 'tab-ebay-1')
    ;(ws.attachView as (v: unknown) => void)(view)
    expect(attachedViews).toHaveLength(0)

    ws.setModalSuppression('m1', false)
    expect(attachedViews).toEqual([view])
    expect(ws.attached).toBe(view)
    expect(view.webContents.loadURL).not.toHaveBeenCalled()
  })

  it('多 token 嵌套：释放部分 token 不恢复，最后一个释放才恢复；重复/未知释放不破坏计数', () => {
    const { ws, attachedViews } = makeWorkspace()
    const view = seedAttachedView(ws)

    ws.setModalSuppression('a', true)
    ws.setModalSuppression('b', true)
    ws.setModalSuppression('a', true)
    expect(ws.getModalSuppressionCount()).toBe(2)

    ws.setModalSuppression('a', false)
    ws.setModalSuppression('unknown', false)
    expect(ws.getModalSuppressionCount()).toBe(1)
    expect(attachedViews).toHaveLength(0)

    ws.setModalSuppression('b', false)
    expect(ws.getModalSuppressionCount()).toBe(0)
    expect(attachedViews).toEqual([view])
  })

  it('抑制期间显式 hide() 后不再自动恢复；抑制前未显示视图时归零也不新拉视图', () => {
    const { ws, attachedViews } = makeWorkspace()
    seedAttachedView(ws)
    ws.setModalSuppression('m', true)
    ws.hide()
    ws.setModalSuppression('m', false)
    expect(attachedViews).toHaveLength(0)
    expect(ws.attached).toBeNull()

    const empty = makeWorkspace()
    empty.ws.setModalSuppression('m', true)
    empty.ws.setModalSuppression('m', false)
    expect(empty.attachedViews).toHaveLength(0)
  })

  it('抑制前视图在弹窗期间被销毁/移除时，归零不得复活；resetModalSuppression 清空全部 token 并恢复存活原视图', () => {
    const { ws, attachedViews } = makeWorkspace()
    seedAttachedView(ws, 't1')
    ws.setModalSuppression('m1', true)
    ws.setModalSuppression('m2', true)
    ws.detailTabs.delete('t1')
    ws.resetModalSuppression()
    expect(ws.getModalSuppressionCount()).toBe(0)
    expect(attachedViews).toHaveLength(0)

    const second = makeWorkspace()
    const view2 = seedAttachedView(second.ws, 't2')
    second.ws.setModalSuppression('x', true)
    second.ws.setModalSuppression('y', true)
    second.ws.resetModalSuppression()
    expect(second.ws.getModalSuppressionCount()).toBe(0)
    expect(second.attachedViews).toEqual([view2])
  })
})
