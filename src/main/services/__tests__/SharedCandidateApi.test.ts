import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ netFetch: vi.fn() }))
vi.mock('electron', () => ({
  net: { fetch: h.netFetch },
  app: { getPath: () => '/tmp' }
}))

import { SharedCandidateApi } from '../SharedCandidateApi'

beforeEach(() => {
  h.netFetch.mockReset()
  h.netFetch.mockResolvedValue({ ok: true, status: 200, json: async () => ({}) })
})

describe('共享候选 API 网络栈', () => {
  it('默认使用 Electron net.fetch（Chromium 栈，尊重自签名证书放行），而非 Node globalThis.fetch', async () => {
    const api = new SharedCandidateApi()
    await api.request('/api/collection/candidates', 'token-a')
    expect(h.netFetch).toHaveBeenCalledTimes(1)
    const url = h.netFetch.mock.calls[0][0] as string
    expect(url.endsWith('/api/collection/candidates')).toBe(true)
  })

  it('注入 fetch 时优先用注入实现（测试可控）', async () => {
    const injected = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ ok: 1 }) })
    const api = new SharedCandidateApi(injected)
    await api.request('/api/collection/candidates', 'token-a')
    expect(injected).toHaveBeenCalledTimes(1)
    expect(h.netFetch).not.toHaveBeenCalled()
  })
})
