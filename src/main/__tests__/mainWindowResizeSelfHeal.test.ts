import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 键盘缩放自愈：Windows 下 Win+↓/↑（取消最大化/最小化还原）时窗口尺寸事件可能先于
 * content size 落定触发，shell WebContentsView 边界卡在旧尺寸，嵌入页随之不恢复；
 * maximize/unmaximize/restore 必须走 selfHealShellBounds（立即 + 120ms 补算）。
 */
const read = (...parts: string[]) => readFileSync(path.join(__dirname, '..', '..', ...parts), 'utf8')
const main = read('main', 'main.ts')

describe('主窗口键盘缩放后 shell 边界自愈', () => {
  it('selfHealShellBounds 立即重算并 120ms 去抖补算（拖拽连续 resize 不堆定时器）', () => {
    expect(main).toContain('let shellHealTimer: NodeJS.Timeout | undefined')
    expect(main).toContain('const selfHealShellBounds = () => { resizeShell(); if (shellHealTimer) clearTimeout(shellHealTimer); shellHealTimer = setTimeout(() => { shellHealTimer = undefined; resizeShell() }, 120) }')
  })
  it('resize 事件也走延迟补算（Win+←/→ snap 与拖拽边缘时 content size 可能未落定）', () => {
    expect(main).toContain("mainWindow.on('resize', () => selfHealShellBounds())")
  })
  it('maximize/unmaximize 事件先自愈边界再推送 window:maximized 状态', () => {
    expect(main).toContain("mainWindow.on('maximize', () => { selfHealShellBounds(); shellWebContents?.send('window:maximized', true) })")
    expect(main).toContain("mainWindow.on('unmaximize', () => { selfHealShellBounds(); shellWebContents?.send('window:maximized', false) })")
  })
  it('restore（最小化还原）同样触发自愈', () => {
    expect(main).toContain("mainWindow.on('restore', () => { selfHealShellBounds() })")
  })
})
