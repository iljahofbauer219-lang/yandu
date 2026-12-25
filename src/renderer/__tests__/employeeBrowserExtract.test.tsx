import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, useState, type ReactNode } from 'react'
import { PageFrame } from '../PageFrame'

vi.mock('../AIMessageContent', () => ({ default: () => null }))
vi.mock('../AiEmployeeModelPicker', () => ({ default: () => null }))
vi.mock('../ListingWorkbench', () => ({ default: () => null }))
vi.mock('../WorkbenchSkillConfig', () => ({ default: () => null }))
vi.mock('../ExecutionPanel', () => ({ default: () => null }))
vi.mock('../ProductLibraryDrawer', () => ({
  default: ({ open, onExtract1688 }: { open: boolean; onExtract1688: () => void }) => (
    open ? <button type="button" className="test-drawer-extract" onClick={() => onExtract1688()}>🛒 1688 提取</button> : null
  )
}))

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const domWindow = new Window({ url: 'http://localhost' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
  vi.stubGlobal(name, (domWindow as unknown as Record<string, unknown>)[name])
}
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
vi.stubGlobal('confirm', vi.fn(() => true))
;(domWindow as unknown as Record<string, unknown>).confirm = (globalThis as unknown as Record<string, unknown>).confirm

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

const browserShow = vi.fn(async (_bounds: { x: number; y: number; width: number; height: number }) => undefined)
const browserHide = vi.fn(async () => undefined)
const browserNavigate = vi.fn(async (_url: string) => ({ ok: true }) as { ok: boolean; message?: string })
const extractCurrent = vi.fn(async () => ({ ok: false, message: '未打开详情页' }) as { ok: boolean; message?: string; info?: Record<string, unknown> })
const extractPackageText = vi.fn(async () => ({ combinedText: '' }))

;(domWindow as unknown as Record<string, unknown>).desktop = {
  aiEmployee: {
    models: vi.fn(async () => []),
    onBrowserUrl: vi.fn(() => () => undefined),
    onBrowserLoading: vi.fn(() => () => undefined),
    browserShow,
    browserHide,
    browserNavigate,
    browserBack: vi.fn(async () => undefined),
    browserForward: vi.fn(async () => undefined),
    browserReload: vi.fn(async () => undefined),
    extractCurrent,
    materializeMarkdownReport: vi.fn(async () => ({ materialized: false })),
    cnyUsdRate: vi.fn(async () => null)
  },
  image: { extractPackageText }
}

const { createRoot } = await import('react-dom/client')
const { default: AIEmployee } = await import('../AIEmployee')
type Root = ReturnType<typeof createRoot>

const PRODUCT_LIBRARY_KEY = 'aiEmployee.productLibrary'
const EXTRACTION_STORAGE_KEY = 'yd.aiEmployee.extractedByConversation:v1'

let host: HTMLDivElement
let root: Root

function Shell({ children }: { children: ReactNode }) {
  const [show] = useState(true)
  return <PageFrame show={show}>{children}</PageFrame>
}

beforeEach(async () => {
  vi.useFakeTimers()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
  browserShow.mockClear()
  browserHide.mockClear()
  browserNavigate.mockReset()
  browserNavigate.mockResolvedValue({ ok: true })
  extractCurrent.mockReset()
  extractCurrent.mockResolvedValue({ ok: false, message: '未打开详情页' })
  extractPackageText.mockReset()
  extractPackageText.mockResolvedValue({ combinedText: '' })
  vi.mocked(confirm).mockReset()
  vi.mocked(confirm).mockReturnValue(true)
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  vi.useRealTimers()
})

afterAll(() => {
  vi.unstubAllGlobals()
})

const advance = async (ms: number) => {
  await act(async () => { vi.advanceTimersByTime(ms) })
}

const flush = async () => {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
    await Promise.resolve()
  })
}

const clickEl = async (el: Element | null) => {
  expect(el, '目标元素必须存在').not.toBeNull()
  await act(async () => { (el as HTMLButtonElement).click() })
}

const mountResearcherOnBrowserTab = async () => {
  await act(async () => { root.render(<Shell><AIEmployee position="选品调研员" /></Shell>) })
  await clickEl([...host.querySelectorAll('.ai-employee-tab-bar button')].find(b => b.textContent?.trim() === '商品') || null)
  await advance(70)
}

const toggleText = () => host.querySelector('.ai-employee-browser-toggle')?.textContent?.trim()

const submitAddress = async (value: string) => {
  const input = host.querySelector('input[aria-label="网页地址"]') as HTMLInputElement | null
  expect(input, '地址输入框必须存在').not.toBeNull()
  const setter = Object.getOwnPropertyDescriptor((domWindow as any).HTMLInputElement.prototype, 'value')!.set!
  await act(async () => {
    setter.call(input, value)
    input!.dispatchEvent(new (domWindow as any).Event('input', { bubbles: true }))
  })
  await act(async () => {
    input!.form!.dispatchEvent(new (domWindow as any).Event('submit', { bubbles: true, cancelable: true }))
    await Promise.resolve()
    await Promise.resolve()
  })
  await flush()
}

const openDrawerAndExtract = async () => {
  await clickEl(host.querySelector('button[aria-label="打开商品库"]'))
  await clickEl(host.querySelector('.test-drawer-extract'))
  await flush()
  await advance(1000)
  await flush()
}

const readLibrary = () => JSON.parse(localStorage.getItem(PRODUCT_LIBRARY_KEY) || '[]') as Array<{ title: string; url?: string }>
const browserNoticeText = () => host.querySelector('.ai-employee-browser-notice')?.textContent?.trim() || ''

describe('选品调研员 1688 地址栏导航与视图展开', () => {
  it('收起态地址栏输入回车自动展开浏览器（toggle 变收起）并按边界挂载原生视图', async () => {
    await mountResearcherOnBrowserTab()
    expect(toggleText()).toBe('打开浏览器')

    await submitAddress('detail.1688.com/offer/789.html')
    expect(browserNavigate).toHaveBeenCalledWith('detail.1688.com/offer/789.html')
    expect(toggleText()).toBe('收起浏览器')

    browserShow.mockClear()
    await advance(70)
    expect(browserShow).toHaveBeenCalledTimes(1)
  })

  it('导航返回 ok:false 时在商品页签 .ai-employee-browser-notice 展示原因，再次成功导航后清空', async () => {
    await mountResearcherOnBrowserTab()
    browserNavigate.mockResolvedValueOnce({ ok: false, message: '网页打开失败，请检查网址或网络连接后重试' })

    await submitAddress('https://bad-host.invalid/')
    expect(browserNoticeText()).toContain('网页打开失败')

    await submitAddress('detail.1688.com/offer/1.html')
    expect(browserNoticeText()).toBe('')
  })

  it('提示条出现撑开宿主时不依赖 ResizeObserver 也同步最新 browserShow 边界（锁屏/后台 RO 不派发兜底）', async () => {
    const originalGetRect = domWindow.HTMLElement.prototype.getBoundingClientRect
    const shiftedRect = { x: 68, y: 211, top: 211, left: 68, width: 1372, height: 653, right: 1440, bottom: 864 }
    domWindow.HTMLElement.prototype.getBoundingClientRect = function () {
      if (this.classList.contains('ai-employee-browser-host') && this.parentElement?.querySelector('.ai-employee-browser-notice')) {
        return shiftedRect as unknown as DOMRect
      }
      return HOST_RECT as unknown as DOMRect
    }
    try {
      await mountResearcherOnBrowserTab()
      await submitAddress('detail.1688.com/offer/ok.html')
      expect(toggleText()).toBe('收起浏览器')
      await advance(100)
      browserShow.mockClear()

      browserNavigate.mockResolvedValueOnce({ ok: false, message: '仅支持 http 或 https 网页地址' })
      await submitAddress('javascript:alert(1)')
      expect(browserNoticeText()).toBe('仅支持 http 或 https 网页地址')
      await advance(100)

      expect(browserShow.mock.calls.at(-1)?.[0]).toEqual({
        x: shiftedRect.x,
        y: shiftedRect.y,
        width: shiftedRect.width,
        height: shiftedRect.height
      })
    } finally {
      domWindow.HTMLElement.prototype.getBoundingClientRect = originalGetRect
    }
  })

  it('栏目隐藏（PageFrame show=false）时地址栏回车不绕过 nativeBrowserActive 门禁挂载原生视图', async () => {
    let setPageShow: ((show: boolean) => void) | null = null
    function ControlledShell() {
      const [show, setShow] = useState(true)
      setPageShow = setShow
      return <PageFrame show={show}><AIEmployee position="选品调研员" /></PageFrame>
    }
    await act(async () => { root.render(<ControlledShell />) })
    await clickEl([...host.querySelectorAll('.ai-employee-tab-bar button')].find(b => b.textContent?.trim() === '商品') || null)
    await act(async () => { setPageShow!(false) })
    browserShow.mockClear()

    await submitAddress('detail.1688.com/offer/2.html')
    expect(browserNavigate).toHaveBeenCalledWith('detail.1688.com/offer/2.html')
    expect(toggleText()).toBe('收起浏览器')
    await advance(200)
    expect(browserShow).not.toHaveBeenCalled()
  })
})

describe('商品库抽屉 1688 提取入库真实性', () => {
  it('提取失败时不读 localStorage 残留旧商品入库，不覆盖失败提示为成功', async () => {
    localStorage.setItem(EXTRACTION_STORAGE_KEY, JSON.stringify({
      __draft__: {
        info: { title: '上次残留旧商品', url: 'https://detail.1688.com/offer/old.html', price: '9.90' },
        collapsed: false,
        confirmed: false,
        updatedAt: '2026-01-01T00:00:00.000Z'
      }
    }))
    extractCurrent.mockResolvedValue({ ok: false, message: '请先在「商品」页签的 1688 浏览器中打开商品详情页（1688.com/offer/），再提取' })

    await mountResearcherOnBrowserTab()
    await openDrawerAndExtract()

    expect(readLibrary().length).toBe(0)
    expect(browserNoticeText()).toContain('商品')
    expect(browserNoticeText()).not.toContain('已提取并加入商品库')
  })

  it('已有旧提取卡但当前页面非详情页提取失败：不会把旧商品重复写入商品库', async () => {
    localStorage.setItem(EXTRACTION_STORAGE_KEY, JSON.stringify({
      __draft__: {
        info: { title: '商品A', url: 'https://detail.1688.com/offer/A.html', price: '10' },
        collapsed: false,
        confirmed: true,
        updatedAt: '2026-01-01T00:00:00.000Z'
      }
    }))
    extractCurrent.mockResolvedValue({ ok: false, message: '请先打开商品详情页' })

    await mountResearcherOnBrowserTab()
    await openDrawerAndExtract()

    expect(readLibrary()).toEqual([])
    expect(browserNoticeText()).toBe('请先打开商品详情页')
  })

  it('提取成功但用户取消替换旧商品时：不写商品库，保留取消提示', async () => {
    localStorage.setItem(EXTRACTION_STORAGE_KEY, JSON.stringify({
      __draft__: {
        info: { title: '商品A', url: 'https://detail.1688.com/offer/A.html', price: '10' },
        collapsed: false,
        confirmed: false,
        updatedAt: '2026-01-01T00:00:00.000Z'
      }
    }))
    vi.mocked(confirm).mockReturnValue(false)
    extractCurrent.mockResolvedValue({
      ok: true,
      info: { title: '商品B', url: 'https://detail.1688.com/offer/B.html', price: '20', images: [] }
    })

    await mountResearcherOnBrowserTab()
    await openDrawerAndExtract()

    expect(readLibrary()).toEqual([])
    expect(browserNoticeText()).toBe('已取消替换，当前会话仍保留原商品信息。')
  })

  it('addProductItem 落盘返回 quotaError 时提示商品库写入失败，不谎报已加入', async () => {
    const origSetItem = localStorage.setItem.bind(localStorage)
    const setItemSpy = vi.spyOn(localStorage, 'setItem').mockImplementation((key: string, value: string) => {
      if (key === PRODUCT_LIBRARY_KEY) throw new Error('QuotaExceededError')
      origSetItem(key, value)
    })
    try {
      extractCurrent.mockResolvedValue({
        ok: true,
        info: { title: '新商品B', url: 'https://detail.1688.com/offer/new.html', price: '12.5', images: [] }
      })

      await mountResearcherOnBrowserTab()
      await openDrawerAndExtract()

      expect(setItemSpy.mock.calls.some(call => call[0] === PRODUCT_LIBRARY_KEY)).toBe(true)
      expect(localStorage.getItem(PRODUCT_LIBRARY_KEY)).toBeNull()
      expect(browserNoticeText()).not.toContain('已提取并加入商品库')
      expect(browserNoticeText()).toContain('商品库写入失败')
    } finally {
      setItemSpy.mockRestore()
    }
  })

  it('正常提取成功（含图片 OCR 文本）直接写入商品库并在商品页签提示成功', async () => {
    extractPackageText.mockResolvedValue({ combinedText: '包装袋文字' })
    extractCurrent.mockResolvedValue({
      ok: true,
      info: {
        title: '新款收纳盒',
        url: 'https://detail.1688.com/offer/777.html',
        price: '15.8',
        seller: '测试工厂',
        moq: '10件',
        images: ['https://cbu01.alicdn.com/img/ibank/2026/test.jpg']
      }
    })

    await mountResearcherOnBrowserTab()
    await openDrawerAndExtract()

    const items = readLibrary() as Array<{ title: string; payload?: { imageOcrText?: string } }>
    expect(items.length).toBe(1)
    expect(items[0].title).toBe('新款收纳盒')
    expect(items[0].payload?.imageOcrText).toBe('包装袋文字')
    expect(browserNoticeText()).toContain('已提取并加入商品库')
  })
})

describe('源码接线守卫：去掉 setTimeout 反读 localStorage 假成功', () => {
  it('AIEmployee 的 extractAndSaveToLibrary 不再使用固定 800ms setTimeout 反读状态，渲染商品页签提示条', () => {
    const source = readFileSync(path.resolve(__dirname, '../AIEmployee.tsx'), 'utf8')
    expect(source).not.toContain('}, 800)')
    expect(source).toContain('ai-employee-browser-notice')
    expect(source).toContain('const info = await extract()')
  })
})
