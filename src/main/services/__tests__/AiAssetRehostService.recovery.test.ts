import { createHash } from 'node:crypto'
import { mkdtemp, opendir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ userData: '' }))
vi.mock('electron', () => ({ app: { getPath: () => state.userData } }))
const SERVER = 'https://store.example'
const SOURCE = 'https://provider.example/image.png?signature=private'
const bytes = Buffer.from('generated image bytes')
const checksumOf = (buffer: Buffer) => createHash('sha256').update(buffer).digest('hex')
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status })
const root = () => path.join(state.userData, 'ebay-local-products', 'ai-recovery')
const options = (urls = [SOURCE]) => ({ serverUrl: SERVER, accessToken: 'secret-token', urls, taskId: 'original-task' })
const service = () => import('../AiAssetRehostService.js')
beforeEach(async () => { state.userData = await mkdtemp(path.join(os.tmpdir(), 'ai-recovery-')); vi.resetModules() })
afterEach(async () => { vi.unstubAllGlobals(); await rm(state.userData, { recursive: true, force: true }) })

function network(uploadStatus = 200, sourceStatus = 200) {
  let count = 0
  const uploaded: Buffer[] = []
  const fetchMock = vi.fn(async (input: string, init?: RequestInit) => {
    if (!init?.method) {
      const files = await readdir(root())
      const manifests = await Promise.all(files.filter(f => f.endsWith('.json')).map(f => readFile(path.join(root(), f), 'utf8')))
      expect(manifests.some(text => text.includes(String(input)))).toBe(true)
      return new Response(sourceStatus === 200 ? bytes : null, { status: sourceStatus, headers: { 'content-type': 'image/png' } })
    }
    const manifests = await Promise.all((await readdir(root())).filter(f => f.endsWith('.json')).map(async f => ({ file: f, value: JSON.parse(await readFile(path.join(root(), f), 'utf8')) })))
    const saved = await Promise.all(manifests.filter(m => m.value.sha256).map(async m => {
      const buffer = await readFile(path.join(root(), m.file.replace('.json', '.bin'))).catch(() => null)
      return buffer !== null && checksumOf(buffer) === m.value.sha256
    }))
    expect(saved.some(Boolean)).toBe(true)
    if (uploadStatus !== 200) return json({}, uploadStatus)
    const body = JSON.parse(gunzipSync(init.body as Buffer).toString())
    if (String(input).endsWith('/uploads')) return json({ id: `asset${++count}` })
    if (String(input).endsWith('/chunks')) { uploaded.push(Buffer.from(body.chunk, 'base64')); return json({}) }
    const id = String(input).split('/').at(-2)
    return json({ url: `/ai-assets/${id}/image.png` })
  })
  vi.stubGlobal('fetch', fetchMock)
  return { fetchMock, uploaded }
}

describe('verified stored media recovery', () => {
  const stored = `${SERVER}/ai-assets/asset1/image.png`
  async function seed() {
    network()
    await (await service()).recoverGeneratedMediaUrls(options())
    const file = (await readdir(root())).find(f => f.endsWith('.json'))!
    return path.join(root(), file)
  }
  function verification(status: number, mime = 'image/png') {
    const upload = network(200, 403)
    const fetchMock = vi.fn((input: string, init?: RequestInit) => init?.method === 'HEAD'
      ? Promise.resolve(new Response(null, { status, headers: { 'content-type': mime } }))
      : upload.fetchMock(input, init))
    vi.stubGlobal('fetch', fetchMock)
    return { ...upload, fetchMock }
  }
  it.each(['upload failure', 'no token'])('retries the same missing permanent URL after %s and reload', async failure => {
    const file = await seed()
    const before = await readFile(file, 'utf8')
    vi.stubGlobal('fetch', vi.fn(async (_input: string, init?: RequestInit) =>
      init?.method === 'HEAD' ? new Response(null, { status: 404 }) : json({}, 502)))
    const first = await (await service()).recoverGeneratedMediaUrls({
      ...options([stored]), verifyStored: true, accessToken: failure === 'no token' ? '' : 'secret-token'
    })
    expect(first.items[0]).toMatchObject({ status: 'PENDING', url: '' })
    expect(await readFile(file, 'utf8')).toBe(before)
    vi.resetModules()
    const retry = verification(404)
    const result = await (await service()).recoverGeneratedMediaUrls({ ...options([stored]), verifyStored: true })
    expect(result.items[0]).toEqual({ sourceUrl: stored, status: 'STORED', url: stored })
    expect(retry.uploaded).toEqual([bytes])
    expect(retry.fetchMock.mock.calls.every(([, init]) => ['HEAD', 'POST'].includes(init?.method ?? ''))).toBe(true)
  })
  it('persists old URL aliases across replacements and reloads for later database retries', async () => {
    await seed()
    const recovered = `${SERVER}/ai-assets/asset1/recovered.png`
    verification(404)
    const upload = globalThis.fetch
    vi.stubGlobal('fetch', vi.fn((input: string, init?: RequestInit) => input.endsWith('/complete')
      ? Promise.resolve(json({ url: '/ai-assets/asset1/recovered.png' })) : upload(input, init)))
    expect((await (await service()).recoverGeneratedMediaUrls({ ...options([stored]), verifyStored: true })).items[0].url).toBe(recovered)
    vi.resetModules()
    const retry = verification(200)
    const healthy = globalThis.fetch
    vi.stubGlobal('fetch', vi.fn((input: string, init?: RequestInit) => input === stored
      ? Promise.resolve(new Response(null, { status: 404 })) : healthy(input, init)))
    expect((await (await service()).recoverGeneratedMediaUrls({ ...options([stored]), verifyStored: true })).items[0])
      .toEqual({ sourceUrl: stored, status: 'STORED', url: recovered })
    expect(retry.uploaded).toEqual([])
    // The same oldest alias must also recover when its replacement disappears.
    vi.resetModules()
    const next = verification(404)
    expect((await (await service()).recoverGeneratedMediaUrls({ ...options([stored]), verifyStored: true })).items[0].status).toBe('STORED')
    expect(next.uploaded).toEqual([bytes])
  })
  it('finds a valid record beyond 512 directory entries in a cache of over 256 records', async () => {
    const file = await seed()
    const template = JSON.parse(await readFile(file, 'utf8'))
    await rm(file)
    await Promise.all(Array.from({ length: 300 }, async (_, index) => {
      const sourceUrl = `https://provider.example/cache-${index}.png`
      const key = checksumOf(Buffer.from(sourceUrl))
      await writeFile(path.join(root(), `${key}.json`), JSON.stringify({ ...template, sourceUrl, destinations: {} }))
      await writeFile(path.join(root(), `${key}.bin`), bytes)
    }))
    const entries = []
    for await (const entry of await opendir(root())) entries.push(entry.name)
    const last = [...entries].reverse().find(name => name.endsWith('.json'))!
    expect(entries.indexOf(last)).toBeGreaterThan(512)
    const target = path.join(root(), last)
    const manifest = JSON.parse(await readFile(target, 'utf8'))
    manifest.destinations[SERVER] = stored
    await writeFile(target, JSON.stringify(manifest))
    const retry = verification(404)
    expect((await (await service()).recoverGeneratedMediaUrls({ ...options([stored]), verifyStored: true })).items[0])
      .toEqual({ sourceUrl: stored, status: 'STORED', url: stored })
    expect(retry.uploaded).toEqual([bytes])
  })
  it('reverse resolves a valid manifest containing a base64 source larger than 64KB', async () => {
    const largeBytes = Buffer.alloc(60_000, 42)
    const source = `data:image/png;base64,${largeBytes.toString('base64')}`
    network()
    expect((await (await service()).recoverGeneratedMediaUrls(options([source]))).items[0].url).toBe(stored)
    const file = (await readdir(root())).find(name => name.endsWith('.json'))!
    expect((await stat(path.join(root(), file))).size).toBeGreaterThan(64 * 1024)
    vi.resetModules()
    const retry = verification(404)
    expect((await (await service()).recoverGeneratedMediaUrls({ ...options([stored]), verifyStored: true })).items[0])
      .toEqual({ sourceUrl: stored, status: 'STORED', url: stored })
    expect(Buffer.concat(retry.uploaded)).toEqual(largeBytes)
  })
  it.each([false, true])('checks healthy stored URL with bounded HEAD (own=%s)', async own => {
    await seed()
    const retry = verification(200, 'video/mp4; charset=binary')
    const result = await (await service()).recoverGeneratedMediaUrls({ ...options(own ? [stored] : [SOURCE]), verifyStored: true })
    expect(result.items[0]).toMatchObject({ status: 'STORED', url: stored })
    expect(retry.fetchMock).toHaveBeenCalledExactlyOnceWith(stored, expect.objectContaining({ method: 'HEAD', signal: expect.any(AbortSignal) }))
    expect(retry.uploaded).toEqual([])
  })
  it.each([false, true])('reuploads checksum bytes after 404 without provider fetch (own=%s)', async own => {
    const file = await seed()
    const manifest = JSON.parse(await readFile(file, 'utf8'))
    manifest.destinations['https://other.example'] = 'https://other.example/ai-assets/other/image.png'
    await writeFile(file, JSON.stringify(manifest))
    const retry = verification(404)
    const fetchUpload = globalThis.fetch
    vi.stubGlobal('fetch', vi.fn((input: string, init?: RequestInit) => String(input).endsWith('/complete')
      ? Promise.resolve(json({ url: '/ai-assets/asset1/recovered.png' })) : fetchUpload(input, init)))
    const caller = own ? stored : SOURCE
    const result = await (await service()).recoverGeneratedMediaUrls({ ...options([caller]), verifyStored: true })
    expect(result.items[0]).toEqual({ sourceUrl: caller, status: 'STORED', url: `${SERVER}/ai-assets/asset1/recovered.png` })
    expect(retry.uploaded).toEqual([bytes])
    expect(retry.fetchMock.mock.calls.every(([, init]) => ['HEAD', 'POST'].includes(init?.method ?? ''))).toBe(true)
    expect(JSON.parse(await readFile(file, 'utf8')).destinations['https://other.example']).toBe(manifest.destinations['https://other.example'])
  })
  it.each([[false, 404], [true, 404], [false, 410], [true, 410]] as const)('returns MISSING without local copy (own=%s, HTTP %s)', async (own, status) => {
    await seed()
    for (const file of await readdir(root())) if (file.endsWith('.bin')) await rm(path.join(root(), file))
    const retry = verification(status)
    const result = await (await service()).recoverGeneratedMediaUrls({ ...options(own ? [stored] : [SOURCE]), verifyStored: true })
    expect(result.items[0]).toMatchObject({ status: 'MISSING', url: '' })
    expect(retry.fetchMock.mock.calls.every(([, init]) => init?.method === 'HEAD')).toBe(true)
  })
  it('does not invent an original source for an unknown own URL', async () => {
    const retry = verification(404)
    const result = await (await service()).recoverGeneratedMediaUrls({ ...options([stored]), verifyStored: true })
    expect(result.items[0]).toMatchObject({ sourceUrl: stored, status: 'MISSING', url: '' })
    expect(retry.fetchMock).toHaveBeenCalledTimes(1)
  })
  it.each([false, true])('keeps recovery mapping on HEAD network timeout (own=%s)', async own => {
    const file = await seed()
    const before = await readFile(file, 'utf8')
    const fetchMock = vi.fn(async () => { throw new DOMException('private network detail', 'TimeoutError') })
    vi.stubGlobal('fetch', fetchMock)
    const result = await (await service()).recoverGeneratedMediaUrls({ ...options(own ? [stored] : [SOURCE]), verifyStored: true })
    expect(result.items[0]).toMatchObject({ status: 'PENDING', url: '' })
    expect(result.items[0].error).toContain('网络')
    expect(result.items[0].error).not.toContain('private')
    expect(await readFile(file, 'utf8')).toBe(before)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it.each([401, 403, 503, 200])('retains mapping and returns PENDING on unverifiable HEAD %s', async status => {
    const file = await seed()
    const before = await readFile(file, 'utf8')
    const retry = verification(status, 'text/html')
    const result = await (await service()).recoverGeneratedMediaUrls({ ...options(), verifyStored: true })
    expect(result.items[0]).toMatchObject({ status: 'PENDING', url: '' })
    expect(result.items[0].error).toMatch(/[\u4e00-\u9fff]/)
    expect(await readFile(file, 'utf8')).toBe(before)
    expect(retry.fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('durable generated media recovery', () => {
  it('persists private metadata and checksum before upload, then retries after reload without fetching expired source', async () => {
    network(502)
    const first = await (await service()).recoverGeneratedMediaUrls(options())
    expect(first.items[0].status).toBe('PENDING')
    const files = await readdir(root())
    const manifest = JSON.parse(await readFile(path.join(root(), files.find(f => f.endsWith('.json'))!), 'utf8'))
    expect(manifest).toMatchObject({ sourceUrl: SOURCE, taskId: 'original-task', sha256: createHash('sha256').update(bytes).digest('hex') })
    expect(JSON.stringify(manifest)).not.toContain('secret-token')
    expect((await stat(root())).mode & 0o777).toBe(0o700)
    for (const file of files) expect((await stat(path.join(root(), file))).mode & 0o777).toBe(0o600)
    vi.resetModules()
    const retry = network(200, 403)
    const result = await (await service()).recoverGeneratedMediaUrls({ ...options(), taskId: 'retry-task' })
    expect(result.items[0]).toEqual({ sourceUrl: SOURCE, url: `${SERVER}/ai-assets/asset1/image.png`, status: 'STORED' })
    expect(retry.uploaded).toEqual([bytes])
    expect(retry.fetchMock.mock.calls.every(([, init]) => init?.method === 'POST')).toBe(true)
    expect(JSON.parse(await readFile(path.join(root(), files.find(f => f.endsWith('.json'))!), 'utf8')).taskId).toBe('original-task')
  })
  it.each([403, 404, 503])('classifies source HTTP %s without bytes', async status => {
    network(200, status)
    const result = await (await service()).recoverGeneratedMediaUrls(options())
    expect(result.items[0].status).toBe(status === 503 ? 'PENDING' : 'MISSING')
    expect(result.items[0].error).toMatch(/[\u4e00-\u9fff]/)
    expect(result.items[0].error).not.toContain('signature')
  })
  it.each(['', 'expired'])('retains bytes when token is %s', async token => {
    network(401)
    expect((await (await service()).recoverGeneratedMediaUrls({ ...options(), accessToken: token })).items[0].status).toBe('PENDING')
    vi.resetModules()
    const retry = network(200, 403)
    expect((await (await service()).recoverGeneratedMediaUrls(options())).items[0].status).toBe('STORED')
    expect(retry.uploaded).toEqual([bytes])
  })
  it('refuses corrupted cached bytes without uploading or re-downloading', async () => {
    network(401)
    await (await service()).recoverGeneratedMediaUrls(options())
    const binary = (await readdir(root())).find(f => f.endsWith('.bin'))!
    await writeFile(path.join(root(), binary), 'corrupted')
    vi.resetModules()
    const retry = network(200, 403)
    const result = await (await service()).recoverGeneratedMediaUrls(options())
    expect(result.items[0].status).not.toBe('STORED')
    expect(result.items[0].error).toContain('校验')
    expect(retry.fetchMock).not.toHaveBeenCalled()
  })
  it('preserves independent successes and scopes stored mapping to destination', async () => {
    const { recoverGeneratedMediaUrls, isServerHostedAiAsset } = await service()
    network()
    const second = 'https://provider.example/second.png'
    const originalFetch = globalThis.fetch
    vi.stubGlobal('fetch', vi.fn((input: string, init?: RequestInit) => input === second ? Promise.resolve(new Response(null, { status: 403 })) : originalFetch(input, init)))
    const result = await recoverGeneratedMediaUrls(options([SOURCE, second]))
    expect(result.items.map(i => i.status)).toEqual(['STORED', 'MISSING'])
    expect(isServerHostedAiAsset(`${SERVER}/ai-assets/a/image.png`, SERVER)).toBe(true)
    for (const url of [`${SERVER}.evil/ai-assets/a/image.png`, `${SERVER}/ai-assets/a/../../temporary.png`, `${SERVER}/ai-assets/a/image.png?token=secret`, 'https://provider.example/ai-assets/a/image.png']) expect(isServerHostedAiAsset(url, SERVER)).toBe(false)
    const retry = network(200, 403)
    expect((await recoverGeneratedMediaUrls({ ...options(), serverUrl: 'https://other.example' })).items[0].url).toBe('https://other.example/ai-assets/asset1/image.png')
    expect(retry.uploaded).toEqual([bytes])
  })
  it('keeps a completed image when a later upload fails and resumes only the pending image', async () => {
    const { recoverGeneratedMediaUrls } = await service()
    network()
    const firstFetch = globalThis.fetch
    let completes = 0
    vi.stubGlobal('fetch', vi.fn(async (input: string, init?: RequestInit) => {
      if (String(input).endsWith('/complete') && ++completes === 2) return json({}, 403)
      return firstFetch(input, init)
    }))
    const urls = [SOURCE, 'https://provider.example/another.png']
    const first = await recoverGeneratedMediaUrls(options(urls))
    expect(first.items.map(item => item.status).sort()).toEqual(['PENDING', 'STORED'])
    vi.resetModules()
    const retry = network(200, 403)
    const recovered = await (await service()).recoverGeneratedMediaUrls(options(urls))
    expect(recovered.items.map(item => item.status)).toEqual(['STORED', 'STORED'])
    expect(retry.uploaded).toEqual([bytes])
  })
  it('rejects temporary completion URLs and corrupted manifests without exposing secrets', async () => {
    network()
    const firstFetch = globalThis.fetch
    vi.stubGlobal('fetch', vi.fn((input: string, init?: RequestInit) => String(input).endsWith('/complete') ? Promise.resolve(json({ url: SOURCE })) : firstFetch(input, init)))
    const first = await (await service()).recoverGeneratedMediaUrls(options())
    expect(first.items[0]).toMatchObject({ status: 'PENDING', url: '' })
    expect(first.items[0].error).not.toContain('signature')
    const manifest = (await readdir(root())).find(file => file.endsWith('.json'))!
    await writeFile(path.join(root(), manifest), '{broken')
    const retry = network()
    const result = await (await service()).recoverGeneratedMediaUrls(options())
    expect(result.items[0].error).toContain('校验')
    expect(retry.fetchMock).not.toHaveBeenCalled()
  })
  it('serializes simultaneous calls for one source', async () => {
    const { fetchMock } = network()
    const { recoverGeneratedMediaUrls } = await service()
    const results = await Promise.all([recoverGeneratedMediaUrls(options()), recoverGeneratedMediaUrls(options())])
    expect(results[0]).toEqual(results[1])
    expect(fetchMock.mock.calls.filter(([, init]) => !init?.method)).toHaveLength(1)
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/uploads'))).toHaveLength(1)
  })
})
