import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  BaseWindow: class {},
  BrowserWindow: class {},
  WebContentsView: class {},
  WebContents: class {},
  clipboard: { readText: () => '', writeText: () => undefined }
}))

import { BrowserWorkspace } from '../BrowserWorkspace'

/**
 * 大健云仓站点失效看门狗（响应头口径）：
 * 站点会话失效时由服务端在 XHR 响应头回 X-ORI-Redirect / X-ORI-Redirect-Msg，
 * 页面随即弹原生 alert 挡住采集——那个弹窗会阻塞渲染进程，所以识别与自愈必须走响应头。
 */
type Host = Record<string, unknown>

const prototype = BrowserWorkspace.prototype as unknown as Host
const handleGigaExpirySignal = prototype.handleGigaExpirySignal as (details: unknown, signal: { redirect: string; message: string }) => Promise<void>
const ensureGigaExpiryHeaderWatch = prototype.ensureGigaExpiryHeaderWatch as (contents: unknown) => void
const emitGigaExpiry = prototype.emitGigaExpiry as (kind: string, targetUrl: string, actualUrl: string, restored: boolean) => void

const CATEGORY = 'https://www.gigab2b.com/index.php?route=product/category&product_category_id=10065'
const EXPIRED_HEADERS: Record<string, string[]> = {
  'X-ORI-Redirect': ['index.php?route=common/home'],
  'X-ORI-Redirect-Msg': ['Page expired, please refresh and try again.']
}

type Emitted = { code: string; kind: string; targetUrl: string; actualUrl: string; message: string; restored?: boolean }

function makeHost(recovery?: (payload: { platform: string; url: string; attempt: number }) => Promise<boolean>) {
  const emitted: Emitted[] = []
  const host: Host = {
    gigaExpiryStates: new Map(),
    gigaExpiryWatchedSessions: new WeakSet(),
    gigaExpiryWatchedContents: new Map(),
    gigaRecoveryHandler: recovery ?? null,
    shellContents: { send: (_channel: string, payload: Emitted) => { emitted.push(payload) } },
    emitGigaExpiry,
    handleGigaExpirySignal,
    ensureGigaExpiryHeaderWatch
  }
  return { host, emitted }
}

function makeContents(url = CATEGORY) {
  const reload = vi.fn()
  const contents = {
    id: 7,
    isDestroyed: () => false,
    getURL: () => url,
    reload
  }
  return { contents, reload }
}

const detailsFor = (contents: unknown, responseHeaders: Record<string, string[]> = EXPIRED_HEADERS) => ({ webContents: contents, responseHeaders })
beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('大健云仓站点失效看门狗（响应头口径）', () => {
  it('会话上挂响应头看门狗，只盯大健云仓域名', () => {
    const onHeadersReceived = vi.fn((_filter: { urls: string[] }, _listener: unknown) => undefined)
    const { host } = makeHost()
    ensureGigaExpiryHeaderWatch.call(host, { session: { webRequest: { onHeadersReceived } }, id: 3, once: () => undefined })
    expect(onHeadersReceived).toHaveBeenCalledTimes(1)
    expect(onHeadersReceived.mock.calls[0][0].urls).toContain('https://*.gigab2b.com/*')
  })

  it('同一会话不重复挂看门狗', () => {
    const onHeadersReceived = vi.fn((_filter: { urls: string[] }, _listener: unknown) => undefined)
    const { host } = makeHost()
    const session = { webRequest: { onHeadersReceived } }
    ensureGigaExpiryHeaderWatch.call(host, { session, id: 4, once: () => undefined })
    ensureGigaExpiryHeaderWatch.call(host, { session, id: 5, once: () => undefined })
    expect(onHeadersReceived).toHaveBeenCalledTimes(1)
  })

  it('响应头命中站点失效信号 → 广播全中文失效提示并给出重登动作', async () => {
    const { host, emitted } = makeHost(async () => true)
    const { contents } = makeContents()
    await handleGigaExpirySignal.call(host, detailsFor(contents), { redirect: EXPIRED_HEADERS['X-ORI-Redirect'][0], message: EXPIRED_HEADERS['X-ORI-Redirect-Msg'][0] })
    expect(emitted).toHaveLength(1)
    expect(emitted[0].restored).toBe(false)
    expect(emitted[0].kind).toBe('PAGE_EXPIRED')
    expect(emitted[0].message).toContain('重新登录大健云仓')
    expect(emitted[0].message).not.toContain('Page expired')
  })

  it('非失效信号（站点其它用途的重定向）不广播也不刷新', async () => {
    const { host, emitted } = makeHost(async () => true)
    const { contents, reload } = makeContents()
    await handleGigaExpirySignal.call(host, detailsFor(contents, { 'X-ORI-Redirect': ['index.php?route=cart/cart'], 'X-ORI-Redirect-Msg': ['Added to cart'] }), { redirect: 'index.php?route=cart/cart', message: 'Added to cart' })
    expect(emitted).toHaveLength(0)
    expect(reload).not.toHaveBeenCalled()
  })

  it('第 1 轮自愈＝刷新页面换新令牌', async () => {
    const recovery = vi.fn(async (_payload: { platform: string; url: string; attempt: number }) => true)
    const { host } = makeHost(recovery)
    const { contents, reload } = makeContents()
    await handleGigaExpirySignal.call(host, detailsFor(contents), { redirect: '', message: 'Page expired' })
    expect(recovery).toHaveBeenCalledTimes(1)
    expect(recovery.mock.calls[0][0].attempt).toBe(1)
    expect(reload).toHaveBeenCalledTimes(1)
  })

  it('刷新后不再来失效信号 → 广播已恢复', async () => {
    const { host, emitted } = makeHost(async () => true)
    const { contents } = makeContents()
    await handleGigaExpirySignal.call(host, detailsFor(contents), { redirect: '', message: 'Page expired' })
    await vi.advanceTimersByTimeAsync(5000)
    expect(emitted.at(-1)!.restored).toBe(true)
    expect(emitted.at(-1)!.message).toContain('已恢复')
  })

  it('刷新后仍来失效信号 → 第 2 轮才按已存凭据重登', async () => {
    const recovery = vi.fn(async (_payload: { platform: string; url: string; attempt: number }) => true)
    const { host } = makeHost(recovery)
    const { contents } = makeContents()
    await handleGigaExpirySignal.call(host, detailsFor(contents), { redirect: '', message: 'Page expired' })
    await handleGigaExpirySignal.call(host, detailsFor(contents), { redirect: '', message: 'Page expired' })
    expect(recovery.mock.calls.map(call => call[0].attempt)).toEqual([1, 2])
  })

  it('反复失效超过两轮 → 只保留失效提示与重登动作，不再自动刷新', async () => {
    const recovery = vi.fn(async (_payload: { platform: string; url: string; attempt: number }) => true)
    const { host, emitted } = makeHost(recovery)
    const { contents, reload } = makeContents()
    for (let round = 0; round < 3; round += 1) {
      await handleGigaExpirySignal.call(host, detailsFor(contents), { redirect: '', message: 'Page expired' })
    }
    await vi.advanceTimersByTimeAsync(5000)
    expect(recovery.mock.calls.map(call => call[0].attempt)).toEqual([1, 2])
    expect(reload).toHaveBeenCalledTimes(2)
    expect(emitted.every(item => item.restored === false)).toBe(true)
  })

  it('恢复动作失败时保留失效提示，不谎报已恢复', async () => {
    const { host, emitted } = makeHost(async () => false)
    const { contents, reload } = makeContents()
    await handleGigaExpirySignal.call(host, detailsFor(contents), { redirect: '', message: 'Page expired' })
    await vi.advanceTimersByTimeAsync(5000)
    expect(reload).not.toHaveBeenCalled()
    expect(emitted.every(item => item.restored === false)).toBe(true)
  })
})

describe('原生弹窗必须被掐掉', () => {
  const source = readFileSync(path.resolve(process.cwd(), 'src/main/browser/BrowserWorkspace.ts'), 'utf8')

  const cases: [string, string][] = [
    ['采集主视图', 'partition: platform === \'ozon\' ? this.marketplacePartition'],
    ['商品下载隐藏窗', 'partition: `persist:supply:${warehouseCode}:default`'],
    ['大健云仓候选重读隐藏窗', 'partition: \'persist:supply:GIGACLOUD:default\''],
    ['站点链接明细页签', 'partition: this.partitionForTab(platform, targetUrl)'],
    ['通用新标签页', 'group ? supplyPartitionForGroup(group) : \'persist:web-general\''],
    ['AI员工1688视图', 'partition: \'persist:supply:1688:default\',\n        nodeIntegration']
  ]

  it.each(cases)('%s 的 webPreferences 带 disableDialogs', (_label, context) => {
    const index = source.indexOf(context)
    expect(index).toBeGreaterThan(-1)
    expect(source.slice(index, index + 400)).toContain('disableDialogs: true')
  })

  it('不再对原生弹窗做 dialog 事件拦截（Electron 43 已无该事件）', () => {
    expect(source).not.toContain("contents.on('dialog'")
  })
})
