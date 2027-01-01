import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import DevRuleModal, { type DevRuleModalProps } from '../DevRuleModal'
import { DEV_RULE_REGISTRY, resolveDevRuleKey } from '../../shared/devRules'
import { parseDevRuleSections, replaceDevRuleSection } from '../../shared/devRuleSections'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const domWindow = new Window({ url: 'http://localhost' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'Element', 'Node', 'Event']) {
  vi.stubGlobal(name, (domWindow as unknown as Record<string, unknown>)[name])
}
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

const appSource = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
const globalCss = readFileSync(path.resolve(__dirname, '../styles.css'), 'utf8')
const agents = readFileSync(path.resolve(__dirname, '../../../AGENTS.md'), 'utf8')

const baseCallbacks: Pick<DevRuleModalProps, 'onAppend' | 'onOptimize' | 'onReload'> = {
  onAppend: async () => undefined,
  onOptimize: async draft => draft,
  onReload: () => undefined
}

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = domWindow.document.createElement('div') as HTMLDivElement
  domWindow.document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('APP 总开发规则（侧栏底部固定入口 + app-global 注册）', () => {
  it('注册 app-global 且不改动 resolveDevRuleKey 既有页面默认映射，AGENTS 映射表已登记', () => {
    const entry = DEV_RULE_REGISTRY['app-global']
    expect(entry).toBeDefined()
    expect(entry.label).toBe('APP 总开发规则')
    expect(entry.fileName).toBe('app-global.md')
    expect(entry.relativePath).toBe('docs/dev-rules/app-global.md')
    expect(resolveDevRuleKey({ page: 'system-admin', subTab: 'members' })).toBe('system-admin-members')
    expect(resolveDevRuleKey({ page: 'ebay', ebayTab: 'local' })).toBe('ebay-local')
    expect(resolveDevRuleKey({ page: 'ai-collect' })).toBe('collect-home')
    const row = agents.split('\n').find(line => line.startsWith('| `app-global` |'))
    expect(row).toMatch(/^\| `app-global` \| .+ \| `docs\/dev-rules\/app-global\.md` \|$/)
  })

  it('app-global.md 已落盘 7 个编号实质规则卡，可被 parseDevRuleSections 解析并按卡替换保存', () => {
    const doc = readFileSync(path.resolve(__dirname, '../../../docs/dev-rules/app-global.md'), 'utf8')
    expect(doc.startsWith('# 开发规则：APP 总开发规则\n')).toBe(true)
    expect(doc).toContain('pageKey：`app-global`　对应文件：`docs/dev-rules/app-global.md`')
    expect(doc).not.toContain('功能建设中')
    const headings = doc.match(/^## .*$/gm)
    expect(headings).toEqual([
      '## 1. 全局定位与读写边界',
      '## 2. 核心业务主链路跨栏目衔接',
      '## 3. 跨机同步与服务端数据真值源',
      '## 4. 组织身份、权限与模型密钥关联',
      '## 5. 内嵌浏览器、会话隔离与运行边界',
      '## 6. 开发规则体系维护与变更边界',
      '## 7. 顶栏刷新只刷新本页内容'
    ])
    const { sections } = parseDevRuleSections(doc)
    expect(sections).toHaveLength(7)
    for (const sec of sections) expect(sec.body.length).toBeGreaterThan(150)
    for (const ref of ['ebay-cloud-sync.md', 'collect-tasks.md', 'collect-platform-gigacloud.md', 'ebay-title.md']) {
      expect(doc).toContain(`docs/dev-rules/${ref}`)
    }
    const edited = replaceDevRuleSection(doc, 0, sections[0].heading, '用户后续补充条款测试')
    const next = parseDevRuleSections(edited)
    expect(next.sections).toHaveLength(7)
    expect(next.sections[0].body).toBe('用户后续补充条款测试')
    expect(next.sections[1].body).toBe(sections[1].body)
  })

  it('侧栏底部按钮仅 isOwner 可见、不改 page、置顶 app-global 且无下拉；顶栏仍开当前页规则，关闭后重开各自回默认', async () => {
    const asideStart = appSource.indexOf('<aside className="sidebar">')
    const entryIndex = appSource.indexOf('className="sidebar-dev-rule-entry"')
    expect(asideStart).toBeGreaterThan(-1)
    expect(entryIndex).toBeGreaterThan(asideStart)
    const slice = appSource.slice(appSource.lastIndexOf('{profile?.isOwner&&', entryIndex), appSource.indexOf('</button>', entryIndex) + 9)
    expect(slice).toContain('{profile?.isOwner&&')
    expect(slice).toContain('title="APP 总开发规则"')
    expect(slice).toContain('<svg viewBox="0 0 24 24" aria-hidden="true">')
    expect(slice).toContain('setDevRuleScopeChoice(null);setPinnedDevRuleKey(\'app-global\');setDevRuleModalOpen(true)')
    expect(slice).not.toContain('setPage(')
    expect(appSource).toContain('activeDevRuleKey=pinnedDevRuleKey??')
    expect(appSource).toContain('devRuleScopeOptions=pinnedDevRuleKey?undefined:')
    expect(appSource).toContain('ruleOptions={devRuleScopeOptions}')
    expect(appSource).toContain('setPinnedDevRuleKey(null);setDevRuleModalOpen(false)')
    expect(globalCss).toContain('.sidebar .sidebar-dev-rule-entry')

    const docs: Record<string, string> = {
      'app-global': '# 开发规则：APP 总开发规则\n\n> pageKey：`app-global`　对应文件：`docs/dev-rules/app-global.md`\n\n## 1. 全局定位与读写边界\n\n总规则正文\n',
      'system-admin-members': '# 开发规则：成员管理\n\n> pageKey：`system-admin-members`　对应文件：`docs/dev-rules/system-admin-members.md`\n\n## 1. 成员管理\n\n成员页正文\n'
    }

    function Harness() {
      const [pageKey, setPageKey] = useState('system-admin-members')
      const [open, setOpen] = useState(false)
      const [pinned, setPinned] = useState<string | null>(null)
      const activeKey = pinned ?? pageKey
      const scopeOptions = pinned ? undefined : [{ pageKey: 'system-admin-members', label: '成员管理' }]
      return (
        <div>
          <span data-testid="app-page">{pageKey}</span>
          <button type="button" className="topbar-btn" onClick={() => setOpen(true)}>顶栏开发规则</button>
          <button type="button" className="side-btn" onClick={() => { setPinned('app-global'); setOpen(true) }}>侧栏开发规则</button>
          <button type="button" className="change-page" onClick={() => setPageKey('ebay-local')}>换页</button>
          {open && (
            <DevRuleModal
              {...baseCallbacks}
              open={open}
              pageKey={activeKey}
              pageLabel={DEV_RULE_REGISTRY[activeKey]?.label ?? ''}
              markdown={docs[activeKey] ?? ''}
              loading={false}
              error=""
              ruleOptions={scopeOptions}
              onPageKeyChange={() => undefined}
              onSaveSection={async () => undefined}
              onClose={() => { setPinned(null); setOpen(false) }}
            />
          )}
        </div>
      )
    }

    await act(async () => { root.render(<Harness />) })
    const click = (sel: string) => act(() => { (container.querySelector(sel) as HTMLButtonElement).click() })
    const closeModal = () => click('.dev-rule-modal button[aria-label="关闭开发规则"]')

    click('.side-btn')
    expect(container.querySelector('.dev-rule-modal')?.textContent).toContain('docs/dev-rules/app-global.md')
    expect(container.querySelector('select[aria-label="规则范围"]')).toBeNull()
    expect(container.querySelector('[data-testid="app-page"]')?.textContent).toBe('system-admin-members')
    closeModal()

    click('.topbar-btn')
    expect(container.querySelector('.dev-rule-modal')?.textContent).toContain('docs/dev-rules/system-admin-members.md')
    expect(container.querySelector('select[aria-label="规则范围"]')).not.toBeNull()
    closeModal()

    click('.side-btn')
    expect(container.querySelector('.dev-rule-modal')?.textContent).toContain('docs/dev-rules/app-global.md')
    closeModal()
  })
})
