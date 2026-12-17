import { describe, expect, it } from 'vitest'
import { verifyEbayPublishDrafts, chooseEbayDraftForReuse, createEbaySingleFlight, ebayDraftTitleMatches, listEbayDuplicateDrafts, normalizeEbayDraftTitle, withEbayDraftUrl, type EbayDraftRow } from '../ebayDraftDedup'
import * as draftDedup from '../ebayDraftDedup'

const helpers = draftDedup as any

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

describe('线上发布必须核实远端草稿', () => {
  const product = { id: 'p1', title: 'Tailgate Lift System', publishRef: null }
  const remote = row({ draftId: '5257788742601', title: product.title, href: 'https://www.ebay.com/lstng?draftId=5257788742601' })
  it('只有本地行或开页引用，草稿栏无记录时不准入', async () => {
    const products = [product, { ...product, id: 'p2', publishRef: { kind: 'draft' as const, id: remote.draftId, url: remote.href } }]
    expect(await verifyEbayPublishDrafts(products, async () => ({ pageOk: true, rows: [], reason: '' }))).toEqual([])
  })
  it('匹配真实草稿后只返回一项，附带原始续作链接', async () => {
    expect(await verifyEbayPublishDrafts([product], async () => ({ pageOk: true, rows: [remote, remote], reason: '' }))).toEqual([
      { localProductId: 'p1', ref: { kind: 'draft', id: '5257788742601', url: remote.href } }
    ])
  })
  it('优先用已跟踪ID匹配，标题手改不丢关联', async () => {
    const tracked = { ...product, title: 'New Title', publishRef: { kind: 'draft' as const, id: remote.draftId } }
    expect((await verifyEbayPublishDrafts([tracked], async () => ({ pageOk: true, rows: [remote], reason: '' })))[0]?.localProductId).toBe('p1')
  })
  it('未跟踪草稿号时按 eBay 列表截断的标题前缀命中（截断不等于草稿没了）', async () => {
    const longTitle = 'Heavy Duty Folding Spare Tire Carrier RV Trailer Mount 4 Square Bumpers 15 16'
    const truncated = row({ draftId: '5280843373201', title: longTitle.slice(0, 60), href: 'https://www.ebay.com/lstng?draftId=5280843373201' })
    expect(await verifyEbayPublishDrafts([{ id: 'p9', title: longTitle, publishRef: null }], async () => ({ pageOk: true, rows: [truncated], reason: '' }))).toEqual([
      { localProductId: 'p9', ref: { kind: 'draft', id: '5280843373201', url: truncated.href } }
    ])
  })
  it('只有相似标题或缺少草稿号时不能关联', async () => {
    expect(await verifyEbayPublishDrafts([product], async () => ({ pageOk: true, rows: [row({ title: product.title }), { ...remote, title: 'Tailgate' }], reason: '' }))).toEqual([])
  })
  it('不让无引用的同标题产品抢占其他产品明确绑定的草稿', async () => {
    const tracked = { ...product, id: 'p2', publishRef: { kind: 'draft' as const, id: remote.draftId } }
    const result = await verifyEbayPublishDrafts([product, tracked], async () => ({ pageOk: true, rows: [remote], reason: '' }))
    expect(result.map(item => item.localProductId)).toEqual(['p2'])
  })
  it('多个本地产品或多个不同远端草稿同标题时不猜关联', async () => {
    const read = async () => ({ pageOk: true, rows: [remote], reason: '' })
    expect(await verifyEbayPublishDrafts([product, { ...product, id: 'p2' }], read)).toEqual([])
    expect(await verifyEbayPublishDrafts([product], async () => ({ pageOk: true, rows: [remote, { ...remote, draftId: '5257788742602' }], reason: '' }))).toEqual([])
  })
  it('已上架商品不再进入草稿阶段', async () => {
    expect(await verifyEbayPublishDrafts([{ ...product, publishRef: { kind: 'listing', id: '123' } }], async () => ({ pageOk: true, rows: [remote], reason: '' }))).toEqual([])
  })
  it('查询失败不能使用页面残留行，错误包含完整原因', async () => {
    await expect(verifyEbayPublishDrafts([product], async () => ({ pageOk: false, rows: [remote], reason: 'eBay 要求安全验证' }))).rejects.toThrow('eBay 要求安全验证')
  })
  it('刷新与重启重新核实，远端删除后不沿用旧准入结果，输入不变', async () => {
    const before = JSON.stringify(product)
    expect(await verifyEbayPublishDrafts([product], async () => ({ pageOk: true, rows: [remote], reason: '' }))).toHaveLength(1)
    expect(await verifyEbayPublishDrafts([product], async () => ({ pageOk: true, rows: [], reason: '' }))).toEqual([])
    expect(JSON.stringify(product)).toBe(before)
  })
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

describe('eBay 草稿去重 · 同产品在飞门禁（single-flight）', () => {
  it('同键并发只执行一次任务，两个调用拿到同一份结果', async () => {
    const flight = createEbaySingleFlight<{ id: string }>()
    let runs = 0
    const task = async () => {
      runs += 1
      await new Promise(resolve => setTimeout(resolve, 20))
      return { id: 'draft-1' }
    }
    const [first, second] = await Promise.all([flight.run('p1', task), flight.run('p1', task)])
    expect(runs).toBe(1)
    expect(first).toBe(second)
  })
  it('不同键各自执行，互不阻塞', async () => {
    const flight = createEbaySingleFlight<string>()
    let runs = 0
    const task = async (value: string) => {
      runs += 1
      return value
    }
    const [a, b] = await Promise.all([flight.run('p1', () => task('a')), flight.run('p2', () => task('b'))])
    expect(runs).toBe(2)
    expect([a, b].sort()).toEqual(['a', 'b'])
  })
  it('任务结束后锁释放，之后再调用会重新执行', async () => {
    const flight = createEbaySingleFlight<number>()
    let runs = 0
    const task = async () => {
      runs += 1
      return runs
    }
    expect(await flight.run('p1', task)).toBe(1)
    expect(await flight.run('p1', task)).toBe(2)
  })
  it('任务失败照常抛给调用方，且锁被释放（不卡死后续重试）', async () => {
    const flight = createEbaySingleFlight<string>()
    const failing = async () => {
      throw new Error('eBay 草稿栏读取失败')
    }
    await expect(flight.run('p1', failing)).rejects.toThrow('eBay 草稿栏读取失败')
    expect(await flight.run('p1', async () => 'ok')).toBe('ok')
  })
})

describe('线上发布草稿核实 · 显示缓存与后台刷新', () => {
  it('30 秒内返回同店铺显示缓存并明确标记非新鲜，到期后不再命中', () => {
    expect(helpers.createEbayDraftReadCache, '先提供草稿读取缓存').toBeTypeOf('function')
    let now = 100000
    const cache = helpers.createEbayDraftReadCache(() => now)
    const read = { rows: [{ draftId: 'draft-1' }], pageOk: true, complete: true }
    expect(cache.set('store', read)).toEqual({ read, fresh: true })
    now += 29999
    expect(cache.get('store', 30000)).toEqual({ read, fresh: false })
    expect(cache.get('other-store', 30000)).toBeUndefined()
    now = 130000
    expect(cache.get('store', 30000)).toBeUndefined()
  })

  it('同店铺同输入的后台刷新保留上次成功行，状态改为 refreshing', () => {
    expect(helpers.beginEbayPublishDraftCheck, '先提供后台刷新状态迁移').toBeTypeOf('function')
    const current = { storeId: 'store', inputKey: 'input', status: 'ready', rows: [{ localProductId: 'local' }], error: '' }
    expect(helpers.beginEbayPublishDraftCheck(current, { storeId: 'store', inputKey: 'input' })).toEqual({ ...current, status: 'refreshing' })
    expect(helpers.beginEbayPublishDraftCheck(current, { storeId: 'store', inputKey: 'changed' })).toEqual({ storeId: 'store', inputKey: 'changed', status: 'checking', rows: [], error: '' })
  })

  it('后台刷新失败保留上次成功行；首次核实失败仍返回 failed', () => {
    expect(helpers.failEbayPublishDraftCheck, '先提供刷新失败状态迁移').toBeTypeOf('function')
    const refreshing = { storeId: 'store', inputKey: 'input', status: 'refreshing', rows: [{ localProductId: 'local' }], error: '' }
    expect(helpers.failEbayPublishDraftCheck(refreshing, { storeId: 'store', inputKey: 'input' }, '网络失败')).toEqual({ ...refreshing, status: 'ready', error: '网络失败' })
    const checking = { ...refreshing, status: 'checking', rows: [] }
    expect(helpers.failEbayPublishDraftCheck(checking, { storeId: 'store', inputKey: 'input' }, '网络失败')).toEqual({ ...checking, status: 'failed', error: '网络失败' })
  })
})
