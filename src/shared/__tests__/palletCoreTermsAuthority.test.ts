import { describe, expect, it } from 'vitest'
import { palletCoreTermsForListing, withPalletCoreTerms } from '../palletToEbayLocal'

const palletByWp = {
  'wp-1': { coreTermZh: '尾门升降系统', coreTermEn: 'Tailgate Lift System' },
  'wp-empty': { coreTermZh: '', coreTermEn: '' },
}

describe('货盘核心产品词唯一真值源', () => {
  it('按 PALLET listingId 反查货盘中英文核心词', () => {
    expect(palletCoreTermsForListing('PALLET-wp-1', palletByWp)).toEqual({ zh: '尾门升降系统', en: 'Tailgate Lift System' })
    expect(palletCoreTermsForListing('PALLET-wp-empty', palletByWp)).toBeNull()
    expect(palletCoreTermsForListing('PALLET-missing', palletByWp)).toBeNull()
    expect(palletCoreTermsForListing('189035181453', palletByWp)).toBeNull()
  })

  it('本地产品核心词与货盘不一致时以货盘为准', () => {
    const product = { listingId: 'PALLET-wp-1', coreTermZh: '尾门坡道', coreTermEn: 'Tailgate Ramp' }
    expect(withPalletCoreTerms(product, palletByWp)).toEqual({
      listingId: 'PALLET-wp-1',
      coreTermZh: '尾门升降系统',
      coreTermEn: 'Tailgate Lift System',
    })
  })

  it('货盘缺核心词时保留本地原值，不静默清空', () => {
    const product = { listingId: 'PALLET-wp-empty', coreTermZh: '尾门坡道', coreTermEn: 'Tailgate Ramp' }
    expect(withPalletCoreTerms(product, palletByWp)).toEqual(product)
  })
})
