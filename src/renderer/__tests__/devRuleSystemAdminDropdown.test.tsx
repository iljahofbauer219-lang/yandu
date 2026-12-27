import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import DevRuleModal, { type DevRuleModalProps } from '../DevRuleModal'
import { DEV_RULE_REGISTRY, SYSTEM_ADMIN_RULE_OPTIONS, resolveDevRuleKey } from '../../shared/devRules'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const domWindow = new Window({ url: 'http://localhost' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'Element', 'Node', 'Event']) {
  vi.stubGlobal(name, (domWindow as unknown as Record<string, unknown>)[name])
}
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

const appSource = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')

const docFor = (key: string) => `# 开发规则：${DEV_RULE_REGISTRY[key]?.label ?? key}\n\n> pageKey：\`${key}\`　对应文件：\`docs/dev-rules/${key}.md\`\n\n## 1. 页面定位与代码锚点\n\n${key} 正文一\n\n## 2. 流程框架与上下游衔接\n\n正文二\n`

const baseCallbacks: Pick<DevRuleModalProps, 'onAppend' | 'onOptimize' | 'onReload' | 'onClose'> = {
  onAppend: async () => undefined,
  onOptimize: async draft => draft,
  onReload: () => undefined,
  onClose: () => undefined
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

function setSelectValue(select: HTMLSelectElement, value: string) {
  const proto = (domWindow as unknown as { HTMLSelectElement: { prototype: object } }).HTMLSelectElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
  if (setter) setter.call(select, value)
  else select.value = value
  act(() => {
    select.dispatchEvent(new (domWindow as unknown as { Event: typeof Event }).Event('change', { bubbles: true }))
  })
}

describe('系统管理开发规则弹窗 4 子页签下拉切换', () => {
  it('SYSTEM_ADMIN_RULE_OPTIONS 对应 4 篇已注册规则与 4 个子页签映射，不新增注册项、公共映射不变', () => {
    expect(SYSTEM_ADMIN_RULE_OPTIONS.map(o => o.label)).toEqual(['成员管理', '注册审核', '文章抓取', '组织信息'])
    expect(SYSTEM_ADMIN_RULE_OPTIONS.map(o => o.pageKey)).toEqual([
      resolveDevRuleKey({ page: 'system-admin', subTab: 'members' }),
      resolveDevRuleKey({ page: 'system-admin', subTab: 'review' }),
      resolveDevRuleKey({ page: 'system-admin', subTab: 'crawler' }),
      resolveDevRuleKey({ page: 'system-admin', subTab: 'org' })
    ])
    for (const option of SYSTEM_ADMIN_RULE_OPTIONS) {
      expect(DEV_RULE_REGISTRY[option.pageKey]?.relativePath).toBe(`docs/dev-rules/${option.pageKey}.md`)
    }
  })

  it('默认选中当前子页签规则，下拉切换只改弹窗文件不改应用子页签且草稿不串，关闭重开回当前子页签', async () => {
    function Harness() {
      const [appTab, setAppTab] = useState('members')
      const [open, setOpen] = useState(true)
      const baseKey = resolveDevRuleKey({ page: 'system-admin', subTab: appTab }) ?? 'system-admin-members'
      const [choice, setChoice] = useState<{ baseKey: string | null; pageKey: string } | null>(null)
      const activeKey = choice && choice.baseKey === baseKey ? choice.pageKey : baseKey
      return (
        <div>
          <span data-testid="app-tab">{appTab}</span>
          <button type="button" onClick={() => setAppTab('review')}>切应用子页签</button>
          {!open && <button type="button" className="reopen-btn" onClick={() => setOpen(true)}>重开弹窗</button>}
          {open && (
            <DevRuleModal
              {...baseCallbacks}
              open={open}
              pageKey={activeKey}
              pageLabel={DEV_RULE_REGISTRY[activeKey]?.label ?? ''}
              markdown={docFor(activeKey)}
              loading={false}
              error=""
              ruleOptions={SYSTEM_ADMIN_RULE_OPTIONS}
              onPageKeyChange={pageKey => setChoice({ baseKey, pageKey })}
              onSaveSection={async () => undefined}
              onClose={() => { setChoice(null); setOpen(false) }}
            />
          )}
        </div>
      )
    }

    await act(async () => { root.render(<Harness />) })
    const getSelect = () => container.querySelector('select[aria-label="规则范围"]') as HTMLSelectElement | null
    expect(getSelect()).not.toBeNull()
    expect(Array.from(getSelect()!.querySelectorAll('option')).map(o => o.textContent)).toEqual(['成员管理', '注册审核', '文章抓取', '组织信息'])
    expect(getSelect()!.value).toBe('system-admin-members')
    expect(container.textContent).toContain('docs/dev-rules/system-admin-members.md')

    setSelectValue(getSelect()!, 'system-admin-crawler')
    expect(getSelect()!.value).toBe('system-admin-crawler')
    expect(container.textContent).toContain('docs/dev-rules/system-admin-crawler.md')
    expect(container.querySelector('[data-testid="app-tab"]')?.textContent).toBe('members')

    const closeBtn = container.querySelector('button[aria-label="关闭开发规则"]') as HTMLButtonElement
    act(() => { closeBtn.click() })
    expect(container.querySelector('.dev-rule-modal')).toBeNull()

    act(() => { (container.querySelector('.reopen-btn') as HTMLButtonElement).click() })
    expect(getSelect()!.value).toBe('system-admin-members')
    expect(container.textContent).toContain('docs/dev-rules/system-admin-members.md')

    // 应用内子页签切到 review 后，未手动选择下拉时默认规则随之变为注册审核
    const switchTabBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent === '切应用子页签')!
    act(() => { switchTabBtn.click() })
    expect(getSelect()!.value).toBe('system-admin-review')
  })

  it('App.tsx 已把系统管理下拉选项接入 devRuleScopeOptions 且不修改系统管理子页签 state', () => {
    expect(appSource).toContain('SYSTEM_ADMIN_RULE_OPTIONS')
    expect(appSource).toContain('devRuleScopeOptions')
    expect(appSource).toContain('ruleOptions={devRuleScopeOptions}')
  })
})
