import { describe, expect, it } from 'vitest'
import { versionBaselineSuffix } from '../versionBadge'

describe('versionBaselineSuffix 版本徽标基线差异提示', () => {
  it('运行版本与安装基线一致时无后缀，徽标只显 v版本号', () => {
    expect(versionBaselineSuffix('1.0.42', '1.0.42')).toBe('')
    expect(versionBaselineSuffix('v1.0.42', '1.0.42')).toBe('')
  })

  it('运行版本与安装基线不一致时给出直接可见的基线后缀', () => {
    expect(versionBaselineSuffix('1.0.41', '1.0.42')).toBe('（基线v1.0.42）')
    expect(versionBaselineSuffix('1.0.43', '1.0.42')).toBe('（基线v1.0.42）')
  })

  it('安装基线缺失时不拼空后缀', () => {
    expect(versionBaselineSuffix('1.0.42', '')).toBe('')
    expect(versionBaselineSuffix('1.0.42', undefined)).toBe('')
  })
})
