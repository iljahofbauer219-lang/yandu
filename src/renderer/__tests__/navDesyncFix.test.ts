import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 地址栏与视图脱同步根治（2026-11-29）：打开 detail 1091290 视图停首页/类目而地址栏停留请求 URL。
 * 根因① navigate 的 ERR_ABORTED 兜底以「当前 URL 是否允许」判落地，导航被取代时静默成功；
 * 根因② tasks 页 effect 用陈旧 platform 初值 show/getState，把 1688/nav 起始址灌进地址栏。
 */
const ws = readFileSync(path.resolve(process.cwd(), 'src/main/browser/BrowserWorkspace.ts'), 'utf8')
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const navSeg = ws.split('navigate(platform: Platform, rawUrl: string)')[1]?.split('\n  goBack(')[0] ?? ''

describe('导航落地与地址栏跟随', () => {
  it('ERR_ABORTED 兜底只认同目标落地，弃用 isAllowed(当前URL) 判成功', () => {
    expect(navSeg).toContain('isExpectedLanding(view.webContents.getURL(),url)')
    expect(navSeg).not.toContain('isAllowed(view.webContents.getURL())')
    expect(ws).toContain("import { isExpectedLanding } from '../../shared/navLanding'")
  })
  it('未落地先重试一次，仍不落地则 emitState 回落地址栏并中文报错点名实际停留页', () => {
    const abortSeg = navSeg.split('const aborted=')[1] ?? ''
    expect(abortSeg).toContain('await view.webContents.loadURL(url).catch(()=>undefined)')
    expect(abortSeg.indexOf('await view.webContents.loadURL(url)')).toBeLessThan(abortSeg.indexOf('this.emitState(platform)'))
    expect(abortSeg).toContain('视图实际停在')
    expect(abortSeg).toContain('地址栏已回落实际页面')
  })
  it('tasks 页 show/getState 跟随自身采集页签 platform，不用陈旧初值', () => {
    const eff = app.split("if (page === 'ebay' || page === 'ie-browser'")[1]?.split('}, [platform, page])')[0] ?? ''
    expect(eff).toContain("collectorActiveTabRef.current.platform !== 'ie' ? collectorActiveTabRef.current.platform : platform")
    expect(eff).not.toContain('void window.desktop.browser.show(platform)')
  })
  it('tasks 页 effect 依赖页签 id，onTabs 到达后重跑读回自身页签 URL', () => {
    expect(app).toContain('}, [platform, page, collectorActiveTabId])')
    expect(app).toContain('setCollectorActiveTabId(activeTab?.id ?? null)')
  })
  it('切换页签重置地址跟随基准，首推必须跟随新页签 URL', () => {
    expect(app).toContain('if (activeTab?.id !== collectorActiveTabRef.current?.id) collectorAddressPushedUrl.current = null')
  })
})