/**
 * 大健云仓（gigab2b.com）站点会话失效的识别口径与中文文案。
 *
 * 实机取证到的机制：站点在自己的 XHR 注入脚本里命中会话失效时，服务端会在响应头回
 * X-ORI-Redirect / X-ORI-Redirect-Msg，页面随即调 alert(msg) 弹出「Page expired, please refresh and try again.」。
 * 该弹窗是 Electron 的原生 JS 对话框（不是页内 DOM 卡片），会直接阻塞渲染进程；
 * Electron 43 已没有 webContents 'dialog' 事件可拦截，所以：
 *   - 弹窗本身由 webPreferences.disableDialogs 直接掐掉（不弹＝不阻塞）；
 *   - 失效识别只能落在响应头上，由主进程判定后翻译成中文提示交给渲染层。
 */
export const GIGA_PAGE_EXPIRED_CODE = 'GIGA_PAGE_EXPIRED'

export type GigaExpiryKind = 'PAGE_EXPIRED' | 'LOGIN_REQUIRED'

export interface GigaExpirySignal {
  /** 站点要求跳转的路由（服务端下发，原样透传便于排查） */
  redirect: string
  /** 站点自带提示文案（英文为主，仅用于判定，不直接展示给用户） */
  message: string
}

export interface GigaPageExpiredNotice {
  code: string
  kind: GigaExpiryKind
  targetUrl: string
  actualUrl: string
  /** 完整中文提示（含动作指引），渲染层直接展示 */
  message: string
  /** true＝已自行恢复（页面重新拿到有效令牌），渲染层据此收起失效横幅 */
  restored?: boolean
}

export function isGigaCloudUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false
    const host = parsed.hostname.toLowerCase()
    return host === 'gigab2b.com' || host.endsWith('.gigab2b.com')
  } catch {
    return false
  }
}

export function isGigaPageExpiredText(text: string): boolean {
  if (!text) return false
  const normalized = text.replace(/\s+/g, ' ').toLowerCase()
  return (
    normalized.includes('page expired') ||
    normalized.includes('page has expired') ||
    normalized.includes('页面已过期') ||
    normalized.includes('页面过期')
  )
}

export function isGigaLoginRoute(redirect: string): boolean {
  if (!redirect) return false
  const normalized = redirect.toLowerCase()
  return (
    normalized.includes('route=common/login') ||
    normalized.includes('route=account/login') ||
    normalized.includes('/login') ||
    normalized.includes('/signin')
  )
}

/**
 * 从响应头里取站点自带的失效信号。头名大小写不敏感，值可能是数组（多值头）。
 */
export function readGigaExpirySignal(headers: Record<string, string[] | string> | undefined): GigaExpirySignal | null {
  if (!headers) return null
  const pick = (name: string): string => {
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() !== name) continue
      const raw = Array.isArray(value) ? value.join(', ') : String(value ?? '')
      if (raw.trim()) return raw.trim()
    }
    return ''
  }
  const redirect = pick('x-ori-redirect')
  const message = pick('x-ori-redirect-msg')
  if (!redirect && !message) return null
  return { redirect, message }
}

/**
 * 把站点信号判定成失效类型。
 * 只有站点明说「页面过期」或要求跳登录页才算失效：X-ORI-Redirect 也可能用于其它提示（如加入成功），不能一律当失效。
 */
export function classifyGigaExpirySignal(signal: GigaExpirySignal | null): GigaExpiryKind | null {
  if (!signal) return null
  if (isGigaPageExpiredText(signal.message)) return 'PAGE_EXPIRED'
  if (isGigaLoginRoute(signal.redirect)) return 'LOGIN_REQUIRED'
  return null
}

export function buildGigaExpiryMessage(kind: GigaExpiryKind, targetUrl: string, actualUrl: string): string {
  const actual = actualUrl && actualUrl !== 'about:blank' ? actualUrl : '空白页'
  const head = kind === 'LOGIN_REQUIRED' ? '大健云仓登录状态已失效：站点要求重新登录' : '大健云仓页面会话已过期：站点提示页面已过期'
  return `${head}（目标 ${targetUrl}，当前停在 ${actual}）；正在自动刷新恢复，若仍未恢复请点「重新登录大健云仓」后重试该页面。`
}

export function buildGigaSessionRestoredMessage(): string {
  return '大健云仓页面会话已恢复，可继续采集。'
}
