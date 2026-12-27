import { describe, expect, it } from 'vitest'
import { resolveHotVersionGate } from '../hotVersionGate'

describe('resolveHotVersionGate 热更版本与安装基线门控', () => {
  it('热更版本严格低于安装基线时拒绝并给出含两个版本号的中文原因', () => {
    const r = resolveHotVersionGate('1.0.41', '1.0.42')
    expect(r.allowed).toBe(false)
    expect(r.reason).toContain('1.0.41')
    expect(r.reason).toContain('1.0.42')
    expect(r.reason).toContain('回退')
  })

  it('热更版本等于安装基线时允许（开发 hot:sync 同版本可用）', () => {
    expect(resolveHotVersionGate('1.0.42', '1.0.42').allowed).toBe(true)
  })

  it('热更版本高于安装基线时允许', () => {
    expect(resolveHotVersionGate('1.0.43', '1.0.42').allowed).toBe(true)
    expect(resolveHotVersionGate('1.2.0', '1.1.9').allowed).toBe(true)
    expect(resolveHotVersionGate('2.0.0', '1.9.9').allowed).toBe(true)
  })

  it('支持 v 前缀版本号按数值段比较而不是字符串字典序', () => {
    expect(resolveHotVersionGate('v1.0.42', 'v1.0.42').allowed).toBe(true)
    expect(resolveHotVersionGate('1.0.9', '1.0.10').allowed).toBe(false)
  })

  it('热更版本缺失或非法时安全回退内置（不允许）', () => {
    for (const bad of [undefined, null, '', '   ', 'unknown', '1.0', 142]) {
      const r = resolveHotVersionGate(bad, '1.0.42')
      expect(r.allowed).toBe(false)
      expect(r.reason).toContain('回退')
    }
  })

  it('安装基线版本未知时不误伤热更', () => {
    expect(resolveHotVersionGate('1.0.41', undefined).allowed).toBe(true)
    expect(resolveHotVersionGate('1.0.41', '').allowed).toBe(true)
  })
})
