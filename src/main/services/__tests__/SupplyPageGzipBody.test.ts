import { readFileSync } from 'node:fs'
import path from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-11-28）：已登录仍建页失败。实锤根因＝客户端出口路径（移动网络）对 >~1MB 明文
 * 上传重置连接：真实 5.36MB body 原样 curl 重放即断（000），≤1MB 变体正常；服务器 loopback 6MB 正常。
 * app 收到截断 body 报 FST_ERR_CTP_INVALID_JSON_BODY(400)，上游中断另表现 502 空体。
 * 修复＝客户端 POST body gzip（5.36MB→约1MB）＋服务器 Fastify gzip 请求体解析（兼容未压缩）。
 */
const svc = readFileSync(path.resolve(process.cwd(), 'src/main/services/SupplyProductDownloadService.ts'), 'utf8')
const app = readFileSync(path.resolve(process.cwd(), 'server/src/app.ts'), 'utf8')

describe('建页请求体 gzip 双端', () => {
  it('客户端压缩并声明 content-encoding', () => {
    expect(svc).toContain("import { gzipSync } from 'node:zlib'")
    expect(svc).toContain("'content-encoding': 'gzip'")
    expect(svc).toContain('body: gzipSync(Buffer.from(JSON.stringify({')
    expect(svc).toContain("}), 'utf8'))")
  })
  it('服务器 gzip 解析兼容未压缩＋原型污染守卫＋400 口径不变', () => {
    expect(app).toContain("import { gunzipSync } from 'node:zlib'")
    expect(app).toContain("app.addContentTypeParser('application/json', { parseAs: 'buffer' }")
    expect(app).toContain("request.headers['content-encoding'] === 'gzip' ? gunzipSync(body as Buffer) : (body as Buffer)")
    expect(app).toContain('/"__proto__"|"constructor"\\s*:/')
    expect(app).toContain("Body is not valid JSON but content-type is set to 'application/json'")
  })
  it('gzip 往返保真（大 body 压缩后显著变小）', () => {
    const payload = JSON.stringify({ html: '<html>' + 'x'.repeat(5_000_000) + '</html>', images: [] })
    const compressed = gzipSync(Buffer.from(payload, 'utf8'))
    expect(compressed.length).toBeLessThan(payload.length / 10)
    expect(gunzipSync(compressed).toString('utf8')).toBe(payload)
  })
})
