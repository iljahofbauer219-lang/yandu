import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import ts from 'typescript'
import { collectSentPalletIds, palletWarehouseIdFromListingId } from '../../shared/palletToEbayLocal'
import { planPalletSendDraft } from '../../shared/palletSendDraftReturn'
import { mergeMissingItemSpecifics } from '../../shared/contentPlanSource'

/**
 * 用户口径（2026-11-19 截图）：我的货盘「送eBay」按钮对已送商品变灰改文字「已送eBay」，
 * 未送保持青绿「送eBay」，一眼可分。已送＝eBay 工作台本地产品/优品草稿存在同源
 * listingId（PALLET-<货盘编号>）；线上产品无同源字段不纳入（已记录上报）。
 * 只改按钮态展示，点击送入行为不变。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const page = readFileSync(path.resolve(process.cwd(), 'src/renderer/erp/PalletWarehousePage.tsx'), 'utf8')
const css = readFileSync(path.resolve(process.cwd(), 'src/renderer/styles.css'), 'utf8')

describe('货盘送eBay已送态 · 判定源与接线', () => {
  it('纯函数：PALLET- 前缀反查货盘编号，非货盘来源返回空串', () => {
    expect(palletWarehouseIdFromListingId('PALLET-814099')).toBe('814099')
    expect(palletWarehouseIdFromListingId('1234567890')).toBe('')
  })
  it('App 跨店铺读本地产品+优品草稿同源 listingId，仅货盘页可见时刷新', () => {
    expect(app).toContain("if(page!=='ai-hub-my-pallet'&&page!=='ai-hub-warehouse')return")
    expect(app).toContain('window.desktop.ebay.stores()')
    expect(app).toContain('window.desktop.ebay.localProducts(store.id)));const draftLists=await Promise.all(stores.map(store=>window.desktop.ebay.optimizationDrafts(store.id)))')
    expect(app).toContain('setEbaySentPalletIds(collectSentPalletIds(localLists,draftLists))')
    // 2026-12-14 用户截图：优品仓库里的产品不得落进「未抄送产品」——旧口径只认进过 eBay 后台的草稿，必须消失
    expect(app).not.toContain('if(!entry.publishRef&&!entry.draftSavedAt)continue')
  })
  it('送入成功按返回产品同源 id 即时登记已送集合', () => {
    const seg = app.split('onSendToEbay={async warehouseProductId=>{')[1]?.split('}}/>')[0] ?? ''
    expect(seg).toContain('const product=await window.desktop.myPallet.sendToEbay(undefined,warehouseProductId)')
    expect(seg).toContain('palletWarehouseIdFromListingId(product.listingId)||warehouseProductId')
    expect(seg).toContain('next.add(sentId)')
  })
  it('已送集合传入我的货盘页且 props 声明为只读集合', () => {
    expect(app).toContain('ebaySentIds={ebaySentPalletIds}')
    expect(page).toContain('ebaySentIds?: ReadonlySet<string>')
  })
})

describe('货盘已抄送判定 · 环节覆盖（2026-12-14 用户截图：优品仓库里的产品不得出现在「未抄送产品」）', () => {
  const sent = (locals: Array<Array<{ listingId: string }>>, drafts: Array<Array<{ listingId: string; returnedAt?: string | null; publishRef?: unknown; draftSavedAt?: string | null }>>) =>
    [...collectSentPalletIds(locals, drafts)].sort()
  it('优品仓库草稿（未打回、未进过 eBay 后台）判已抄送', () => {
    expect(sent([[]], [[{ listingId: 'PALLET-wp1', returnedAt: null, publishRef: null, draftSavedAt: null }]])).toEqual(['wp1'])
  })
  it('本地产品行判已抄送', () => {
    expect(sent([[{ listingId: 'PALLET-wp2' }]], [[]])).toEqual(['wp2'])
  })
  it('已打回且未进过 eBay 后台、本地行已不存在的草稿不算已抄送（产品不在任何环节，货盘可重送）', () => {
    expect(sent([[]], [[{ listingId: 'PALLET-wp3', returnedAt: '2026-11-19T11:03:47.586Z', publishRef: null, draftSavedAt: null }]])).toEqual([])
  })
  it('已打回草稿但本地行仍在（产品在本地产品）判已抄送', () => {
    expect(sent([[{ listingId: 'PALLET-wp4' }]], [[{ listingId: 'PALLET-wp4', returnedAt: '2026-11-19T11:03:47.586Z' }]])).toEqual(['wp4'])
  })
  it('进过 eBay 后台的草稿（线上发布/已上架）判已抄送', () => {
    expect(sent([[]], [[{ listingId: 'PALLET-wp5', returnedAt: null, publishRef: { kind: 'listing', id: '840188874920' } }], [{ listingId: 'PALLET-wp6', draftSavedAt: '2026-12-03T15:31:04.970Z' }]])).toEqual(['wp5', 'wp6'])
  })
  it('非货盘来源与空列表不纳入', () => {
    expect(sent([[{ listingId: '840188874920' }]], [[{ listingId: '840188874920', publishRef: { kind: 'listing', id: '840188874920' } }]])).toEqual([])
    expect(sent([], [])).toEqual([])
  })
  it('跨店铺同源去重', () => {
    expect(sent([[{ listingId: 'PALLET-wp7' }], [{ listingId: 'PALLET-wp7' }]], [[{ listingId: 'PALLET-wp7' }]])).toEqual(['wp7'])
  })
})

describe('抄送等待与并发', () => {
  const main = readFileSync('src/main/main.ts', 'utf8')
  const source = main.match(/async function sendMyPalletToEbay\([\s\S]*?\n\}/)![0]
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  function setup(existing = false, drafts: Array<Record<string, unknown>> = [], fixture: { record?: { status: string; pageUrl: string }; bundle?: { specs: Array<{ key: string; value: string }> } | null } = {}) {
    let resolveCategory!: (value: { categoryId: string; categoryName: string }) => void
    const classify = vi.fn(() => new Promise(resolve => { resolveCategory = resolve }))
    const saved = vi.fn(value => value)
    const savedDraft = vi.fn(value => value)
    const product = { listingId: 'PALLET-p' }
    const database = { getEbayStores: () => [{ id: 's' }], listMyPalletItems: () => [{ warehouseProductId: 'p' }], getEbayLocalProducts: () => existing ? [product] : [], getEbayOptimizationDrafts: () => drafts, saveEbayOptimizationDraft: savedDraft, candidateDescription: () => '描述', getSupplyDownload: () => fixture.record ?? null, getEbayCategoryWorkspace: () => ({ categories: [] }), saveEbayLocalProductSnapshot: saved }
    const fetch = vi.fn(async () => { throw new Error('图片不可用') })
    const fetchProductPageFacts = vi.fn(async () => fixture.bundle ?? null)
    const send = new Function('database', 'classifyAgainstStoreTree', 'palletItemToEbayLocalInput', 'completeEbayLocalSnapshot', 'app', 'path', 'safeLocalSegment', 'fs', 'crypto', 'fetch', 'planPalletSendDraft', 'fetchProductPageFacts', 'mergeMissingItemSpecifics', `${compiled}; return sendMyPalletToEbay`)(database, classify, () => ({ listing: { ...product, imageUrl: 'https://example.test/image.jpg' }, details: {} }), (value: unknown) => value, { getPath: () => '/tmp' }, path, (s: string) => s, { mkdirSync: vi.fn() }, { randomUUID: () => 'media-id' }, fetch, planPalletSendDraft, fetchProductPageFacts, mergeMissingItemSpecifics)
    return { send, classify, fetch, fetchProductPageFacts, saved, savedDraft, product, resolve: () => resolveCategory({ categoryId: 'cat', categoryName: '类目' }) }
  }
  it('已有产品不再等待分类、读取产品页或下载且不重复保存', async () => {
    const h = setup(true, [], { record: { status: 'DOWNLOADED', pageUrl: '/product-pages/p1' }, bundle: { specs: [{ key: 'Brand', value: 'X' }] } })
    const task = h.send('s', 'p')
    const calls = h.classify.mock.calls.length
    if (calls) h.resolve()
    expect(await task).toBe(h.product)
    expect(calls).toBe(0)
    expect(h.fetch).not.toHaveBeenCalled()
    expect(h.fetchProductPageFacts).not.toHaveBeenCalled()
    expect(h.saved).not.toHaveBeenCalled()
  })
  it('新产品分类等待时已启动图片下载，全部结束才保存', async () => {
    const h = setup()
    const task = h.send('s', 'p')
    await Promise.resolve()
    const downloads = h.fetch.mock.calls.length
    expect(h.saved).not.toHaveBeenCalled()
    h.resolve()
    const result = await task
    expect(downloads).toBe(1)
    expect(result.listing.categoryId).toBe('cat')
    expect(result.details.descriptionText).toBe('描述')
    expect(result.media[0].downloadStatus).toBe('FAILED')
    expect(h.saved).toHaveBeenCalledTimes(1)
  })
  it('首次送入把已下载产品页规格写进首个快照，并与分类和图片下载并行', async () => {
    const h = setup(false, [], {
      record: { status: 'DOWNLOADED', pageUrl: '/product-pages/p1' },
      bundle: { specs: [{ key: 'Brand', value: 'XINHUIYING' }, { key: 'Color', value: 'Black' }] }
    })
    const task = h.send('s', 'p')
    await Promise.resolve()
    const factsCalls = h.fetchProductPageFacts.mock.calls.length
    const imageCalls = h.fetch.mock.calls.length
    const savesBeforeCategory = h.saved.mock.calls.length
    h.resolve()
    const result = await task
    expect(h.fetchProductPageFacts).toHaveBeenCalledWith('/product-pages/p1', 'p', '')
    expect(factsCalls).toBe(1)
    expect(imageCalls).toBe(1)
    expect(savesBeforeCategory).toBe(0)
    expect(result.details.itemSpecifics).toEqual([{ name: 'Brand', value: 'XINHUIYING' }, { name: 'Color', value: 'Black' }])
  })
  it('Item Code 只按原键保存，绝不生成 MPN 或 Manufacturer Part Number', async () => {
    const h = setup(false, [], {
      record: { status: 'DOWNLOADED', pageUrl: '/product-pages/p1' },
      bundle: { specs: [{ key: 'Item Code', value: 'W3611P339822' }] }
    })
    const task = h.send('s', 'p')
    await Promise.resolve()
    h.resolve()
    const result = await task
    expect(result.details.itemSpecifics).toEqual([{ name: 'Item Code', value: 'W3611P339822' }])
    expect(result.details.itemSpecifics.some((item: { name: string }) => ['mpn', 'manufacturer part number'].includes(item.name.toLowerCase()))).toBe(false)
  })
  it('产品页没有可用规格时不阻断首次送入', async () => {
    const h = setup(false, [], { record: { status: 'DOWNLOADED', pageUrl: '/product-pages/p1' }, bundle: null })
    const task = h.send('s', 'p')
    await Promise.resolve()
    h.resolve()
    const result = await task
    expect(h.fetchProductPageFacts).toHaveBeenCalledTimes(1)
    expect(result.details.itemSpecifics ?? []).toEqual([])
    expect(h.saved).toHaveBeenCalledTimes(1)
  })
  it('未打回优品草稿且未进 eBay 后台：标记草稿已打回后落本地产品', async () => {
    const h = setup(false, [{ id: 'd1', listingId: 'PALLET-p', returnedAt: null }])
    const task = h.send('s', 'p')
    await Promise.resolve()
    h.resolve()
    await task
    expect(h.savedDraft).toHaveBeenCalledTimes(1)
    expect(Boolean(h.savedDraft.mock.calls[0][0].returnedAt)).toBe(true)
    expect(h.saved).toHaveBeenCalledTimes(1)
  })
  it('既有本地行＋未打回草稿（两处都不列）：标记草稿已打回并原样返回既有行', async () => {
    const h = setup(true, [{ id: 'd1', listingId: 'PALLET-p', returnedAt: null }])
    expect(await h.send('s', 'p')).toBe(h.product)
    expect(h.savedDraft).toHaveBeenCalledTimes(1)
    expect(h.saved).not.toHaveBeenCalled()
  })
  it('草稿已存入 eBay 后台：不建本地行并给全文中文原因', async () => {
    const h = setup(false, [{ id: 'd1', listingId: 'PALLET-p', returnedAt: null, draftSavedAt: '2026-12-01T00:00:00.000Z' }])
    await expect(h.send('s', 'p')).rejects.toThrow('该产品已在优品仓库并已存入 eBay 草稿')
    expect(h.saved).not.toHaveBeenCalled()
    expect(h.savedDraft).not.toHaveBeenCalled()
  })
  it('点击立即进入发送态，防重复并在失败后释放', async () => {
    const body = page.match(/const sendToEbay = async \(warehouseProductId: string\) => \{([\s\S]*?)\n  \}/)![1]
    const sendingIdsRef = { current: new Set<string>() }
    let state = new Set<string>()
    let reject!: (reason: Error) => void
    const pending = new Promise((_, no) => { reject = no })
    const callback = vi.fn(() => pending)
    const failure = vi.fn()
    const compiledBody = ts.transpileModule(`async function sendToEbay(warehouseProductId: string) {${body}}`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
    const send = new Function('onSendToEbay', 'sendingIdsRef', 'setSendingIds', 'setNotice', 'setNoticeRetry', 'failNotice', `${compiledBody};return sendToEbay`)(callback, sendingIdsRef, (next: Set<string>) => { state = next }, vi.fn(), vi.fn(), failure)
    const first = send('p'); const second = send('p')
    const busy = state.has('p'); const calls = callback.mock.calls.length
    reject(new Error('测试失败')); await Promise.all([first, second])
    expect(busy).toBe(true)
    expect(calls).toBe(1)
    expect(state.has('p')).toBe(false)
    expect(failure).toHaveBeenCalled()
  })
})

describe('货盘送eBay已送态 · 两态渲染', () => {
  it('按钮按已送集合区分类名与文案，点击行为不变', () => {
    expect(page).toContain('const sentToEbay = Boolean(ebaySentIds?.has(item.warehouseProductId))')
    expect(page).toContain("className={sentToEbay ? 'pallet-ebay-sent' : 'primary'}")
    expect(page).toContain("{sendingToEbay ? '发送中' : sentToEbay ? '已送eBay' : '送eBay'}")
    expect(page).toContain('disabled={sendingToEbay} aria-busy={sendingToEbay}')
    expect(page).toContain('onClick={() => void sendToEbay(item.warehouseProductId)}')
  })
  it('CSS 已送态中性灰扁平，与青绿 primary 区分', () => {
    const start = css.indexOf('.supply-source-card .pallet-ebay-sent')
    expect(start).toBeGreaterThan(-1)
    const block = css.slice(start, css.indexOf('}', start))
    expect(block).toContain('background:#eef1f4')
    expect(block).toContain('color:#5b6470')
  })
})