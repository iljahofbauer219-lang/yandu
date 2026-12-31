import { readFileSync } from 'node:fs'
import path from 'node:path'
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ListPaginationBar, { listPageSizeStorageKey, useListPagination } from '../ListPaginationBar'
import { toggleListPageKeys } from '../../shared/listSelection'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)

let host: HTMLDivElement
let root: Root

const mount = async (ui: ReactElement) => {
  await act(async () => { root.render(ui) })
}

const clickButton = async (text: string) => {
  const button = [...host.querySelectorAll('button')].find(item => item.textContent?.trim() === text || item.getAttribute('aria-label') === text)
  expect(button, text).toBeTruthy()
  await act(async () => { (button as HTMLButtonElement).click() })
}

const setInputValue = async (selector: string, value: string) => {
  const input = host.querySelector(selector) as HTMLInputElement
  expect(input, selector).toBeTruthy()
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!
  await act(async () => {
    setter.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

function PagedHarness({ storageKey, items }: { storageKey: string; items: number[] }) {
  const { setPage, setPageSize, paginate } = useListPagination(storageKey, [items.length])
  const slice = paginate(items)
  return (
    <div>
      <div data-testid="page-ids">{slice.items.join(',')}</div>
      <ListPaginationBar slice={slice} onPageChange={setPage} onPageSizeChange={setPageSize} ariaLabel="测试商品分页" />
    </div>
  )
}

beforeEach(async () => {
  const dom = new Window({ url: 'http://localhost' })
  for (const name of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'localStorage']) vi.stubGlobal(name, dom[name])
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  vi.unstubAllGlobals()
})

describe('ListPaginationBar 公共分页组件与 useListPagination', () => {
  const items250 = Array.from({ length: 250 }, (_, i) => i + 1)

  it('默认每页 100 条，首页只渲染前 100 条并展示总数与总页数', async () => {
    await mount(<PagedHarness storageKey={listPageSizeStorageKey('test-default')} items={items250} />)
    expect(host.querySelector('.list-pagination-total')?.textContent).toBe('共 250 条 / 共 3 页')
    const rendered = host.querySelector('[data-testid="page-ids"]')!.textContent!.split(',').map(Number)
    expect(rendered).toHaveLength(100)
    expect(rendered[0]).toBe(1)
    expect(rendered[99]).toBe(100)
    expect(host.querySelector('button[aria-label="上一页"]') as HTMLButtonElement).toHaveProperty('disabled', true)
  })

  it('下一页与页码按钮切换切片，跨页勾选 helper 保留已选且只取消当前页', async () => {
    await mount(<PagedHarness storageKey={listPageSizeStorageKey('test-flip')} items={items250} />)
    await clickButton('下一页')
    let rendered = host.querySelector('[data-testid="page-ids"]')!.textContent!.split(',').map(Number)
    expect(rendered[0]).toBe(101)
    expect(rendered[99]).toBe(200)

    const selected = toggleListPageKeys(['a', 'b'], ['c', 'd'], true)
    expect([...selected].sort()).toEqual(['a', 'b', 'c', 'd'])
    const afterUncheck = toggleListPageKeys(selected, ['b', 'c'], false)
    expect([...afterUncheck].sort()).toEqual(['a', 'd'])
  })

  it('下拉切换每页 50 条回第 1 页并持久化；自定义非法条数与越界跳页给出中文提示且不改现状', async () => {
    const key = listPageSizeStorageKey('test-size')
    await mount(<PagedHarness storageKey={key} items={items250} />)
    const select = host.querySelector('select[aria-label="每页展示条数"]') as HTMLSelectElement
    await act(async () => {
      select.value = '50'
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    expect(host.querySelector('.list-pagination-total')?.textContent).toBe('共 250 条 / 共 5 页')
    expect(window.localStorage.getItem(key)).toBe('50')

    await setInputValue('input[aria-label="自定义每页条数"]', '0')
    await clickButton('设置')
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('每页条数须为 1～1000 之间的整数，已保持当前每页 50 条')
    expect(host.querySelector('.list-pagination-total')?.textContent).toBe('共 250 条 / 共 5 页')

    await clickButton('知道了')
    expect(host.querySelector('[role="alert"]')).toBeNull()

    await setInputValue('input[aria-label="跳转页码"]', '99')
    await clickButton('确定')
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('请输入 1 到 5 之间的页码，当前仍在第 1 页')
  })

  it('不同 storageKey 的实例互不串条数记忆；非法存储值回退 100', async () => {
    window.localStorage.setItem('list-page-size:v1:list-a', '50')
    window.localStorage.setItem('list-page-size:v1:list-b', 'abc')
    expect(listPageSizeStorageKey('list-a')).toBe('list-page-size:v1:list-a')
    await mount(<PagedHarness storageKey="list-page-size:v1:list-b" items={items250} />)
    expect(host.querySelector('.list-pagination-total')?.textContent).toBe('共 250 条 / 共 3 页')
    expect(window.localStorage.getItem('list-page-size:v1:list-a')).toBe('50')
  })
})

describe('公共分页样式防全局污染', () => {
  it('image-studio.css 中 .list-pagination 横排且无父级作用域限定', () => {
    const css = readFileSync(path.resolve(process.cwd(), 'src/renderer/image-studio.css'), 'utf8')
    expect(css).toContain('.list-pagination { display:flex; flex-direction:row; flex-wrap:wrap; overflow-y:visible;')
    expect(css).toContain('.list-pagination .list-pagination-page-number.active')
    expect(css).not.toContain('.ebay-library-layout .ebay-library-pagination')
    expect(css).not.toContain('.ebay-library-layout .list-pagination')
  })
})
