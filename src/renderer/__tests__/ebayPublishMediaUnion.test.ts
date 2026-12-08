import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-12-08 19:19/19:20 截图）：AI优化图全正常但本地产品编辑丢图——11/25 变 1/25＋「落盘失败」。
 * 根因①＝部分重试 IPC 只回失败行，mergeEbayPublishMedia 以 seed 为全量图源致 10 张 DOWNLOADED 好图被丢；
 * 根因②＝失败行 remoteUrl 指向自有服务器 product-pages 缺失资产（源图曾下载失败）403/404，旧文案裸 HTTP 码。
 * 修复＝以快照全量为底按 remoteUrl 回填重试成功行再 merge；服务器缺资产中文全文点名引导重下/手工上传。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const files = readFileSync(path.resolve(process.cwd(), 'src/main/ebayLocalMediaFiles.ts'), 'utf8')

describe('编辑器部分重试不丢好图', () => {
  it('以快照全量为底按 remoteUrl 回填成功行（保留 id/sortOrder）', () => {
    expect(app).toContain('const updated=lp.snapshot.media.map(row=>{')
    expect(app).toContain("const hit=(result.media||[]).find(r=>r.remoteUrl===row.remoteUrl)")
    expect(app).toContain("downloadStatus:'DOWNLOADED' as const}:row")
    expect(app).toContain('const merged=mergeEbayPublishMedia(updated,lp.snapshot.media)')
    expect(app).not.toContain('mergeEbayPublishMedia(result.media,lp.snapshot.media)')
  })
  it('服务器缺资产与厂商过期链 403/404 中文全文点名（不裸 HTTP 码）', () => {
    expect(files).toContain("const serverMissing=/\\/product-pages\\//.test(remoteUrl)&&(response.status===403||response.status===404)")
    expect(files).toContain('服务器缺该资产：源图曾下载失败，请回正式入库重下图文或在本环节手工上传')
    expect(files).toContain("const providerExpired=/^https?:\\/\\/[^/]*(dashscope|aliyuncs|bfl|blackforest|volces|ark)/i.test(remoteUrl)&&(response.status===403||response.status===404)")
    expect(files).toContain('厂商临时链已过期：当初转存自有服务器失败，请回 AI优化重生成该图')
  })
})
