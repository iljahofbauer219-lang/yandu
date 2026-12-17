/**
 * eBay 店铺浏览页被 eBay 风控拦截（HTTP 4xx/5xx 且文档为空）时，应用必须给出完整中文诊断卡，
 * 而不是把 431 的空文档静默渲染成「一片空白」。
 * 现网取证 2026-12-17：https://www.ebay.com/sl/sell 主框架 responseStatus=431、body 零子节点；
 * www.ebay.com 请求头 Cookie 约 10.6KB，风控挑战 Cookie（bm_s / bm_so / bm_lso / ak_bmsc / chlgref / cpt / cbfcl*）占大头。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const ws = readFileSync(path.resolve(__dirname, '../BrowserWorkspace.ts'), 'utf8')

const bindStart = ws.indexOf('private bindEbayBlockedNotice(')
const bindEnd = ws.indexOf('private async waitEbayViewReady(', bindStart)
const seg = ws.slice(bindStart, bindEnd)

const loginStart = ws.indexOf('async openCredentialLogin(')
const loginEnd = ws.indexOf('async newEbayTab(', loginStart)
const loginSeg = ws.slice(loginStart, loginEnd)

const tabStart = ws.indexOf('async newEbayTab(')
const tabEnd = ws.indexOf('原商品页落地判断', tabStart)
const tabSeg = ws.slice(tabStart, tabEnd)

describe('eBay 被拦截诊断卡 · 接线', () => {
  it('守卫锚点没漂（三个方法段都能定位）', () => {
    expect(bindStart).toBeGreaterThan(0)
    expect(bindEnd).toBeGreaterThan(bindStart)
    expect(loginStart).toBeGreaterThan(0)
    expect(loginEnd).toBeGreaterThan(loginStart)
    expect(tabStart).toBeGreaterThan(0)
    expect(tabEnd).toBeGreaterThan(tabStart)
  })

  it('判定、白名单与脚本都取自 shared 纯函数，主进程不自带第二套口径', () => {
    expect(ws).toContain("from '../../shared/ebayBlockedPageNotice'")
    expect(ws).toContain('buildEbayBlockedNoticeScript')
    expect(ws).toContain('isEbayBlockedStatus')
    expect(ws).toContain('pickEbayChallengeCookies')
    expect(ws).toContain('EBAY_CLEAR_CHALLENGE_HASH')
  })

  it('主框架状态来自 did-navigate，注入走 did-stop-loading，动作走 did-navigate-in-page', () => {
    expect(seg).toContain("contents.on('did-navigate', (_event, _url, httpStatusCode)")
    expect(seg).toContain('this.ebayMainFrameStatus.set(contents, httpStatusCode)')
    expect(seg).toContain("contents.on('did-stop-loading'")
    expect(seg).toContain('this.showEbayBlockedNotice(contents)')
    expect(seg).toContain("contents.on('did-navigate-in-page'")
    expect(seg).toContain('this.handleEbayBlockedAction(contents, url)')
  })

  it('店铺登录页与 eBay 新标签页都接线，其它平台登录页不接', () => {
    expect(loginSeg).toContain('if(ebayAccount)this.bindEbayBlockedNotice(view)')
    expect(tabSeg).toContain('this.bindEbayBlockedNotice(view)')
  })
})

describe('eBay 被拦截诊断卡 · 判定与注入', () => {
  it('只有 4xx/5xx 才注入，且注入失败不抛（页面销毁/导航中属正常）', () => {
    expect(seg).toContain('if(!status||!isEbayBlockedStatus(status)||contents.isDestroyed())return')
    expect(seg).toContain('contents.executeJavaScript(buildEbayBlockedNoticeScript(status),true)')
    expect(seg).toContain('catch')
  })

  it('绝不用 innerHTML 覆盖整页：eBay 自带的错误页/验证页必须原样保留', () => {
    expect(seg).not.toContain('document.body.innerHTML')
    expect(seg).not.toContain('clearStorageData')
  })
})

describe('eBay 被拦截诊断卡 · 清理动作', () => {
  it('只按 shared 白名单删 Cookie，登录态不被触碰，删完重载当前页', () => {
    expect(seg).toContain('const removals=pickEbayChallengeCookies(cookies)')
    expect(seg).toContain('session.cookies.remove(item.url,item.name)')
    expect(seg).toContain('contents.reload()')
  })

  it('清理失败只记日志不静默吞掉，也不阻断重载', () => {
    expect(seg).toContain('[ebay-blocked]')
    expect(seg).toContain('console.error')
  })
})
