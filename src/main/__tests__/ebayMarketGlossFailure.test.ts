/**
 * 市场词中文释义失败链守卫：
 * 翻译请求失败时不得回落「中文：待核对」占位——主进程必须区分「模型拒译」与「请求失败」，
 * 把失败状态与完整中文原因回传界面，由界面自动重试、重试耗尽给中文提示与重试入口。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const main = readFileSync(path.resolve(__dirname, '../main.ts'), 'utf8')
const preload = readFileSync(path.resolve(__dirname, '../../preload/preload.ts'), 'utf8')
const globals = readFileSync(path.resolve(__dirname, '../../renderer/global.d.ts'), 'utf8')
const shared = readFileSync(path.resolve(__dirname, '../../shared/ebayMarketTermTranslation.ts'), 'utf8')

describe('市场词释义失败处理（主进程）', () => {
  it('共享层不再产出「待核对」占位', () => {
    expect(shared).not.toContain('待核对')
  })

  it('失败原因统一中文化，不把英文技术串抛给界面', () => {
    expect(main).toContain('function describeEbayGlossFailure(')
    const fn = main.slice(main.indexOf('function describeEbayGlossFailure('), main.indexOf('/** 市场词中文释义：'))
    expect(fn).toContain('百炼 API Key')
    expect(fn).toContain('额度不足')
    expect(fn).toContain('限流')
    expect(fn).toContain('连接失败')
    expect(fn).not.toMatch(/return\s+`?\$\{raw\}/)
  })

  it('翻译请求失败与模型拒译分开返回', () => {
    expect(main).toContain('failed:true')
    expect(main).toContain('unavailable.push(term)')
    expect(main).toContain('error:describeEbayGlossFailure(error)')
  })

  it('请求失败时不写中文、不把词标记成不可译，留待重试', () => {
    const fn = main.slice(main.indexOf('async function fillEbayMarketTermTranslations('), main.indexOf('/** 启动补齐'))
    expect(fn).toContain('if(!outcome.failed){')
    const guard = fn.indexOf('if(!outcome.failed){')
    const mark = fn.indexOf('markEbayMarketTermsUnavailable(updated,outcome.unavailable)')
    expect(guard).toBeGreaterThan(-1)
    expect(mark).toBeGreaterThan(guard)
    expect(fn).toContain('failed:outcome.failed')
    expect(fn).toContain('error:outcome.error')
  })

  it('IPC 把失败状态与中文原因回传界面', () => {
    const gloss = main.slice(main.indexOf("ipcMain.handle('ebay:market-research:gloss'"), main.indexOf("ipcMain.handle('ebay:market-research:backfill-report'"))
    expect(gloss).toContain('failed:outcome.failed')
    expect(gloss).toContain('error:outcome.error')
    expect(gloss).toContain('unavailable:outcome.unavailable')
    const translate = main.slice(main.indexOf("ipcMain.handle('ebay:market-research:translate'"))
    expect(translate).toContain('fillEbayMarketTermTranslations(')
  })

  it('preload 与渲染层类型声明同步失败字段', () => {
    expect(preload).toContain('failed?:boolean;error?:string')
    expect(globals).toContain('failed?:boolean;error?:string')
  })
})
