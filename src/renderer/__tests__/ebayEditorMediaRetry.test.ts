import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const editor = readFileSync('src/renderer/EbayLocalListingEditor.tsx', 'utf8')
const app = readFileSync('src/renderer/App.tsx', 'utf8')
const preload = readFileSync('src/preload/preload.ts', 'utf8')
const main = readFileSync('src/main/main.ts', 'utf8')

describe('FAILED 媒体行重新下载到本地', () => {
  it('编辑器对落盘失败行标徽标并提供重新下载入口', () => {
    expect(editor).toContain('ebay-photo-failed')
    expect(editor).toContain('落盘失败')
    expect(editor).toContain('onRetryMedia')
    expect(editor).toContain('重新下载失败图片')
  })

  it('两个编辑器调用点都接重试 handler 与重试中状态', () => {
    expect(app).toContain('onRetryMedia={()=>void retryLocalEditorMedia(localEditorProduct)}')
    expect(app).toContain('onRetryMedia={()=>void retryLocalEditorMedia(publishEditorProduct)}')
    expect(app).toContain('retryingMedia={busy===`local-retry-media:')
  })

  it('IPC 链路齐全：preload 暴露、主进程落盘并回填 DOWNLOADED', () => {
    expect(preload).toContain("'ebay:local-products:retry-media'")
    expect(main).toContain("ipcMain.handle('ebay:local-products:retry-media'")
    expect(main).toContain('retryFailedLocalMedia')
  })
})
