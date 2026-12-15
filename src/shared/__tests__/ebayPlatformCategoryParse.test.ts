import { describe, expect, it } from 'vitest'
import {
  parseEbayPlatformCategoryRecommendations,
  toEbayPlatformCategoryOptions
} from '../ebayPlatformCategoryParse'

/**
 * 用户口径（2026-12-15 截图红框）：发布编辑器「平台类目选择」报「eBay prelist 页面未返回任何平台类目候选」。
 * 实机取证（CDP 9225 抓隐藏视图，证据 .design-qa/evidence/prelist-category-probe-20261215.json）证明
 * eBay 改了 prelist/identify 的结构：候选渲染成 button.se-field-card__body[name=真叶ID]，
 * 真叶 ID 改在页面 JSON 的 CATEGORY_RECOMMENDATION.categoryRecommendation.options[]（value 为数字、无引号），
 * 而旧提取器只认 button.category-button.fake-link（现只命中「未选择任何物品」）与 CategoryViewModel 的字符串 value。
 * 本模块把「页面脚本文本 → 候选」收成纯函数：只认真叶数字 ID，绝不产出 sug- 合成脏 ID。
 */

// 2026-12-15 从已登录的 https://www.ebay.com/sl/prelist/identify?sr=sug&title=Truck%20Bed%20Rack 页面原样取回
const LIVE_SCRIPT = `var GHpre={"ghxc":["aceltreatment2"]};
"CATEGORY":{"_type":"CategoryViewModel","title":"已选类别","label":{"_type":"TextualDisplayValue","textSpans":[{"_type":"TextSpan","text":"未选择任何物品","styles":["PSEUDOLINK"]}],"action":{"_type":"Action","type":"OPERATION","signInRequired":false}},"message":{"title":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"请提供物品类别"}]},"messageType":"INFO","displayIcon":true}},"HEADER":{"_type":"HeaderViewModel","title":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"搜索结果"}]},"done":"完成"},"CATEGORY_PICKER":{"_type":"CategoryTreeView","selectedLabel":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"已选择"}]}},"CATEGORY_RECOMMENDATION":{"_type":"CategoryRecommendationView","suggestedLabel":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"推荐"}]},"resultLabel":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"搜索结果"}]},"categoryRecommendation":{"name":"categoryId","value":0,"options":[{"value":33655,"label":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"eBay Motors > Parts & Accessories > Car & Truck Parts & Accessories > Exterior Parts & Accessories > Truck Beds & Parts > Truck Bed Accessories"}]},"leaf":true},{"value":33651,"label":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"eBay Motors > Parts & Accessories > Car & Truck Parts & Accessories > Racks & Cargo Carriers > Roof Racks & Cross Bars"}]},"leaf":true},{"value":177849,"label":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"Sporting Goods > Cycling > Car & Truck Racks"}]},"leaf":true},{"value":262176,"label":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"eBay Motors > Parts & Accessories > Car & Truck Parts & Accessories > Exterior Parts & Accessories > Truck Beds & Parts > Hinges, Latches & Additional Components"}]},"leaf":true},{"value":184669,"label":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"eBay Motors > Parts & Accessories > Car & Truck Parts & Accessories > Lighting & Lamps > Accessory Lighting > Light Bars"}]},"leaf":true}]}}`

describe('eBay 平台类目候选解析 · 现网结构', () => {
  it('从 categoryRecommendation.options 读出真叶 ID 与完整面包屑（value 为数字、无引号）', () => {
    const parsed = parseEbayPlatformCategoryRecommendations(LIVE_SCRIPT)
    expect(parsed.map(item => item.categoryId)).toEqual(['33655', '33651', '177849', '262176', '184669'])
    expect(parsed[0].path).toBe('eBay Motors > Parts & Accessories > Car & Truck Parts & Accessories > Exterior Parts & Accessories > Truck Beds & Parts > Truck Bed Accessories')
    expect(parsed[2].path).toBe('Sporting Goods > Cycling > Car & Truck Racks')
    expect(parsed.every(item => item.leaf)).toBe(true)
  })
  it('「未选择任何物品」的已选类别不产出候选', () => {
    expect(parseEbayPlatformCategoryRecommendations(LIVE_SCRIPT).some(item => item.path.includes('未选择任何物品'))).toBe(false)
  })
  it('单层类目（如 Antiques）原样保留：推荐区内不再要求至少两段路径', () => {
    const script = `"categoryRecommendation":{"name":"categoryId","value":0,"options":[{"value":20081,"label":{"_type":"TextualDisplay","textSpans":[{"_type":"TextSpan","text":"Antiques"}]},"leaf":true}]}`
    expect(parseEbayPlatformCategoryRecommendations(script)).toEqual([{ categoryId: '20081', path: 'Antiques', leaf: true }])
  })
  it('非叶类目（leaf:false）不产出候选', () => {
    const script = `"categoryRecommendation":{"options":[{"value":6000,"label":{"textSpans":[{"text":"eBay Motors"}]},"leaf":false},{"value":33655,"label":{"textSpans":[{"text":"eBay Motors > Truck Bed Accessories"}]},"leaf":true}]}`
    expect(parseEbayPlatformCategoryRecommendations(script).map(item => item.categoryId)).toEqual(['33655'])
  })
  it('旧结构兜底：CategoryViewModel 的字符串 value＋面包屑 text 仍能解析', () => {
    const script = `"CategoryViewModel","value":"33697","text":"eBay Motors > Parts & Accessories > Floor Mats, Carpets & Cargo Liners"`
    expect(parseEbayPlatformCategoryRecommendations(script)).toEqual([
      { categoryId: '33697', path: 'eBay Motors > Parts & Accessories > Floor Mats, Carpets & Cargo Liners', leaf: true }
    ])
  })
  it('没有推荐标记也没有旧结构时返回空数组（调用方据此报中文错误，不写脏数据）', () => {
    expect(parseEbayPlatformCategoryRecommendations('')).toEqual([])
    expect(parseEbayPlatformCategoryRecommendations('var GHpre={"ghxc":[]};')).toEqual([])
  })
})

describe('eBay 平台类目候选归一 · 绝不产出脏 ID', () => {
  it('现网候选转下拉选项：首条为最佳匹配置顶，其余按推荐顺序', () => {
    const options = toEbayPlatformCategoryOptions(parseEbayPlatformCategoryRecommendations(LIVE_SCRIPT))
    expect(options.map(option => option.categoryId)).toEqual(['33655', '33651', '177849', '262176', '184669'])
    expect(options[0].soldCount).toBe(999999)
    expect(options.slice(1).every(option => option.soldCount === 0)).toBe(true)
    expect(options[0].name).toContain('Truck Bed Accessories')
  })
  it('非数字 ID、sug- 合成 ID、缺路径一律丢弃', () => {
    const options = toEbayPlatformCategoryOptions([
      { categoryId: 'sug-0-1731571200000', path: 'eBay Motors > Truck Bed Accessories', leaf: true },
      { categoryId: 'abc', path: 'eBay Motors > Truck Bed Accessories', leaf: true },
      { categoryId: '0', path: 'eBay Motors > Truck Bed Accessories', leaf: true },
      { categoryId: '33655', path: '   ', leaf: true },
      { categoryId: '33651', path: 'eBay Motors > Roof Racks & Cross Bars', leaf: true }
    ])
    expect(options).toEqual([{ categoryId: '33651', name: 'eBay Motors > Roof Racks & Cross Bars', soldCount: 999999 }])
  })
  it('同一 ID 重复出现只留第一条，且最多 40 条', () => {
    const duplicated = Array.from({ length: 60 }, (_, index) => ({
      categoryId: String(1000 + (index % 50)),
      path: `eBay Motors > Cat ${index % 50}`,
      leaf: true
    }))
    const options = toEbayPlatformCategoryOptions(duplicated)
    expect(options).toHaveLength(40)
    expect(new Set(options.map(option => option.categoryId)).size).toBe(40)
  })
  it('没有任何可用候选时返回空数组', () => {
    expect(toEbayPlatformCategoryOptions([])).toEqual([])
  })
})
