import { describe, expect, it } from 'vitest'
import {
  buildGigaExpiryMessage,
  buildGigaSessionRestoredMessage,
  classifyGigaExpirySignal,
  isGigaCloudUrl,
  readGigaExpirySignal,
  type GigaExpirySignal
} from '../gigaSession'

/**
 * 站点失效信号的口径：站点在自己的 XHR 注入脚本里命中会话失效时，
 * 服务端回 X-ORI-Redirect / X-ORI-Redirect-Msg，页面随即弹原生 alert 挡住采集。
 */
const EXPIRED_HEADERS = {
  'X-ORI-Redirect': 'index.php?route=common/home',
  'X-ORI-Redirect-Msg': 'Page expired, please refresh and try again.'
}

describe('大健云仓站点失效信号识别', () => {
  it('从响应头取出站点重定向与提示文案（头名大小写不敏感）', () => {
    const signal = readGigaExpirySignal(EXPIRED_HEADERS)
    expect(signal).not.toBeNull()
    expect(signal!.redirect).toBe('index.php?route=common/home')
    expect(signal!.message).toBe('Page expired, please refresh and try again.')
  })

  it('响应头里的多值数组也能取出提示文案', () => {
    const signal = readGigaExpirySignal({ 'x-ori-redirect-msg': ['Page expired'] })
    expect(signal!.message).toBe('Page expired')
  })

  it('没有站点信号时返回 null（普通响应不误判）', () => {
    expect(readGigaExpirySignal({ 'Content-Type': ['text/html'] })).toBeNull()
    expect(readGigaExpirySignal(undefined)).toBeNull()
  })

  it('站点明说页面过期 → 判为 PAGE_EXPIRED', () => {
    const kind = classifyGigaExpirySignal(readGigaExpirySignal(EXPIRED_HEADERS))
    expect(kind).toBe('PAGE_EXPIRED')
  })

  it('站点要求跳登录页 → 判为 LOGIN_REQUIRED', () => {
    const kind = classifyGigaExpirySignal({ redirect: 'index.php?route=account/login', message: '' })
    expect(kind).toBe('LOGIN_REQUIRED')
  })

  it('其它用途的重定向不算失效（避免误报）', () => {
    expect(classifyGigaExpirySignal({ redirect: 'index.php?route=cart/cart', message: 'Added to cart' })).toBeNull()
    expect(classifyGigaExpirySignal(null)).toBeNull()
  })

  it('大健云仓域名判定', () => {
    expect(isGigaCloudUrl('https://www.gigab2b.com/index.php?route=common/home')).toBe(true)
    expect(isGigaCloudUrl('https://gigab2b.com/')).toBe(true)
    expect(isGigaCloudUrl('https://www.1688.com/offer/1.html')).toBe(false)
    expect(isGigaCloudUrl('about:blank')).toBe(false)
  })
})

describe('大健云仓失效中文文案', () => {
  const message = buildGigaExpiryMessage('PAGE_EXPIRED', 'https://www.gigab2b.com/index.php?route=product/category', 'https://www.gigab2b.com/index.php?route=common/home')

  it('全中文 + 给出重登动作 + 带上目标与实际停留地址', () => {
    expect(message).toContain('重新登录大健云仓')
    expect(message).toContain('https://www.gigab2b.com/index.php?route=product/category')
    expect(message).toContain('https://www.gigab2b.com/index.php?route=common/home')
  })

  it('不把站点英文原文直接甩给用户', () => {
    expect(message).not.toContain('Page expired')
    expect(message).not.toContain('GIGA_PAGE_EXPIRED')
  })

  it('登录态失效与页面过期是两套话术', () => {
    expect(buildGigaExpiryMessage('LOGIN_REQUIRED', 'https://www.gigab2b.com/', 'https://www.gigab2b.com/')).toContain('登录状态已失效')
  })

  it('空白页不显示空白地址', () => {
    expect(buildGigaExpiryMessage('PAGE_EXPIRED', 'https://www.gigab2b.com/', 'about:blank')).toContain('空白页')
  })

  it('恢复文案是中文且不含英文提示', () => {
    const restored = buildGigaSessionRestoredMessage()
    expect(restored).toContain('已恢复')
    expect(restored).not.toContain('Page expired')
  })

  it('信号结构可用于空文案场景', () => {
    const signal: GigaExpirySignal = { redirect: '', message: '' }
    expect(classifyGigaExpirySignal(signal)).toBeNull()
  })
})
