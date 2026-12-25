/**
 * Omkar/Amazon 抓取 Key 组织级继承接线守卫（源码字面串断言，同 ebayMarketResearchBackfillWiring 口径）。
 * 根治成员机 banner「eBay 市场数据尚未配置 Omkar API Key」：Key 原存本机 safeStorage（机器绑定），
 * 现组织 env OMKAR_API_KEY 优先、本机密文兜底，全部读取点统一走 resolveOmkarApiKey。
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
const slice = (start: string, end: string) => main.slice(main.indexOf(start), main.indexOf(end, main.indexOf(start)))

describe('Omkar Key 组织级继承接线', () => {
  it('resolveOmkarApiKey：组织 env 优先、本机 safeStorage 兜底', () => {
    const fn = slice('function resolveOmkarApiKey()', 'function publicAmazonDataSource')
    expect(fn).toContain('process.env.OMKAR_API_KEY')
    expect(fn).toContain('decryptSecret')
    expect(fn.indexOf('process.env.OMKAR_API_KEY')).toBeLessThan(fn.indexOf('decryptSecret'))
  })

  it('eBay 市场研究 Omkar 回退与状态位统一读 resolveOmkarApiKey', () => {
    expect(main).toContain('const omkarKey=resolveOmkarApiKey()')
    expect(main).toContain("marketDataConfigured:Boolean(resolveOmkarApiKey())")
    expect(main).toContain('configured: Boolean(resolveOmkarApiKey())')
  })

  it('amazon-data-source:test/search 不再仅认本机密文', () => {
    const test = slice("ipcMain.handle('amazon-data-source:test'", '// ---------- 大模型API Key')
    expect(test).toContain('resolveOmkarApiKey()')
    const searchStart = main.indexOf("ipcMain.handle('amazon-data-source:search'")
    const search = main.slice(searchStart, searchStart + 2000)
    expect(search).toContain('resolveOmkarApiKey()')
    expect(search).not.toContain('if (!settings.encryptedApiKey) return { samples: null')
  })

  it('save/clear 同步内存 env，owner 保存后本机立即生效', () => {
    const save = slice("ipcMain.handle('amazon-data-source:save'", "ipcMain.handle('amazon-data-source:clear'")
    expect(save).toContain('process.env.OMKAR_API_KEY = apiKey')
    const clear = slice("ipcMain.handle('amazon-data-source:clear'", "ipcMain.handle('amazon-data-source:test'")
    expect(clear).toContain('delete process.env.OMKAR_API_KEY')
  })

  it('一次性迁移纳入本机 safeStorage 的 Omkar Key', () => {
    const migrate = slice("ipcMain.handle('org:migrate-local-ai-settings'", '// 核心商品词/自动分类的货盘上下文')
    expect(migrate).toContain('OMKAR_API_KEY')
    expect(migrate).toContain('decryptSecret')
  })
})