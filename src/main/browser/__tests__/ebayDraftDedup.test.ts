import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'

vi.mock('electron', () => ({
  BaseWindow: class {},
  BrowserWindow: class {},
  WebContentsView: class {},
  WebContents: class {},
  clipboard: { readText: () => '', writeText: () => undefined }
}))

import { BrowserWorkspace } from '../BrowserWorkspace'
import type { EbayDraftRow } from '../../../shared/ebayDraftDedup'

/**
 * eBay 草稿去重接线（2026-12-03）：根因＝保存成功后没回写真实 draftId，
 * 且续作 URL 是自造参数名（draftId=），eBay 不认就另起一条新草稿 → 同一产品在草稿栏出现两条。
 * 修复三件套：① 新建前先读草稿栏，同标题命中就续作既有草稿；② 保存后回写真实草稿号＋原链接；
 * ③ 续作一律用 eBay 草稿栏自带的链接。
 */
const ws = readFileSync(path.resolve(process.cwd(), 'src/main/browser/BrowserWorkspace.ts'), 'utf8')
const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
const target = readFileSync(path.resolve(process.cwd(), 'src/shared/ebayListingTarget.ts'), 'utf8')
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')

describe('eBay 草稿去重 · 草稿栏后台读回', () => {
  it('提供草稿栏逐行读回（标题/草稿号/原链接/库存数量）', () => {
    expect(ws).toContain('async readEbayDraftRowsBackground(accountId:string)')
    expect(ws).toContain("await contents.loadURL('https://www.ebay.com/sh/lst/drafts')")
    expect(ws).toContain('draftId:')
    expect(ws).toContain('href:')
  })
  it('读回区分「登录失效/安全验证/错误页」与「没有草稿」', () => {
    expect(ws).toContain('pageOk')
    expect(ws).toContain('reason:')
  })
  it('逐页读完草稿栏：翻页累积行、翻不动/看不懂分页一律算没读完', () => {
    expect(ws).toContain('ebayDraftNextPageScript')
    expect(ws).toContain('complete:boolean')
    expect(ws).toContain('hasNext')
    expect(ws).toContain('unknownPaging')
  })
  it('空列表要有明确空态才算读到，骨架没渲染完不算读成功', () => {
    expect(ws).toContain('emptyState')
  })
})

describe('eBay 草稿去重 · 保存后回写真实草稿号', () => {
  it('saveEbayCurrentDraft 返回 draftId 与续作链接', () => {
    expect(ws).toContain('draftId:\'\'')
    expect(ws).toContain('draftUrl:\'\'')
  })
  it('主进程保存成功后写回 publishRef（草稿号＋原链接）', () => {
    expect(main).toContain("ipcMain.handle('ebay:save-current-draft'")
    expect(main).toContain('database.setEbayLocalProductPublishRef(localProductId,withEbayDraftUrl(ref))')
  })
})

describe('eBay 草稿去重 · 新建前先查既有草稿', () => {
  it('主进程按草稿栏判定复用/新建', () => {
    expect(main).toContain('chooseEbayDraftForReuse')
    expect(main).toContain('readEbayDraftRowsBackground')
  })
  it('草稿栏读不到时不新建草稿，直接中止并给中文原因', () => {
    expect(main).toContain('读取 eBay 草稿栏失败')
  })
  it('eBay 侧草稿已删后按草稿栏重新核对，不无条件新建', () => {
    expect(main).toContain('resolveEbayDraftIdentity')
  })
})

describe('eBay 草稿去重 · 续作一律直链继续完成页（sl/list?draft_id 会另起新草稿）', () => {
  it('路由数字草稿号直链 lstng?draftId，不认残留 sl/list url', () => {
    expect(target).toContain('url: /^\\d{6,}$/.test(ref.id) ? buildEbayDraftContinueUrl(ref.id) : ref.url || buildEbayDraftContinueUrl(ref.id),')
  })
  it('落地页反解兼容 draft_id 写法', () => {
    expect(target).toMatch(/draft_\?id=\(\\d\{6,\}\)/)
  })
  it('续作落地成别的草稿号时报错中止，不让它长成第二条草稿', () => {
    expect(ws).toContain('没有续作既有草稿')
  })
  it('渲染层草稿查看同样用原链接', () => {
    expect(app).toContain('ref.kind===\'draft\'?(/^\\d{6,}$/.test(ref.id)?buildEbayDraftContinueUrl(ref.id):(ref.url||buildEbayDraftContinueUrl(ref.id))):')
  })
})

describe('eBay 草稿去重 · 同产品在飞门禁', () => {
  it('主进程用 single-flight 串行化同一产品的准备动作', () => {
    expect(main).toContain('createEbaySingleFlight')
    expect(main).toContain('ebayPrepareFlight.run(localProductId')
  })
  it('调度器与手动两条链走同一个门禁入口', () => {
    expect(main).toContain('prepareLocalProductRevisionInternal')
    expect(main).toContain('prepareLocalProductRevisionOnce')
  })
})

type DraftPageFixture = {
  rows: EbayDraftRow[]
  listReady: boolean
  emptyState: boolean
  hasNext: boolean
  unknownPaging: boolean
  stableCandidate: boolean
}

const draftRow = (draftId: string, title = `Draft ${draftId}`): EbayDraftRow => ({
  draftId, title, quantity: 1, href: `https://www.ebay.com/lstng?draftId=${draftId}`, updatedText: '', order: 0
})

function draftPage(overrides: Partial<DraftPageFixture> = {}): DraftPageFixture {
  return {
    rows: [draftRow('123456')], listReady: true, emptyState: false,
    hasNext: false, unknownPaging: false, stableCandidate: true, ...overrides
  }
}

function makeDraftReadHost(pages: DraftPageFixture[]) {
  const events: string[] = []
  let readIndex = 0
  const executeJavaScript = vi.fn(async (script: string) => {
    if (String(script).includes('next.click()')) {
      events.push('next')
      return true
    }
    events.push('read')
    const page = pages[Math.min(readIndex, pages.length - 1)]
    readIndex += 1
    return JSON.stringify({
      ...page, login: false, verification: false, errorPage: false,
      url: 'https://www.ebay.com/sh/lst/drafts'
    })
  })
  const prototype = BrowserWorkspace.prototype as unknown as Record<string, unknown>
  const host = {
    runEbayBackgroundScrape: async (_accountId: string, task: () => Promise<unknown>) => task(),
    ensureEbayBackgroundView: () => ({
      webContents: {
        loadURL: async () => undefined,
        executeJavaScript,
        getURL: () => 'https://www.ebay.com/sh/lst/drafts'
      }
    }),
    ebayDraftRowsScript: prototype.ebayDraftRowsScript,
    ebayDraftNextPageScript: prototype.ebayDraftNextPageScript,
    sleep: async (ms: number) => { events.push(`sleep:${ms}`) }
  }
  return { host, events }
}

const readDraftRows = BrowserWorkspace.prototype.readEbayDraftRowsBackground as unknown as (
  this: unknown, accountId: string
) => Promise<{ rows: EbayDraftRow[]; pageOk: boolean; complete: boolean }>

describe('eBay 草稿核实 · 首页稳定等待', () => {
  it('完整加载的非空首页立即读取，300ms 后双样本一致即完成', async () => {
    const { host, events } = makeDraftReadHost([draftPage(), draftPage()])
    const result = await readDraftRows.call(host, 'ebay:s1')
    expect(result.rows.map(row => row.draftId)).toEqual(['123456'])
    expect(events).toEqual(['read', 'sleep:300', 'read'])
  })

  it('快速双样本不一致时舍弃快速结果，重新执行两轮 900ms 确认', async () => {
    const changed = draftPage({ rows: [draftRow('123456', 'Changed draft title')] })
    const { host, events } = makeDraftReadHost([draftPage(), changed, changed, changed])
    const result = await readDraftRows.call(host, 'ebay:s1')
    expect(result.rows.map(row => row.title)).toEqual(['Changed draft title'])
    expect(events).toEqual(['read', 'sleep:300', 'read', 'sleep:900', 'read', 'sleep:900', 'read'])
  })

  it('明确空态不进入快速路径，仍保留两轮 900ms 确认', async () => {
    const empty = draftPage({ rows: [], listReady: true, emptyState: true, stableCandidate: false })
    const { host, events } = makeDraftReadHost([empty, empty])
    const result = await readDraftRows.call(host, 'ebay:s1')
    expect(result.rows).toEqual([])
    expect(events).toEqual(['read', 'sleep:900', 'read', 'sleep:900', 'read'])
  })

  it('首页可快速确认，但下一页仍用两轮 900ms 且累积结果', async () => {
    const first = draftPage({ hasNext: true })
    const second = draftPage({ rows: [draftRow('654321')] })
    const { host, events } = makeDraftReadHost([first, first, second, second])
    const result = await readDraftRows.call(host, 'ebay:s1')
    expect(result.rows.map(row => row.draftId)).toEqual(['123456', '654321'])
    expect(result.complete).toBe(true)
    expect(events).toEqual([
      'read', 'sleep:300', 'read', 'next',
      'sleep:900', 'read', 'sleep:900', 'read'
    ])
  })
})
