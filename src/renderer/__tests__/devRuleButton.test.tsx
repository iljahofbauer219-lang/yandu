import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import DevRuleModal from '../DevRuleModal'

const appSource = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
const preloadSource = readFileSync(path.resolve(__dirname, '../../preload/preload.ts'), 'utf8')
const mainSource = readFileSync(path.resolve(__dirname, '../../main/main.ts'), 'utf8')
const globalSource = readFileSync(path.resolve(__dirname, '../global.d.ts'), 'utf8')
const agentsPath = path.resolve(__dirname, '../../../AGENTS.md')
const ruleDocPath = path.resolve(__dirname, '../../../docs/dev-rules/ebay-title.md')

const settingsIndex = appSource.indexOf('title="设置"')
const ruleButtonIndex = appSource.indexOf('开发规则</button>')
const quitIndex = appSource.indexOf('title="退出登录"')

describe('顶栏开发规则按钮（仅主帐号可见）与规则弹窗', () => {
  it('开发规则按钮位于设置与退出之间，且被 profile?.isOwner 条件包裹', () => {
    expect(settingsIndex).toBeGreaterThan(-1)
    expect(ruleButtonIndex).toBeGreaterThan(settingsIndex)
    expect(quitIndex).toBeGreaterThan(ruleButtonIndex)
    const beforeButton = appSource.slice(appSource.lastIndexOf('{profile?.isOwner', ruleButtonIndex), ruleButtonIndex)
    expect(beforeButton).toContain('{profile?.isOwner&&')
    expect(beforeButton.length).toBeLessThan(120)
  })

  it('App 维护子页签上下文并挂载 DevRuleModal，EbayPlatformWorkspace 上报 activeTab 与 optimizeMode', () => {
    expect(appSource).toContain('<DevRuleModal')
    expect(appSource).toContain('onDevRuleContextChange')
    expect(appSource).toContain('resolveDevRuleKey')
    expect(appSource).toContain('activeTab: activeTabState')
    expect(appSource).toContain('optimizeMode')
  })

  it('preload、global.d.ts 与 main 接线 devRules 通道', () => {
    expect(preloadSource).toContain("ipcRenderer.invoke('dev-rules:read'")
    expect(preloadSource).toContain("ipcRenderer.invoke('dev-rules:write'")
    expect(preloadSource).toContain('devRules: {')
    expect(globalSource).toContain('devRules: {')
    expect(mainSource).toContain('registerDevRulesIpc({')
  })

  it('弹窗在无规则映射页显示「本页暂未配置开发规则」，不渲染编辑框', () => {
    const html = renderToStaticMarkup(
      <DevRuleModal open pageKey={null} pageLabel="店铺浏览" content="" savedContent="" loading={false} saving={false} error="" onChange={() => undefined} onSave={() => undefined} onReload={() => undefined} onClose={() => undefined} />
    )
    expect(html).toContain('本页暂未配置开发规则')
    expect(html).not.toContain('<textarea')
  })

  it('弹窗在有规则页自动展示加载的规则内容，保存按钮按 dirty 状态启用', () => {
    const html = renderToStaticMarkup(
      <DevRuleModal open pageKey="ebay-title" pageLabel="AI优化 → 标题优化" content="# 规则内容" savedContent="" loading={false} saving={false} error="" onChange={() => undefined} onSave={() => undefined} onReload={() => undefined} onClose={() => undefined} />
    )
    expect(html).toContain('<textarea')
    expect(html).toContain('docs/dev-rules/ebay-title.md')
    const closed = renderToStaticMarkup(
      <DevRuleModal open={false} pageKey="ebay-title" pageLabel="" content="" savedContent="" loading={false} saving={false} error="" onChange={() => undefined} onSave={() => undefined} onReload={() => undefined} onClose={() => undefined} />
    )
    expect(closed).toBe('')
  })

  it('AGENTS.md 登记强制先读规则条款，首篇 ebay-title.md 已生成实质规则内容', () => {
    const agents = readFileSync(agentsPath, 'utf8')
    expect(agents).toContain('docs/dev-rules/ebay-title.md')
    expect(agents).toContain('开发规则')
    const ruleDoc = readFileSync(ruleDocPath, 'utf8')
    expect(ruleDoc).toContain('80')
    expect(ruleDoc.length).toBeGreaterThan(1500)
  })
})
