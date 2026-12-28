import { describe, expect, it } from 'vitest'
import {
  EBAY_ACTIVE_SKU_PAGE_SIZE,
  buildEbayActiveSkuFetchPageScript,
  buildEbayActiveSkuFetchUrl,
  evaluateEbayActiveSkuPage
} from '../ebayActiveSkuScan'

const basePage = {
  offset: 0,
  limit: EBAY_ACTIVE_SKU_PAGE_SIZE,
  status: 200,
  respUrl: 'https://www.ebay.com/sh/lst/active?limit=200&offset=0&sort=title',
  login: false,
  risk: false,
  sortStripped: false,
  expectedTotal: 2,
  rows: [
    { listingId: '123456789', sku: ' 1601724 ', title: '  Brake  Kit ', price: 'US $10.00' },
    { listingId: '987654321', sku: '1091290', title: 'Mirror', price: '' }
  ]
}

describe('ebayActiveSkuScan · Seller Hub 只读 SKU 补抓', () => {
  it('URL 显式携带 sort=title 与分页参数、不带目录筛选', () => {
    const u = new URL(buildEbayActiveSkuFetchUrl(1000))
    expect(u.pathname).toBe('/sh/lst/active')
    expect(u.searchParams.get('limit')).toBe('200')
    expect(u.searchParams.get('offset')).toBe('1000')
    expect(u.searchParams.get('sort')).toBe('title')
    expect(u.searchParams.has('storeCatIds')).toBe(false)
  })

  it('页内脚本使用登录 Cookie 只读 fetch 并提取 listingSKU 列与风控标识', () => {
    const script = buildEbayActiveSkuFetchPageScript(200)
    expect(script).toContain("credentials:'include'")
    expect(script).toContain('sort=title')
    expect(script).toContain('listingSKU')
    expect(script).toContain('DOMParser')
    expect(script.toLowerCase()).toContain('challenge')
  })

  it('正常页解析归一 SKU 与空白，并按 expectedTotal 判定完成', () => {
    const res = evaluateEbayActiveSkuPage(basePage)
    expect(res.ok).toBe(true)
    expect(res.done).toBe(true)
    expect(res.reason).toBe('')
    expect(res.rows[0]).toEqual({ listingId: '123456789', sku: '1601724', title: 'Brake Kit', price: 'US $10.00' })
  })

  it('未达 expectedTotal 且行数满页时未完成，需继续翻页', () => {
    const rows = Array.from({ length: 200 }, (_, i) => ({ listingId: String(10000000 + i), sku: '111', title: 't', price: '' }))
    const res = evaluateEbayActiveSkuPage({ ...basePage, offset: 0, expectedTotal: 450, rows })
    expect(res.ok).toBe(true)
    expect(res.done).toBe(false)
  })

  it('登录失效、人机验证、排序参数被剥离一律硬停止且不返回半成品行', () => {
    expect(evaluateEbayActiveSkuPage({ ...basePage, login: true })).toMatchObject({ ok: false, done: false, rows: [] })
    expect(evaluateEbayActiveSkuPage({ ...basePage, login: true }).reason).toContain('登录')
    expect(evaluateEbayActiveSkuPage({ ...basePage, risk: true })).toMatchObject({ ok: false, done: false, rows: [] })
    expect(evaluateEbayActiveSkuPage({ ...basePage, risk: true }).reason).toContain('安全验证')
    expect(evaluateEbayActiveSkuPage({ ...basePage, sortStripped: true })).toMatchObject({ ok: false, done: false, rows: [] })
  })

  it('未到 expectedTotal 却返回空页视为未完成失败，防止静默拿部分 SKU 集合', () => {
    const res = evaluateEbayActiveSkuPage({ ...basePage, offset: 1000, expectedTotal: 5115, rows: [] })
    expect(res.ok).toBe(false)
    expect(res.done).toBe(false)
    expect(res.reason).toContain('未完成')
  })
})
