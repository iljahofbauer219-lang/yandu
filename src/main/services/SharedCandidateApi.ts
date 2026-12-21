import { net } from 'electron'
import { readServerUrl } from '../serverConfig'
import { isNetworkError } from '../../shared/networkError'

export interface SharedCandidateHttpResponse {
  ok: boolean
  status: number
  json(): Promise<unknown>
}

export type SharedCandidateFetch = (url: string, init?: {
  method?: string
  headers?: Record<string, string>
  body?: string
}) => Promise<SharedCandidateHttpResponse>

export class SharedCandidateApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string
  ) {
    super(message)
  }
}

export class SharedCandidateApi {
  constructor(
    private readonly fetch: SharedCandidateFetch = net.fetch.bind(net) as unknown as SharedCandidateFetch,
    private readonly serverUrl = readServerUrl()
  ) {}

  async request(path: string, accessToken: string, method = 'GET', body?: unknown): Promise<unknown> {
    let response: SharedCandidateHttpResponse
    try {
      response = await this.fetch(`${this.serverUrl}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' })
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) })
      })
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error)
      if (isNetworkError(raw)) throw new SharedCandidateApiError(0, 'NETWORK_UNAVAILABLE', '网络连接失败，请检查网络后重试')
      throw new SharedCandidateApiError(0, 'REQUEST_FAILED', '共享候选服务请求失败，请稍后重试')
    }
    const data = await response.json().catch(() => ({})) as { error?: string; message?: string }
    if (response.status === 401) throw new SharedCandidateApiError(401, 'SERVER_SESSION_EXPIRED', 'SERVER_SESSION_EXPIRED')
    if (!response.ok) {
      throw new SharedCandidateApiError(response.status, data.error || 'REQUEST_FAILED', data.message || '共享候选服务请求失败，请稍后重试')
    }
    return data
  }
}
