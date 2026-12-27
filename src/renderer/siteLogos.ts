import { PALLET_HOME_URLS, registrableDomain } from '../shared/supplyPlatformSessions'
import { SITE_LOGOS_BY_HOST } from './assets/logos/siteLogos.generated'

// 货盘采集卡片里没有 PALLET_HOME_URLS 条目的站点（Ozon 首页与 App.tsx 的 Ozon 页一致）
const EXTRA_LOGO_URLS: Record<string, string> = { OZON: 'https://www.ozon.ru/' }

/** 站点 logo：手写本地图优先，其次按官网精确域名取本地图，子域调整时回落同注册域已抓取的本地图 */
export function siteLogoFor(code: string, manual?: string): string | undefined {
  if (manual) return manual
  const url = PALLET_HOME_URLS[code] ?? EXTRA_LOGO_URLS[code]
  if (!url) return undefined
  try {
    const host = new URL(url).hostname.toLowerCase()
    if (SITE_LOGOS_BY_HOST[host]) return SITE_LOGOS_BY_HOST[host]
    const domain = registrableDomain(host)
    const entry = Object.keys(SITE_LOGOS_BY_HOST).find(key => registrableDomain(key) === domain)
    return entry ? SITE_LOGOS_BY_HOST[entry] : undefined
  } catch {
    return undefined
  }
}

/** 抓不到 logo 时的文字兜底，保证 logo 槽不留空 */
export function siteLogoFallbackText(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) return '·'
  const head = trimmed.slice(0, 2)
  return /[a-z]/i.test(head) ? head.toUpperCase() : head
}
