import { mkdtemp, readdir, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '', netFetch: vi.fn() }))
vi.mock('electron', () => ({ app: { getPath: () => state.userData }, net: { fetch: state.netFetch } }))

const SERVER = 'https://114.55.149.192'
const SOURCE = 'https://provider.example/regen.png?Expires=123&Signature=secret'
const bytes = Buffer.from('regenerated png bytes')
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json' } })
const root = () => path.join(state.userData, 'ebay-local-products', 'ai-recovery')

beforeEach(async () => {
  state.userData = await mkdtemp(path.join(os.tmpdir(), 'ai-recovery-'))
  state.netFetch.mockReset()
})

afterEach(async () => {
  vi.unstubAllGlobals()
  await rm(state.userData, { recursive: true, force: true })
})

describe('AiAssetRehostService network stack and input hygiene', () => {
  it('uses Electron net.fetch for download, upload and HEAD verification instead of self-signed-rejecting global fetch', async () => {
    state.netFetch.mockImplementation(async (input: string, init?: RequestInit) => {
      const url = String(input)
      if (init?.method === 'HEAD') return new Response(null, { status: 200, headers: { 'content-type': 'image/png' } })
      if (!init?.method || init.method === 'GET') return new Response(bytes, { status: 200, headers: { 'content-type': 'image/png' } })
      if (url.endsWith('/uploads')) return json({ id: 'asset1' })
      if (url.endsWith('/chunks')) return json({})
      return json({ url: '/ai-assets/asset1/image.png' })
    })
    const globalFetch = vi.fn(async () => { throw new TypeError('fetch failed') })
    vi.stubGlobal('fetch', globalFetch)

    const { recoverGeneratedMediaUrls } = await import('../AiAssetRehostService.js')
    const result = await recoverGeneratedMediaUrls({ serverUrl: SERVER, accessToken: 'token-1', urls: [SOURCE], verifyStored: true })

    expect(result.items).toEqual([{ sourceUrl: SOURCE, url: `${SERVER}/ai-assets/asset1/image.png`, status: 'STORED' }])
    expect(state.netFetch.mock.calls.some(([url, init]) => String(url).endsWith('/uploads') && init?.method === 'POST')).toBe(true)
    expect(state.netFetch.mock.calls.some(([url, init]) => String(url) === SOURCE && (!init?.method || init.method === 'GET'))).toBe(true)
    expect(globalFetch).not.toHaveBeenCalled()
  })

  it('drops empty/whitespace source URLs without creating an empty-string recovery manifest or network calls', async () => {
    const globalFetch = vi.fn()
    vi.stubGlobal('fetch', globalFetch)
    const { recoverGeneratedMediaUrls } = await import('../AiAssetRehostService.js')
    const result = await recoverGeneratedMediaUrls({ serverUrl: SERVER, accessToken: 'token-1', urls: ['', '   '], verifyStored: true })

    expect(result.items).toEqual([])
    const files = await readdir(root()).catch(() => [])
    expect(files.filter(name => name.endsWith('.json'))).toEqual([])
    expect(state.netFetch).not.toHaveBeenCalled()
    expect(globalFetch).not.toHaveBeenCalled()
  })
})
