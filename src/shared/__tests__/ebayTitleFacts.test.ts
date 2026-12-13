/**
 * 原标优化事实指纹守卫：
 * 确认链复用同一 titleDecision，但新鲜度不再绑市场快照，而绑「原标题＋下载页事实」指纹；
 * 指纹须对同输入稳定、对标题/正文/属性任一变化敏感，供主进程确认时重算比对。
 */
import { describe, expect, it } from 'vitest'
import { ebayTitleFactsKey } from '../ebayTitleFacts'

const specs = [{ name: 'Fitment', value: 'Jeep Wrangler JL 4 Doors' }, { name: 'Material', value: 'Aluminum' }]

describe('原标优化事实指纹', () => {
  it('同输入稳定', () => {
    expect(ebayTitleFactsKey('Running Boards', 'desc text', specs)).toBe(ebayTitleFactsKey('Running Boards', 'desc text', specs))
  })

  it('原标题、正文、属性任一变化都改指纹', () => {
    const base = ebayTitleFactsKey('Running Boards', 'desc text', specs)
    expect(ebayTitleFactsKey('Running Boards Pro', 'desc text', specs)).not.toBe(base)
    expect(ebayTitleFactsKey('Running Boards', 'desc text changed', specs)).not.toBe(base)
    expect(ebayTitleFactsKey('Running Boards', 'desc text', [...specs, { name: 'Color', value: 'Black' }])).not.toBe(base)
  })

  it('属性顺序与首尾空白不影响指纹', () => {
    expect(ebayTitleFactsKey(' Running Boards ', 'desc text', [...specs].reverse())).toBe(ebayTitleFactsKey('Running Boards', 'desc text', specs))
  })

  it('空事实也有确定指纹，不与有事实混淆', () => {
    expect(ebayTitleFactsKey('Running Boards', '', [])).not.toBe(ebayTitleFactsKey('Running Boards', 'desc', []))
  })
})
