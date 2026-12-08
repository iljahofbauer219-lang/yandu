import { describe, expect, it } from 'vitest'
import type { EbayImageInspection } from '../contracts'
import { isDefinitelyDeadImage } from '../ebayDeadImage'

const image = (overrides: Partial<EbayImageInspection>): EbayImageInspection => ({ url: 'https://provider.example/a.png', reachable: false, format: 'unknown', width: 0, height: 0, longestEdge: 0, status: 'BLOCKED', findings: [], ...overrides })

describe('isDefinitelyDeadImage', () => {
  it('accepts an expired vendor link answered with 403/404/410', () => {
    expect(isDefinitelyDeadImage(image({ findings: ['图片无法读取：HTTP 403'] }))).toBe(true)
    expect(isDefinitelyDeadImage(image({ findings: ['图片无法读取：HTTP 404'] }))).toBe(true)
    expect(isDefinitelyDeadImage(image({ findings: ['图片无法读取：HTTP 410'] }))).toBe(true)
  })

  it('refuses transient network failures so a healthy image is never removed', () => {
    expect(isDefinitelyDeadImage(image({ findings: ['图片无法读取：The operation was aborted due to timeout'] }))).toBe(false)
    expect(isDefinitelyDeadImage(image({ findings: ['图片无法读取：fetch failed'] }))).toBe(false)
    expect(isDefinitelyDeadImage(image({ findings: ['图片无法读取：HTTP 500'] }))).toBe(false)
    expect(isDefinitelyDeadImage(undefined)).toBe(false)
  })

  it('refuses any image that is still readable', () => {
    expect(isDefinitelyDeadImage(image({ reachable: true, status: 'PASSED', findings: [] }))).toBe(false)
    expect(isDefinitelyDeadImage(image({ reachable: true, status: 'BLOCKED', findings: ['最长边仅 300px，低于500px'] }))).toBe(false)
  })
})
