/**
 * 最终图集检查抓取传输层：内部服务器自签证书，Node undici fetch 必拒
 * （DEPTH_ZERO_SELF_SIGNED_CERT），须走 Electron net.fetch（Chromium 栈，
 * 尊重 setCertificateVerifyProc 钉扎，与 AiAssetRehostService 同一套口径）；
 * 内部判定复用 serverUrl 配置（hostname 相等，协议可不同），外部站点仍走全局 fetch。
 */
import { net } from 'electron'

export function isInternalServerUrl(url: string, serverUrl: string): boolean {
  try {
    return new URL(url).hostname === new URL(serverUrl).hostname
  } catch {
    return false
  }
}

export function resolveInspectionFetch(url: string, serverUrl: string): (input: string, init?: RequestInit) => Promise<Response> {
  if (isInternalServerUrl(url, serverUrl)) {
    try {
      if (net && typeof net.fetch === 'function') return (input, init) => net.fetch(input, init)
    } catch { /* 单测 electron mock 未导出 net 时回退全局 fetch */ }
  }
  return (input, init) => globalThis.fetch(input, init)
}