import { describe, expect, it } from 'vitest'
import { selectEbayMarketResearchBackfillTargets } from '../ebayMarketResearchBackfill'

const product = (listingId: string, coreTermEn: string, title = listingId) => ({ listingId, title, coreTermEn })

describe('启动批量补齐市场快照的目标筛选', () => {
  it('已有快照的商品不重跑检索', () => {
    const { targets, skipped } = selectEbayMarketResearchBackfillTargets(
      [product('a', 'Bumper'), product('b', 'Roof Rack')],
      new Set(['a'])
    )
    expect(targets.map(item => item.listingId)).toEqual(['b'])
    expect(skipped).toEqual([])
  })

  it('缺核心词或核心词为 Unknown Item 的商品跳过并给出中文原因', () => {
    const { targets, skipped } = selectEbayMarketResearchBackfillTargets(
      [product('a', ''), product('b', '  '), product('c', 'Unknown Item'), product('d', 'unknown item'), product('e', 'Bumper')],
      new Set()
    )
    expect(targets.map(item => item.listingId)).toEqual(['e'])
    expect(skipped.map(item => item.listingId)).toEqual(['a', 'b', 'c', 'd'])
    expect(skipped[0].reason).toContain('缺少核心商品词')
    expect(skipped[2].reason).toContain('Unknown Item')
  })

  it('核心词首尾空白不影响判定', () => {
    const { targets } = selectEbayMarketResearchBackfillTargets([product('a', '  Running Boards  ')], new Set())
    expect(targets).toHaveLength(1)
  })
})
