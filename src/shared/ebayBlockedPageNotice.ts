/**
 * eBay 店铺浏览页被 eBay 风控拦截（HTTP 4xx/5xx 且文档为空）时的页面内诊断卡。
 * 现网取证 2026-12-17：https://www.ebay.com/sl/sell 主框架 responseStatus=431、body 零子节点，
 * 应用侧没有任何错误状态处理，用户只看到一片空白。这里只出判定、白名单与注入脚本三件纯逻辑。
 */

export const EBAY_BLOCKED_NOTICE_ID = 'yandu-ebay-blocked-notice'
export const EBAY_CLEAR_CHALLENGE_HASH = '#yandu-clear-challenge-cookies'
export const EBAY_LOGIN_URL = 'https://signin.ebay.com/'

const EBAY_HOST = /(^|\.)ebay\.com$/i

/** 只删风控验证 Cookie：登录态（ebaysid / nonsession / dp1 等）永不进这张表 */
const CHALLENGE_COOKIE_NAMES = new Set(['bm_s', 'bm_so', 'bm_lso', 'ak_bmsc', 'chlgref', 'cpt'])
const CHALLENGE_COOKIE_PREFIXES = ['cbfcl', 'cbfm']

export function isEbayBlockedStatus(status: number): boolean {
  return Number.isFinite(status) && status >= 400
}

export function isEbayChallengeCookieName(name: string): boolean {
  const value = (name || '').trim()
  if (!value) return false
  if (CHALLENGE_COOKIE_NAMES.has(value)) return true
  return CHALLENGE_COOKIE_PREFIXES.some(prefix => value.startsWith(prefix))
}

export interface EbayCookieLike { name?: string; domain?: string; path?: string }
export interface EbayCookieRemoval { name: string; url: string }

export function pickEbayChallengeCookies(cookies: EbayCookieLike[]): EbayCookieRemoval[] {
  const picked: EbayCookieRemoval[] = []
  const seen = new Set<string>()
  for (const cookie of cookies || []) {
    const name = (cookie?.name || '').trim()
    const domain = (cookie?.domain || '').trim()
    if (!name || !domain) continue
    const host = domain.replace(/^\./, '')
    if (!EBAY_HOST.test(host)) continue
    if (!isEbayChallengeCookieName(name)) continue
    const path = cookie?.path && cookie.path.startsWith('/') ? cookie.path : '/'
    const url = `https://${host}${path}`
    const key = `${url}|${name}`
    if (seen.has(key)) continue
    seen.add(key)
    picked.push({ name, url })
  }
  return picked
}

export interface EbayBlockedNotice { title: string; detail: string }

export function describeEbayBlockedStatus(status: number): EbayBlockedNotice {
  switch (status) {
    case 431:
      return {
        title: 'eBay 拒绝了这次访问：请求头过大（HTTP 431）',
        detail: '这个浏览会话里累积的 eBay 风控验证 Cookie 太多，请求头超过了 eBay 允许的上限，eBay 直接拒绝了请求，所以这里一片空白。'
      }
    case 403:
      return {
        title: 'eBay 拒绝了这次访问（HTTP 403）',
        detail: 'eBay 认为这次访问需要安全验证，暂时没有放行，所以这里一片空白。'
      }
    case 429:
      return {
        title: 'eBay 提示访问过于频繁（HTTP 429）',
        detail: '短时间内访问太频繁，eBay 暂时限流，请稍后再试。'
      }
    case 503:
      return {
        title: 'eBay 服务暂时不可用（HTTP 503）',
        detail: 'eBay 服务暂时不可用，请稍后再试。'
      }
    default:
      return {
        title: `eBay 返回了错误状态（HTTP ${status}）`,
        detail: 'eBay 没有正常返回页面内容，所以这里一片空白。'
      }
  }
}

const CARD_STYLE = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#f4f6f6;font:14px/1.75 -apple-system,PingFang SC,Microsoft YaHei,sans-serif;color:#1f2a2c;z-index:2147483647'
const PANEL_STYLE = 'max-width:560px;padding:28px 32px;border-radius:14px;background:#ffffff;box-shadow:0 12px 32px rgba(15,118,110,.12);text-align:left'
const BUTTON_STYLE = 'padding:9px 16px;border-radius:9px;border:1px solid #cfdedc;background:#ffffff;color:#1f2a2c;font:inherit;cursor:pointer'
const PRIMARY_BUTTON_STYLE = 'padding:9px 16px;border-radius:9px;border:1px solid #0f766e;background:#0f766e;color:#ffffff;font:inherit;cursor:pointer'

export function buildEbayBlockedNoticeScript(status: number): string {
  const notice = describeEbayBlockedStatus(status)
  const html = [
    `<div style="${PANEL_STYLE}">`,
    `<div style="font-size:17px;font-weight:600;margin-bottom:10px">${notice.title}</div>`,
    `<div style="margin-bottom:18px">${notice.detail}</div>`,
    '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px">',
    `<button type="button" style="${PRIMARY_BUTTON_STYLE}" onclick="location.reload()">重新加载页面</button>`,
    `<button type="button" style="${BUTTON_STYLE}" onclick="location.hash=${JSON.stringify(EBAY_CLEAR_CHALLENGE_HASH)}">清理 eBay 验证 Cookie 并重试</button>`,
    `<button type="button" style="${BUTTON_STYLE}" onclick="location.href=${JSON.stringify(EBAY_LOGIN_URL)}">打开 eBay 登录页</button>`,
    '</div>',
    '<div style="font-size:12px;color:#5f6b70">清理只会删除 eBay 的风控验证 Cookie，不会退出店铺登录，也不会改动任何线上商品数据。清理后如果 eBay 要求安全验证，请在登录页完成验证再回来。</div>',
    '</div>'
  ].join('')
  return `(()=>{
    if(!${EBAY_HOST.toString()}.test(location.hostname))return 'skipped-host';
    const body=document.body;
    if(!body)return 'skipped-no-body';
    if(document.getElementById(${JSON.stringify(EBAY_BLOCKED_NOTICE_ID)}))return 'already';
    if(body.children.length>0||(body.innerText||'').trim().length>0)return 'skipped-not-empty';
    const card=document.createElement('div');
    card.id=${JSON.stringify(EBAY_BLOCKED_NOTICE_ID)};
    card.setAttribute('style',${JSON.stringify(CARD_STYLE)});
    card.innerHTML=${JSON.stringify(html)};
    body.appendChild(card);
    return 'injected';
  })()`
}
