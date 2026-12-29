import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  app: { getPath: () => process.cwd(), getVersion: () => '1.0.0', on: () => undefined, getName: () => 'test' },
  BaseWindow: class {},
  BrowserWindow: class {},
  WebContentsView: class {},
  clipboard: { writeText: () => undefined, readText: () => '' }
}))

function probeWc(innerText: string, onExtract?: () => unknown) {
  const runProbe = (script: string) => {
    const doc = { body: { innerText, textContent: innerText } }
    const loc = { href: 'https://www.gigab2b.com/index.php?route=product/product&product_id=951930' }
    return new Function('document', 'location', `return (${script})`)(doc, loc)
  }
  return {
    executeJavaScript: vi.fn().mockImplementation((script: string) => {
      const code = String(script)
      if (code.includes('const gigaRaw=')) return Promise.resolve(onExtract ? onExtract() : undefined)
      if (code.includes('const challenge=')) return Promise.resolve(runProbe(code))
      return Promise.resolve(undefined)
    })
  }
}

describe('大健云仓重读 extractGigaFacts 登录/风控真实中文报错', () => {
  it('LOGIN 时抛含「大健云仓」的登录引导而非 ReferenceError，且指向大健云仓采集会话而非 IE浏览', async () => {
    const { BrowserWorkspace } = await import('../BrowserWorkspace.js')
    const proto = BrowserWorkspace.prototype as unknown as { extractGigaFacts(wc: unknown): Promise<unknown> }
    const wc = { executeJavaScript: vi.fn().mockResolvedValueOnce('LOGIN') }
    let caught: (Error & { code?: string }) | undefined
    try { await proto.extractGigaFacts.call({}, wc) } catch (e) { caught = e as Error & { code?: string } }
    expect(caught).toBeInstanceOf(Error)
    expect(caught!.message).not.toMatch(/ReferenceError|name is not defined|IE浏览/)
    expect(caught!.message).toBe('大健云仓登录状态已失效，请先在大健云仓采集会话中完成登录后重试')
    expect(caught!.message).toContain('登录状态已失效')
    expect(caught!.code).toBe('SUPPLY_LOGIN_REQUIRED')
    expect(wc.executeJavaScript).toHaveBeenCalledTimes(1)
  })

  it('VERIFY 时抛含「大健云仓」的安全验证引导（专属采集会话）并带 SUPPLY_VERIFY_REQUIRED', async () => {
    const { BrowserWorkspace } = await import('../BrowserWorkspace.js')
    const proto = BrowserWorkspace.prototype as unknown as { extractGigaFacts(wc: unknown): Promise<unknown> }
    const wc = { executeJavaScript: vi.fn().mockResolvedValueOnce('VERIFY') }
    let caught: (Error & { code?: string }) | undefined
    try { await proto.extractGigaFacts.call({}, wc) } catch (e) { caught = e as Error & { code?: string } }
    expect(caught).toBeInstanceOf(Error)
    expect(caught!.message).not.toMatch(/ReferenceError|name is not defined|IE浏览/)
    expect(caught!.message).toBe('大健云仓要求安全验证，请在大健云仓采集会话中打开该商品页人工完成验证后重试')
    expect(caught!.message).toContain('要求安全验证')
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

  it('匿名登录壳（Login To See Price + 掩码、无已登录标识）真实探测判 LOGIN 并抛 SUPPLY_LOGIN_REQUIRED', async () => {
    const { BrowserWorkspace } = await import('../BrowserWorkspace.js')
    const proto = BrowserWorkspace.prototype as unknown as { extractGigaFacts(wc: unknown): Promise<unknown> }
    const text = 'USA / $ Help Center Categories Search Login Home New Arrivals Price Login To See Price Item Code: 123 Return Rate: ** First Arrival Date: ** About GIGA'
    const wc = probeWc(text)
    let caught: (Error & { code?: string }) | undefined
    try { await proto.extractGigaFacts.call({}, wc) } catch (e) { caught = e as Error & { code?: string } }
    expect(caught).toBeInstanceOf(Error)
    expect(caught!.code).toBe('SUPPLY_LOGIN_REQUIRED')
    expect(caught!.message).toContain('大健云仓采集会话')
    expect(caught!.message).not.toContain('IE浏览')
    expect(wc.executeJavaScript).toHaveBeenCalledTimes(1)
  })

  it('已登录详情页（有退出登录/订单标识，即便页脚含 Login 字样）不误判匿名登录墙', async () => {
    const { BrowserWorkspace } = await import('../BrowserWorkspace.js')
    const proto = BrowserWorkspace.prototype as unknown as { extractGigaFacts(wc: unknown): Promise<unknown> }
    const text = '搜索 我的订单 退出登录 单价(件): $67.00 可售库存: 120 物流费: $12.50 GIGA Index: 82.5 Footer Quick Login Links'
    const facts = { priceText: '$67.00', shippingFeeText: '$12.50', gigaIndex: 82.5 }
    const wc = probeWc(text, () => facts)
    const out = await proto.extractGigaFacts.call({ sleep: async () => undefined }, wc)
    expect(out).toEqual(facts)
  })
})
