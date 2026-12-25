import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, useState } from 'react'
import { PageFrame } from '../PageFrame'

vi.mock('../AIMessageContent', () => ({ default: () => null }))
vi.mock('../AiEmployeeModelPicker', () => ({ default: () => null }))
vi.mock('../ListingWorkbench', () => ({ default: () => null }))
vi.mock('../WorkbenchSkillConfig', () => ({ default: () => null }))
vi.mock('../ProductLibraryDrawer', () => ({ default: () => null }))
vi.mock('../ExecutionPanel', () => ({ default: () => null }))

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const domWindow = new Window({ url: 'http://localhost' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
  vi.stubGlobal(name, (domWindow as unknown as Record<string, unknown>)[name])
}
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

const HOST_RECT = { x: 68, y: 180, top: 180, left: 68, width: 1372, height: 684, right: 1440, bottom: 864 }

class FakeResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', FakeResizeObserver)
;(domWindow as unknown as Record<string, unknown>).ResizeObserver = FakeResizeObserver
domWindow.HTMLElement.prototype.scrollIntoView = () => undefined
domWindow.HTMLElement.prototype.getBoundingClientRect = function () {
  return HOST_RECT as unknown as DOMRect
}

const browserShow = vi.fn(async () => undefined)
const browserHide = vi.fn(async () => undefined)
;(domWindow as unknown as Record<string, unknown>).desktop = {
  aiEmployee: {
    models: vi.fn(async () => []),
    onBrowserUrl: vi.fn(() => () => undefined),
    onBrowserLoading: vi.fn(() => () => undefined),
    browserShow,
    browserHide,
    materializeMarkdownReport: vi.fn(async () => ({ materialized: false })),
    cnyUsdRate: vi.fn(async () => null)
  }
}

const { createRoot } = await import('react-dom/client')
const { default: AIEmployee } = await import('../AIEmployee')
type Root = ReturnType<typeof createRoot>

let host: HTMLDivElement
let root: Root
let setPageShow: ((show: boolean) => void) | null = null

function KeepAliveShell({ position = '选品调研员' }: { position?: string }) {
  const [show, setShow] = useState(true)
  setPageShow = setShow
  return (
    <PageFrame show={show}>
      <AIEmployee position={position} />
    </PageFrame>
  )
}

beforeEach(async () => {
  vi.useFakeTimers()
  localStorage.clear()
  sessionStorage.clear()
  browserShow.mockClear()
  browserHide.mockClear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  setPageShow = null
  vi.useRealTimers()
})

afterAll(() => {
  vi.unstubAllGlobals()
})

const mountResearcher = async (position = '选品调研员') => {
  await act(async () => { root.render(<KeepAliveShell position={position} />) })
}

const clickEl = async (el: Element | null) => {
  expect(el, '目标按钮必须存在').not.toBeNull()
  await act(async () => { (el as HTMLButtonElement).click() })
}

const clickTab = async (label: string) => {
  const btn = [...host.querySelectorAll('.ai-employee-tab-bar button')].find(b => b.textContent?.trim() === label) || null
  await clickEl(btn)
}

const clickToggle = async () => {
  await clickEl(host.querySelector('.ai-employee-browser-toggle'))
}

const advance = async (ms: number) => {
  await act(async () => { vi.advanceTimersByTime(ms) })
}

const setPageVisible = async (show: boolean) => {
  await act(async () => { setPageShow!(show) })
}

const toggleText = () => host.querySelector('.ai-employee-browser-toggle')?.textContent?.trim()

const openNativeBrowser = async () => {
  await clickTab('商品')
  await clickToggle()
  await advance(70)
}

describe('AI员工 选品调研员 1688 原生视图显隐门禁', () => {
  it('baseline: 商品页签内打开浏览器按 60ms 对齐 browserShow', async () => {
    await mountResearcher()
    await clickTab('商品')
    await advance(70)
    expect(browserShow).not.toHaveBeenCalled()

    await clickToggle()
    expect(toggleText()).toBe('收起浏览器')
    expect(browserShow).not.toHaveBeenCalled()
    await advance(70)
    expect(browserShow).toHaveBeenCalledTimes(1)
    expect(browserShow).toHaveBeenLastCalledWith({ x: HOST_RECT.x, y: HOST_RECT.y, width: HOST_RECT.width, height: HOST_RECT.height })
  })

  it('页面切到隐藏（PageFrame show=false）立即 browserHide，隐藏期间 resize 不重挂，切回可见自动恢复', async () => {
    await mountResearcher()
    await openNativeBrowser()
    browserShow.mockClear()
    browserHide.mockClear()

    await setPageVisible(false)
    expect(browserHide).toHaveBeenCalled()

    browserShow.mockClear()
    await act(async () => { window.dispatchEvent(new domWindow.Event('resize')) })
    await advance(200)
    expect(browserShow).not.toHaveBeenCalled()

    browserHide.mockClear()
    await setPageVisible(true)
    expect(toggleText()).toBe('收起浏览器')
    expect(browserShow).not.toHaveBeenCalled()
    await advance(70)
    expect(browserShow).toHaveBeenCalledTimes(1)
  })

  it('切离商品页签到对话立即 browserHide，browserVisible 内存保留期间 resize 也不得把原生视图挂到非浏览器页签', async () => {
    await mountResearcher()
    await openNativeBrowser()
    browserShow.mockClear()
    browserHide.mockClear()

    await clickTab('对话')
    expect(browserHide).toHaveBeenCalled()
    expect(toggleText()).toBe('收起浏览器')

    browserShow.mockClear()
    await act(async () => { window.dispatchEvent(new domWindow.Event('resize')) })
    await advance(200)
    expect(browserShow).not.toHaveBeenCalled()
  })

  it('打开后 60ms 内切离页签或切走页面，延时 browserShow 被取消不补挂', async () => {
    await mountResearcher()
    await clickTab('商品')
    await clickToggle()
    expect(browserShow).not.toHaveBeenCalled()

    await clickTab('对话')
    await advance(200)
    expect(browserShow).not.toHaveBeenCalled()
    expect(browserHide).toHaveBeenCalled()

    browserShow.mockClear()
    browserHide.mockClear()
    await clickTab('商品')
    await clickToggle()
    await setPageVisible(false)
    await advance(200)
    expect(browserShow).not.toHaveBeenCalled()
  })

  it('收起浏览器后隐藏再切回不自动打开原生视图', async () => {
    await mountResearcher()
    await openNativeBrowser()
    await clickToggle()
    expect(toggleText()).toBe('打开浏览器')
    await advance(100)
    expect(browserHide).toHaveBeenCalled()

    browserShow.mockClear()
    await setPageVisible(false)
    await setPageVisible(true)
    await advance(200)
    expect(browserShow).not.toHaveBeenCalled()
  })

  it('非选品调研员岗位（知识库守卫）不渲染商品页签且从不调用 browserShow', async () => {
    await mountResearcher('知识库守卫')
    await advance(200)
    expect([...host.querySelectorAll('.ai-employee-tab-bar button')].some(b => b.textContent?.trim() === '商品')).toBe(false)
    expect(browserShow).not.toHaveBeenCalled()
  })
})

describe('源码接线守卫', () => {
  it('AIEmployee 接入 PageVisibilityContext 并以 nativeBrowserActive 统一驱动显隐', () => {
    const source = readFileSync(path.resolve(__dirname, '../AIEmployee.tsx'), 'utf8')
    expect(source).toContain("import { PageVisibilityContext } from './PageFrame'")
    expect(source).toContain('useContext(PageVisibilityContext)')
    expect(source).toContain("const nativeBrowserActive = showBrowserTab && pageVisible && activeTab === 'browser' && browserVisible")
    expect(source).toContain('}, [nativeBrowserActive])')
    expect(source).not.toContain('visibleRef.current = browserVisible')
  })
})
