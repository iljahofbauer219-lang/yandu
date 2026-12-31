/**
 * 最终图集检查抓取传输层选择：
 * 内部服务器为自签证书，Node undici fetch 必拒（DEPTH_ZERO_SELF_SIGNED_CERT），
 * 须走 Electron net.fetch（尊重 setCertificateVerifyProc 钉扎）；
 * 内部判定复用 serverUrl 配置同源口径（hostname 相等，协议可不同），不得硬编码 IP；
 * 外部公信证书站点仍走 Node 全局 fetch；net 不可用时回退全局 fetch（单测环境）。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const h = vi.hoisted(() => ({ net: undefined as undefined | { fetch: ReturnType<typeof vi.fn> } }))
vi.mock('electron', () => ({ get net() { return h.net } }))

import { isInternalServerUrl, resolveInspectionFetch } from '../services/imageInspectionTransport'

const SERVER = 'http://114.55.149.192'
const INTERNAL = 'https://114.55.149.192/product-pages/opGzOxl3re3ET7nL/assets/01.jpg'
const EXTERNAL = 'https://img.example.com/a.jpg'

beforeEach(() => {
  h.net = undefined
  vi.unstubAllGlobals()
})

describe('isInternalServerUrl 同源判定', () => {
  it('hostname 相等即内部，协议可不同（配置 http、资产 https）', () => {
    expect(isInternalServerUrl(INTERNAL, SERVER)).toBe(true)
    expect(isInternalServerUrl(INTERNAL, 'https://114.55.149.192')).toBe(true)
    expect(isInternalServerUrl(INTERNAL, 'http://114.55.149.192/')).toBe(true)
  })

  it('其它主机为外部', () => {
    expect(isInternalServerUrl(EXTERNAL, SERVER)).toBe(false)
    expect(isInternalServerUrl('https://114.55.149.192.evil.com/a.jpg', SERVER)).toBe(false)
  })

  it('非法 URL 或空配置判为外部，不抛错', () => {
    expect(isInternalServerUrl('not a url', SERVER)).toBe(false)
    expect(isInternalServerUrl(INTERNAL, '')).toBe(false)
  })
})

describe('resolveInspectionFetch 传输选择', () => {
  it('内部地址且 net 可用 → 走 net.fetch，不走全局 fetch', async () => {
    const netFetch = vi.fn(async () => new Response('net'))
    h.net = { fetch: netFetch }
    const globalFetch = vi.fn(async () => new Response('global'))
    vi.stubGlobal('fetch', globalFetch)
    const init: RequestInit = { headers: { 'User-Agent': 'Mozilla/5.0' } }
    const response = await resolveInspectionFetch(INTERNAL, SERVER)(INTERNAL, init)
    expect(await response.text()).toBe('net')
    expect(netFetch).toHaveBeenCalledWith(INTERNAL, init)
    expect(globalFetch).not.toHaveBeenCalled()
  })

  it('内部地址但 net 不可用 → 回退全局 fetch', async () => {
    const globalFetch = vi.fn(async () => new Response('global'))
    vi.stubGlobal('fetch', globalFetch)
    const response = await resolveInspectionFetch(INTERNAL, SERVER)(INTERNAL)
    expect(await response.text()).toBe('global')
    expect(globalFetch).toHaveBeenCalledWith(INTERNAL, undefined)
  })

  it('外部公信证书地址 → 仍走全局 fetch，即使 net 可用', async () => {
    const netFetch = vi.fn(async () => new Response('net'))
    h.net = { fetch: netFetch }
    const globalFetch = vi.fn(async () => new Response('global'))
    vi.stubGlobal('fetch', globalFetch)
    const response = await resolveInspectionFetch(EXTERNAL, SERVER)(EXTERNAL)
    expect(await response.text()).toBe('global')
    expect(netFetch).not.toHaveBeenCalled()
    expect(globalFetch).toHaveBeenCalledWith(EXTERNAL, undefined)
  })
})

describe('inspectEbayImages 接线守卫（main.ts）', () => {
  const main = readFileSync(path.resolve(__dirname, '../main.ts'), 'utf8')

  it('http(s) 分支经传输选择器抓取，内部判定用 readServerUrl 配置', () => {
    expect(main).toContain("import { resolveInspectionFetch } from './services/imageInspectionTransport'")
    expect(main).toContain("const response=await resolveInspectionFetch(url,readServerUrl())(url,{signal:AbortSignal.timeout(12_000),headers:{'User-Agent':'Mozilla/5.0'}})")
  })
})