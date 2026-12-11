/**
 * 启动批量补齐市场快照接线守卫：
 * 当前本地产品缺快照时启动自动跑市场检索（eBay 登录态、不启用 Omkar 付费回退），
 * 成功后立即补中文释义落库；登录/风控失败要全文中文上报并给「去店铺采集」动作入口。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const main = readFileSync(path.resolve(__dirname, '../main.ts'), 'utf8')
const preload = readFileSync(path.resolve(__dirname, '../../preload/preload.ts'), 'utf8')
const globals = readFileSync(path.resolve(__dirname, '../../renderer/global.d.ts'), 'utf8')
const app = readFileSync(path.resolve(__dirname, '../../renderer/App.tsx'), 'utf8')

describe('启动批量补齐市场快照主进程接线', () => {
  it('导入目标筛选纯函数并注册启动补齐', () => {
    expect(main).toContain("import { selectEbayMarketResearchBackfillTargets } from '../shared/ebayMarketResearchBackfill'")
    expect(main).toContain('async function backfillEbayMarketSnapshots(')
    expect(main).toContain('void backfillEbayMarketSnapshots()')
    expect(main.indexOf('workspace = new BrowserWorkspace(')).toBeLessThan(main.indexOf('void backfillEbayMarketSnapshots()'))
  })

  it('只扫当前本地产品，检索不启用 Omkar 付费回退', () => {
    const fn = main.slice(main.indexOf('async function backfillEbayMarketSnapshots('), main.indexOf('/** Omkar 失败原因中文化'))
    expect(fn).toContain('database.getEbayLocalProducts(')
    expect(fn).toContain('selectEbayMarketResearchBackfillTargets(')
    expect(fn).toContain('allowOmkarFallback:false')
    expect(fn).toContain('periodDays:90')
    expect(fn).toContain('openEbaySellerHub(')
  })

  it('检索成功后立即补中文释义落库', () => {
    const fn = main.slice(main.indexOf('async function backfillEbayMarketSnapshots('), main.indexOf('/** Omkar 失败原因中文化'))
    expect(fn).toContain('fillEbayMarketTermTranslations(')
  })

  it('登录或风控失败即停该店铺批次，不反复重试', () => {
    const fn = main.slice(main.indexOf('async function backfillEbayMarketSnapshots('), main.indexOf('/** Omkar 失败原因中文化'))
    expect(fn).toContain('登录会话已失效')
    expect(fn).toContain('break')
  })

  it('补齐结果可被渲染层读取', () => {
    expect(main).toContain("ipcMain.handle('ebay:market-research:backfill-report'")
    expect(preload).toContain('marketResearchBackfillReport:')
    expect(globals).toContain('marketResearchBackfillReport(')
  })
})

describe('渲染层失败上报接线', () => {
  it('读取补齐报告并对登录/风控失败给全文中文与去店铺采集动作', () => {
    expect(app).toContain('marketResearchBackfillReport(')
    expect(app).toContain('启动自动补齐市场快照未完成')
    expect(app).toContain('去店铺采集重新登录 eBay')
  })
})
