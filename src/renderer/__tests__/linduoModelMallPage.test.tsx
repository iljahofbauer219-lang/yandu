import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { LinduoModelMallPage } from '../LinduoModelMallPage'
import type { LinduoModelPricing } from '../../shared/contracts'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)

const permState = vi.hoisted(() => ({ isAdmin: true }))

vi.mock('../serverApi', () => ({
  getTokens: () => ({ accessToken: 'test-access-token', refreshToken: 'test-refresh-token' }),
  hasPermission: () => permState.isAdmin
}))

vi.mock('../SessionGate', () => ({
  useSession: () => ({ profile: { id: 'u1', name: '测试成员' } })
}))

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const api = {
  llmKeysList: vi.fn(),
  listPricing: vi.fn(),
  getStatus: vi.fn(),
  refreshPricing: vi.fn()
}

function makePricing(modelId: string, inputPrice: number, overrides: Partial<LinduoModelPricing> = {}): LinduoModelPricing {
  return {
    modelId,
    vendor: 'openai',
    inputPrice,
    outputPrice: inputPrice * 2,
    cachePrice: null,
    currency: 'USD',
    billingType: 'TOKEN',
    pricePerUnit: null,
    unitLabel: '1M tokens',
    fetchedAt: '2026-12-26T01:00:00.000Z',
    stale: false,
    ...overrides
  }
}

let host: HTMLDivElement
let root: Root
const onBack = vi.fn()
const onOpenLlmKeys = vi.fn()
const onOpenLinduo = vi.fn()

const flush = async () => {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
    await new Promise(resolve => setTimeout(resolve, 0))
    await Promise.resolve()
  })
}

const mount = async () => {
  await act(async () => {
    root.render(<LinduoModelMallPage onBack={onBack} onOpenLlmKeys={onOpenLlmKeys} onOpenLinduo={onOpenLinduo} />)
  })
  await flush()
}

const refreshBtn = () =>
  Array.from(document.querySelectorAll('.linduo-mall-toolbar-actions button')).find(
    b => b.textContent === '立即抓取价格' || b.textContent === '抓取中…'
  ) as HTMLButtonElement

const errorBanner = () => document.querySelector('.linduo-mall-pricing-error')?.textContent ?? null
const metaText = () => document.querySelector('.linduo-mall-pricing-meta')?.textContent ?? null

const cardFor = (modelId: string) =>
  Array.from(document.querySelectorAll('.linduo-mall-card')).find(c => c.querySelector('code')?.textContent === modelId) as HTMLElement

const clickRefresh = async () => {
  await act(async () => { refreshBtn().click() })
  await flush()
}

beforeEach(() => {
  const dom = new Window({ url: 'http://localhost' })
  dom.innerWidth = 1440
  for (const name of ['window', 'document', 'HTMLElement', 'HTMLImageElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
    vi.stubGlobal(name, (dom as unknown as Record<string, unknown>)[name])
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  permState.isAdmin = true
  onBack.mockReset()
  onOpenLlmKeys.mockReset()
  onOpenLinduo.mockReset()

  api.llmKeysList.mockReset().mockResolvedValue([{ id: 'linduo', configured: true }])
  api.listPricing.mockReset().mockResolvedValue({
    items: [makePricing('gpt-5.6-luna', 2.5)],
    refreshedAt: '2026-12-26T01:00:00.000Z',
    allStale: false
  })
  api.getStatus.mockReset().mockResolvedValue({ loggedIn: true, expiresAt: null, username: 'zero-user' })
  api.refreshPricing.mockReset().mockResolvedValue({
    ok: true,
    count: 1,
    refreshedAt: '2026-12-26T02:00:00.000Z',
    fromFallback: false
  })

  ;(window as unknown as Record<string, unknown>).desktop = {
    llmKeys: { list: api.llmKeysList },
    linduoLogin: {
      listPricing: api.listPricing,
      getStatus: api.getStatus,
      refreshPricing: api.refreshPricing
    }
  }

  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('LinduoModelMallPage 价格抓取状态机与错误文案（hq-linduo-mall L22/L33/L41-L44）', () => {
  it('在途抓取互斥且价格/登录态重拉全部完成后才解锁按钮，重拉期间强制点击不发第二笔抓取', async () => {
    await mount()
    expect(refreshBtn().textContent).toBe('立即抓取价格')
    expect(refreshBtn().disabled).toBe(false)
    expect(metaText()).toContain('价格更新于')

    const refreshDeferred = deferred<unknown>()
    const reloadDeferred = deferred<unknown>()
    api.refreshPricing.mockReturnValueOnce(refreshDeferred.promise)
    api.listPricing.mockReset()
      .mockReturnValueOnce(reloadDeferred.promise)
      .mockResolvedValue({ items: [makePricing('gpt-5.6-luna', 8)], refreshedAt: '2026-12-26T02:05:00.000Z', allStale: false })

    await clickRefresh()
    expect(refreshBtn().textContent).toBe('抓取中…')
    expect(refreshBtn().disabled).toBe(true)
    expect(api.refreshPricing).toHaveBeenCalledTimes(1)

    await act(async () => {
      refreshDeferred.resolve({ ok: true, count: 1, refreshedAt: '2026-12-26T02:00:00.000Z', fromFallback: false })
    })
    await flush()

    expect(refreshBtn().textContent).toBe('抓取中…')
    expect(refreshBtn().disabled).toBe(true)

    await act(async () => {
      refreshBtn().disabled = false
      refreshBtn().click()
    })
    await flush()
    expect(api.refreshPricing).toHaveBeenCalledTimes(1)

    await act(async () => {
      reloadDeferred.resolve({ items: [makePricing('gpt-5.6-luna', 8)], refreshedAt: '2026-12-26T02:05:00.000Z', allStale: false })
    })
    await flush()

    expect(refreshBtn().textContent).toBe('立即抓取价格')
    expect(refreshBtn().disabled).toBe(false)
    expect(cardFor('gpt-5.6-luna').textContent).toContain('$8.00')
    expect(api.refreshPricing).toHaveBeenCalledTimes(1)
  })

  it('首载 listPricing 慢响应迟到成功或迟到失败均不覆盖/清空手动刷新已加载的新价格', async () => {
    const firstMountSlow = deferred<unknown>()
    api.listPricing.mockReset()
      .mockReturnValueOnce(firstMountSlow.promise)
      .mockResolvedValueOnce({ items: [makePricing('gpt-5.6-luna', 8)], refreshedAt: '2026-12-26T03:00:00.000Z', allStale: false })
    await mount()
    expect(api.listPricing).toHaveBeenCalledTimes(1)

    await clickRefresh()
    expect(api.listPricing).toHaveBeenCalledTimes(2)
    expect(cardFor('gpt-5.6-luna').textContent).toContain('$8.00')

    await act(async () => {
      firstMountSlow.resolve({ items: [makePricing('gpt-5.6-luna', 2.5)], refreshedAt: '2026-12-26T01:00:00.000Z', allStale: false })
    })
    await flush()
    expect(cardFor('gpt-5.6-luna').textContent).toContain('$8.00')

    await act(async () => { root.unmount() })
    host.remove()
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)

    const secondMountSlow = deferred<unknown>()
    api.listPricing.mockReset()
      .mockReturnValueOnce(secondMountSlow.promise)
      .mockResolvedValueOnce({ items: [makePricing('gpt-5.6-luna', 8)], refreshedAt: '2026-12-26T05:00:00.000Z', allStale: false })
    await mount()
    expect(api.listPricing).toHaveBeenCalledTimes(1)
    await clickRefresh()
    expect(api.listPricing).toHaveBeenCalledTimes(2)
    expect(cardFor('gpt-5.6-luna').textContent).toContain('$8.00')

    await act(async () => { secondMountSlow.reject(new Error('late failure from old request')) })
    await flush()
    expect(cardFor('gpt-5.6-luna').textContent).toContain('$8.00')
    expect(cardFor('gpt-5.6-luna').textContent).not.toContain('— 暂无价格 —')
  })

  it('IPC 包装超时/网络失败/纯英文内部错按分层映射为中文，ok:false 中文原因去重抓取失败前缀且不谎报成功', async () => {
    await mount()

    api.refreshPricing.mockRejectedValueOnce(
      new Error("Error invoking remote method 'linduo-pricing:refresh': AbortError: This operation was aborted")
    )
    await clickRefresh()
    expect(errorBanner()).toBe('价格抓取失败：抓取超时（超过 3 分钟未完成），请稍后重试')
    expect(errorBanner()).not.toContain('Error invoking')
    expect(errorBanner()).not.toContain('aborted')

    api.refreshPricing.mockRejectedValueOnce(
      new Error("Error invoking remote method 'linduo-pricing:refresh': TypeError: fetch failed")
    )
    await clickRefresh()
    expect(errorBanner()).toBe('价格抓取失败：无法连接服务器')

    api.refreshPricing.mockRejectedValueOnce(
      new Error("Error invoking remote method 'linduo-pricing:refresh': Error: Internal Server Error")
    )
    await clickRefresh()
    expect(errorBanner()).toBe('价格抓取失败：抓取失败')

    api.listPricing.mockResolvedValue({
      items: [makePricing('gpt-5.6-luna', 2.5, { stale: true })],
      refreshedAt: '2026-12-26T01:00:00.000Z',
      allStale: true
    })
    api.refreshPricing.mockResolvedValueOnce({
      ok: false,
      count: 28,
      error: '抓取失败：无可用登录态（未保存 cookie），请先在模型商城完成零度API 登录',
      fromFallback: true
    })
    await clickRefresh()
    expect(errorBanner()).toBe('价格抓取失败：无可用登录态（未保存 cookie），请先在模型商城完成零度API 登录')
    expect(errorBanner()).not.toContain('价格抓取失败：抓取失败')
    expect(metaText()).toContain('⚠️ 上次抓取失败，展示陈旧价 · ')
    expect(metaText()).not.toContain('价格更新于')

    api.refreshPricing.mockResolvedValueOnce({ ok: false, error: '' })
    await clickRefresh()
    expect(errorBanner()).toBe('价格抓取失败：抓取失败')

    api.refreshPricing.mockResolvedValueOnce({ ok: true, count: 28, refreshedAt: '2026-12-26T05:00:00.000Z', fromFallback: false })
    await clickRefresh()
    expect(errorBanner()).toBeNull()
  })

  it('DB 无行返回兜底 stale 价格且 refreshedAt 为 null 时顶部仍展示陈旧价警示且不伪造 Invalid Date', async () => {
    api.listPricing.mockResolvedValue({
      items: [makePricing('gpt-5.6-luna', 0.05, { stale: true })],
      refreshedAt: null,
      allStale: false
    })
    await mount()
    expect(metaText()).not.toBeNull()
    expect(metaText()).toContain('⚠️ 上次抓取失败，展示陈旧价')
    expect(metaText()).not.toContain('Invalid Date')
    expect(metaText()).not.toContain('价格更新于')
    expect(cardFor('gpt-5.6-luna').querySelector('.linduo-mall-pricing-stale-tag')?.textContent).toBe('陈旧')
    expect(cardFor('gpt-5.6-luna').querySelector('.linduo-mall-pricing-stale-tag')?.getAttribute('title')).toBe('上次抓取失败，价为上次成功值')
    expect(errorBanner()).toBeNull()
  })

  it('规则固化文案、member.manage 入口分支与 localStorage 写入边界逐字保留', async () => {
    permState.isAdmin = false
    await mount()
    const toolbarButtons = Array.from(document.querySelectorAll('.linduo-mall-toolbar-actions button')).map(b => b.textContent)
    expect(toolbarButtons).toContain('个人偏好')
    expect(toolbarButtons).not.toContain('模型分配')
    expect(document.querySelector('.linduo-mall-status')?.textContent).toBe('已配置 LINDUO_API_KEY')
    expect(document.querySelector('.linduo-mall-filter-hint')?.textContent).toBe('命中 28 / 28 个模型')

    const vendorSection = document.querySelectorAll('.linduo-mall-filter .linduo-mall-filter-section')[1]
    const vendorChips = Array.from(vendorSection.querySelectorAll('.linduo-mall-chip'))
    expect(vendorChips).toHaveLength(4)
    for (const chip of vendorChips) {
      await act(async () => { (chip as HTMLButtonElement).click() })
      await flush()
    }
    expect(document.querySelector('.linduo-mall-empty')?.textContent).toBe('没有匹配的模型，请调整筛选条件')
    expect(document.querySelector('.linduo-mall-filter-hint')?.textContent).toBe('命中 0 / 28 个模型')
    expect(localStorage.getItem('deepseek-codex.preferred-model')).toBeNull()

    await act(async () => { root.unmount() })
    api.llmKeysList.mockResolvedValue([{ id: 'linduo', configured: false }])
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await mount()
    expect(document.querySelector('.linduo-mall-status')?.textContent).toBe('未配置 LINDUO_API_KEY')
    expect(refreshBtn().disabled).toBe(true)
    expect(cardFor('gpt-5.6-luna').textContent).toContain('需先配置 LINDUO_API_KEY')
    expect(cardFor('gpt-5.6-luna').textContent).toContain('— 暂无价格 —')
  })
})
