/**
 * 标题方案的来源必须与方案 id 集合一一对应：
 * 原标优化两套（ORIGINAL_TRIM／FIT_SEARCH）、数据优化六套（SEARCH…BALANCED）。
 * 主进程生成侧不足即抛错，故来源与 id 集合不符只可能是历史串源数据，
 * 必须判为不匹配：不得恢复、不得渲染、不得落库。
 */
import { describe, expect, it } from 'vitest'
import { EBAY_TITLE_SOURCE_VARIANT_IDS, ebayTitleDecisionSource, ebayTitleVariantsMatchSource } from '../ebayTitleSourceVariants'

const factsVariants = [{ id: 'ORIGINAL_TRIM' }, { id: 'FIT_SEARCH' }]
const marketVariants = [{ id: 'SEARCH' }, { id: 'PARAMETER' }, { id: 'BENEFIT' }, { id: 'SCENARIO' }, { id: 'INTENT' }, { id: 'BALANCED' }]

describe('标题方案来源校验', () => {
  it('两个来源的方案 id 集合与生成侧策略一致', () => {
    expect(EBAY_TITLE_SOURCE_VARIANT_IDS.ORIGINAL_FACTS).toEqual(['ORIGINAL_TRIM', 'FIT_SEARCH'])
    expect(EBAY_TITLE_SOURCE_VARIANT_IDS.MARKET).toEqual(['SEARCH', 'PARAMETER', 'BENEFIT', 'SCENARIO', 'INTENT', 'BALANCED'])
  })

  it('各自来源的完整方案判为匹配', () => {
    expect(ebayTitleVariantsMatchSource('ORIGINAL_FACTS', factsVariants)).toBe(true)
    expect(ebayTitleVariantsMatchSource('MARKET', marketVariants)).toBe(true)
  })

  it('数据优化六套不得判为原标优化（串源）', () => {
    expect(ebayTitleVariantsMatchSource('ORIGINAL_FACTS', marketVariants)).toBe(false)
  })

  it('原标优化两套不得判为数据优化', () => {
    expect(ebayTitleVariantsMatchSource('MARKET', factsVariants)).toBe(false)
  })

  it('旧版三套与缺项一律不匹配，保留旧版检测', () => {
    expect(ebayTitleVariantsMatchSource('MARKET', [{ id: 'SEARCH' }, { id: 'PARAMETER' }, { id: 'READABLE' }])).toBe(false)
    expect(ebayTitleVariantsMatchSource('MARKET', marketVariants.slice(0, 5))).toBe(false)
    expect(ebayTitleVariantsMatchSource('ORIGINAL_FACTS', [{ id: 'ORIGINAL_TRIM' }])).toBe(false)
  })

  it('空方案不匹配', () => {
    expect(ebayTitleVariantsMatchSource('MARKET', [])).toBe(false)
    expect(ebayTitleVariantsMatchSource('MARKET', undefined)).toBe(false)
    expect(ebayTitleVariantsMatchSource('ORIGINAL_FACTS', null)).toBe(false)
  })

  it('审核记录缺 source 一律按数据优化处理', () => {
    expect(ebayTitleDecisionSource(null)).toBe('MARKET')
    expect(ebayTitleDecisionSource({})).toBe('MARKET')
    expect(ebayTitleDecisionSource({ source: 'MARKET' })).toBe('MARKET')
    expect(ebayTitleDecisionSource({ source: 'ORIGINAL_FACTS' })).toBe('ORIGINAL_FACTS')
  })
})
