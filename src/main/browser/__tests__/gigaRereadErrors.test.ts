import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  app: { getPath: () => process.cwd(), getVersion: () => '1.0.0', on: () => undefined, getName: () => 'test' },
  BaseWindow: class {},
  BrowserWindow: class {},
  WebContentsView: class {},
  clipboard: { writeText: () => undefined, readText: () => '' }
}))

describe('大健云仓重读 extractGigaFacts 登录/风控真实中文报错', () => {
  it('LOGIN 时抛含「大健云仓」的登录引导而非 ReferenceError: name is not defined', async () => {
    const { BrowserWorkspace } = await import('../BrowserWorkspace.js')
    const proto = BrowserWorkspace.prototype as unknown as { extractGigaFacts(wc: unknown): Promise<unknown> }
    const wc = { executeJavaScript: vi.fn().mockResolvedValueOnce('LOGIN') }
    let caught: (Error & { code?: string }) | undefined
    try { await proto.extractGigaFacts.call({}, wc) } catch (e) { caught = e as Error & { code?: string } }
    expect(caught).toBeInstanceOf(Error)
    expect(caught!.message).not.toMatch(/ReferenceError|name is not defined/)
    expect(caught!.message).toBe('大健云仓登录状态已失效，请先在 IE浏览 中登录大健云仓后重试')
    expect(caught!.code).toBe('SUPPLY_LOGIN_REQUIRED')
    expect(wc.executeJavaScript).toHaveBeenCalledTimes(1)
  })

  it('VERIFY 时抛含「大健云仓」的安全验证引导并带 SUPPLY_VERIFY_REQUIRED', async () => {
    const { BrowserWorkspace } = await import('../BrowserWorkspace.js')
    const proto = BrowserWorkspace.prototype as unknown as { extractGigaFacts(wc: unknown): Promise<unknown> }
    const wc = { executeJavaScript: vi.fn().mockResolvedValueOnce('VERIFY') }
    let caught: (Error & { code?: string }) | undefined
    try { await proto.extractGigaFacts.call({}, wc) } catch (e) { caught = e as Error & { code?: string } }
    expect(caught).toBeInstanceOf(Error)
    expect(caught!.message).not.toMatch(/ReferenceError|name is not defined/)
    expect(caught!.message).toBe('大健云仓要求安全验证，请先在 IE浏览 中打开该商品页人工完成验证后重试')
    expect(caught!.code).toBe('SUPPLY_VERIFY_REQUIRED')
    expect(wc.executeJavaScript).toHaveBeenCalledTimes(1)
  })

  it('探测脚本带商品数据上下文约束，避免正常详情页裸词误命中 VERIFY_RATE', async () => {
    const { BrowserWorkspace } = await import('../BrowserWorkspace.js')
    const proto = BrowserWorkspace.prototype as unknown as { extractGigaFacts(wc: unknown): Promise<unknown> }
    const wc = { executeJavaScript: vi.fn().mockResolvedValueOnce('VERIFY') }
    await proto.extractGigaFacts.call({}, wc).catch(() => undefined)
    const script = String(wc.executeJavaScript.mock.calls[0]?.[0] || '')
    expect(script).toContain('productData')
    expect(script).toContain('challenge&&!productData')
  })
})
