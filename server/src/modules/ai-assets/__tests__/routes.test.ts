import crypto from 'node:crypto'
import fsp from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import Fastify, { type FastifyInstance, type FastifyRequest } from 'fastify'
import { ZodError } from 'zod'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CurrentUser } from '../../../plugins/auth.js'
import { HttpError, httpError } from '../../../lib/errors.js'

const state = vi.hoisted(() => ({
  config: { aiAssetsDir: '' },
  auditRows: [] as Array<Record<string, unknown>>,
  failAudit: false
}))
vi.mock('../../../config.js', () => ({ config: state.config }))
// Keep writeAudit real; only replace its external database boundary.
vi.mock('../../../lib/prisma.js', () => ({
  prisma: { auditLog: { create: async ({ data }: { data: Record<string, unknown> }) => {
    if (state.failAudit) throw new Error('test database unavailable')
    state.auditRows.push(data)
    return data
  } } }
}))
import { aiAssetPublicRoutes, aiAssetRoutes } from '../routes.js'

const prefix = '/api/ai-assets'
const owner = { authorization: 'test', 'x-org': 'org-1', 'x-user': 'user-1' }
const digest = (bytes: Buffer) => crypto.createHash('sha256').update(bytes).digest('hex')
const day = 24 * 60 * 60 * 1000
let root: string
let app: FastifyInstance

async function buildTestApp() {
  const server = Fastify()
  server.decorateRequest('currentUser', null as unknown as CurrentUser)
  server.decorate('authenticate', async (request: FastifyRequest) => {
    if (!request.headers.authorization) throw httpError(401, 'UNAUTHORIZED', 'not logged in')
    request.currentUser = {
      id: String(request.headers['x-user'] ?? 'user-1'),
      orgId: String(request.headers['x-org'] ?? 'org-1'),
      email: 'test@example.invalid', name: 'Test', isOwner: false,
      permissions: new Set(request.headers['x-deny'] ? [] : ['product.edit']), storeScope: []
    }
  })
  server.decorate('requirePermission', (code: string) => async (request: FastifyRequest) => {
    if (!request.currentUser.permissions.has(code)) throw httpError(403, 'FORBIDDEN', 'not allowed')
  })
  server.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) return reply.code(400).send({ error: 'VALIDATION' })
    if (error instanceof HttpError) return reply.code(error.statusCode).send({ error: error.code })
    const status = (error as { statusCode?: number }).statusCode ?? 500
    return reply.code(status).send({ error: 'REQUEST_ERROR' })
  })
  await server.register(aiAssetRoutes, { prefix })
  await server.register(aiAssetPublicRoutes)
  await server.ready()
  return server
}

beforeEach(async () => {
  root = await fsp.mkdtemp(path.join(tmpdir(), 'ai-assets-routes-'))
  state.config.aiAssetsDir = path.join(root, 'public')
  state.auditRows.length = 0
  state.failAudit = false
  app = await buildTestApp()
})
afterEach(async () => {
  await app?.close()
  vi.restoreAllMocks()
  await fsp.rm(root, { recursive: true, force: true })
})

async function initiate(bytes: Buffer, extra: Record<string, unknown> = {}) {
  const response = await app.inject({ method: 'POST', url: `${prefix}/uploads`, headers: owner,
    payload: { contentType: 'image/png', sizeBytes: bytes.length, sha256: digest(bytes), ...extra } })
  expect(response.statusCode, response.body).toBe(200)
  const { id } = response.json<{ id: string }>()
  expect(id).toMatch(/^[A-Za-z0-9_-]{24}$/)
  return id
}
function chunk(id: string, offset: number, bytes: Buffer, headers = owner) {
  return app.inject({ method: 'POST', url: `${prefix}/uploads/${id}/chunks`, headers,
    payload: { offset, chunk: bytes.toString('base64') } })
}
function complete(id: string, headers = owner) {
  return app.inject({ method: 'POST', url: `${prefix}/uploads/${id}/complete`, headers })
}
function publicAsset(id: string, ext = 'png') {
  return app.inject({ method: 'GET', url: `/ai-assets/${id}/01.${ext}` })
}

// All requests use Fastify inject, a private temporary filesystem, and a fake DB/auth.
// Removing a validation, lock, or private-to-public transition must change these outcomes.
describe('AI asset upload routes', () => {
  it('stages inside the asset mount while remaining inaccessible to public requests', async () => {
    const id = await initiate(Buffer.from('mount-safe'))
    const staged = path.join(state.config.aiAssetsDir, '.uploads', id, '01.png')
    expect((await fsp.stat(staged)).isFile()).toBe(true)
    expect((await app.inject({ method: 'GET', url: `/ai-assets/.uploads/${id}/01.png` })).statusCode).toBe(404)
    expect((await publicAsset(id)).statusCode).toBe(404)
  })

  it('retains the legacy batch upload response and public URL', async () => {
    const response = await app.inject({ method: 'POST', url: `${prefix}/`, headers: owner,
      payload: { assets: [{ contentType: 'image/png', dataBase64: Buffer.from('legacy').toString('base64') }] } })
    expect(response.statusCode).toBe(200)
    const { id, items } = response.json()
    expect(items).toEqual([{ name: '01.png', contentType: 'image/png', sizeBytes: 6, url: `/ai-assets/${id}/01.png` }])
    expect((await publicAsset(id)).body).toBe('legacy')
    expect(state.auditRows).toHaveLength(1)
  })

  it('publishes only a complete verified asset, including maximum-sized chunks', async () => {
    const bytes = Buffer.from(Array.from({ length: 80003 }, (_, i) => i % 256))
    const id = await initiate(bytes, { contentType: 'video/mp4' })
    expect((await publicAsset(id, 'mp4')).statusCode).toBe(404)
    expect((await fsp.readdir(state.config.aiAssetsDir)).filter(name => name !== '.uploads')).toEqual([])
    for (let offset = 0; offset < bytes.length; offset += 36000) {
      const response = await chunk(id, offset, bytes.subarray(offset, offset + 36000))
      expect(response.statusCode, response.body).toBe(200)
      expect((await publicAsset(id, 'mp4')).statusCode).toBe(404)
      expect((await fsp.readdir(state.config.aiAssetsDir)).filter(name => name !== '.uploads')).toEqual([])
    }
    const done = await complete(id)
    expect(done.statusCode, done.body).toBe(200)
    expect(done.json()).toEqual({ url: `/ai-assets/${id}/01.mp4` })
    const fetched = await publicAsset(id, 'mp4')
    expect(fetched.rawPayload).toEqual(bytes)
    expect(fetched.headers['content-type']).toBe('video/mp4')
    expect(fetched.headers['cache-control']).toContain('immutable')
    expect(fetched.headers['x-content-type-options']).toBe('nosniff')
    expect(state.auditRows).toEqual([expect.objectContaining({ orgId: 'org-1', userId: 'user-1',
      action: 'ai-asset.upload', targetType: 'ai-asset', targetId: id, detail: { count: 1, sizeBytes: 80003 } })])
  })

  it.each([
    { contentType: 'text/html' }, { contentType: 'constructor' }, { sizeBytes: 0 },
    { sizeBytes: -1 }, { sizeBytes: 1.5 }, { sizeBytes: '3' }, { sizeBytes: 48 * 1024 * 1024 + 1 },
    { sha256: 'abc' }, { sha256: 'g'.repeat(64) }
  ])('rejects invalid initiation metadata: %j', async invalid => {
    const response = await app.inject({ method: 'POST', url: `${prefix}/uploads`, headers: owner,
      payload: { contentType: 'image/png', sizeBytes: 3, sha256: digest(Buffer.from('abc')), ...invalid } })
    expect(response.statusCode).toBe(400)
    expect((await fsp.readdir(state.config.aiAssetsDir)).filter(name => name !== '.uploads')).toEqual([])
  })

  it('accepts the 48 MiB boundary without allocating or exposing the declared bytes', async () => {
    await initiate(Buffer.from('abc'), { sizeBytes: 48 * 1024 * 1024, sha256: digest(Buffer.from('abc')).toUpperCase() })
    expect((await fsp.readdir(state.config.aiAssetsDir)).filter(name => name !== '.uploads')).toEqual([])
  })

  it.each([
    { offset: -1, chunk: 'YQ==' }, { offset: 0.5, chunk: 'YQ==' }, { offset: '0', chunk: 'YQ==' },
    { offset: 0, chunk: '' }, { offset: 0, chunk: '!@#$' }, { offset: 0, chunk: 'YQ' },
    { offset: 0, chunk: 'YR==' }, { offset: 0, chunk: 'YQ==\n' },
    { offset: 0, chunk: 'data:image/png;base64,YQ==' }, { offset: 0, chunk: 'A'.repeat(48004) }
  ])('rejects malformed, noncanonical or oversized chunks (case %#)', async payload => {
    const id = await initiate(Buffer.from('abc'))
    const response = await app.inject({ method: 'POST', url: `${prefix}/uploads/${id}/chunks`, headers: owner, payload })
    expect(response.statusCode).toBe(400)
    expect((await chunk(id, 0, Buffer.from('abc'))).statusCode).toBe(200)
    expect((await complete(id)).statusCode).toBe(200)
    expect((await publicAsset(id)).body).toBe('abc')
  })

  it('enforces sequential byte offsets and never truncates on identical old-chunk replay', async () => {
    const id = await initiate(Buffer.from('abcdefghi'))
    expect((await chunk(id, 3, Buffer.from('def'))).statusCode).toBe(409)
    expect((await chunk(id, 0, Buffer.from('abc'))).statusCode).toBe(200)
    expect((await chunk(id, 3, Buffer.from('def'))).statusCode).toBe(200)
    expect((await chunk(id, 0, Buffer.from('abc'))).statusCode).toBe(200)
    expect((await chunk(id, 0, Buffer.from('xyz'))).statusCode).toBe(409)
    expect((await chunk(id, 4, Buffer.from('efghi'))).statusCode).toBe(409)
    expect((await chunk(id, 6, Buffer.from('ghij'))).statusCode).toBe(400)
    expect((await chunk(id, 6, Buffer.from('ghi'))).statusCode).toBe(200)
    expect((await complete(id)).statusCode).toBe(200)
    expect((await publicAsset(id)).body).toBe('abcdefghi')
  })

  it('refuses incomplete length and SHA-256 mismatches without exposing data or auditing success', async () => {
    const id = await initiate(Buffer.from('abcdef'))
    await chunk(id, 0, Buffer.from('abc'))
    expect((await complete(id)).statusCode).toBe(409)
    await chunk(id, 3, Buffer.from('xyz'))
    const rejected = await complete(id)
    expect(rejected.statusCode).toBe(400)
    expect(rejected.json()).toEqual({ error: 'ASSET_HASH_MISMATCH' })
    expect((await publicAsset(id)).statusCode).toBe(404)
    expect((await fsp.readdir(state.config.aiAssetsDir)).filter(name => name !== '.uploads')).toEqual([])
    expect(state.auditRows).toEqual([])
  })

  it('checks authentication and product.edit on all three routes', async () => {
    const id = await initiate(Buffer.from('abc'))
    for (const [url, payload] of [
      [`${prefix}/uploads`, { contentType: 'image/png', sizeBytes: 3, sha256: digest(Buffer.from('abc')) }],
      [`${prefix}/uploads/${id}/chunks`, { offset: 0, chunk: 'YWJj' }],
      [`${prefix}/uploads/${id}/complete`, undefined]
    ] as const) {
      expect((await app.inject({ method: 'POST', url, payload })).statusCode).toBe(401)
      expect((await app.inject({ method: 'POST', url, payload, headers: { ...owner, 'x-deny': 'true' } })).statusCode).toBe(403)
    }
    expect((await publicAsset(id)).statusCode).toBe(404)
  })

  it.each([{ 'x-org': 'org-2' }, { 'x-user': 'user-2' }])('rejects a different owner before and after completion: %j', async foreign => {
    const id = await initiate(Buffer.from('abc'))
    const headers = { ...owner, ...foreign }
    expect((await chunk(id, 0, Buffer.from('abc'), headers)).statusCode).toBe(404)
    expect((await complete(id, headers)).statusCode).toBe(404)
    await chunk(id, 0, Buffer.from('abc'))
    await complete(id)
    expect((await chunk(id, 0, Buffer.from('abc'), headers)).statusCode).toBe(404)
    expect((await complete(id, headers)).statusCode).toBe(404)
    expect((await publicAsset(id)).body).toBe('abc')
  })

  it.each(['..', 'abc', '.'.repeat(24), 'a'.repeat(25), 'a'.repeat(24), '%2e%2e%2foutside'])('rejects unsafe or unknown upload IDs: %s', async id => {
    expect((await chunk(id, 0, Buffer.from('abc'))).statusCode).toBe(404)
    expect((await complete(id)).statusCode).toBe(404)
    expect(state.auditRows).toEqual([])
  })

  it('serializes concurrent duplicates, conflicting writes, and completion across route instances', async () => {
    const id = await initiate(Buffer.from('abc'))
    const peer = await buildTestApp()
    try {
      const send = (server: FastifyInstance, text: string) => server.inject({ method: 'POST',
        url: `${prefix}/uploads/${id}/chunks`, headers: owner, payload: { offset: 0, chunk: Buffer.from(text).toString('base64') } })
      const duplicates = await Promise.all([send(app, 'abc'), send(peer, 'abc')])
      expect(duplicates.map(result => result.statusCode)).toEqual([200, 200])
      const races = await Promise.all([send(app, 'xyz'), complete(id),
        peer.inject({ method: 'POST', url: `${prefix}/uploads/${id}/complete`, headers: owner })])
      expect(races.map(result => result.statusCode)).toEqual([409, 200, 200])
      expect(races[1]!.json()).toEqual(races[2]!.json())
      expect((await publicAsset(id)).body).toBe('abc')
      expect(state.auditRows).toHaveLength(1)
    } finally { await peer.close() }
  })

  it('resumes on restart and keeps completion retry idempotent and published bytes immutable', async () => {
    const id = await initiate(Buffer.from('abcdef'))
    await chunk(id, 0, Buffer.from('abc'))
    await app.close()
    app = await buildTestApp()
    expect((await chunk(id, 3, Buffer.from('def'))).statusCode).toBe(200)
    const done = await complete(id)
    expect(done.statusCode).toBe(200)
    const file = path.join(state.config.aiAssetsDir, id, '01.png')
    const before = await fsp.stat(file)
    await app.close()
    app = await buildTestApp()
    expect((await complete(id)).json()).toEqual(done.json())
    expect((await chunk(id, 0, Buffer.from('abc'))).statusCode).toBe(200)
    expect((await chunk(id, 0, Buffer.from('xyz'))).statusCode).toBe(409)
    expect((await chunk(id, 6, Buffer.from('g'))).statusCode).toBeGreaterThanOrEqual(400)
    expect((await publicAsset(id)).body).toBe('abcdef')
    expect((await fsp.stat(file)).mtimeMs).toBe(before.mtimeMs)
    expect(state.auditRows).toHaveLength(1)
  })

  it('keeps data private if audit fails and allows safe completion retry', async () => {
    const id = await initiate(Buffer.from('abc'))
    await chunk(id, 0, Buffer.from('abc'))
    state.failAudit = true
    expect((await complete(id)).statusCode).toBe(500)
    expect((await publicAsset(id)).statusCode).toBe(404)
    state.failAudit = false
    expect((await complete(id)).statusCode).toBe(200)
    expect((await publicAsset(id)).body).toBe('abc')
    expect(state.auditRows).toHaveLength(1)
  })

  it('expires incomplete uploads after 24h without extending TTL on a chunk', async () => {
    const now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now)
    const id = await initiate(Buffer.from('abcdef'))
    clock.mockReturnValue(now + day - 1)
    expect((await chunk(id, 0, Buffer.from('abc'))).statusCode).toBe(200)
    clock.mockReturnValue(now + day)
    expect((await chunk(id, 3, Buffer.from('def'))).statusCode).toBe(410)
    expect((await complete(id)).statusCode).toBeGreaterThanOrEqual(400)
    expect((await publicAsset(id)).statusCode).toBe(404)
    // On-disk bytes are reclaimed, not just made inaccessible.
    const allFiles = await fsp.readdir(root, { recursive: true })
    expect(allFiles.some(file => file.includes(id))).toBe(false)
  })

  it('bounds per-owner pending reservations and reclaims expired sessions on initiation', async () => {
    const now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now)
    const ids: string[] = []
    let refused = false
    for (let i = 0; i < 33; i++) {
      const response = await app.inject({ method: 'POST', url: `${prefix}/uploads`, headers: owner,
        payload: { contentType: 'video/mp4', sizeBytes: 48 * 1024 * 1024, sha256: '0'.repeat(64) } })
      if (response.statusCode === 429) { refused = true; break }
      expect(response.statusCode).toBe(200)
      ids.push(response.json().id)
    }
    expect(refused).toBe(true)
    expect(ids.length).toBeGreaterThan(0)
    // Another owner is not blocked by one user's pending quota.
    const other = await app.inject({ method: 'POST', url: `${prefix}/uploads`, headers: { ...owner, 'x-user': 'user-2' },
      payload: { contentType: 'image/png', sizeBytes: 3, sha256: digest(Buffer.from('abc')) } })
    expect(other.statusCode).toBe(200)
    clock.mockReturnValue(now + day)
    await initiate(Buffer.from('abc'))
    const files = await fsp.readdir(root, { recursive: true })
    expect(files.some(file => ids.some(id => file.includes(id)))).toBe(false)
  })

  it('bounds tiny pending sessions under concurrent admission and releases reservations on completion', async () => {
    const responses = await Promise.all(Array.from({ length: 20 }, () => app.inject({ method: 'POST',
      url: `${prefix}/uploads`, headers: owner,
      payload: { contentType: 'image/png', sizeBytes: 3, sha256: digest(Buffer.from('abc')) } })))
    expect(responses.filter(response => response.statusCode === 200)).toHaveLength(16)
    expect(responses.filter(response => response.statusCode === 429)).toHaveLength(4)
    const id = responses.find(response => response.statusCode === 200)!.json().id
    await chunk(id, 0, Buffer.from('abc'))
    expect((await complete(id)).statusCode).toBe(200)
    await initiate(Buffer.from('def'))
    expect((await publicAsset(id)).body).toBe('abc')
  })

  it('enforces the global pending-byte quota across different owners during concurrent admission', async () => {
    const responses = await Promise.all(Array.from({ length: 24 }, (_, i) => app.inject({ method: 'POST',
      url: `${prefix}/uploads`, headers: { ...owner, 'x-org': `org-${i}`, 'x-user': `user-${i}` },
      payload: { contentType: 'video/mp4', sizeBytes: 48 * 1024 * 1024, sha256: '0'.repeat(64) } })))
    // 21 * 48 MiB = 1008 MiB; another 48 MiB would exceed the 1 GiB staging budget.
    expect(responses.filter(response => response.statusCode === 200)).toHaveLength(21)
    expect(responses.filter(response => response.statusCode === 429)).toHaveLength(3)
    expect((await fsp.readdir(state.config.aiAssetsDir)).filter(name => name !== '.uploads')).toEqual([])
  })

  it('rejects oversized HTTP bodies without consuming any asset bytes', async () => {
    const id = await initiate(Buffer.from('abc'))
    const rejected = await app.inject({ method: 'POST', url: `${prefix}/uploads/${id}/chunks`, headers: owner,
      payload: { offset: 0, chunk: 'A'.repeat(70000) } })
    expect(rejected.statusCode).toBe(413)
    expect((await chunk(id, 0, Buffer.from('abc'))).statusCode).toBe(200)
    expect((await complete(id)).statusCode).toBe(200)
    expect((await publicAsset(id)).body).toBe('abc')
  })

  it('recovers an interrupted metadata write on restart instead of leaving uncollectable private data', async () => {
    const id = await initiate(Buffer.from('abc'))
    await chunk(id, 0, Buffer.from('a'))
    await app.close()
    // Simulate process death during the initial metadata write, before its response.
    const files = await fsp.readdir(root, { recursive: true })
    const metadata = files.find(file => file.includes(id) && file.endsWith('meta.json'))!
    await fsp.writeFile(path.join(root, metadata), '{"id":')
    app = await buildTestApp()
    await initiate(Buffer.from('def'))
    expect((await publicAsset(id)).statusCode).toBe(404)
    expect((await fsp.readdir(root, { recursive: true })).some(file => file.includes(id))).toBe(false)
  })

  it('does not expire or delete completed assets when cleaning stale uploads', async () => {
    const now = Date.now()
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now)
    const id = await initiate(Buffer.from('abc'))
    await chunk(id, 0, Buffer.from('abc'))
    const done = await complete(id)
    clock.mockReturnValue(now + 2 * day)
    await initiate(Buffer.from('def'))
    expect((await complete(id)).json()).toEqual(done.json())
    expect((await publicAsset(id)).body).toBe('abc')
  })
})
