/**
 * 供应会话（1688 / 大健云仓）打开链路：用户反馈打开 gigab2b 很慢且长时间露「正在准备 1688 浏览器…」占位。
 * 根因一：activateSupplyPlatform / openSupplyUrl 先 await 整段首屏加载，最后才 attachView，
 *         加载期间原生视图未附着，槽位一直露占位层（与 openCredentialLogin「先挂载视图」的既有范式相反）。
 * 根因二：openTab 对大健云仓深链的首页改写只看 gigaLoginOk（默认 false、从未检查也是 false），
 *         会话实际在线但未跑过登录检查时，深链被静默改落首页。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const ws = readFileSync(path.resolve(__dirname, '../BrowserWorkspace.ts'), 'utf8')
const contracts = readFileSync(path.resolve(__dirname, '../../../shared/contracts.ts'), 'utf8')

const activateStart = ws.indexOf('async activateSupplyPlatform(')
const activateEnd = ws.indexOf('async openSupplyUrl(', activateStart)
const activate = ws.slice(activateStart, activateEnd)

const supplyStart = ws.indexOf('async openSupplyUrl(')
const supplyEnd = ws.indexOf('async startBuiltInCollector(', supplyStart)
const supply = ws.slice(supplyStart, supplyEnd)

const openTabStart = ws.indexOf('async openTab(platform: Platform, url: string')
const openTabEnd = ws.indexOf('const id = crypto.randomUUID()', openTabStart)
const openTab = ws.slice(openTabStart, openTabEnd)

const stateStart = ws.indexOf('getState(platform: Platform): BrowserState {')
const stateEnd = ws.indexOf('\n  }', stateStart)
const state = ws.slice(stateStart, stateEnd)

const ensureStart = ws.indexOf('async ensureGigaCloudLogin(')
const ensureEnd = ws.indexOf('// 站点会话失效后的凭据恢复', ensureStart)
const ensure = ws.slice(ensureStart, ensureEnd)

describe('供应会话打开链路 · 先附着后加载', () => {
  it('守卫锚点没漂', () => {
    expect(activateStart).toBeGreaterThan(0)
    expect(activateEnd).toBeGreaterThan(activateStart)
    expect(supplyStart).toBeGreaterThan(0)
    expect(supplyEnd).toBeGreaterThan(supplyStart)
    expect(openTabStart).toBeGreaterThan(0)
    expect(openTabEnd).toBeGreaterThan(openTabStart)
    expect(stateStart).toBeGreaterThan(0)
    expect(stateEnd).toBeGreaterThan(stateStart)
    expect(ensureStart).toBeGreaterThan(0)
    expect(ensureEnd).toBeGreaterThan(ensureStart)
  })

  it('激活供应平台：先附着视图再发网络加载', () => {
    const attachAt = activate.indexOf('this.attachView(view)')
    const configureAt = activate.indexOf("await this.configureNetworkAndLoad('1688', view)")
    const profileLoadAt = activate.indexOf('await view.webContents.loadURL(profile.url)')
    expect(attachAt).toBeGreaterThan(0)
    expect(configureAt).toBeGreaterThan(attachAt)
    expect(profileLoadAt).toBeGreaterThan(attachAt)
  })

  it('供应站内跳链：先附着视图再发网络加载', () => {
    const attachAt = supply.indexOf('this.attachView(view)')
    const configureAt = supply.indexOf("await this.configureNetworkAndLoad('1688', view)")
    const loadAt = supply.indexOf('await view.webContents.loadURL(parsed.toString())')
    expect(attachAt).toBeGreaterThan(0)
    expect(configureAt).toBeGreaterThan(attachAt)
    expect(loadAt).toBeGreaterThan(attachAt)
  })

  it('大健云仓深链只在已确认会话失效时才改落首页', () => {
    expect(ws).toContain('private gigaLoginChecked = false')
    expect(openTab).toContain('this.gigaLoginChecked')
    expect(openTab).toContain('!this.gigaLoginOk')
    expect(openTab).not.toContain('gigaHost && !this.gigaLoginOk && targetUrl !== gigaHome')
    expect(ensure).toContain('this.gigaLoginChecked = true')
  })

  it('状态推送带出视图是否已附着', () => {
    expect(state).toContain('viewAttached:')
    expect(contracts).toContain('viewAttached?: boolean')
  })
})
