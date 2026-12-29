import { describe, expect, it } from 'vitest'
import { friendlyEbayError, friendlySupplyError, friendlyUpdateError, unwrapIpcError } from '../friendlyError'

describe('unwrapIpcError', () => {
  it('剥离 IPC 包装与 Error 前缀（可嵌套多层）', () => {
    const raw = "Error invoking remote method 'warehouse:download': Error: 大健云仓当前为未登录态：商品页价格/规格/文件区被登录墙遮挡"
    expect(unwrapIpcError(raw)).toBe('大健云仓当前为未登录态：商品页价格/规格/文件区被登录墙遮挡')
    expect(unwrapIpcError("Error invoking remote method 'browser:supply:activate': Error: ERR_NETWORK_CHANGED (-21) loading 'https://www.gigab2b.com/index.php?route=common/home'")).toContain('ERR_NETWORK_CHANGED')
  })

  it('无包装消息原样返回', () => {
    expect(unwrapIpcError('图片全部下载失败')).toBe('图片全部下载失败')
    expect(unwrapIpcError('')).toBe('')
  })
})

describe('friendlySupplyError', () => {
  it('未登录闸口消息（带 IPC 包装）→ 中文登录提示 + login', () => {
    const raw = "Error invoking remote method 'warehouse:download': Error: 大健云仓当前为未登录态：商品页价格/规格/文件区被登录墙遮挡（掩码或 Login To See Price），继续下载只会得到残缺详情页。请先在 IE浏览 中登录大健云仓后重试"
    const out = friendlySupplyError(raw)
    expect(out.kind).toBe('login')
    expect(out.brief).toBe('需要登录才能完整下载')
    expect(out.text).toContain('需要登录')
    expect(out.text).toContain('登录后数据下载才完整')
    expect(out.text).not.toContain('Error invoking')
  })

  it('ERR_NETWORK_CHANGED（图2 原串）→ 中文网络提示 + network', () => {
    const raw = "Error invoking remote method 'browser:supply:activate': Error: ERR_NETWORK_CHANGED (-21) loading 'https://www.gigab2b.com/index.php?route=common/home'"
    const out = friendlySupplyError(raw, '大健云仓')
    expect(out.kind).toBe('network')
    expect(out.brief).toBe('网络波动，连接失败')
    expect(out.text).toBe('网络波动，连接大健云仓失败，请检查网络后重试。')
    expect(out.text).not.toContain('ERR_')
  })

  it('会话过期 → session 文案与摘要', () => {
    expect(friendlySupplyError('SERVER_SESSION_EXPIRED').kind).toBe('session')
    expect(friendlySupplyError('SERVER_SESSION_EXPIRED').brief).toBe('会话已过期')
    expect(friendlySupplyError("Error invoking remote method 'warehouse:download': Error: 登录会话已过期，请重新登录后重试").kind).toBe('session')
  })

  it('安全验证 → verify 文案与摘要', () => {
    const out = friendlySupplyError('大健云仓要求安全验证，请先在 IE浏览 中打开该商品页人工完成验证后重试')
    expect(out.kind).toBe('verify')
    expect(out.brief).toBe('需要安全验证')
  })

  it('登录失效哨兵消息归入 login 而非 other', () => {
    expect(friendlySupplyError('大健云仓登录状态已失效，请先在 IE浏览 中登录大健云仓后重试').kind).toBe('login')
  })

  it('重读专属会话 LOGIN/VERIFY 新文案归入 login/verify 模态且不再写 IE浏览', () => {
    const loginOut = friendlySupplyError('大健云仓登录状态已失效，请先在大健云仓采集会话中完成登录后重试')
    expect(loginOut.kind).toBe('login')
    expect(loginOut.text).toContain('大健云仓采集会话')
    expect(loginOut.text).not.toContain('IE浏览')
    const verifyOut = friendlySupplyError('大健云仓要求安全验证，请在大健云仓采集会话中打开该商品页人工完成验证后重试')
    expect(verifyOut.kind).toBe('verify')
    expect(verifyOut.text).toContain('大健云仓采集会话')
    expect(verifyOut.text).not.toContain('IE浏览')
  })

  it('未知错误保留原文并加前缀，不静默吞错', () => {
    const out = friendlySupplyError("Error invoking remote method 'warehouse:download': Error: 商品不存在、已归档或已下架")
    expect(out.kind).toBe('other')
    expect(out.text).toBe('操作失败：商品不存在、已归档或已下架')
    expect(out.brief).toBe('商品不存在、已归档或已下架')
  })

  it('仓名可替换（1688）', () => {
    expect(friendlySupplyError('ERR_NAME_NOT_RESOLVED', '1688').text).toBe('网络波动，连接1688失败，请检查网络后重试。')
  })

  it('browser:navigate 包装串（AI采集横幅截图原串）→ 网络类中文全文', () => {
    const raw = "Error invoking remote method 'browser:navigate': Error: 打开「https://www.gigab2b.com/index.php?route=common/home」失败：ERR_CONNECTION_CLOSED (-100) loading 'https://www.gigab2b.com/index.php?route=common/home'"
    const friendly = friendlySupplyError(raw, '大健云仓')
    expect(friendly.kind).toBe('network')
    expect(friendly.text).toBe('网络波动，连接大健云仓失败，请检查网络后重试。')
    expect(friendly.brief).toBe('网络波动，连接失败')
    expect(friendly.text).not.toContain('ERR_')
  })
})

describe('friendlyUpdateError（右下角自动更新）', () => {
  it('断网原串 → 中文网络文案，英文码只留在详情里', () => {
    const raw = "net::ERR_INTERNET_DISCONNECTED (-106) loading 'https://yandu-download.oss-cn-hangzhou.aliyuncs.com/latest-mac.yml'"
    const out = friendlyUpdateError(raw)
    expect(out.text).toBe('自动更新暂停：网络连接不可用，稍后自动重试')
    expect(out.text).not.toMatch(/ERR_|net::|https:\/\//)
    expect(out.detail).toContain('ERR_INTERNET_DISCONNECTED')
  })

  it('fetch failed 归网络类', () => {
    expect(friendlyUpdateError('fetch failed').text).toContain('网络连接不可用')
  })

  it('TimeoutError / HTTP 403 等未知英文串降级为中文，不外露技术码', () => {
    for (const raw of ['TimeoutError: Timeout was exceeded', 'HTTP 403', 'Certificate validation failed: unable to verify the first certificate']) {
      const out = friendlyUpdateError(raw)
      expect(out.text).toBe('自动更新未完成，稍后会自动重试')
      expect(out.detail).toBe(raw)
    }
  })

  it('主进程已中文化的磁盘空间文案原样保留，不重复加工', () => {
    const raw = '磁盘空间不足：安装更新至少需要 5GB 可用空间，请清理后重试'
    expect(friendlyUpdateError(raw)).toEqual({ text: raw, detail: raw })
  })

  it('空消息不显示空白条', () => {
    expect(friendlyUpdateError(undefined).text).toBe('未知错误')
    expect(friendlyUpdateError("Error invoking remote method 'app:x': Error: ").text).toBe('未知错误')
  })
})

describe('friendlyEbayError（eBay 内嵌浏览器/登录横幅）', () => {
  it('ERR_CONNECTION_CLOSED（登录失败截图原串）→ 中文网络提示，原始串只留 detail', () => {
    const raw = "Error invoking remote method 'ebay:open-seller-hub': Error: ERR_CONNECTION_CLOSED (-100) loading 'https://www.ebay.com/sh/ovw'"
    const out = friendlyEbayError(raw)
    expect(out.text).toBe('网络波动，连接eBay失败，请检查网络或代理后点「重试」。')
    expect(out.text).not.toMatch(/ERR_|net::|https:\/\//)
    expect(out.detail).toContain("ERR_CONNECTION_CLOSED (-100) loading 'https://www.ebay.com/sh/ovw'")
  })

  it('fetch failed 归入网络类', () => {
    expect(friendlyEbayError('fetch failed').text).toContain('网络波动')
  })

  it('无中文的英文串降级为中文，不外露', () => {
    const out = friendlyEbayError('Something went wrong while opening the page')
    expect(out.text).toBe('eBay页面打开失败，请点「重试」，或检查网络后再试。')
    expect(out.detail).toBe('Something went wrong while opening the page')
  })

  it('主进程已中文化的消息原样透传', () => {
    const raw = 'eBay 店铺不存在'
    expect(friendlyEbayError(raw)).toEqual({ text: raw, detail: raw })
    expect(friendlyEbayError('eBay要求安全验证').text).toBe('eBay要求安全验证')
  })

  it('空消息回落未知错误', () => {
    expect(friendlyEbayError('').text).toBe('未知错误')
  })
})
