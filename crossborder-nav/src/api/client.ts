const envBase = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_NAV_API_BASE
export const API_BASE = (envBase || '/nav-api').replace(/\/$/, '')

const TOKEN_KEY = 'nav_auth_token'
const LAST_PHONE_KEY = 'nav_last_login_phone'

export const getToken = () => localStorage.getItem(TOKEN_KEY) || ''
export const setToken = (t: string) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY))
export const getLastPhone = () => localStorage.getItem(LAST_PHONE_KEY) || ''
export const setLastPhone = (p: string) => localStorage.setItem(LAST_PHONE_KEY, p)

export const PHONE_REGEX = /^1\d{10}$/

export class ApiError extends Error {
  status: number
  retryAfterSec?: number
  constructor(message: string, status: number, retryAfterSec?: number) {
    super(message)
    this.status = status
    this.retryAfterSec = retryAfterSec
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  auth?: boolean
}

type UnauthorizedListener = () => void
const unauthorizedListeners = new Set<UnauthorizedListener>()
export function onUnauthorized(fn: UnauthorizedListener): () => void {
  unauthorizedListeners.add(fn)
  return () => { unauthorizedListeners.delete(fn) }
}

export async function apiRequest<T = any>(path: string, opts: RequestOptions = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {}
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token && opts.auth !== false) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: opts.method || 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    })
  } catch {
    throw new ApiError('无法连接服务器接口，请稍后重试', 0)
  }

  const data = await res.json().catch(() => ({})) as Record<string, any>
  if (!res.ok) {
    if (res.status === 401 && headers.Authorization) {
      setToken('')
      for (const fn of unauthorizedListeners) fn()
    }
    throw new ApiError(data.message || `请求失败（${res.status}）`, res.status, data.retryAfterSec)
  }
  return data as T
}

export interface PublicUser {
  id: string
  phone: string
  nickname: string | null
  status: 'ACTIVE' | 'DISABLED'
  roles: string[]
  permissions: string[]
}

export interface NavPublicSite {
  id: string
  name: string
  url: string
  href: string
  logo: string
  desc: string
  guide: string | null
  slug: string | null
  sort: number
}

export interface NavPublicCategory {
  id: string
  code: string
  name: string
  kind: 'PLATFORM' | 'TOOL'
  sort: number
  sites: NavPublicSite[]
}

export interface MySubmission {
  id: string
  name: string
  url: string
  desc: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  reviewNote: string | null
  createdAt: string
  category: { id: string; name: string }
}

export type ArticleCategory = 'NEWS' | 'MECHANISM' | 'LEARN'

export interface ArticleSummary {
  id: string
  category: ArticleCategory
  title: string
  summary: string
  coverUrl: string
  tags: string[]
  isFeatured: boolean
  isPremium: boolean
  sourceName: string | null
  publishedAt: string | null
  createdAt: string
}

export interface ArticleDetail extends ArticleSummary {
  contentHtml: string
  unlocked: boolean
  sourceUrl: string | null
}

export interface CourseSummary {
  id: string
  title: string
  summary: string
  coverUrl: string | null
  level: string
  category: string
  isFree: boolean
  priceCents: number
  lessonCount: number
}

export interface CourseDetail {
  id: string
  title: string
  summary: string
  coverUrl: string | null
  level: string
  category: string
  isFree: boolean
  priceCents: number
  unlocked: boolean
  lessons: {
    id: string
    title: string
    durationSec: number | null
    content: string
    isFree: boolean
    sort: number
    unlocked: boolean
    videoUrl: string
  }[]
}

export interface PlanItem {
  id: string
  code: string
  name: string
  description: string
  priceCents: number
  currency: string
  durationDays: number
  features: string[]
  active: boolean
  sort: number
}

export interface OrderItem {
  id: string
  orderNo: string
  amountCents: number
  status: 'PENDING' | 'PAID' | 'CANCELLED' | 'REFUNDED'
  channel?: string | null
  channelTradeNo?: string | null
  paidAt?: string | null
  createdAt: string
  plan: { id: string; name: string; code: string; durationDays: number; features?: string[] }
  user?: { id: string; phone: string; nickname: string | null }
}

export interface EntitlementItem {
  id: string
  featureCode: string
  status: 'ACTIVE' | 'EXPIRED' | 'REVOKED'
  startsAt: string
  endsAt: string | null
}

export const formatYuan = (cents: number) => `¥${(cents / 100).toFixed(2)}`
export const formatDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('zh-CN', { hour12: false }) : '-')
