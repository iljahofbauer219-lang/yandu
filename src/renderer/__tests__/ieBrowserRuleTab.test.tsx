import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, useState } from 'react'
import type { BrowserState, BrowserTab } from '../../shared/contracts'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const domWindow = new Window({ url: 'http://localhost' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent']) {
  vi.stubGlobal(name, (domWindow as unknown as Record<string, unknown>)[name])
}
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

class FakeResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', FakeResizeObserver)
;(domWindow as unknown as Record<string, unknown>).ResizeObserver = FakeResizeObserver
domWindow.HTMLElement.prototype.getBoundingClientRect = function () {
  return { x: 0, y: 0, top: 0, left: 0, width: 1280, height: 800, right: 1280, bottom: 800 } as unknown as DOMRect
}

type StateHandler = (next: BrowserState) => void
type TabsHandler = (next: BrowserTab[]) => void

let pushState: StateHandler | null = null
let pushTabs: TabsHandler | null = null

const browserBridge = {
  onState: vi.fn((cb: StateHandler) => {
    pushState = cb
    return () => { if (pushState === cb) pushState = null }
  }),
  onTabs: vi.fn((cb: TabsHandler) => {
    pushTabs = cb
    return () => { if (pushTabs === cb) pushTabs = null }
  }),
  ensureDefaultNav: vi.fn(async () => undefined),
  show: vi.fn(async () => undefined),
  hide: vi.fn(async () => undefined),
  setBounds: vi.fn(async () => undefined),
  getState: vi.fn(async () => null),
  ebayPluginState: vi.fn(async () => ({ active: false, recognizedCount: 0, selectedCount: 0, products: [] }))
}
;(domWindow as unknown as Record<string, unknown>).desktop = { browser: browserBridge }

const { createRoot } = await import('react-dom/client')
const { IEBrowserPanel } = await import('../IEBrowserPanel')
type Root = ReturnType<typeof createRoot>

const portalState = (url: string): BrowserState => ({
  platform: 'ie',
  url,
  title: '砚都跨境导航',
  loading: false,
  canGoBack: false,
  canGoForward: true,
  viewAttached: true
})

let host: HTMLDivElement
let root: Root
let setActiveFn: ((value: boolean) => void) | null = null

function Harness({ onRuleTab }: { onRuleTab: (subTab: string | null) => void }) {
  const [active, setActive] = useState(true)
  setActiveFn = setActive
  return (
    <IEBrowserPanel
      active={active}
      browserFullscreen={false}
      onBrowserSurface={() => undefined}
      onDevRuleTabChange={onRuleTab}
    />
  )
}

beforeEach(async () => {
  pushState = null
  pushTabs = null
  host = domWindow.document.createElement('div') as unknown as HTMLDivElement
  domWindow.document.body.appendChild(host as unknown as Node)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  setActiveFn = null
})

describe('IE浏览 活动网址命中跨境导航站时上报 subTab=nav-portal', () => {
  it('导航站首页/子路径/后台 hash 上报 nav-portal，离开导航站或非精确路径端口域名一律报 null', async () => {
    const spy = vi.fn<(subTab: string | null) => void>()
    await act(async () => { root.render(<Harness onRuleTab={spy} />) })

    await act(async () => { pushState?.(portalState('http://114.55.149.192/nav/')) })
    expect(spy.mock.lastCall?.[0]).toBe('nav-portal')

    await act(async () => { pushState?.(portalState('http://114.55.149.192/nav')) })
    expect(spy.mock.lastCall?.[0]).toBe('nav-portal')

    await act(async () => { pushState?.(portalState('http://114.55.149.192/nav/#/admin')) })
    expect(spy.mock.lastCall?.[0]).toBe('nav-portal')

    for (const nonPortal of [
      'https://www.ebay.com/',
      'http://114.55.149.192/nav-api/health',
      'http://114.55.149.192:8080/nav/',
      'http://114.55.149.192/web/',
      'http://example.com/nav/',
      'about:blank'
    ]) {
      await act(async () => { pushState?.(portalState(nonPortal)) })
      expect(spy.mock.lastCall?.[0], `URL ${nonPortal} 不应判为导航站`).toBeNull()
    }
  })

  it('页面切到后台 active=false 或组件卸载时清空 subTab，不污染其它页面的开发规则解析', async () => {
    const spy = vi.fn<(subTab: string | null) => void>()
    await act(async () => { root.render(<Harness onRuleTab={spy} />) })
    await act(async () => { pushState?.(portalState('http://114.55.149.192/nav/')) })
    expect(spy.mock.lastCall?.[0]).toBe('nav-portal')

    await act(async () => { setActiveFn?.(false) })
    expect(spy.mock.lastCall?.[0]).toBeNull()

    await act(async () => { setActiveFn?.(true) })
    expect(spy.mock.lastCall?.[0]).toBe('nav-portal')

    await act(async () => { root.unmount() })
    expect(spy.mock.lastCall?.[0]).toBeNull()
    root = createRoot(host)
  })
})
