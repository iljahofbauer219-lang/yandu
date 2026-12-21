import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 适用性（Compatibility）与读取路由的跨进程接线守卫（2026-12-16 用户拍板）。
 * 任何一处漏接都会退化成「确认清单弹不出来 / 确认了也不写 / 写了不落库 / 每次静默读又新建一条空草稿」，
 * 故用源码切片钉住接线本身；行为层在 shared/ebayFitmentPlan 与 browser/ebayFitmentAndCustomValue。
 */
const read = (...parts: string[]) => readFileSync(path.join(__dirname, '..', ...parts), 'utf8')
const mainSource = read('main.ts')
const databaseSource = read('database', 'AppDatabase.ts')
const preloadSource = read('..', 'preload', 'preload.ts')
const globalTypes = read('..', 'renderer', 'global.d.ts')

const slice = (source: string, start: string, end: string) => {
  const from = source.indexOf(start)
  expect(from, `锚点必须存在：${start}`).toBeGreaterThan(-1)
  const to = source.indexOf(end, from + start.length)
  return to === -1 ? source.slice(from) : source.slice(from, to)
}

describe('读取路由 · 读产品自己的草稿页', () => {
  it('requirements 处理器按 productId 查产品的 publishRef 一并交给路由判据', () => {
    const handler = slice(mainSource, "ipcMain.handle('ebay:local-products:requirements'", "ipcMain.handle('ebay:business-policies:list'")
    expect(handler).toContain('database.getEbayLocalProducts().find(item=>item.id===productId)')
    expect(handler).toContain('inspectEbayListingRequirements(`ebay:${storeId}`,listingId,title,categoryId,tracked?.publishRef??null)')
  })
})

describe('适用性三通道 · 主进程 / preload / 类型声明', () => {
  it('plan / apply / get 三个 IPC 都注册', () => {
    expect(mainSource).toContain("ipcMain.handle('ebay:fitment:plan'")
    expect(mainSource).toContain("ipcMain.handle('ebay:fitment:apply'")
    expect(mainSource).toContain("ipcMain.handle('ebay:fitment:get'")
  })

  it('plan 只从标题与描述原文解析，解析不出就回 null（写页绝不编造型号）', () => {
    const plan = slice(mainSource, "ipcMain.handle('ebay:fitment:plan'", "ipcMain.handle('ebay:fitment:apply'")
    expect(plan).toContain('planEbayFitment({title:details.title')
    expect(plan).toContain('descriptionText:details.descriptionText')
  })

  it('apply 先读当前页已有车辆再决定写不写，写完落库', () => {
    const apply = slice(mainSource, "ipcMain.handle('ebay:fitment:apply'", "ipcMain.handle('ebay:save-current-draft'")
    expect(apply).toContain('readEbayCurrentFitment(')
    expect(apply).toContain('fillCurrentEbayFitment(')
    expect(apply.indexOf('readEbayCurrentFitment(')).toBeLessThan(apply.indexOf('fillCurrentEbayFitment('))
    expect(apply).toContain('当前 eBay 页面已有适用性车辆')
    expect(apply).toContain('saveEbayFitmentSection(')
  })

  it('preload 原样暴露三个通道', () => {
    expect(preloadSource).toContain("ipcRenderer.invoke('ebay:fitment:plan',localProductId)")
    expect(preloadSource).toContain("ipcRenderer.invoke('ebay:fitment:apply',localProductId,plan)")
    expect(preloadSource).toContain("ipcRenderer.invoke('ebay:fitment:get',localProductId)")
  })

  it('global.d.ts 声明三个通道，渲染层拿得到类型', () => {
    expect(globalTypes).toContain('fitmentPlan(localProductId:string):Promise<EbayFitmentPlan|null>')
    expect(globalTypes).toContain('applyFitment(localProductId:string,plan:EbayFitmentPlan)')
    expect(globalTypes).toContain('fitmentSection(localProductId:string)')
  })
})

describe('落库 · ebay_fitment_sections', () => {
  it('建表并提供按产品 id 的整行 UPSERT 与读取', () => {
    expect(databaseSource).toContain('CREATE TABLE IF NOT EXISTS ebay_fitment_sections')
    expect(databaseSource).toContain('saveEbayFitmentSection(')
    expect(databaseSource).toContain('getEbayFitmentSection(')
  })

  it('坏 JSON 按没写过处理并点名，绝不抛错', () => {
    const get = slice(databaseSource, 'getEbayFitmentSection(', '\n  saveEbayCategorySpecificsSection(')
    expect(get).toContain('try {')
    expect(get).toContain('catch {')
    expect(get).toContain('console.warn(')
  })
})

describe('自动填写 · 描述里没有车型线索时点名适用性', () => {
  it('auto 档解析不出适用性计划时，把适用性缺口写进未填清单（不静默跳过）', () => {
    const fill = slice(mainSource, 'async function fillCurrentTabInternal(', "ipcMain.handle('ebay:fill-current-tab'")
    expect(fill).toContain('planEbayFitment(')
    expect(fill).toContain("if(mode==='auto'&&!fitmentPlan)")
    expect(fill).toContain('适用性（描述里没有可识别的车型信息，需人工填写）')
  })
})
