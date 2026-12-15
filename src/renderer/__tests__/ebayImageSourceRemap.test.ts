import { describe, expect, it } from 'vitest'
import { mergeStoredSourceUrls, originalSourceUrl, swapCurationKeys, swapSourceUrls } from '../ebayImageSourceRemap'

/**
 * 方案 B：面板回写不了 props.sourceImages（原图列表由 App 持有），转存成功后必须由 App 自己把原图地址
 * 换成转存地址。地址一换，所有按地址保存的东西（已确定选区、角色标注、参考图勾选、手动标注）都得跟着搬，
 * 否则重载后「已确定选区」按新地址过滤会把这些图直接过滤掉；合规事实（尺寸/视觉审核）仍按原地址取。
 */
const raw = ['https://vendor.test/a.jpg', 'https://vendor.test/b.jpg']
const stored = 'https://assets.test/ai-assets/a/01.jpg'

describe('原图转存地址回写', () => {
  it('只收本商品原图、且转存地址确实变了的转存结果', () => {
    const result = mergeStoredSourceUrls(raw, [{ sourceUrl: raw[0], url: stored }])
    expect(result.remap).toEqual({ [raw[0]]: stored })
    expect(result.applied).toBe(1)
  })

  it('生成图地址、无关地址、同地址与空地址一律不收', () => {
    const result = mergeStoredSourceUrls(raw, [
      { sourceUrl: 'https://assets.test/ai-assets/gen/01.png', url: 'https://assets.test/ai-assets/gen/02.png' },
      { sourceUrl: 'https://other.test/x.jpg', url: 'https://assets.test/x.jpg' },
      { sourceUrl: raw[1], url: raw[1] },
      { sourceUrl: raw[1], url: '' },
      { sourceUrl: '', url: stored }
    ])
    expect(result.remap).toEqual({})
    expect(result.applied).toBe(0)
  })

  it('重复回写同一结果不重复计数，已有映射保留', () => {
    const first = mergeStoredSourceUrls(raw, [{ sourceUrl: raw[0], url: stored }])
    const again = mergeStoredSourceUrls(raw, [{ sourceUrl: raw[0], url: stored }], first.remap)
    expect(again.applied).toBe(0)
    expect(again.remap).toEqual({ [raw[0]]: stored })
  })

  it('选区、参考图与手动标注按新地址迁移并去重', () => {
    const remap = { [raw[0]]: stored }
    expect(swapSourceUrls([raw[0], raw[1], raw[0]], remap)).toEqual([stored, raw[1]])
  })

  it('角色标注按新地址迁移，冲突时以已是新地址的条目为准', () => {
    const remap = { [raw[0]]: stored }
    expect(swapCurationKeys({ [raw[0]]: { enabled: true, role: 'DETAIL' }, [raw[1]]: { enabled: true, role: 'SCENE' } }, remap))
      .toEqual({ [stored]: { enabled: true, role: 'DETAIL' }, [raw[1]]: { enabled: true, role: 'SCENE' } })
    expect(swapCurationKeys({ [raw[0]]: { enabled: true, role: 'DETAIL' }, [stored]: { enabled: true, role: 'HERO' } }, remap))
      .toEqual({ [stored]: { enabled: true, role: 'HERO' } })
  })

  it('合规事实可由转存地址反查原地址', () => {
    const remap = { [raw[0]]: stored }
    expect(originalSourceUrl(stored, remap)).toBe(raw[0])
    expect(originalSourceUrl(raw[1], remap)).toBe(raw[1])
  })
})
