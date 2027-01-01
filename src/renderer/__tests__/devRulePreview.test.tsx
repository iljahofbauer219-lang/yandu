import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, useState } from 'react'
import type { Root } from 'react-dom/client'
import DevRuleModal, { type DevRuleModalProps } from '../DevRuleModal'

const renderMock = vi.hoisted(() => vi.fn(async (_id: string, code: string) => {
  if (code.includes('INVALID_DIAGRAM')) throw new Error('mermaid parse error')
  return { svg: `<svg data-mock="mermaid" data-code="${encodeURIComponent(code)}"><text>流程图</text></svg>` }
}))
const initializeMock = vi.hoisted(() => vi.fn())

vi.mock('mermaid', () => ({
  default: { initialize: initializeMock, render: renderMock }
}))

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const domWindow = new Window({ url: 'http://localhost' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLTextAreaElement', 'HTMLInputElement', 'Element', 'Node', 'Event']) {
  vi.stubGlobal(name, (domWindow as unknown as Record<string, unknown>)[name])
}
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const { createRoot } = await import('react-dom/client')

const docMarkdown = [
  '# 开发规则：示例',
  '',
  '> pageKey：`ebay-title`',
  '',
  '## 1. 主链路',
  '',
  '1. 第一步：确认货盘来源',
  '2. 第二步：**确认**入库范围',
  '',
  '```mermaid',
  'flowchart LR',
  '  A[货盘采集] --> B[正式入库]',
  '```',
  '',
  '## 2. 补充约束',
  '',
  '- 条款甲',
  '- 条款乙',
  ''
].join('\n')

const flush = async () => {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 20))
    await new Promise(resolve => setTimeout(resolve, 20))
  })
}

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  container = domWindow.document.createElement('div') as HTMLDivElement
  domWindow.document.body.appendChild(container)
  root = createRoot(container)
  renderMock.mockClear()
  initializeMock.mockClear()
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
})

describe('开发规则卡排版预览与 Mermaid 流程图', () => {
  it('默认预览渲染有序列表、加粗与 Mermaid SVG 图而非正文 textarea，底部新增规则编辑框保留', async () => {
    await act(async () => {
      root.render(
        <DevRuleModal
          open pageKey="ebay-title" pageLabel="标题优化" markdown={docMarkdown} loading={false} error=""
          onSaveSection={async () => undefined} onAppend={async () => undefined} onOptimize={async d => d} onReload={() => undefined} onClose={() => undefined}
        />
      )
    })
    await flush()

    expect(container.querySelectorAll('.dev-rule-card').length).toBe(2)
    expect(container.querySelectorAll('.dev-rule-card .dev-rule-preview').length).toBe(2)
    expect(container.querySelectorAll('.dev-rule-card textarea.dev-rule-card-editor').length).toBe(0)
    expect(container.querySelector('textarea[aria-label="新规则内容"]')).not.toBeNull()
    const firstPreview = container.querySelectorAll('.dev-rule-preview')[0]
    expect(firstPreview.querySelector('ol')?.textContent).toContain('第一步：确认货盘来源')
    expect(firstPreview.querySelector('strong')?.textContent).toBe('确认')
    expect(firstPreview.querySelector('.dev-rule-mermaid svg[data-mock="mermaid"]')).not.toBeNull()
    expect(firstPreview.querySelector('pre')).toBeNull()
    expect(Array.from(container.querySelectorAll('button')).filter(b => b.textContent === '编辑本卡').length).toBe(2)
  })

  it('Mermaid 解析失败时回退显示原文代码块与提示，不崩溃', async () => {
    const badDoc = '# 头\n\n## 1. 图\n\n```mermaid\nINVALID_DIAGRAM --> X\n```\n'
    await act(async () => {
      root.render(
        <DevRuleModal
          open pageKey="ebay-title" pageLabel="标题优化" markdown={badDoc} loading={false} error=""
          onSaveSection={async () => undefined} onAppend={async () => undefined} onOptimize={async d => d} onReload={() => undefined} onClose={() => undefined}
        />
      )
    })
    await flush()
    const mermaidWrap = container.querySelector('.dev-rule-mermaid')
    expect(mermaidWrap).not.toBeNull()
    expect(mermaidWrap?.querySelector('pre')?.textContent).toContain('INVALID_DIAGRAM --> X')
    expect(mermaidWrap?.textContent).toContain('流程图渲染失败')
  })

  it('每卡独立切换编辑、切换不丢草稿、保存成功后自动回到预览', async () => {
    let savedBody = ''
    function Harness() {
      const [markdown, setMarkdown] = useState(docMarkdown)
      const props: DevRuleModalProps = {
        open: true, pageKey: 'ebay-title', pageLabel: '标题优化', markdown, loading: false, error: '',
        onSaveSection: async (_index, _heading, body) => {
          savedBody = body
          setMarkdown(prev => prev.replace('旧正文占位', body).replace('1. 第一步：确认货盘来源', body))
        },
        onAppend: async () => undefined,
        onOptimize: async d => d,
        onReload: () => undefined,
        onClose: () => undefined
      }
      return <DevRuleModal {...props} />
    }
    await act(async () => { root.render(<Harness />) })
    await flush()

    const editBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent === '编辑本卡') as HTMLButtonElement
    act(() => { editBtn.click() })
    const textarea = container.querySelector('textarea[aria-label="规则1内容"]') as HTMLTextAreaElement
    expect(textarea).not.toBeNull()

    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(textarea), 'value')!.set!
    await act(async () => {
      setter.call(textarea, '改后的正文草稿句')
      textarea.dispatchEvent(new domWindow.Event('input', { bubbles: true }))
    })
    expect(container.querySelector('.dev-rule-card-status')?.textContent).toBe('有未保存修改')

    const backBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent === '返回预览') as HTMLButtonElement
    act(() => { backBtn.click() })
    expect(container.querySelector('.dev-rule-card .dev-rule-preview')?.textContent).toContain('改后的正文草稿句')
    expect(container.querySelector('.dev-rule-card-status')?.textContent).toBe('有未保存修改')

    const editAgain = container.querySelector('.dev-rule-card button') as HTMLButtonElement
    expect(editAgain.textContent).toBe('编辑本卡')
    act(() => { editAgain.click() })
    expect((container.querySelector('textarea[aria-label="规则1内容"]') as HTMLTextAreaElement).value).toBe('改后的正文草稿句')

    const saveBtn = Array.from(container.querySelectorAll('button')).find(b => b.textContent === '保存本卡') as HTMLButtonElement
    expect(saveBtn.disabled).toBe(false)
    await act(async () => { saveBtn.click(); await new Promise(resolve => setTimeout(resolve, 0)) })

    expect(savedBody).toBe('改后的正文草稿句')
    expect(container.querySelector('textarea[aria-label="规则1内容"]')).toBeNull()
    expect(container.querySelector('.dev-rule-card .dev-rule-preview')?.textContent).toContain('改后的正文草稿句')
  })
})
