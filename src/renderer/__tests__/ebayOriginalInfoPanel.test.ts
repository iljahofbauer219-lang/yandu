import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')
const css = readFileSync('src/renderer/styles.css', 'utf8')
const panelStart = app.indexOf('className="ebay-content-facts ebay-original-info"')
const factsStart = app.indexOf('{contentResult&&<details className="ebay-content-facts">', panelStart)
const panel = app.slice(panelStart, factsStart)

describe('描述优化 · 查看产品原始信息', () => {
  it('位于原始事实依据上方，两个整宽面板默认收起且每次展开重读', () => {
    expect(panelStart).toBeGreaterThan(-1)
    expect(factsStart).toBeGreaterThan(panelStart)
    expect(panel).toContain('<summary>查看产品原始信息</summary>')
    expect(panel).toContain('event.currentTarget.open')
    expect(panel).toContain('loadOriginalInfoPreview()')
    expect(panel).not.toContain(' open>')
    expect(css).toMatch(/\.ebay-original-info\{[^}]*width:100%/)
  })

  it('使用独立英文／中文／中英对照状态，不与优化内容语言条串联', () => {
    expect(app).toContain("const [originalInfoTranslationView,setOriginalInfoTranslationView]=useState<'BILINGUAL'|'ENGLISH'|'CHINESE'>('ENGLISH')")
    expect(panel).toContain("originalInfoTranslationView==='ENGLISH'")
    expect(panel).toContain("originalInfoTranslationView==='CHINESE'")
    expect(panel).toContain("originalInfoTranslationView==='BILINGUAL'")
    expect(panel).toContain('setOriginalInfoTranslationView(')
    expect(panel).not.toContain('contentTranslationView')
    expect(panel).toContain('中文仅供内部核对，不会写入 eBay')
  })

  it('加载、空数据、读取失败和翻译失败均有完整中文提示与重试入口', () => {
    expect(panel).toContain('正在读取产品原始信息…')
    expect(panel).toContain('最新本地详情中没有可展示的产品规格或产品特点。')
    expect(panel).toContain('产品原始信息读取失败')
    expect(panel).toContain('重试读取')
    expect(panel).toContain('产品原始信息翻译失败')
    expect(panel).toContain('重试翻译')
  })

  it('只渲染产品规格与产品特点，不混入图文描述', () => {
    expect(panel).toContain('产品规格')
    expect(panel).toContain('产品特点')
    expect(panel).toContain('originalInfo.specs.map(')
    expect(panel).toContain('originalInfo.features.map(')
    expect(panel).not.toContain('descriptionText')
  })

  it('仅变化段落进入翻译请求，未变化时禁用重复翻译', () => {
    const start = app.indexOf('const syncOriginalInfoTranslation=')
    const end = app.indexOf('const editFinalEnglishDescription=', start)
    const sync = app.slice(start, end)
    expect(start).toBeGreaterThan(-1)
    expect(sync).toContain("segment.status!=='SYNCED'")
    expect(sync).toContain('window.desktop.ebay.translateContent(')
    expect(sync).toContain('setOriginalInfoTranslations(')
    expect(panel).toContain('disabled={!staleOriginalInfoTranslationCount||originalInfoTranslationBusy}')
  })
})
