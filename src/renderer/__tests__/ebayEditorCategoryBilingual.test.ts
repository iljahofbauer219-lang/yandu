import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const editor = readFileSync('src/renderer/EbayLocalListingEditor.tsx', 'utf8')
const app = readFileSync('src/renderer/App.tsx', 'utf8')
const css = readFileSync('src/renderer/ebay-local-listing-editor.css', 'utf8')

describe('编辑器类目段中文对照与核心词核对', () => {
  it('类目英文值与路径旁标中文，店铺类别同样对照', () => {
    expect(editor).toContain('ebay-category-chinese')
    expect(editor).toContain('ebayCategoryPathChinese(platformCategory.savedName)')
    expect(editor).toContain('ebayCategoryChinese(product.categoryName)')
  })

  it('对照不上时整行不渲染，不留「中文待核对」占位', () => {
    expect(editor).not.toContain('中文待核对')
    expect(editor).toContain('return zh?<span className="ebay-category-chinese">中文：{zh}</span>:null')
    expect(editor).toContain('return zh?<span className="ebay-category-chinese">中文路径：{zh}</span>:null')
  })

  it('平台类目下拉下方列出中英文产品核心词芯片', () => {
    expect(editor).toContain('ebay-category-coreterms')
    expect(editor).toContain('palletCoreTerms')
    expect(app).toContain('palletCoreTerms={palletCoreTermsForListing(localEditorProduct.listingId,localPalletByWp)}')
    expect(app).toContain('palletCoreTerms={palletCoreTermsForListing(publishEditorProduct.listingId,localPalletByWp)}')
    expect(css).toContain('.ebay-category-coreterms')
    expect(css).toContain('.ebay-category-coreterm-zh')
    expect(css).toContain('.ebay-category-coreterm-en')
  })
})
