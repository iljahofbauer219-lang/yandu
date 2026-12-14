/**
 * 合规指纹必须与运行环境的区域无关：
 * 渲染层跑在 Chromium（navigator.language=zh-CN），主进程跑在 Node（默认 en-US）；
 * 指纹里 itemSpecifics 若用 localeCompare 排序，同一份请求两侧会算出不同指纹，
 * 「合规是否当前」永远为假，存入优品仓库被反复弹回且没有任何补救入口。
 */
import { afterEach, describe, expect, it } from 'vitest'
import { complianceCheckFingerprint } from '../complianceFingerprint'
import type { ComplianceCheckRequest } from '../contracts'

const specifics = [
  { name: 'Item Code', value: 'IC-1' },
  { name: '产品名称', value: '球衣展示框' },
  { name: '产品类型', value: '展示框' },
  { name: '产品重量 (磅)', value: '2.5' },
  { name: '材质', value: 'ABS' },
  { name: 'Brand', value: 'Acme' },
  { name: 'Color', value: 'Black' },
  { name: 'MPN', value: 'M-1' },
  { name: 'Country/Region of Manufacture', value: 'China' },
  { name: 'Features', value: 'Wall Mount' },
  { name: 'Size', value: 'Large' },
  { name: 'UPC', value: '000000000000' }
]

const request = (itemSpecifics: Array<{ name: string; value: string }>): ComplianceCheckRequest => ({
  productId: 'listing-1',
  platform: 'EBAY',
  marketplaceSite: 'EBAY_US',
  country: 'US',
  categoryId: '123',
  categoryName: 'Home',
  title: 'Jersey Display Frame',
  description: 'desc',
  imageUrl: 'https://example.com/01.jpg',
  itemSpecifics
})

const originalLocaleCompare = String.prototype.localeCompare

afterEach(() => {
  String.prototype.localeCompare = originalLocaleCompare
})

describe('合规指纹 · 区域无关', () => {
  it('渲染层强制 zh-CN 排序时指纹不变（与主进程 en-US 一致）', () => {
    const baseline = complianceCheckFingerprint(request(specifics))
    const forced = function (this: string, that: string) {
      return originalLocaleCompare.call(this, that, 'zh-CN')
    }
    String.prototype.localeCompare = forced as typeof String.prototype.localeCompare
    expect(complianceCheckFingerprint(request(specifics))).toBe(baseline)
  })

  it('指纹不调用 localeCompare（区域相关的比较一律不得参与）', () => {
    const throwing = function () {
      throw new Error('指纹不得使用 localeCompare')
    }
    String.prototype.localeCompare = throwing as unknown as typeof String.prototype.localeCompare
    expect(() => complianceCheckFingerprint(request(specifics))).not.toThrow()
  })

  it('规格顺序打乱不改变指纹', () => {
    expect(complianceCheckFingerprint(request([...specifics].reverse()))).toBe(complianceCheckFingerprint(request(specifics)))
  })
})
