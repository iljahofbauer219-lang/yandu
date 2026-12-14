/**
 * 千问核心商品词建议按「店铺＋商品」落库：
 * 建议返回后即存为该商品的词偏好，重启后再进同一商品直接读回，不再重复付费请求。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')

const suggestionThen = () => {
  const start = app.indexOf('void window.desktop.ebay.suggestResearchQuery(')
  return app.slice(start, app.indexOf('.catch(()=>{})', start))
}

describe('千问核心商品词建议 · 落库', () => {
  it('偏好来源类型与读取白名单都接受千问建议', () => {
    expect(app).toContain("type EbayResearchQuerySource = 'PRODUCT_TYPE'|'TITLE'|'CATEGORY'|'MANUAL'|'AI'")
    expect(app).toContain("['PRODUCT_TYPE','TITLE','CATEGORY','MANUAL','AI'].includes(source)")
  })

  it('建议有结果时按店铺＋商品存成词偏好，重启后重进直接读回', () => {
    const block = suggestionThen()
    expect(block).toContain('if(result.query){')
    expect(block).toContain("saveEbayResearchQueryPreference(storeId,listingId,{query:normalizeEbayMarketQuery(result.query),source:'AI',locked:false})")
  })

  it('已有词偏好时不再发起千问建议', () => {
    expect(app).toContain('if(!preference&&selectedListing&&activeStore){')
  })
})
