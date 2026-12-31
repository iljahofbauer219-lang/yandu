// eBay 云同步 HTTP 客户端：统一访问服务端 /api/ebay/* 与 /api/media/*，错误分类不外泄 net::/ERR_。
import { gzipSync } from 'node:zlib'
import {
  EBAY_OFFLINE_WRITE_MESSAGE, EBAY_SESSION_EXPIRED_CODE, EBAY_STORE_FORBIDDEN_MESSAGE, EBAY_VERSION_CONFLICT_MESSAGE
} from '../../shared/ebayCloudSyncState'

export type EbayCloudApiErrorKind = 'NETWORK' | 'AUTH' | 'CONFLICT' | 'FORBIDDEN' | 'HTTP'

export class EbayCloudApiError extends Error {
  readonly kind: EbayCloudApiErrorKind
  readonly status: number
  readonly code?: string
  readonly latest?: unknown

  constructor(message: string, kind: EbayCloudApiErrorKind, status: number, code?: string, latest?: unknown) {
    super(message)
    this.name = 'EbayCloudApiError'
    this.kind = kind
    this.status = status
    this.code = code
    this.latest = latest
  }
}

export interface EbayCloudClientOptions {
  baseUrl: string
  fetchImpl?: typeof fetch
  getAccessToken: () => string | null | undefined
  timeoutMs?: number
}

export interface EbayMediaUploadResult {
  key: string
  url?: string
  driver?: string
  size?: number
}

export class EbayCloudClient {
  private readonly origin: string
  private readonly fetchImpl: typeof fetch
  private readonly getAccessToken: () => string | null | undefined
  private readonly timeoutMs: number
  private overrideToken: string | null = null

  setAccessToken(token?: string | null): void {
    this.overrideToken = token ? String(token) : null
  }

  constructor(options: EbayCloudClientOptions) {
    this.origin = options.baseUrl.replace(/\/+$/, '')
    this.fetchImpl = options.fetchImpl || ((input, init) => globalThis.fetch(input, init))
    this.getAccessToken = options.getAccessToken
    this.timeoutMs = options.timeoutMs ?? 15000
  }

  private buildUrl(apiPath: string, query?: Record<string, string | number | boolean | undefined>): string {
    const path = apiPath.startsWith('/api/') ? apiPath : `/api${apiPath.startsWith('/') ? '' : '/'}${apiPath}`
    const url = new URL(`${this.origin}${path}`)
    for (const [k, v] of Object.entries(query || {})) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v))
    }
    return url.toString()
  }

  private async doFetch(url: string, init: RequestInit, withAuth: boolean, timeoutMs?: number): Promise<Response> {
    const headers: Record<string, string> = { ...((init.headers as Record<string, string>) || {}) }
    if (withAuth) {
      const token = String(this.overrideToken || this.getAccessToken() || '').trim()
      if (!token) throw new EbayCloudApiError(EBAY_SESSION_EXPIRED_CODE, 'AUTH', 401)
      headers.Authorization = `Bearer ${token}`
    }
    try {
      return await this.fetchImpl(url, { ...init, headers, signal: AbortSignal.timeout(timeoutMs ?? this.timeoutMs) })
    } catch {
      throw new EbayCloudApiError(EBAY_OFFLINE_WRITE_MESSAGE, 'NETWORK', 0, 'NETWORK')
    }
  }

  private async parseJson(response: Response): Promise<unknown> {
    try {
      return await response.json()
    } catch {
      return {}
    }
  }

  async request<T = unknown>(method: string, apiPath: string, body?: unknown, query?: Record<string, string | number | boolean | undefined>, options?: { timeoutMs?: number }): Promise<T> {
    const url = this.buildUrl(apiPath, query)
    const headers: Record<string, string> = {}
    let payloadBody: RequestInit['body'] = undefined
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
      const json = JSON.stringify(body)
      if (Buffer.byteLength(json) > 700 * 1024) {
        headers['content-encoding'] = 'gzip'
        payloadBody = gzipSync(Buffer.from(json, 'utf8'))
      } else {
        payloadBody = json
      }
    }
    const response = await this.doFetch(url, { method: method.toUpperCase(), headers, body: payloadBody }, true, options?.timeoutMs)
    const data = await this.parseJson(response)
    const record: Record<string, unknown> = data && typeof data === 'object' ? (data as Record<string, unknown>) : {}
    if (response.status === 401) {
      throw new EbayCloudApiError(EBAY_SESSION_EXPIRED_CODE, 'AUTH', 401)
    }
    if (response.status === 403) {
      const code = String(record.error || '')
      const message = code === 'STORE_ACCESS_DENIED' ? EBAY_STORE_FORBIDDEN_MESSAGE : (typeof record.message === 'string' && record.message && !/^[A-Za-z_]+$/.test(record.message) ? record.message : EBAY_STORE_FORBIDDEN_MESSAGE)
      throw new EbayCloudApiError(message, 'FORBIDDEN', 403, code)
    }
    if (response.status === 409) {
      const code = String(record.error || '')
      if (apiPath.startsWith('/ebay/') || code === 'VERSION_CONFLICT') {
        throw new EbayCloudApiError(EBAY_VERSION_CONFLICT_MESSAGE, 'CONFLICT', 409, code || 'VERSION_CONFLICT', record.latest)
      }
      throw new EbayCloudApiError(String(record.message || ''), 'HTTP', 409, code)
    }
    if (!response.ok) {
      const rawMsg = typeof record.message === 'string' ? record.message : ''
      const safeMsg = rawMsg && !/net::|ERR_/.test(rawMsg) ? rawMsg : `服务器请求失败（HTTP ${response.status}），请稍后重试。`
      throw new EbayCloudApiError(safeMsg, 'HTTP', response.status, String(record.error || ''))
    }
    return (data ?? null) as T
  }

  async uploadMedia(input: { fileName: string; contentType: string; data: Buffer; prefix?: string }): Promise<EbayMediaUploadResult> {
    try {
      return await this.request<EbayMediaUploadResult>('POST', '/media/uploads', {
        dataBase64: input.data.toString('base64'),
        contentType: input.contentType || 'image/jpeg',
        fileName: input.fileName,
        prefix: input.prefix || 'ebay'
      })
    } catch (error) {
      if (error instanceof EbayCloudApiError && error.code === 'USE_SIGNED_UPLOAD') {
        const signed = await this.signMediaUpload(input.fileName, input.prefix || 'ebay')
        if (signed.uploadUrl) {
          await this.putBinary(signed.uploadUrl, input.data, input.contentType || 'image/jpeg')
          return { key: signed.key, driver: signed.driver }
        }
        return this.request<EbayMediaUploadResult>('POST', '/media/uploads', {
          dataBase64: input.data.toString('base64'),
          contentType: input.contentType || 'image/jpeg',
          fileName: input.fileName,
          prefix: input.prefix || 'ebay'
        })
      }
      throw error
    }
  }

  async signMediaUpload(fileName: string, prefix = 'ebay'): Promise<{ key: string; uploadUrl: string | null; method?: string; driver?: string }> {
    return this.request('POST', '/media/sign-upload', { fileName, prefix })
  }

  private async putBinary(url: string, data: Buffer, contentType: string): Promise<void> {
    try {
      const response = await this.fetchImpl(url, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: new Uint8Array(data),
        signal: AbortSignal.timeout(Math.max(this.timeoutMs, 60000))
      })
      if (!response.ok) throw new EbayCloudApiError(`图片上传到云存储失败（HTTP ${response.status}），请稍后重试。`, 'HTTP', response.status)
    } catch (error) {
      if (error instanceof EbayCloudApiError) throw error
      throw new EbayCloudApiError(EBAY_OFFLINE_WRITE_MESSAGE, 'NETWORK', 0, 'NETWORK')
    }
  }

  async signMediaDownload(key: string, ttlSeconds = 3600): Promise<string> {
    const out = await this.request<{ url: string }>('POST', '/media/sign-download', { key, ttlSeconds })
    return new URL(out.url, this.origin).toString()
  }

  async fetchBinary(url: string): Promise<Buffer> {
    try {
      const response = await this.fetchImpl(url, { signal: AbortSignal.timeout(Math.max(this.timeoutMs, 30000)) })
      if (!response.ok) throw new EbayCloudApiError('云端图片下载失败（HTTP ' + response.status + '）', 'HTTP', response.status)
      const arr = await response.arrayBuffer()
      return Buffer.from(arr)
    } catch (error) {
      if (error instanceof EbayCloudApiError) throw error
      throw new EbayCloudApiError(EBAY_OFFLINE_WRITE_MESSAGE, 'NETWORK', 0, 'NETWORK')
    }
  }
}
