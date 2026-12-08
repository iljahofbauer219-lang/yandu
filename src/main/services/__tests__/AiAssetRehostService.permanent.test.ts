import { createHash, randomBytes } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({ app: { getPath: () => state.userData } }))
beforeEach(async () => { state.userData = await mkdtemp(path.join(os.tmpdir(), 'ai-rehost-')) })
afterEach(async () => { await rm(state.userData, { recursive: true, force: true }) })
import { permanentizeGeneratedMediaUrls } from '../AiAssetRehostService'

const SERVER = 'http://114.55.149.192'
const PROVIDER = 'https://provider.example/image.jpg'
const bytes = randomBytes(100_003)
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

afterEach(() => vi.unstubAllGlobals())

function transport(failChunk?: '502' | 'network' | '403') {
  const chunks: Buffer[] = []
  const offsets: number[] = []
  let failed = false
  const fetchMock = vi.fn(async (input: string, init?: RequestInit): Promise<Response> => {
    const url = String(input)
    if (url === PROVIDER) return new Response(bytes, { headers: { 'content-type': 'image/jpeg' } })
    expect(init?.headers).toMatchObject({ 'content-encoding': 'gzip', authorization: 'Bearer token' })
    const raw = gunzipSync(init?.body as Buffer)
    expect(raw.length).toBeLessThan(49_000)
    const body = JSON.parse(raw.toString())
    if (url.endsWith('/uploads')) {
      expect(body).toEqual({ contentType: 'image/jpeg', sizeBytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') })
      return json({ id: 'testupload' })
    }
    if (url.endsWith('/chunks')) {
      offsets.push(body.offset)
      if (!failed && failChunk) {
        failed = true
        if (failChunk === 'network') throw new TypeError('fetch failed')
        return json({ message: 'upload error' }, Number(failChunk))
      }
      expect(body.offset).toBe(Buffer.concat(chunks).length)
      expect(body.chunk.length).toBeLessThanOrEqual(48_000)
      chunks.push(Buffer.from(body.chunk, 'base64'))
      return json({ ok: true })
    }
    if (url.endsWith('/complete')) {
      expect(Buffer.concat(chunks)).toEqual(bytes)
      return json({ url: '/ai-assets/testupload/01.jpg' })
    }
    throw new Error(`Unexpected endpoint ${url}`)
  })
  vi.stubGlobal('fetch', fetchMock)
  return { offsets, fetchMock }
}

describe('permanentizeGeneratedMediaUrls', () => {
  it('uploads bounded gzip chunks with byte offsets and SHA-256 then returns only permanent URL', async () => {
    const { offsets } = transport()
    const result = await permanentizeGeneratedMediaUrls({ serverUrl: SERVER, accessToken: 'token', urls: [PROVIDER] })
    expect(result).toEqual({ urls: [`${SERVER}/ai-assets/testupload/01.jpg`], warnings: [] })
    expect(offsets).toEqual([0, 36_000, 72_000])
  })
  it.each(['502', 'network'] as const)('replays the same chunk after %s without regenerating', async failure => {
    const { offsets } = transport(failure)
    const result = await permanentizeGeneratedMediaUrls({ serverUrl: SERVER, accessToken: 'token', urls: [PROVIDER] })
    expect(result.urls).toEqual([`${SERVER}/ai-assets/testupload/01.jpg`])
    expect(offsets).toEqual([0, 0, 36_000, 72_000])
  })
  it('does not retry permission errors or return temporary URLs as successful output', async () => {
    const { offsets } = transport('403')
    await expect(permanentizeGeneratedMediaUrls({ serverUrl: SERVER, accessToken: 'token', urls: [PROVIDER] })).rejects.toThrow('403')
    expect(offsets).toEqual([0])
  })
  it('rejects missing authentication without returning temporary links', async () => {
    const fetchMock = vi.fn(async () => new Response(bytes, { headers: { 'content-type': 'image/jpeg' } }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(permanentizeGeneratedMediaUrls({ serverUrl: SERVER, accessToken: '', urls: [PROVIDER] })).rejects.toThrow('登录')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('does not return temporary links after 401', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: string) => input === PROVIDER ? new Response(bytes, { headers: { 'content-type': 'image/jpeg' } }) : json({}, 401)))
    await expect(permanentizeGeneratedMediaUrls({ serverUrl: SERVER, accessToken: 'token', urls: [PROVIDER] })).rejects.toThrow('SERVER_SESSION_EXPIRED')
  })
  it('skips already permanent URLs', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const url = `${SERVER}/ai-assets/existing/01.jpg`
    expect(await permanentizeGeneratedMediaUrls({ serverUrl: SERVER, accessToken: '', urls: [url] })).toEqual({ urls: [url], warnings: [] })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
