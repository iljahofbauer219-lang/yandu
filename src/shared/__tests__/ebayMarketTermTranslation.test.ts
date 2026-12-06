import { describe, expect, it } from 'vitest'
import { ebayMarketTermTranslation } from '../ebayMarketTermTranslation'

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

  it('未知词明确标记待核对，空词不显示内容', () => {
    expect(ebayMarketTermTranslation('unknownpart')).toBe('待核对')
    expect(ebayMarketTermTranslation('')).toBe('')
  })
})
