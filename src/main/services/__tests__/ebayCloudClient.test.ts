import { describe, expect, it } from 'vitest'
import { EBAY_OFFLINE_WRITE_MESSAGE, EBAY_STORE_FORBIDDEN_MESSAGE, EBAY_VERSION_CONFLICT_MESSAGE } from '../../../shared/ebayCloudSyncState'
import { EbayCloudApiError, EbayCloudClient } from '../EbayCloudClient'

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function makeClient(handler: (url: string, init?: RequestInit) => Promise<Response>, token = 'tok-1') {
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init })
    return handler(String(url), init)
  }) as typeof fetch
  const client = new EbayCloudClient({ baseUrl: 'https://server.example.test/', fetchImpl, getAccessToken: () => token, timeoutMs: 200 })
  return { client, calls }
}

describe('EbayCloudClient 错误分类与媒体上传下载', () => {
  it('统一拼 /api 前缀并携带 Bearer token，网络 net::/ERR_ 错误不外泄', async () => {
    const { client, calls } = makeClient(async url => {
      if (url.includes('boom')) throw new TypeError('net::ERR_CONNECTION_REFUSED at https://server.example.test')
      return jsonResponse(200, { ok: true })
    })
    const out = await client.request('GET', '/ebay/local-products', undefined, { storeId: 's1', empty: undefined })
    expect(out).toEqual({ ok: true })
    expect(calls[0].url).toBe('https://server.example.test/api/ebay/local-products?storeId=s1')
    expect((calls[0].init?.headers as Record<string, string>).Authorization).toBe('Bearer tok-1')

    const err = await client.request('POST', '/ebay/boom', { a: 1 }).catch(e => e) as EbayCloudApiError
    expect(err).toBeInstanceOf(EbayCloudApiError)
    expect(err.kind).toBe('NETWORK')
    expect(err.message).toBe(EBAY_OFFLINE_WRITE_MESSAGE)
    expect(err.message).not.toMatch(/net::|ERR_/)
  })

  it('401 抛 SERVER_SESSION_EXPIRED；403 越店与无权限给中文指引；409 保留 latest 与固定文案', async () => {
    const { client } = makeClient(async url => {
      if (url.endsWith('/unauth')) return jsonResponse(401, { error: 'UNAUTHORIZED', message: 'Unauthorized' })
      if (url.endsWith('/deny')) return jsonResponse(403, { error: 'STORE_ACCESS_DENIED', message: '无权访问该店铺' })
      if (url.endsWith('/forbid')) return jsonResponse(403, { error: 'FORBIDDEN', message: '没有该操作的权限' })
      return jsonResponse(409, { error: 'VERSION_CONFLICT', message: 'conflict', latest: { id: 'p9', updatedAt: '2026-12-27T09:00:00.000Z' } })
    })
    await expect(client.request('GET', '/ebay/unauth')).rejects.toMatchObject({ message: 'SERVER_SESSION_EXPIRED', kind: 'AUTH' })
    await expect(client.request('GET', '/ebay/deny')).rejects.toMatchObject({ message: EBAY_STORE_FORBIDDEN_MESSAGE, kind: 'FORBIDDEN' })
    await expect(client.request('GET', '/ebay/forbid')).rejects.toMatchObject({ kind: 'FORBIDDEN' })
    const conflict = await client.request('POST', '/ebay/drafts', {}).catch(e => e) as EbayCloudApiError
    expect(conflict.message).toBe(EBAY_VERSION_CONFLICT_MESSAGE)
    expect(conflict.kind).toBe('CONFLICT')
    expect(conflict.latest).toMatchObject({ id: 'p9' })
  })

  it('本地无 token 直接拒绝并提示登录，不发请求', async () => {
    const { client, calls } = makeClient(async () => jsonResponse(200, {}), '')
    await expect(client.request('GET', '/ebay/local-products')).rejects.toMatchObject({ message: 'SERVER_SESSION_EXPIRED', kind: 'AUTH' })
    expect(calls).toHaveLength(0)
  })

  it('大 JSON 请求体自动 gzip 压缩传输，小请求保持明文', async () => {
    const { gunzipSync } = await import('node:zlib')
    const { client, calls } = makeClient(async () => jsonResponse(200, { ok: true }))
    await client.request('POST', '/ebay/stores/s1/directory-sync', { items: Array.from({ length: 8000 }, (_, i) => ({ id: `L-${i}`, title: `Real automotive replacement part title sample ${i} extra description suffix` })) })
    expect((calls[0].init?.headers as Record<string, string>)['content-encoding']).toBe('gzip')
    const parsed = JSON.parse(gunzipSync(Buffer.from(calls[0].init!.body as Uint8Array)).toString('utf8'))
    expect(parsed.items).toHaveLength(8000)

    await client.request('POST', '/ebay/drafts', { small: true })
    expect((calls[1].init?.headers as Record<string, string>)['content-encoding']).toBeUndefined()
    expect(calls[1].init?.body).toBe('{"small":true}')
  })

  it('媒体上传：local 驱动走 /uploads 返回 key/url，USE_SIGNED_UPLOAD 时回退预签名 PUT 且不带 Bearer', async () => {
    const { client, calls } = makeClient(async (url, init) => {
      if (url.endsWith('/api/media/uploads')) return jsonResponse(200, { key: 'org-1/ebay/a.jpg', size: 3, url: '/media/org-1/ebay/a.jpg?expires=1&signature=x', driver: 'local' })
      if (url.endsWith('/api/media/sign-upload')) {
        return jsonResponse(200, { key: 'org-1/ebay/b.jpg', uploadUrl: 'https://oss.example.test/signed-put', method: 'PUT', driver: 'oss' })
      }
      if (url === 'https://oss.example.test/signed-put') return new Response(null, { status: 200 })
      throw new Error(`unexpected ${url} ${init?.method}`)
    })
    const local = await client.uploadMedia({ fileName: 'a.jpg', contentType: 'image/jpeg', data: Buffer.from('abc') })
    expect(local.key).toBe('org-1/ebay/a.jpg')
    expect(local.url).toContain('/media/org-1/ebay/a.jpg')

    // 模拟服务端要求 OSS 直传
    const { client: ossClient } = makeClient(async (url, init) => {
      if (url.endsWith('/api/media/uploads')) return jsonResponse(409, { error: 'USE_SIGNED_UPLOAD', message: '当前存储驱动请使用 sign-upload 预签名直传' })
      if (url.endsWith('/api/media/sign-upload')) return jsonResponse(200, { key: 'org-1/ebay/b.jpg', uploadUrl: 'https://oss.example.test/signed-put', method: 'PUT', driver: 'oss' })
      if (url === 'https://oss.example.test/signed-put') {
        expect((init?.headers as Record<string, string>).Authorization).toBeUndefined()
        return new Response(null, { status: 200 })
      }
      return jsonResponse(404, {})
    })
    const oss = await ossClient.uploadMedia({ fileName: 'b.jpg', contentType: 'image/jpeg', data: Buffer.from('abc') })
    expect(oss.key).toBe('org-1/ebay/b.jpg')
  })

  it('sign-download 相对地址按服务端 origin 规范化为绝对 URL，下载字节不带 Bearer 给 HMAC 链接', async () => {
    const { client } = makeClient(async (url, init) => {
      if (url.endsWith('/api/media/sign-download')) {
        return jsonResponse(200, { url: '/media/org-1/ebay/a.jpg?expires=999&signature=abc', expiresIn: 3600, driver: 'local' })
      }
      if (url.startsWith('https://server.example.test/media/')) {
        expect((init?.headers as Record<string, string> | undefined)?.Authorization).toBeUndefined()
        return new Response(Buffer.from('image-bytes'), { status: 200 })
      }
      return jsonResponse(404, {})
    })
    const signed = await client.signMediaDownload('org-1/ebay/a.jpg')
    expect(signed).toBe('https://server.example.test/media/org-1/ebay/a.jpg?expires=999&signature=abc')
    const buf = await client.fetchBinary(signed)
    expect(buf.toString()).toBe('image-bytes')
  })
})
