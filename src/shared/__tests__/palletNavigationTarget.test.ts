import { describe, expect, it } from 'vitest'
import { palletNavigationTarget } from '../supplyPlatformSessions'

describe('货盘页签链接归属判定（按平台注册域隔离）', () => {
  it('本货盘注册域与子域留在本货盘', () => {
    expect(palletNavigationTarget('https://www.saleyee.com/goods-p1.html', 'SALEYEE_NA')).toBe('own')
    expect(palletNavigationTarget('https://saleyee.com/', 'SALEYEE_EU')).toBe('own')
    expect(palletNavigationTarget('https://m.saleyee.com/detail', 'SALEYEE_ME')).toBe('own')
    expect(palletNavigationTarget('https://www.gigab2b.com/index.php', 'GIGACLOUD')).toBe('own')
  })
  it('其它货盘域名与外部域名转通用浏览器', () => {
    expect(palletNavigationTarget('https://www.gigab2b.com/', 'SALEYEE_NA')).toBe('general')
    expect(palletNavigationTarget('https://www.1688.com/', 'SALEYEE_NA')).toBe('general')
    expect(palletNavigationTarget('https://www.saleyee.com/', 'KJDS')).toBe('general')
    expect(palletNavigationTarget('https://example.com/', 'SALEYEE_NA')).toBe('general')
  })
  it('仿冒子域不得冒充本货盘', () => {
    expect(palletNavigationTarget('https://saleyee.com.evil.com/', 'SALEYEE_NA')).toBe('general')
    expect(palletNavigationTarget('https://www.gigab2b.com.evil.com/', 'GIGACLOUD')).toBe('general')
  })
  it('非 http/https 协议与坏网址转通用浏览器兜底', () => {
    expect(palletNavigationTarget('javascript:alert(1)', 'SALEYEE_NA')).toBe('general')
    expect(palletNavigationTarget('file:///C:/x.html', 'SALEYEE_NA')).toBe('general')
    expect(palletNavigationTarget('not a url', 'SALEYEE_NA')).toBe('general')
  })
  it('无 group 或未登记平台不启用货盘闸（返回 null 走原白名单）', () => {
    expect(palletNavigationTarget('https://www.saleyee.com/', undefined)).toBeNull()
    expect(palletNavigationTarget('https://www.saleyee.com/', '')).toBeNull()
    expect(palletNavigationTarget('https://www.saleyee.com/', 'UNKNOWN_CODE')).toBeNull()
  })
})