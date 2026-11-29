import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-11-29 16:30 截图，换网 119.143.81.64 仍复现）：下载图文弹「服务器建页失败 HTTP 400」。
 * 实锤根因＝客户端出口路径对 >~1MB 上传重置（5.36MB 原样/gzip 3.6MB/chunked 均截断），app 收截断 body 报
 * FST_ERR_CTP_INVALID_JSON_BODY。gzip 双端已部署仍不够 → 建页改小 body（meta+html，资产数组置空）＋
 * 资产按 ≤48KB base64 分块（逐块 gzip）POST /:pageId/assets positional write 追加（offset 重传幂等、失败重试一次）。
 */
const svc = readFileSync(path.resolve(process.cwd(), 'src/main/services/SupplyProductDownloadService.ts'), 'utf8')
const routes = readFileSync(path.resolve(process.cwd(), 'server/src/modules/product-pages/routes.ts'), 'utf8')

describe('建页小body＋资产分块追加', () => {
  it('client 初始 POST 资产数组置空（不再 inline base64）', () => {
    expect(svc).toContain('images: [],')
    expect(svc).toContain('descriptionImages: [],')
    expect(svc).toContain('videos: [],')
    expect(svc).toContain('fileAssets: [],')
    expect(svc).not.toContain('images: uploadedGallery.map(toAssetPayload)')
  })
  it('client 分块 ≤48KB base64 且逐块 gzip（实测 134KB 明文仍被截断、64KB gzip 通过）＋offset 幂等＋失败重试一次＋中文全文报错', () => {
    expect(svc).toContain('const CHUNK_CHARS = 48_000')
    expect(svc).toContain('/api/product-pages/${result.pageId}/assets')
    expect(svc).toContain("headers: { 'content-type': 'application/json', 'content-encoding': 'gzip', authorization: `Bearer ${accessToken}` },")
    expect(svc).toContain('body: gzipSync(Buffer.from(payload, \'utf8\'))')
    expect(svc).toContain('if (!assetResponse.ok) assetResponse = await send()')
    expect(svc).toContain('supplyPageCreationFailureMessage(assetResponse.status')
  })
  it('client offset 为字节偏移（base64 字符偏移/4*3）防错位写坏图', () => {
    expect(svc).toContain('offset: (offset / 4) * 3, done')
    expect(svc).toContain("{ list: 'pack', entries: uploadedPackAsset ? [uploadedPackAsset] : [] }")
  })
  it('server 按 list 选名闸（video/file/pack 各自 pattern）＋pack 不合并 meta', () => {
    expect(routes).toContain("const namePattern = list === 'videos' ? VIDEO_NAME_PATTERN : list === 'files' ? FILE_ASSET_NAME_PATTERN : list === 'pack' ? PACK_ASSET_NAME_PATTERN : ASSET_NAME_PATTERN")
    expect(routes).toContain("body.list === 'pack' ? body.list : 'images'")
    expect(routes).toContain("if (body.done && list !== 'pack') {")
  })
  it('server 追加端点：org 校验＋资产名闸＋positional write＋done 合并 meta', () => {
    expect(routes).toContain("app.post('/:pageId/assets', {")
    expect(routes).toContain('bodyLimit: 2 * 1024 * 1024')
    expect(routes).toContain("preHandler: [app.requirePermission('product.edit')]")
    expect(routes).toContain('meta.orgId !== request.currentUser.orgId')
    expect(routes).toContain('namePattern.test(body.name)')
    expect(routes).toContain("offset === 0 ? 'w' : 'r+'")
    expect(routes).toContain('await handle.write(chunk, 0, chunk.length, offset)')
    expect(routes).toContain('meta[list] = [...entries.filter(item => item.name !== body.name)')
  })
})
