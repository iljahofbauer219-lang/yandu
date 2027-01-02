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

export interface CollectTabIconInput {
  id: string
  platform: string
  title?: string
  generic?: boolean
  group?: string
  faviconUrl?: string
}

/** 采集浏览器页签图标：优先网站 faviconUrl，加载失败或无 favicon 时按平台简称字兜底（大健「大」、1688「淘」） */
export function collectTabIconSpec(tab: CollectTabIconInput, supplyGroup: string): { imageUrl?: string; fallback: string } {
  const imageUrl = tab.faviconUrl && /^(https?:\/\/|data:image\/)/i.test(tab.faviconUrl) ? tab.faviconUrl : undefined
  let fallback: string
  if (tab.id === 'home-1688') {
    fallback = supplyGroup === 'GIGACLOUD' || (tab.title || '').includes('大健') ? '大' : '淘'
  } else if (tab.id === 'home-ozon' || tab.platform === 'ozon') {
    fallback = 'O'
  } else if (tab.platform === '1688') {
    fallback = supplyGroup === 'GIGACLOUD' || tab.group === 'GIGACLOUD' || (tab.title || '').includes('大健') ? '大' : '淘'
  } else {
    fallback = tab.title?.trim() ? siteLogoFallbackText(tab.title) : '◎'
  }
  return { ...(imageUrl ? { imageUrl } : {}), fallback }
}
