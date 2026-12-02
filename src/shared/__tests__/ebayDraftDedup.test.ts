import { describe, expect, it } from 'vitest'
import { chooseEbayDraftForReuse, ebayDraftTitleMatches, listEbayDuplicateDrafts, normalizeEbayDraftTitle, withEbayDraftUrl, type EbayDraftRow } from '../ebayDraftDedup'

/**
 * eBay 草稿去重（2026-12-03）：同一本地产品在 eBay 草稿栏只允许一条草稿。
 * 复用判定只看草稿栏真身（标题/草稿号/续作链接），命中即续作、不新建。
 */
const row = (over: Partial<EbayDraftRow>): EbayDraftRow => ({
  draftId: '',
  title: '',
  quantity: null,
  href: '',
  updatedText: '',
  order: 0,
  ...over
})

const TITLE = 'Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4 Square Bumpers 15" 16"'

describe('eBay 草稿去重 · 标题判定', () => {
  it('归一口径：折叠空白、忽略大小写', () => {
    expect(normalizeEbayDraftTitle('  Heavy   Duty  Carrier ')).toBe('heavy duty carrier')
  })
  it('完全一致命中；差一个字符不命中', () => {
    expect(ebayDraftTitleMatches(TITLE, TITLE)).toBe(true)
    expect(ebayDraftTitleMatches(`${TITLE} X`, TITLE)).toBe(false)
  })
  it('eBay 列表截断标题：够长的前缀算命中，短前缀不算', () => {
    expect(ebayDraftTitleMatches(TITLE.slice(0, 60), TITLE)).toBe(true)
    expect(ebayDraftTitleMatches('Heavy Duty', TITLE)).toBe(false)
  })
})

describe('eBay 草稿去重 · 复用判定', () => {
  it('草稿栏有同标题草稿 → 复用（不新建），并带回 eBay 原链接', () => {
    const rows = [row({ draftId: '5364310865922', title: TITLE, href: 'https://www.ebay.com/lstng?draft_id=5364310865922', order: 0 })]
    const choice = chooseEbayDraftForReuse(rows, TITLE)
    expect(choice.action).toBe('reuse')
    expect(choice.draftId).toBe('5364310865922')
    expect(choice.url).toBe('https://www.ebay.com/lstng?draft_id=5364310865922')
  })
  it('本地已跟踪的草稿号优先于同标题的其他草稿', () => {
    const rows = [
      row({ draftId: '999', title: TITLE, href: 'https://www.ebay.com/lstng?draft_id=999', order: 0 }),
      row({ draftId: '111', title: TITLE, href: 'https://www.ebay.com/lstng?draft_id=111', order: 1 })
    ]
    const choice = chooseEbayDraftForReuse(rows, TITLE, '111')
    expect(choice.draftId).toBe('111')
    expect(choice.url).toBe('https://www.ebay.com/lstng?draft_id=111')
  })
  it('草稿栏没有同标题 → 才允许新建', () => {
    const rows = [row({ draftId: '999', title: 'Other Product Title Here', href: 'https://www.ebay.com/lstng?draft_id=999' })]
    const choice = chooseEbayDraftForReuse(rows, TITLE)
    expect(choice.action).toBe('create')
    expect(choice.draftId).toBe('')
  })
  it('重复草稿清单：保留跟踪的那条，其余算重复', () => {
    const rows = [
      row({ draftId: '5364310865922', title: TITLE, order: 0 }),
      row({ draftId: '5364300000001', title: TITLE, order: 1 })
    ]
    expect(listEbayDuplicateDrafts(rows, TITLE, '5364310865922').map(item => item.draftId)).toEqual(['5364300000001'])
  })
})

describe('eBay 草稿去重 · 引用继承', () => {
  it('草稿号相同才继承上一轮续作链接；不同号不继承', () => {
    expect(withEbayDraftUrl({ kind: 'draft', id: '111' }, { kind: 'draft', id: '111', url: 'https://x/1' }).url).toBe('https://x/1')
    expect(withEbayDraftUrl({ kind: 'draft', id: '222' }, { kind: 'draft', id: '111', url: 'https://x/1' }).url).toBeUndefined()
  })
  it('新引用自带链接时不覆盖', () => {
    expect(withEbayDraftUrl({ kind: 'draft', id: '111', url: 'https://y/2' }, { kind: 'draft', id: '111', url: 'https://x/1' }).url).toBe('https://y/2')
  })
})
