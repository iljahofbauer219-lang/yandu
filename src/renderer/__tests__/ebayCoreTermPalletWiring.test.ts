import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')

describe('核心产品词货盘同源接线', () => {
  it('线上发布页也加载货盘事实，列表芯片读货盘核心词', () => {
    expect(app).toContain("activeTab!=='local'&&activeTab!=='optimize'&&activeTab!=='premium'&&activeTab!=='publish'")
    expect(app).toContain('palletCoreTermsForListing(product.listingId,localPalletByWp)')
  })

  it('两个平台类目 hook 都使用货盘核心词覆盖后的产品', () => {
    expect(app).toContain('withPalletCoreTerms(localEditorProduct,localPalletByWp)')
    expect(app).toContain('withPalletCoreTerms(publishEditorProduct,localPalletByWp)')
  })
})
