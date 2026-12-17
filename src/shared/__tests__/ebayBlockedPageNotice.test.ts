import { describe, expect, it } from 'vitest'
import {
  EBAY_BLOCKED_NOTICE_ID,
  EBAY_CLEAR_CHALLENGE_HASH,
  buildEbayBlockedNoticeScript,
  describeEbayBlockedStatus,
  isEbayBlockedStatus,
  isEbayChallengeCookieName,
  pickEbayChallengeCookies
} from '../ebayBlockedPageNotice'

/**
 * 现网取证（2026-12-17，eBay 店铺浏览页签 https://www.ebay.com/sl/sell）：
 * 主框架导航 responseStatus=431、readyState=complete、body 0 个子节点、innerText 为空 → 用户看到「一片空白」。
 * www.ebay.com 请求头里 Cookie 约 10.6KB，其中风控挑战 Cookie 占大头（bm_s / bm_so / bm_lso / ak_bmsc / chlgref / cpt 与四个 cbfcl* 各约 600 字节）。
 * 应用侧不加任何膨胀请求头，也没有 HTTP 错误状态处理，所以 431 空文档被静默渲染成空白。
 * 本模块只负责三件事：判定被拦截状态、挑出可安全清理的风控验证 Cookie（绝不含登录态）、生成页面内中文诊断卡脚本。
 */

describe('被拦截状态判定', () => {
  it('4xx/5xx 算被拦截，正常状态与 0（about:blank 等非 HTTP）不算', () => {
    expect(isEbayBlockedStatus(431)).toBe(true)
    expect(isEbayBlockedStatus(403)).toBe(true)
    expect(isEbayBlockedStatus(429)).toBe(true)
    expect(isEbayBlockedStatus(503)).toBe(true)
    expect(isEbayBlockedStatus(200)).toBe(false)
    expect(isEbayBlockedStatus(304)).toBe(false)
    expect(isEbayBlockedStatus(0)).toBe(false)
  })
})

describe('风控验证 Cookie 白名单', () => {
  it('现网观测到的挑战 Cookie 全部命中', () => {
    for (const name of ['bm_s', 'bm_so', 'bm_lso', 'ak_bmsc', 'chlgref', 'cpt', 'cbfcl814c8', 'cbfcl6aa27', 'cbfcl79c26', 'cbfcl0dd68', 'cbfm1234']) {
      expect(isEbayChallengeCookieName(name)).toBe(true)
    }
  })

  it('登录态与会话 Cookie 永不命中（清理绝不能把店铺踢下线）', () => {
    for (const name of ['ebaysid', 'nonsession', 'dp1', 's', 'sessionid', 'shession', 'cid', 'gh_jy', '__utma', 'AMCVS', '']) {
      expect(isEbayChallengeCookieName(name)).toBe(false)
    }
  })
})

describe('挑出可清理 Cookie', () => {
  it('只收 eBay 域上的挑战 Cookie，且 URL 由域与路径拼出', () => {
    const picked = pickEbayChallengeCookies([
      { name: 'bm_s', domain: '.ebay.com', path: '/' },
      { name: 'cbfcl814c8', domain: 'www.ebay.com', path: '/' },
      { name: 'bm_lso', domain: '.signin.ebay.com', path: '/ws' },
      { name: 'ebaysid', domain: '.ebay.com', path: '/' },
      { name: 'bm_s', domain: 'example.com', path: '/' },
      { name: 'ak_bmsc', domain: '.ebayimg.com', path: '/' }
    ])
    expect(picked).toEqual([
      { name: 'bm_s', url: 'https://ebay.com/' },
      { name: 'cbfcl814c8', url: 'https://www.ebay.com/' },
      { name: 'bm_lso', url: 'https://signin.ebay.com/ws' }
    ])
  })

  it('同名同址只留一条，缺名字或缺域的脏数据直接丢弃', () => {
    const picked = pickEbayChallengeCookies([
      { name: 'bm_s', domain: '.ebay.com' },
      { name: 'bm_s', domain: '.ebay.com', path: '/' },
      { name: 'bm_so', domain: 'www.ebay.com' },
      { name: '', domain: '.ebay.com' },
      { name: 'bm_so', domain: '' },
      { name: 'bm_so' }
    ])
    expect(picked).toEqual([
      { name: 'bm_s', url: 'https://ebay.com/' },
      { name: 'bm_so', url: 'https://www.ebay.com/' }
    ])
  })
})

describe('诊断卡文案（完整中文，不截断）', () => {
  it('431 点名请求头过大与风控验证 Cookie', () => {
    const notice = describeEbayBlockedStatus(431)
    expect(notice.title).toContain('431')
    expect(notice.title).toContain('请求头过大')
    expect(notice.detail).toContain('风控验证 Cookie')
    expect(notice.detail).toContain('一片空白')
  })

  it('403/429/503 各有独立中文口径，其余状态给通用中文说明', () => {
    expect(describeEbayBlockedStatus(403).title).toContain('403')
    expect(describeEbayBlockedStatus(403).detail).toContain('安全验证')
    expect(describeEbayBlockedStatus(429).detail).toContain('频繁')
    expect(describeEbayBlockedStatus(503).detail).toContain('暂时不可用')
    expect(describeEbayBlockedStatus(418).title).toContain('418')
    expect(describeEbayBlockedStatus(418).detail).toContain('没有正常返回页面内容')
  })

  it('任何文案都不带省略号截断', () => {
    for (const status of [431, 403, 429, 503, 418]) {
      const notice = describeEbayBlockedStatus(status)
      expect(notice.title).not.toContain('…')
      expect(notice.detail).not.toContain('…')
    }
  })
})

describe('页面内诊断卡脚本', () => {
  const script = buildEbayBlockedNoticeScript(431)

  it('只在 eBay 域、且文档确实为空时注入（不覆盖 eBay 自己的错误页）', () => {
    expect(script).toContain('skipped-host')
    expect(script).toContain('skipped-not-empty')
    expect(script).toContain('body.children.length')
    expect(script).toContain('ebay\\.com')
    expect(script).toContain(EBAY_BLOCKED_NOTICE_ID)
  })

  it('三个动作齐全：重新加载、清理验证 Cookie 并重试、打开 eBay 登录页', () => {
    expect(script).toContain('重新加载页面')
    expect(script).toContain('清理 eBay 验证 Cookie 并重试')
    expect(script).toContain('打开 eBay 登录页')
    expect(script).toContain('location.reload()')
    expect(script).toContain(EBAY_CLEAR_CHALLENGE_HASH)
    expect(script).toContain('https://signin.ebay.com/')
  })

  it('明说清理范围：只删风控验证 Cookie，不退店铺登录、不动线上商品', () => {
    expect(script).toContain('不会退出店铺登录')
    expect(script).toContain('不会改动任何线上商品数据')
  })

  it('不引入任何外部资源（脚本自包含，无外链脚本/样式/图片）', () => {
    expect(script).not.toContain('<script')
    expect(script).not.toContain('<link')
    expect(script).not.toContain('<img')
    expect(script).not.toContain('http://')
  })
})
