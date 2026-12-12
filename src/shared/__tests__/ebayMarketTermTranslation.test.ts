import { describe, expect, it } from 'vitest'
import type { EbayMarketResearchSnapshot } from '../contracts'
import { applyEbayMarketTermTranslations, ebayMarketTermDisplayGloss, ebayMarketTermTranslation, isEbayMarketTermNumericSpec, isReliableChineseTranslation, markEbayMarketTermsUnavailable } from '../ebayMarketTermTranslation'

describe('eBay 市场词中文释义', () => {
  it('翻译核心商品词与当前市场词', () => {
    expect(ebayMarketTermTranslation('Tailgate Lift Assist System')).toBe('尾门升降辅助系统')
    expect(ebayMarketTermTranslation('trailer')).toBe('拖车')
    expect(ebayMarketTermTranslation('ramp')).toBe('坡道')
    expect(ebayMarketTermTranslation('utility')).toBe('多功能')
    expect(ebayMarketTermTranslation('sided')).toBe('双侧')
    expect(ebayMarketTermTranslation('2 Sided Tailgate Lift Assist System')).toBe('2 双侧尾门升降辅助系统')
    expect(ebayMarketTermTranslation('Tailgate Lift Assist System 350 Pounds')).toBe('尾门升降辅助系统 350 磅')
    expect(ebayMarketTermTranslation('Tailgate Lift Assist System Black')).toBe('尾门升降辅助系统 黑色')
    expect(ebayMarketTermTranslation('Tailgate Lift Assist System Yellow')).toBe('尾门升降辅助系统 黄色')
    expect(ebayMarketTermTranslation('Tailgate Lift Assist System 400 Pounds')).toBe('尾门升降辅助系统 400 磅')
  })

  it('词典未命中的词不再回落「待核对」占位，空词不显示内容', () => {
    expect(ebayMarketTermTranslation('unknownpart')).toBe('')
    expect(ebayMarketTermTranslation('')).toBe('')
  })
})

describe('翻译模型返回值的可信判定', () => {
  it('真中文释义可用', () => {
    expect(isReliableChineseTranslation('Running Boards', '侧踏板')).toBe(true)
    expect(isReliableChineseTranslation('jeep', 'Jeep 吉普')).toBe(true)
  })

  it('模型失败时原样回退英文，必须判为不可信（不得把英文当中文显示）', () => {
    expect(isReliableChineseTranslation('running', 'running')).toBe(false)
    expect(isReliableChineseTranslation('Running Boards', 'running boards')).toBe(false)
    expect(isReliableChineseTranslation('board', 'BOARD')).toBe(false)
  })

  it('空值与无中文的返回值不可信', () => {
    expect(isReliableChineseTranslation('side', '')).toBe(false)
    expect(isReliableChineseTranslation('side', '   ')).toBe(false)
    expect(isReliableChineseTranslation('', '侧踏板')).toBe(false)
    expect(isReliableChineseTranslation('side', 'side step')).toBe(false)
  })
})

const snapshot = (): EbayMarketResearchSnapshot => ({
  id: 'snapshot-1',
  storeId: 'store-1',
  listingId: 'listing-1',
  marketplaceId: 'EBAY_US',
  categoryId: '33650',
  categoryName: 'Running Boards & Step Bars',
  condition: 'New',
  query: 'Running Boards',
  periodDays: 90,
  source: 'EBAY_PRODUCT_RESEARCH',
  sourceUrl: 'https://www.ebay.com/sh/research',
  fetchedAt: '2026-12-10T00:00:00.000Z',
  sampleCount: 2,
  metrics: [],
  samples: [],
  keywords: [
    { term: 'running', count: 50, coverage: 100, factStatus: 'CONFIRMED', factSource: '原商品标题或属性已确认' },
    { term: 'board', count: 50, coverage: 100, factStatus: 'CONFIRMED', factSource: '原商品标题或属性已确认' }
  ],
  combinations: [
    { term: 'side step', count: 12, coverage: 24, factStatus: 'REVIEW', factSource: '市场成交词，需结合商品事实人工确认' }
  ],
  coreVariants: [
    { term: 'running boards', count: 30, coverage: 60, factStatus: 'REVIEW', factSource: '核心词短语变体' }
  ]
}) as EbayMarketResearchSnapshot

describe('把翻译结果写回市场研究快照', () => {
  it('按词写入中文释义，核心词单独落 queryZh', () => {
    const updated = applyEbayMarketTermTranslations(snapshot(), {
      running: '踏板',
      board: '板',
      'side step': '侧踏步',
      'Running Boards': '侧踏板'
    })
    expect(updated.keywords[0].zh).toBe('踏板')
    expect(updated.keywords[1].zh).toBe('板')
    expect(updated.combinations[0].zh).toBe('侧踏步')
    expect(updated.coreVariants?.[0].zh).toBe('侧踏板')
    expect(updated.queryZh).toBe('侧踏板')
  })

  it('没有映射的词保持无中文，界面继续标待核对', () => {
    const updated = applyEbayMarketTermTranslations(snapshot(), { running: '踏板' })
    expect(updated.keywords[0].zh).toBe('踏板')
    expect(updated.keywords[1].zh).toBeUndefined()
    expect(updated.combinations[0].zh).toBeUndefined()
    expect(updated.queryZh).toBeUndefined()
  })

  it('不可信返回值不写入（模型失败回退英文）', () => {
    const updated = applyEbayMarketTermTranslations(snapshot(), { running: 'running', board: '' })
    expect(updated.keywords[0].zh).toBeUndefined()
    expect(updated.keywords[1].zh).toBeUndefined()
  })

  it('已有中文会被更新的可信译文覆盖，值不变时返回同一个快照引用', () => {
    const first = applyEbayMarketTermTranslations(snapshot(), { running: '踏板' })
    const second = applyEbayMarketTermTranslations(first, { running: '跑步' })
    expect(second.keywords[0].zh).toBe('跑步')
    expect(applyEbayMarketTermTranslations(first, {})).toBe(first)
    expect(applyEbayMarketTermTranslations(first, { running: '踏板' })).toBe(first)
  })

  it('词形大小写不同也能命中', () => {
    const updated = applyEbayMarketTermTranslations(snapshot(), { 'SIDE STEP': '侧踏步' })
    expect(updated.combinations[0].zh).toBe('侧踏步')
  })
})

describe('记录已尝试但无可靠中文的市场词', () => {
  it('把无释义的词记进 zhUnavailable，避免每次启动重复付费重译', () => {
    const first = markEbayMarketTermsUnavailable(snapshot(), ['vevor', ' 2019-2026 '])
    expect(first.zhUnavailable).toEqual(['vevor', '2019-2026'])
    expect(markEbayMarketTermsUnavailable(first, ['vevor'])).toBe(first)
    const second = markEbayMarketTermsUnavailable(first, ['VEVOR', 'gmc'])
    expect(second.zhUnavailable).toEqual(['vevor', '2019-2026', 'gmc'])
  })

  it('空列表不改动快照，也不碰已有中文', () => {
    const base = applyEbayMarketTermTranslations(snapshot(), { running: '踏板' })
    expect(markEbayMarketTermsUnavailable(base, [])).toBe(base)
    expect(markEbayMarketTermsUnavailable(base, ['board']).keywords[0].zh).toBe('踏板')
  })
})

describe('无需翻译的规格词判定', () => {
  it('纯数字、年份区间、尺寸与功率电压词判为无需翻译', () => {
    for (const term of ['48v', '1200w', '750w', '500w', '350w', '24v', "10'x10", "10'x30", "10'x", '2019-2026', '2015-2027', '19-26', '924-510', '2010-2016', '2003-2009', '2 pcs', '350LB']) {
      expect(isEbayMarketTermNumericSpec(term), term).toBe(true)
    }
  })

  it('品牌、型号与普通英文词不判为规格词', () => {
    for (const term of ['vevor', 'f150', '4runner', 'n210', '4runner n210', 'running', 'board', 'side step', 'hecasa', '']) {
      expect(isEbayMarketTermNumericSpec(term), term).toBe(false)
    }
  })
})

describe('界面释义取值', () => {
  it('落库中文优先显示', () => {
    expect(ebayMarketTermDisplayGloss('running', '侧踏', new Set())).toBe('侧踏')
  })

  it('规格词与模型保留原文的词不显示中文行', () => {
    expect(ebayMarketTermDisplayGloss('48v', undefined, new Set())).toBeNull()
    expect(ebayMarketTermDisplayGloss('2019-2026', undefined, new Set())).toBeNull()
    expect(ebayMarketTermDisplayGloss('vevor', undefined, new Set(['vevor']))).toBeNull()
    expect(ebayMarketTermDisplayGloss('VEVOR', undefined, new Set(['vevor']))).toBeNull()
  })

  it('词典命中的词回落显示；词典未命中的词不显示中文行（交由失败提示与重试入口承接）', () => {
    expect(ebayMarketTermDisplayGloss('trailer', undefined, new Set())).toBe('拖车')
    expect(ebayMarketTermDisplayGloss('unknownword', undefined, new Set())).toBeNull()
  })
})
