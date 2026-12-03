import { describe, expect, it } from 'vitest'
import { readEbayPublishedLanding } from '../ebayListingTarget'

/**
 * 正向上架证据单一真值：自动发布链与「已上架转出」实时通道共用。
 * 仅卖家列表/Item 页算上架；captcha/splashui/error 即使带 itemId 也绝不认，防误删本地行。
 */
describe('readEbayPublishedLanding · 正向上架证据', () => {
  it('Item 页（带标题 slug）反解 itemId', () => {
    expect(readEbayPublishedLanding('https://www.ebay.com/itm/2PC-Universal-Bucket/123456789012')).toEqual({ published: true, itemId: '123456789012' })
  })
  it('sl/list 带 itemId 算上架并反解', () => {
    expect(readEbayPublishedLanding('https://www.ebay.com/sl/list?mode=ReviseItem&itemId=123456789012&ReturnURL=x')).toEqual({ published: true, itemId: '123456789012' })
  })
  it('裸 sl/list 算上架但无编号（自动链同口径）', () => {
    expect(readEbayPublishedLanding('https://www.ebay.com/sl/list?mode=AddItem')).toEqual({ published: true, itemId: '' })
  })
  it('captcha/splashui/error 即使带 itemId 也不算上架', () => {
    for (const url of [
      'https://www.ebay.com/splashui/captcha?ap=1&itemId=123456789012',
      'https://www.ebay.com/lstng/error?reason=pageLoadListing&itemId=123456789012',
      'https://www.ebay.com/sl/list/error?itemId=123456789012'
    ]) expect(readEbayPublishedLanding(url)).toEqual({ published: false, itemId: '' })
  })
  it('草稿页与卖家在售列表不算上架', () => {
    expect(readEbayPublishedLanding('https://www.ebay.com/lstng?draftId=5329376346020&mode=AddItem').published).toBe(false)
    expect(readEbayPublishedLanding('https://www.ebay.com/sh/lst/active').published).toBe(false)
  })
  it('空 URL 与首页返回未上架', () => {
    expect(readEbayPublishedLanding('')).toEqual({ published: false, itemId: '' })
    expect(readEbayPublishedLanding('https://www.ebay.com/').published).toBe(false)
  })
  it('点完「刊登」地址不变时，正文「物品刊登已上线 编号-<上架号>」也算上架并反解编号', () => {
    const url = 'https://www.ebay.com/lstng?draftId=5355086447220&mode=AddItem&ReturnURL=https%3A%2F%2Fwww.ebay.com%2Fsh%2Flst%2Fdrafts'
    const body = '跳转至主要内容 物品刊登已上线 6" Running Boards Side Steps for 2009-2024 Dodge Ram 1500 2500 3500 Crew Cab 编号-840187776520 查看物品刊登新建物品刊登创建相似物品刊登分享物品刊登'
    expect(readEbayPublishedLanding(url, body)).toEqual({ published: true, itemId: '840187776520' })
  })
  it('英文上架确认面板同样认（Item number）', () => {
    expect(readEbayPublishedLanding('https://www.ebay.com/lstng?draftId=5355086447220&mode=AddItem', 'Your listing is live. Item number 840187776520')).toEqual({ published: true, itemId: '840187776520' })
  })
  it('刊登编辑页正文（无上架确认）不算上架', () => {
    const body = '跳转至主要内容 标题 物品标题 请输入标题 分类 品牌 型号 保存草稿稍后再完成 刊登 预览'
    expect(readEbayPublishedLanding('https://www.ebay.com/lstng?draftId=5355086447220&mode=AddItem', body)).toEqual({ published: false, itemId: '' })
  })
  it('正文有「已上线」但读不出上架编号：不算上架（不拿空编号当成功）', () => {
    expect(readEbayPublishedLanding('https://www.ebay.com/lstng?draftId=5355086447220&mode=AddItem', '物品刊登已上线 正在生成编号')).toEqual({ published: false, itemId: '' })
  })
  it('验证码正文一律不算上架', () => {
    const body = '请完成安全验证 captcha 物品刊登已上线 编号-840187776520'
    expect(readEbayPublishedLanding('https://www.ebay.com/lstng?draftId=5355086447220&mode=AddItem', body)).toEqual({ published: false, itemId: '' })
  })
  it('错误页地址即使正文含确认面板也不算上架', () => {
    expect(readEbayPublishedLanding('https://www.ebay.com/lstng/error?reason=pageLoadListing', '物品刊登已上线 编号-840187776520')).toEqual({ published: false, itemId: '' })
  })
})