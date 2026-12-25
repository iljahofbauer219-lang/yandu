// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { findVisibleModalElements, installModalBrowserSuppression } from '../modalSuppression'

const rootDir = path.resolve(__dirname, '../../..')

function tick(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 10))
}

describe('全局模态弹窗原生浏览器抑制（渲染层）', () => {
  afterEach(() => { document.body.innerHTML = '' })

  it('识别可见 role=dialog / aria-modal / *-backdrop 弹窗，排除 titlebar-menu-backdrop 与 display:none', () => {
    document.body.innerHTML = `
      <div id="m1" class="dev-rule-modal-backdrop"></div>
      <div id="menu" class="titlebar-menu-backdrop"></div>
      <div id="hidden" class="settings-backdrop" style="display:none"></div>
      <div id="hiddenAttr" class="settings-backdrop" hidden></div>
      <div id="m2" role="dialog"></div>
      <div id="m3" aria-modal="true"></div>
    `
    const ids = findVisibleModalElements(document).map(el => el.id).sort()
    expect(ids).toEqual(['m1', 'm2', 'm3'])
  })

  it('打开弹窗同步 token true、关闭同步 false；嵌套弹窗关掉一个仍保留另一个抑制；卸载清理释放全部 token', async () => {
    const sync = vi.fn()
    const stop = installModalBrowserSuppression(document, sync)
    expect(sync).not.toHaveBeenCalled()

    const outer = document.createElement('div')
    outer.className = 'dev-rule-modal-backdrop'
    document.body.appendChild(outer)
    await tick()
    expect(sync.mock.calls.filter(([, active]) => active)).toHaveLength(1)
    const token1 = sync.mock.calls[0][0]

    const inner = document.createElement('div')
    inner.setAttribute('role', 'dialog')
    document.body.appendChild(inner)
    await tick()
    expect(sync.mock.calls.filter(([, active]) => active)).toHaveLength(2)

    inner.remove()
    await tick()
    expect(sync).toHaveBeenCalledWith(token1, true)
    expect(sync.mock.calls.filter(([t, active]) => t !== token1 && !active)).toHaveLength(1)
    expect(sync.mock.calls.filter(([t, active]) => t === token1 && !active)).toHaveLength(0)

    outer.remove()
    await tick()
    expect(sync.mock.calls.filter(([t, active]) => t === token1 && !active)).toHaveLength(1)

    const late = document.createElement('div')
    late.className = 'settings-backdrop'
    document.body.appendChild(late)
    await tick()
    stop()
    const activeTokens = sync.mock.calls.filter(([, active]) => active).map(([t]) => t)
    for (const t of activeTokens) expect(sync).toHaveBeenCalledWith(t, false)
  })

  it('源码接线守卫：主进程 IPC 与 reload/崩溃复位、preload 与 global.d.ts 通道、App 挂载监听齐全', () => {
    const mainSrc = readFileSync(path.join(rootDir, 'src/main/main.ts'), 'utf8')
    const preloadSrc = readFileSync(path.join(rootDir, 'src/preload/preload.ts'), 'utf8')
    const globalSrc = readFileSync(path.join(rootDir, 'src/renderer/global.d.ts'), 'utf8')
    const appSrc = readFileSync(path.join(rootDir, 'src/renderer/App.tsx'), 'utf8')
    expect(mainSrc).toContain("ipcMain.handle('browser:set-modal-suppressed'")
    expect(mainSrc).toContain('resetModalSuppression()')
    expect(mainSrc).toContain("render-process-gone")
    expect(preloadSrc).toContain("ipcRenderer.invoke('browser:set-modal-suppressed'")
    expect(globalSrc).toContain('setModalSuppressed(')
    expect(appSrc).toContain('installModalBrowserSuppression')
  })
})
