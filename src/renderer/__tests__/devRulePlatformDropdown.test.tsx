import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import DevRuleModal, { type DevRuleModalProps } from '../DevRuleModal'
import { DEV_RULE_REGISTRY, resolveCollectPlatformRuleKey, resolveDevRuleKey } from '../../shared/devRules'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const domWindow = new Window({ url: 'http://localhost' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLSelectElement', 'HTMLTextAreaElement', 'Element', 'Node', 'Event']) {
  vi.stubGlobal(name, (domWindow as unknown as Record<string, unknown>)[name])
}
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

const appSource = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')

const publicKey = 'collect-tasks'
const options = [
  { pageKey: publicKey, label: '当前页公共规则' },
  { pageKey: 'collect-platform-gigacloud', label: '大健云仓' },
  { pageKey: 'collect-platform-saleyee', label: '赛盈' }
]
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

describe('货盘开发规则弹窗平台下拉切换', () => {
  it('赛盈各地区码默认归一选中赛盈规则，GIGACLOUD 选中大健云仓，空值/其它平台回落当前页公共规则', () => {
    for (const code of ['SALEYEE_NA', 'SALEYEE_EU', 'SALEYEE_AS', 'SALEYEE_OCE', 'SALEYEE_LATAM', 'SALEYEE_ME']) {
      expect(resolveCollectPlatformRuleKey(code)).toBe('collect-platform-saleyee')
    }
    expect(resolveDevRuleKey({ page: 'tasks', supplyGroup: 'GIGACLOUD', collectRuleScope: 'platform' })).toBe('collect-platform-gigacloud')
    for (const empty of [undefined, null, '', '1688']) {
      expect(resolveDevRuleKey({ page: 'tasks', supplyGroup: empty, collectRuleScope: 'platform' })).toBe('collect-tasks')
    }
  })

  it('弹窗渲染规则范围下拉（当前页公共规则 / 大健云仓 / 赛盈），切换后 onPageKeyChange 传对应 pageKey 且路径、卡片与未保存草稿不串文件', async () => {
    const seenKeys: string[] = []
    const saveCalls: Array<{ key: string; index: number; body: string }> = []

    function Harness() {
      const [key, setKey] = useState('collect-platform-saleyee')
      return (
        <DevRuleModal
          {...baseCallbacks}
          open
          pageKey={key}
          pageLabel={DEV_RULE_REGISTRY[key]?.label ?? ''}
          markdown={docFor(key)}
          loading={false}
          error=""
          ruleOptions={options}
          onPageKeyChange={nextKey => { seenKeys.push(nextKey); setKey(nextKey) }}
          onSaveSection={async (index, _heading, body) => { saveCalls.push({ key, index, body }) }}
        />
      )
    }

    await act(async () => { root.render(<Harness />) })
    const select = container.querySelector('select[aria-label="规则范围"]') as HTMLSelectElement | null
    expect(select).not.toBeNull()
    expect(Array.from(select!.querySelectorAll('option')).map(o => o.textContent)).toEqual(['当前页公共规则', '大健云仓', '赛盈'])
    expect(select!.value).toBe('collect-platform-saleyee')
    expect(container.textContent).toContain('docs/dev-rules/collect-platform-saleyee.md')
    expect(container.textContent).toContain('collect-platform-saleyee 正文一')

    const editBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent === '编辑本卡') as HTMLButtonElement
    expect(editBtn).toBeDefined()
    await act(async () => { editBtn.click() })
    const textarea = container.querySelector('textarea[aria-label="规则1内容"]') as HTMLTextAreaElement
    const taSetter = Object.getOwnPropertyDescriptor((domWindow as unknown as { HTMLTextAreaElement: { prototype: object } }).HTMLTextAreaElement.prototype, 'value')!.set!
    await act(async () => {
      taSetter.call(textarea, '未保存的赛盈草稿改动')
      textarea.dispatchEvent(new (domWindow as unknown as { Event: typeof Event }).Event('input', { bubbles: true }))
    })

    setSelectValue(select!, 'collect-platform-gigacloud')
    expect(seenKeys).toEqual(['collect-platform-gigacloud'])
    expect(container.textContent).toContain('docs/dev-rules/collect-platform-gigacloud.md')
    expect(container.textContent).toContain('collect-platform-gigacloud 正文一')
    expect(container.textContent).not.toContain('未保存的赛盈草稿改动')
    expect((container.querySelector('select[aria-label="规则范围"]') as HTMLSelectElement).value).toBe('collect-platform-gigacloud')

    const editBtnAfterSwitch = Array.from(container.querySelectorAll('button')).find(b => b.textContent === '编辑本卡') as HTMLButtonElement
    await act(async () => { editBtnAfterSwitch.click() })
    const saveBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent === '保存本卡') as HTMLButtonElement
    expect(saveBtn.disabled).toBe(true)

    setSelectValue(select!, publicKey)
    expect(seenKeys).toEqual(['collect-platform-gigacloud', publicKey])
    expect(container.textContent).toContain('docs/dev-rules/collect-tasks.md')
    expect(saveCalls).toEqual([])
  })

  it('不传 ruleOptions 的页面弹窗不渲染下拉；App.tsx 已把下拉选项与 onPageKeyChange、supplyGroup 默认解析接入 DevRuleModal', async () => {
    await act(async () => {
      root.render(
        <DevRuleModal
          {...baseCallbacks}
          open
          pageKey="ebay-title"
          pageLabel="AI优化 → 标题优化"
          markdown="# 文件头\n\n## 1. 第一节\n\n正文一\n"
          loading={false}
          error=""
          onSaveSection={async () => undefined}
        />
      )
    })
    expect(container.querySelector('select[aria-label="规则范围"]')).toBeNull()
    expect(appSource).toContain('ruleOptions={devRuleScopeOptions}')
    expect(appSource).toContain('onPageKeyChange=')
    expect(appSource).toContain('resolveCollectPlatformRuleKey(supplyGroup)')
  })
})
