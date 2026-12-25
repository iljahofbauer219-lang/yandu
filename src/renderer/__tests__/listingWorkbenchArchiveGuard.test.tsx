import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Component, type ReactNode } from 'react'
import { LISTING_ARCHIVE_KEY } from '../../shared/listingArchive'

vi.mock('../AIMessageContent', () => ({
  default: ({ content }: { content: string }) => <div className="mock-aimsg">{content}</div>
}))

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const domWindow = new Window({ url: 'http://localhost' })
domWindow.innerWidth = 1440
for (const name of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'HTMLTextAreaElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
  vi.stubGlobal(name, (domWindow as unknown as Record<string, unknown>)[name])
}
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

;(domWindow as unknown as Record<string, unknown>).desktop = {
  aiEmployee: {
    ask: vi.fn(async () => ({ content: '' })),
    extractCurrent: vi.fn(async () => ({ ok: false, message: '未打开详情页' })),
    exportListing: vi.fn(async () => ({ canceled: true }))
  },
  marketplacePublish: { list: vi.fn(async () => []) }
}

const { createRoot } = await import('react-dom/client')
const { act } = await import('react')
const { default: ListingWorkbench } = await import('../ListingWorkbench')
type Root = ReturnType<typeof createRoot>

class TestRootBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (this.state.failed) return <main className="test-root-fallback">页面未能加载</main>
    return this.props.children
  }
}

let host: HTMLDivElement
let root: Root

const flush = async () => {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

const mountWorkbench = async () => {
  await act(async () => {
    root.render(<TestRootBoundary><ListingWorkbench /></TestRootBoundary>)
  })
  await flush()
}

const taskCard = (index: number) => host.querySelectorAll('.lw-task')[index] as HTMLElement | undefined

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  localStorage.setItem('app-panel-collapse:v1', '{"listing-config":false}')
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  vi.restoreAllMocks()
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('ListingWorkbench 归档结构残缺防御（防打穿 RootRenderBoundary）', () => {
  it('全部归档记录结构残缺时不触发崩溃兜底页，回退示例素材与默认站点语言', async () => {
    localStorage.setItem(LISTING_ARCHIVE_KEY, JSON.stringify([
      { id: 'bad-1', material: '缺 tasks/siteIds/langCodes' },
      { id: 'bad-2', createdAt: 1, material: 42, siteIds: 'amazon-us', langCodes: null, tasks: 'oops' }
    ]))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await mountWorkbench()

    expect(host.querySelector('.test-root-fallback')).toBeNull()
    expect(host.querySelector('.listing-workbench')).not.toBeNull()
    expect(errorSpy).not.toHaveBeenCalled()
    const textarea = host.querySelector('textarea') as HTMLTextAreaElement
    expect(textarea.value).toContain('一键退毛自洁梳')
    expect(host.querySelector('.lw-config-actions button.primary')?.textContent).toContain('3×3')
    expect(host.querySelector('.lw-archive')).toBeNull()
  })

  it('混合归档时过滤残缺项、置顶恢复合法批次并把在途任务转已中断，载入其它合法批次正常', async () => {
    const goodFirst = {
      id: 'good-first',
      createdAt: 1767225600000,
      material: '商品名称：收纳盒；品牌：GoodFirst',
      siteIds: ['amazon-us'],
      langCodes: ['en-US'],
      tasks: [
        { id: 'gf-1', siteId: 'amazon-us', siteLabel: 'Amazon 美国', languageCode: 'en-US', status: 'pending', content: '' },
        { id: 'gf-2', siteId: 'amazon-us', siteLabel: 'Amazon 美国', languageCode: 'en-US', status: 'done', content: '可直接发布\n一、标题\n二、要点\n三、描述\n四、搜索词\n五、自检\n六、备注' }
      ]
    }
    const goodSecond = {
      id: 'good-second',
      createdAt: 1767225601000,
      material: '商品名称：宠物梳',
      siteIds: ['ebay-us'],
      langCodes: ['de'],
      tasks: [
        { id: 'gs-1', siteId: 'ebay-us', siteLabel: 'eBay 德国', languageCode: 'de', status: 'failed', content: '', error: '请求超时' }
      ]
    }
    localStorage.setItem(LISTING_ARCHIVE_KEY, JSON.stringify([
      { id: 'bad-head', material: '排在第一位但无 tasks' },
      goodFirst,
      { id: 'bad-done-task', createdAt: 2, material: 'done任务缺content', siteIds: ['amazon-us'], langCodes: ['en-US'], tasks: [{ id: 'bd', siteId: 'amazon-us', siteLabel: 'Amazon 美国', languageCode: 'en-US', status: 'done' }] },
      goodSecond,
      { id: 'bad-react-child', createdAt: 3, material: 'siteLabel是对象', siteIds: ['amazon-us'], langCodes: ['en-US'], tasks: [{ id: 'br', siteId: 'amazon-us', siteLabel: { label: 'x' }, languageCode: 'en-US', status: 'done', content: '正文' }] }
    ]))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await mountWorkbench()

    expect(host.querySelector('.test-root-fallback')).toBeNull()
    expect(errorSpy).not.toHaveBeenCalled()
    expect(host.querySelector('.lw-archive summary')?.textContent).toContain('归档批次（2）')
    expect((host.querySelector('textarea') as HTMLTextAreaElement).value).toBe(goodFirst.material)
    expect(host.querySelectorAll('.lw-task').length).toBe(2)
    expect(taskCard(0)?.querySelector('.lw-status')?.textContent).toBe('已中断')
    expect(taskCard(1)?.querySelector('.lw-status')?.textContent).toContain('自检')

    const persisted = JSON.parse(localStorage.getItem(LISTING_ARCHIVE_KEY) || '[]') as Array<{ id: string; tasks: Array<{ status: string }> }>
    expect(persisted.map(b => b.id)).toEqual(['good-first', 'good-second'])
    expect(persisted[0].tasks[0].status).toBe('interrupted')

    const loadButtons = [...host.querySelectorAll('.lw-archive-row button')].filter(b => b.textContent?.trim() === '载入')
    expect(loadButtons.length).toBe(1)
    await act(async () => { (loadButtons[0] as HTMLButtonElement).click() })
    await flush()

    expect(host.querySelector('.test-root-fallback')).toBeNull()
    expect((host.querySelector('textarea') as HTMLTextAreaElement).value).toBe(goodSecond.material)
    expect(taskCard(0)?.querySelector('.lw-status')?.textContent).toBe('失败')
    await act(async () => { (taskCard(0)?.querySelector('header') as HTMLElement).click() })
    await flush()
    expect(host.querySelector('.lw-task-error')?.textContent).toContain('请求超时')
  })

  it('JSON 语法损坏仍按原契约回退空归档且不崩溃', async () => {
    localStorage.setItem(LISTING_ARCHIVE_KEY, '{broken-json')
    await mountWorkbench()
    expect(host.querySelector('.test-root-fallback')).toBeNull()
    expect(host.querySelector('.listing-workbench')).not.toBeNull()
    expect((host.querySelector('textarea') as HTMLTextAreaElement).value).toContain('一键退毛自洁梳')
    expect(host.querySelector('.lw-archive')).toBeNull()
  })
})
