import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, useState } from 'react'
import { PageFrame } from '../PageFrame'
import {
  EMPLOYEE_HUB_PREFILL_EVENT,
  EMPLOYEE_HUB_PREFILL_KEY,
  consumeEmployeeHubPrefill,
  publishEmployeeHubPrefill,
  useEmployeeHubPrefill
} from '../employeePrefill'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
// 必须在动态 import('react-dom/client') 之前就绪 DOM 全局：
// React DOM 在模块初始化时计算 canUseDOM / isInputEventSupported，若先 import 会退化成非 input 事件模式导致 onChange 不触发。
const domWindow = new Window({ url: 'http://localhost' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
  vi.stubGlobal(name, (domWindow as unknown as Record<string, unknown>)[name])
}
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
const { createRoot } = await import('react-dom/client')
type Root = ReturnType<typeof createRoot>

const STANDARD_HEADINGS = [
  '## 1. 页面定位与代码锚点',
  '## 2. 流程框架与上下游衔接',
  '## 3. 硬门禁与禁止事项',
  '## 4. 错误文案与持久化边界',
  '## 5. 商品列表分页栏与每页条数本机记忆'
]

const PAGES = [
  { page: 'ai-employee-workspace', position: '选品调研员', initialTab: 'home' },
  { page: 'ai-employee-listing', position: 'Listing精造师', initialTab: 'workbench' },
  { page: 'ai-employee-guardian', position: '知识库守卫', initialTab: 'home' }
] as const

// 与 AIEmployee 的生产接线契约一致：消费到文本才覆盖 draft 并切回 home，否则保留内存草稿与页签
function Probe({ position, initialTab }: { position: string; initialTab: string }) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const [draft, setDraft] = useState('')
  useEmployeeHubPrefill(text => {
    setDraft(text)
    setActiveTab('home')
  })
  return (
    <div data-testid={`workbench-${position}`} data-tab={activeTab}>
      <textarea data-testid={`draft-${position}`} value={draft} onChange={e => setDraft(e.target.value)} />
      <button type="button" data-testid={`to-process-${position}`} onClick={() => setActiveTab('process')}>对话</button>
    </div>
  )
}

// 复刻 App.tsx 保活挂载（alive 一旦 true 不卸载，PageFrame show 控制可见性）与 navigateEmployeePosition 跳转链路
function KeepAliveApp({ initialPage = 'ai-employee' }: { initialPage?: string }) {
  const [page, setPage] = useState<string>(initialPage)
  const [visited, setVisited] = useState<ReadonlySet<string>>(() => new Set(initialPage === 'ai-employee' ? [] : [initialPage]))
  const [hubQuery, setHubQuery] = useState('')

  const navigateTo = (next: string) => {
    setVisited(prev => (prev.has(next) ? prev : new Set(prev).add(next)))
    setPage(next)
  }

  const navigateEmployeePosition = (name: string, prefillQuery?: string) => {
    publishEmployeeHubPrefill(prefillQuery, sessionStorage, () => {
      window.dispatchEvent(new Event(EMPLOYEE_HUB_PREFILL_EVENT))
    })
    if (name === '知识库守卫') navigateTo('ai-employee-guardian')
    else if (name === 'Listing精造师') navigateTo('ai-employee-listing')
    else navigateTo('ai-employee-workspace')
  }

  return (
    <div>
      <input data-testid="hub-input" value={hubQuery} onChange={e => setHubQuery(e.target.value)} />
      <button type="button" data-testid="hub-send" onClick={() => navigateEmployeePosition('选品调研员', hubQuery)}>Hub发送</button>
      <button type="button" data-testid="hub-send-listing" onClick={() => navigateEmployeePosition('Listing精造师', hubQuery)}>发Listing</button>
      <button type="button" data-testid="card-researcher" onClick={() => navigateEmployeePosition('选品调研员')}>选品卡</button>
      <button type="button" data-testid="card-listing" onClick={() => navigateEmployeePosition('Listing精造师')}>Listing卡</button>
      <button type="button" data-testid="best-guardian" onClick={() => navigateEmployeePosition('知识库守卫', undefined)}>守卫最佳实践</button>
      <button type="button" data-testid="back-hub" onClick={() => setPage('ai-employee')}>员工大全</button>
      <output data-testid="current-page">{page}</output>
      {PAGES.map(item => (
        visited.has(item.page) ? (
          <PageFrame key={item.page} show={page === item.page}>
            <Probe position={item.position} initialTab={item.initialTab} />
          </PageFrame>
        ) : null
      ))}
    </div>
  )
}

let host: HTMLDivElement
let root: Root

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
})

afterAll(() => {
  vi.unstubAllGlobals()
})

const mountApp = async (initialPage?: string) => {
  await act(async () => { root.render(<KeepAliveApp initialPage={initialPage} />) })
}
const click = async (testId: string) => {
  const el = host.querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)
  expect(el, `缺少按钮 ${testId}`).not.toBeNull()
  await act(async () => { el!.click() })
}
const typeInto = async (testId: string, value: string) => {
  const el = host.querySelector<HTMLTextAreaElement | HTMLInputElement>(`[data-testid="${testId}"]`)!
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!
  await act(async () => {
    setter.call(el, value)
    el.dispatchEvent(new domWindow.Event('input', { bubbles: true }))
  })
}
const draftValue = (position: string) => host.querySelector<HTMLTextAreaElement>(`[data-testid="draft-${position}"]`)!.value
const activeTabOf = (position: string) => host.querySelector(`[data-testid="workbench-${position}"]`)!.getAttribute('data-tab')
const pageValue = () => host.querySelector('[data-testid="current-page"]')!.textContent

describe('employeePrefill 纯函数：写键/清旧键与一次性消费', () => {
  it('publishEmployeeHubPrefill 非空白文本写键（保留原文交由消费端 trim），并调用 dispatch 一次', () => {
    const store = new domWindow.Storage()
    const dispatch = vi.fn()
    publishEmployeeHubPrefill('  帮我分析这款杯子  ', store, dispatch)
    expect(store.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBe('  帮我分析这款杯子  ')
    expect(dispatch).toHaveBeenCalledTimes(1)
  })

  it('publishEmployeeHubPrefill 对 undefined、空串、纯空白一律 removeItem 清旧键，且仍触发 dispatch', () => {
    for (const bad of [undefined, '', '   \n\t']) {
      const store = new domWindow.Storage()
      store.setItem(EMPLOYEE_HUB_PREFILL_KEY, '上一次残留的任务')
      const dispatch = vi.fn()
      publishEmployeeHubPrefill(bad, store, dispatch)
      expect(store.getItem(EMPLOYEE_HUB_PREFILL_KEY), `输入 ${JSON.stringify(bad)} 应清空旧键`).toBeNull()
      expect(dispatch).toHaveBeenCalledTimes(1)
    }
  })

  it('publishEmployeeHubPrefill 存储写满抛错时静默吞掉，仍调用 dispatch 不阻断跳转', () => {
    const store = {
      setItem: () => { throw new Error('QuotaExceededError') },
      removeItem: () => { throw new Error('SecurityError') }
    }
    const dispatch = vi.fn()
    expect(() => publishEmployeeHubPrefill('任务A', store, dispatch)).not.toThrow()
    expect(() => publishEmployeeHubPrefill(undefined, store, dispatch)).not.toThrow()
    expect(dispatch).toHaveBeenCalledTimes(2)
  })

  it('consumeEmployeeHubPrefill trim 返回并立即 removeItem；纯空白清键但返回 null；无键不调 removeItem', () => {
    const store = new domWindow.Storage()
    store.setItem(EMPLOYEE_HUB_PREFILL_KEY, '  任务文本  ')
    expect(consumeEmployeeHubPrefill(store)).toBe('任务文本')
    expect(store.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()

    store.setItem(EMPLOYEE_HUB_PREFILL_KEY, '   ')
    expect(consumeEmployeeHubPrefill(store)).toBeNull()
    expect(store.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()

    const removeSpy = vi.spyOn(store, 'removeItem')
    expect(consumeEmployeeHubPrefill(store)).toBeNull()
    expect(removeSpy).not.toHaveBeenCalled()
  })

  it('consumeEmployeeHubPrefill 读取异常时返回 null 不抛错', () => {
    const broken = {
      getItem: () => { throw new Error('SecurityError') },
      removeItem: () => undefined
    }
    expect(consumeEmployeeHubPrefill(broken)).toBeNull()
  })
})

describe('PageFrame 保活下的多岗位预填消费（真实 React effect + sessionStorage + window 事件）', () => {
  it('首次从 Hub 发送：切入选品调研员即填入 trim 文本、落 home 页签、键立即清空', async () => {
    await mountApp('ai-employee')
    await typeInto('hub-input', '  第一轮选品任务  ')
    await click('hub-send')
    expect(pageValue()).toBe('ai-employee-workspace')
    expect(draftValue('选品调研员')).toBe('第一轮选品任务')
    expect(activeTabOf('选品调研员')).toBe('home')
    expect(sessionStorage.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()
  })

  it('核心回归：工作台保活未重挂时，第二次从 Hub 发送立即替换 draft 且不残留 sessionStorage', async () => {
    await mountApp('ai-employee')
    await typeInto('hub-input', '第一轮任务A')
    await click('hub-send')
    const textareaBefore = host.querySelector('[data-testid="draft-选品调研员"]')

    // 用户切到「对话」页签，再点「员工大全」回 Hub（工作台隐藏但不卸载）
    await click('to-process-选品调研员')
    expect(activeTabOf('选品调研员')).toBe('process')
    await click('back-hub')
    expect(pageValue()).toBe('ai-employee')
    expect(draftValue('选品调研员')).toBe('第一轮任务A')

    // 第二次从 Hub 发送新任务（旧 useEffect([]) 缺陷下此处 draft 仍是旧值且键残留）
    await typeInto('hub-input', '第二轮保活新任务B')
    await click('hub-send')
    const textareaAfter = host.querySelector('[data-testid="draft-选品调研员"]')
    expect(textareaAfter, '保活组件不得被卸载重挂').toBe(textareaBefore)
    expect(pageValue()).toBe('ai-employee-workspace')
    expect(draftValue('选品调研员')).toBe('第二轮保活新任务B')
    expect(activeTabOf('选品调研员')).toBe('home')
    expect(sessionStorage.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()

    // 第三次模拟刷新前残留检查：sessionStorage 里绝无遗留 prefill
    await click('back-hub')
    await click('back-hub')
    expect(sessionStorage.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()
  })

  it('隐藏保活岗位不抢其它岗位预填：发给 Listing 的 prefill 只进可见 Listing，后续切到调研员不冒出', async () => {
    // 先访问三个岗位让它们全部保活挂载
    await mountApp('ai-employee')
    await click('card-researcher')
    await click('back-hub')
    await click('card-listing')
    await click('back-hub')
    await click('best-guardian')
    await click('back-hub')
    expect(host.querySelectorAll('[data-testid^="workbench-"]')).toHaveLength(3)

    await typeInto('hub-input', 'Listing 专属任务')
    await click('hub-send-listing')
    expect(pageValue()).toBe('ai-employee-listing')
    expect(draftValue('Listing精造师')).toBe('Listing 专属任务')
    expect(activeTabOf('Listing精造师')).toBe('home')
    expect(draftValue('选品调研员')).toBe('')
    expect(draftValue('知识库守卫')).toBe('')
    expect(sessionStorage.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()

    await click('card-researcher')
    expect(draftValue('选品调研员')).toBe('')
    expect(draftValue('Listing精造师')).toBe('Listing 专属任务')
  })

  it('无 prefill 跳转清理历史脏键：点部门卡/最佳实践既不填旧残留也不覆盖现有草稿与页签', async () => {
    await mountApp('ai-employee')
    // 模拟升级前旧版本残留在 sessionStorage 里的脏键
    sessionStorage.setItem(EMPLOYEE_HUB_PREFILL_KEY, '升级前残留的旧任务')
    await click('card-listing')
    expect(sessionStorage.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()
    expect(draftValue('Listing精造师')).toBe('')
    expect(activeTabOf('Listing精造师')).toBe('workbench')

    // 用户在 Listing 的 home 写了草稿，切回 Hub 再点 Listing 部门卡（无 prefill）：草稿保留，脏键不冒出
    await click('to-process-Listing精造师')
    await typeInto('draft-Listing精造师', '用户手写的半截草稿')
    await click('back-hub')
    sessionStorage.setItem(EMPLOYEE_HUB_PREFILL_KEY, '外部塞入的脏键')
    await click('card-listing')
    expect(sessionStorage.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()
    expect(draftValue('Listing精造师')).toBe('用户手写的半截草稿')
    expect(activeTabOf('Listing精造师')).toBe('process')
  })

  it('最佳实践跳守卫（prefillQuery=undefined）：守卫落在 home，不误收选品残留文本', async () => {
    await mountApp('ai-employee')
    sessionStorage.setItem(EMPLOYEE_HUB_PREFILL_KEY, '选品任务残留')
    await click('best-guardian')
    expect(pageValue()).toBe('ai-employee-guardian')
    expect(draftValue('知识库守卫')).toBe('')
    expect(host.querySelector('[data-testid="draft-选品调研员"]')).toBeNull()
    expect(sessionStorage.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()
  })

  it('当前页已可见时收到预填事件立即消费（不依赖 pageVisible 变化）', async () => {
    await mountApp('ai-employee-workspace')
    expect(pageValue()).toBe('ai-employee-workspace')
    await act(async () => {
      publishEmployeeHubPrefill('同页即时预填文本', sessionStorage, () => {
        window.dispatchEvent(new Event(EMPLOYEE_HUB_PREFILL_EVENT))
      })
    })
    expect(draftValue('选品调研员')).toBe('同页即时预填文本')
    expect(sessionStorage.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()
  })

  it('直接预置 sessionStorage 后挂载可见工作台：激活即消费一次并 removeItem', async () => {
    sessionStorage.setItem(EMPLOYEE_HUB_PREFILL_KEY, '  挂载前已暂存  ')
    await mountApp('ai-employee-guardian')
    expect(draftValue('知识库守卫')).toBe('挂载前已暂存')
    expect(sessionStorage.getItem(EMPLOYEE_HUB_PREFILL_KEY)).toBeNull()
  })
})

describe('生产代码接线守卫：App.tsx 与 AIEmployee.tsx 绑定同一套 helper', () => {
  const appSource = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
  const aiEmployeeSource = readFileSync(path.resolve(__dirname, '../AIEmployee.tsx'), 'utf8')
  const helperSource = readFileSync(path.resolve(__dirname, '../employeePrefill.ts'), 'utf8')

  it('App.tsx navigateEmployeePosition 调 publishEmployeeHubPrefill + 派发 EMPLOYEE_HUB_PREFILL_EVENT，三岗位路由不变', () => {
    expect(appSource).toContain("from './employeePrefill'")
    const start = appSource.indexOf('const navigateEmployeePosition =')
    expect(start).toBeGreaterThan(-1)
    const end = appSource.indexOf('const [appTheme', start)
    const slice = appSource.slice(start, end)
    expect(slice).toContain('publishEmployeeHubPrefill(prefillQuery, sessionStorage')
    expect(slice).toContain('EMPLOYEE_HUB_PREFILL_EVENT')
    expect(slice).not.toContain("sessionStorage.setItem('aiEmployee.hubPrefill'")
    expect(slice).toContain("if (name === '知识库守卫') setPage('ai-employee-guardian')")
    expect(slice).toContain("else if (name === 'Listing精造师') setPage('ai-employee-listing')")
    expect(slice).toContain("else setPage('ai-employee-workspace')")
  })

  it('App.tsx 三处 AIEmployee 保活挂载 JSX 与 initialTab="workbench" 保持原样', () => {
    expect(appSource).toContain('<AIEmployee position="选品调研员" onBackToHub=')
    expect(appSource).toContain('<AIEmployee position="Listing精造师" initialTab="workbench" onBackToHub=')
    expect(appSource).toContain('<AIEmployee position="知识库守卫" onBackToHub=')
  })

  it('AIEmployee.tsx 使用 useEmployeeHubPrefill 消费并 setDraft/setActiveTab("home")，不再保留 mount-only [] 读取', () => {
    expect(aiEmployeeSource).toContain("from './employeePrefill'")
    expect(aiEmployeeSource).toContain('useEmployeeHubPrefill(')
    expect(aiEmployeeSource).toContain('setDraft(text)')
    expect(aiEmployeeSource).toContain("setActiveTab('home')")
    expect(aiEmployeeSource).not.toContain("sessionStorage.getItem('aiEmployee.hubPrefill')")
    expect(aiEmployeeSource).toContain('onClick={onBackToHub ?? openKnowledgeHome}')
    expect(aiEmployeeSource).toContain('⌂ 员工大全')
  })

  it('employeePrefill.ts 通过 PageVisibilityContext 做可见门禁，依赖数组为 [pageVisible]，浏览器安全无 node 依赖', () => {
    expect(helperSource).toContain('useContext(PageVisibilityContext)')
    expect(helperSource).toContain('[pageVisible]')
    expect(helperSource).toContain('addEventListener(EMPLOYEE_HUB_PREFILL_EVENT')
    expect(helperSource).toContain('removeEventListener(EMPLOYEE_HUB_PREFILL_EVENT')
    expect(helperSource).not.toMatch(/from ['"]node:/)
    expect(helperSource).not.toContain('process.cwd')
  })
})

describe('开发规则文档原位同步守卫（保持 4 个标准 ## 卡，更新预填事实描述）', () => {
  const readDoc = (key: string) => readFileSync(path.resolve(__dirname, `../../../docs/dev-rules/${key}.md`), 'utf8')

  it('四篇规则保持文件头、4 个标准标题与长度门禁', () => {
    for (const key of ['employee-hub', 'employee-researcher', 'employee-listing', 'employee-guardian']) {
      const doc = readDoc(key)
      expect(doc).toContain(`pageKey：\`${key}\`　对应文件：\`docs/dev-rules/${key}.md\``)
      expect(doc).toContain('本文件由主帐号在顶栏「开发规则」维护')
      expect(doc.match(/^## .*$/gm)).toEqual(STANDARD_HEADINGS)
      expect(doc).not.toContain('功能建设中')
      expect(doc.length).toBeGreaterThan(1200)
    }
  })

  it('employee-hub.md 描述新的双端机制且不再把已根治缺陷写成现状', () => {
    const doc = readDoc('employee-hub')
    expect(doc).toContain('publishEmployeeHubPrefill')
    expect(doc).toContain('PageVisibilityContext')
    expect(doc).toContain('EMPLOYEE_HUB_PREFILL_EVENT')
    expect(doc).not.toContain('重要保活陷阱')
    expect(doc).not.toContain('延迟串话')
    expect(doc).not.toContain('不清除旧值')
    expect(doc).not.toContain('useEffect([])')
  })

  it('三篇岗位规则写明 PageVisibilityContext 可见消费语义，去除「仅首次挂载消费一次」旧描述', () => {
    const researcher = readDoc('employee-researcher')
    expect(researcher).toContain('PageVisibilityContext')
    expect(researcher).not.toContain('仅消费一次')
    expect(researcher).not.toContain('挂载时把文本填入')

    const listing = readDoc('employee-listing')
    expect(listing).toContain('PageVisibilityContext')
    expect(listing).toContain('publishEmployeeHubPrefill')
    expect(listing).not.toContain('只消费一次')
    expect(listing).toContain('岗位徽章回 `workbench` 与 prefill 覆盖为 `home` 的既有行为')

    const guardian = readDoc('employee-guardian')
    expect(guardian).toContain('PageVisibilityContext')
    expect(guardian).toContain('publishEmployeeHubPrefill')
  })
})
