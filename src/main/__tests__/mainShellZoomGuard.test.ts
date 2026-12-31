import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 壳页 zoom 防坏：Ctrl+-/Ctrl+滚轮 误缩后，Chromium 按 origin 持久化缩放并在重启时还原，
 * 导致「缩小后重启也回不来」；shell 必须在每次 dom-ready 强制 zoom=1，且 zoom-changed 即时复位。
 * 嵌入浏览器页（BrowserWorkspace 独立 WebContentsView）不在此列，保留用户主动缩放能力。
 */
const read = (...parts: string[]) => readFileSync(path.join(__dirname, '..', '..', ...parts), 'utf8')
const main = read('main', 'main.ts')

describe('壳页 zoom 启动复位与误按拦截', () => {
  it('每次 dom-ready（含启动与渲染重载）强制 shell zoom=1', () => {
    expect(main).toContain("shell.webContents.on('dom-ready', () => shell.webContents.setZoomFactor(1))")
  })
  it('zoom-changed 兜底即时复位', () => {
    expect(main).toContain("shell.webContents.on('zoom-changed', () => shell.webContents.setZoomFactor(1))")
  })
  it('before-input-event 拦截 Ctrl/meta 加减零键盘缩放（zoom-changed 不覆盖键盘路径）', () => {
    expect(main).toContain("shell.webContents.on('before-input-event', (event, input) => {")
    expect(main).toContain("if ((input.control || input.meta) && (['Minus', 'Equal', 'Digit0', 'NumpadSubtract', 'NumpadAdd', 'Numpad0'].includes(input.code) || ['-', '_', '=', '+', '0'].includes(input.key)))")
    expect(main).toContain('event.preventDefault()')
  })
})
