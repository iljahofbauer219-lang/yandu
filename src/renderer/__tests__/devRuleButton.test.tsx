import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DevRuleModal, { type DevRuleModalProps } from '../DevRuleModal'

const appSource = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
const preloadSource = readFileSync(path.resolve(__dirname, '../../preload/preload.ts'), 'utf8')
const mainSource = readFileSync(path.resolve(__dirname, '../../main/main.ts'), 'utf8')
const globalSource = readFileSync(path.resolve(__dirname, '../global.d.ts'), 'utf8')
const agentsPath = path.resolve(__dirname, '../../../AGENTS.md')
const ruleDocPath = path.resolve(__dirname, '../../../docs/dev-rules/ebay-title.md')

const settingsIndex = appSource.indexOf('title="设置"')
const ruleButtonIndex = appSource.indexOf('开发规则</button>')
const quitIndex = appSource.indexOf('title="退出登录"')

const baseProps: DevRuleModalProps = {
  open: true,
  pageKey: 'ebay-title',
  pageLabel: 'AI优化 → 标题优化',
  markdown: '# 文件头\n\n> 说明\n\n## 1. 第一节\n\n正文一\n\n## 2. 第二节\n\n正文二\n',
  loading: false,
  error: '',
  onSaveSection: async () => undefined,
  onAppend: async () => undefined,
  onOptimize: async draft => draft,
  onReload: () => undefined,
  onClose: () => undefined
}

describe('顶栏开发规则按钮（仅主帐号可见）与规则卡片弹窗', () => {
  it('开发规则按钮位于设置与退出之间，且被 profile?.isOwner 条件包裹', () => {
    expect(settingsIndex).toBeGreaterThan(-1)
    expect(ruleButtonIndex).toBeGreaterThan(settingsIndex)
    expect(quitIndex).toBeGreaterThan(ruleButtonIndex)
    const beforeButton = appSource.slice(appSource.lastIndexOf('{profile?.isOwner', ruleButtonIndex), ruleButtonIndex)
    expect(beforeButton).toContain('{profile?.isOwner&&')
    expect(beforeButton.length).toBeLessThan(120)
  })

  it('App 维护子页签上下文并挂载 DevRuleModal，调用 saveSection / append / optimize 桥接', () => {
    expect(appSource).toContain('<DevRuleModal')
    expect(appSource).toContain('onDevRuleContextChange')
    expect(appSource).toContain('resolveDevRuleKey')
    expect(appSource).toContain('activeTab: activeTabState')
    expect(appSource).toContain('devRules.saveSection')
    expect(appSource).toContain('devRules.append')
    expect(appSource).toContain('devRules.optimize')
  })

  it('preload、global.d.ts 接线 devRules 新通道且不再暴露整篇覆盖写', () => {
    expect(preloadSource).toContain("ipcRenderer.invoke('dev-rules:read'")
    expect(preloadSource).toContain("ipcRenderer.invoke('dev-rules:save-section'")
    expect(preloadSource).toContain("ipcRenderer.invoke('dev-rules:append'")
    expect(preloadSource).toContain("ipcRenderer.invoke('dev-rules:optimize'")
    expect(preloadSource).not.toContain("ipcRenderer.invoke('dev-rules:write'")
    expect(globalSource).toContain('devRules: {')
    expect(mainSource).toContain('registerDevRulesIpc({')
  })

  it('弹窗在无规则映射页显示「本页暂未配置开发规则」，不渲染编辑框', () => {
    const html = renderToStaticMarkup(<DevRuleModal {...baseProps} pageKey={null} />)
    expect(html).toContain('本页暂未配置开发规则')
    expect(html).not.toContain('<textarea')
  })

  it('有规则页按 ## 渲染独立规则卡，每卡有输入优化与保存本卡，底部有新增规则框与输入优化', () => {
    const html = renderToStaticMarkup(<DevRuleModal {...baseProps} />)
    expect(html).toContain('docs/dev-rules/ebay-title.md')
    expect(html.split('class="dev-rule-card"').length - 1).toBe(2)
    expect(html).toContain('正文一')
    expect(html).toContain('正文二')
    expect(html.split('>输入优化</button>').length - 1).toBe(3)
    expect(html).toContain('保存本卡')
    expect(html).toContain('新增规则')
    expect(html).toContain('添加规则')
    const closed = renderToStaticMarkup(<DevRuleModal {...baseProps} open={false} />)
    expect(closed).toBe('')
  })

  it('AGENTS.md 登记强制先读规则条款，首篇 ebay-title.md 已生成实质规则内容', () => {
    const agents = readFileSync(agentsPath, 'utf8')
    expect(agents).toContain('docs/dev-rules/ebay-title.md')
    expect(agents).toContain('开发规则')
    expect(agents).toContain('新规则沉淀与冲突保存')
    expect(agents).toContain('适用场景')
    expect(agents).toContain('并存追加')
    expect(agents).toContain('本次特例')
    const ruleDoc = readFileSync(ruleDocPath, 'utf8')
    expect(ruleDoc).toContain('80')
    expect(ruleDoc.length).toBeGreaterThan(1500)
  })

  it('AI 优化其余 4 个子模式规则文件已落盘（各 4 个 ## 卡）且 AGENTS.md 映射表 5 行齐全', () => {
    const agents = readFileSync(agentsPath, 'utf8')
    for (const [key, label] of [
      ['ebay-title', '标题优化'],
      ['ebay-content', '描述优化'],
      ['ebay-image', '图片优化'],
      ['ebay-video', '视频生成'],
      ['ebay-pricing', '售价设定']
    ] as const) {
      expect(agents).toContain(`\`${key}\``)
      expect(agents).toContain(`optimizeMode='${key.replace('ebay-', '')}'`)
      const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
      expect(doc).toContain(`# 开发规则：AI跨境（eBay平台）→ AI优化 → ${label}`)
      expect(doc).toContain(`pageKey：\`${key}\``)
      expect(doc.match(/^## /gm)).toHaveLength(key === 'ebay-title' ? 8 : 4)
    }
  })

  it('5 个一级栏目规则文件已落盘（各 4 个 ## 卡）且 AGENTS.md 映射表共 10 行齐全', () => {
    const agents = readFileSync(agentsPath, 'utf8')
    const mappingRows = agents.split('\n').filter(line => /^\| `ebay-[a-z]+` \|/.test(line))
    expect(mappingRows).toHaveLength(10)
    for (const [key, tab, label] of [
      ['ebay-browser', 'browser', '店铺浏览'],
      ['ebay-local', 'local', '本地产品'],
      ['ebay-premium', 'premium', '优品仓库'],
      ['ebay-publish', 'publish', '线上发布'],
      ['ebay-library', 'library', '线上产品']
    ] as const) {
      expect(agents).toContain(`| \`${key}\` |`)
      expect(agents).toContain(`activeTab='${tab}'`)
      expect(agents).toContain(`docs/dev-rules/${key}.md`)
      const doc = readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')
      expect(doc).toContain(`# 开发规则：AI跨境（eBay平台）→ ${label}`)
      expect(doc).toContain(`pageKey：\`${key}\``)
      expect(doc.match(/^## /gm)).toHaveLength(4)
    }
  })
})
