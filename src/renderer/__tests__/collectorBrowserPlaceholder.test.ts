/**
 * 采集浏览器占位层：用户红框指出打开大健云仓（gigab2b）时槽位显示「正在准备 1688 浏览器…」。
 * 根因：占位文案由 platform 状态决定，而大健云仓供应会话在主进程里就是 platform '1688'
 * （activateSupplyPlatform 设 active='1688'、视图由 createView('1688') 创建），站点名与平台码被混为一谈。
 * 口径：文案只按实际目标站点判定，且原生视图已附着时根本不渲染占位层。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const app = readFileSync(path.resolve(__dirname, '..', 'App.tsx'), 'utf8')
const contracts = readFileSync(path.resolve(__dirname, '..', '..', 'shared', 'contracts.ts'), 'utf8')

const slotStart = app.indexOf('<div className="browser-slot" ref={browserSlot}>')
const slotEnd = app.indexOf('</section>', slotStart)
const slot = app.slice(slotStart, slotEnd)

const navStart = app.indexOf('const navTargetName = (url: string) =>')
const navEnd = app.indexOf('\n', navStart)
const nav = app.slice(navStart, navEnd)

const selectStart = app.indexOf('const selectSupplyPlatform = (code: SupplyPlatformCode, name: string) => {')
const selectEnd = app.indexOf('const updateProtection=', selectStart)
const select = app.slice(selectStart, selectEnd)

describe('采集浏览器占位层 · 站点口径', () => {
  it('守卫锚点没漂', () => {
    expect(slotStart).toBeGreaterThan(0)
    expect(slotEnd).toBeGreaterThan(slotStart)
    expect(navStart).toBeGreaterThan(0)
    expect(selectStart).toBeGreaterThan(0)
    expect(selectEnd).toBeGreaterThan(selectStart)
  })

  it('占位文案不再由 platform 平台码推导（1688 误标根因）', () => {
    expect(app).not.toContain("platform === 'ozon' ? 'Ozon' : platform === 'web' ? '网页' : '1688'")
  })

  it('占位文案按实际目标站点判定', () => {
    expect(slot).toContain('navTargetName(')
    expect(slot).toContain('正在打开')
  })

  it('站点判定覆盖大健云仓 / 1688 / Ozon', () => {
    expect(nav).toContain('gigab2b')
    expect(nav).toContain('大健云仓')
    expect(nav).toContain('1688')
    expect(nav).toContain('Ozon')
  })

  it('原生视图已附着时不渲染占位层', () => {
    expect(slot).toContain('viewAttached')
    expect(contracts).toContain('viewAttached?: boolean')
  })

  it('打开通用站点页签时不再等整页加载完才切平台态', () => {
    const setPlatformAt = select.indexOf("setPlatform('web')")
    const openTabAt = select.indexOf("window.desktop.browser.openTab('web', supplyPlatformUrls[code]")
    expect(setPlatformAt).toBeGreaterThan(0)
    expect(openTabAt).toBeGreaterThan(setPlatformAt)
  })
})
