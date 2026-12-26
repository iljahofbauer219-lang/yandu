import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { LinduoPreferenceModal } from '../LinduoPreferenceModal'
import type { LinduoChatModelView, LinduoMemberTierView } from '../../shared/contracts'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)

const apiMocks = vi.hoisted(() => {
  class MockApiError extends Error {
    status: number
    code: string
    constructor(status: number, code: string, message: string) {
      super(message)
      this.name = 'ApiError'
      this.status = status
      this.code = code
    }
  }
  return {
    ApiError: MockApiError,
    fetchAllLinduoChatModels: vi.fn(),
    fetchLinduoChatModels: vi.fn(),
    fetchLinduoMyTierAndExceptions: vi.fn(),
    fetchLinduoPreferredModel: vi.fn(),
    setLinduoPreferredModel: vi.fn()
  }
})

vi.mock('../serverApi', () => apiMocks)

vi.mock('../LinduoExceptionModal', () => ({
  LinduoExceptionModal: (props: {
    onClose: () => void
    onSaved?: () => void
    targetUserId: string
    member: { exceptions: unknown[] }
  }) => (
    <div data-testid="stub-exception-modal" data-target-user={props.targetUserId} data-exc-count={props.member.exceptions.length}>
      <button type="button" data-testid="stub-exc-saved" onClick={() => props.onSaved?.()}>桩-保存完成</button>
      <button type="button" data-testid="stub-exc-close" onClick={props.onClose}>桩-关闭例外</button>
    </div>
  )
}))

function buildModel(id: string, displayName: string, vendor = 'openai'): LinduoChatModelView {
  return {
    id,
    modelId: `${vendor}/${id}`,
    vendor,
    displayName,
    description: null,
    contextLabel: null,
    capabilities: ['CHAT'],
    effort: 'medium',
    enabled: true
  }
}

function buildMember(exceptions: Array<{ modelId: string; kind: 'GRANT' | 'REVOKE' }> = []): LinduoMemberTierView {
  const names: Record<string, string> = { m1: '模型A', m2: '模型B', m3: '模型C' }
  return {
    memberId: 'u1',
    memberName: '张三',
    memberEmail: 'u1@example.com',
    isOwner: false,
    tier: { id: 't-basic', key: 'basic', name: '基础版', description: null, displayOrder: 0, isSystem: true, grantCount: 3 },
    exceptions: exceptions.map(e => ({
      modelId: e.modelId,
      modelDisplayName: names[e.modelId] ?? e.modelId,
      vendor: 'openai',
      kind: e.kind,
      grantedBy: null,
      grantedAt: '2026-12-26T00:00:00.000Z'
    }))
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

let host: HTMLDivElement
let root: Root
let onCloseMock: Mock<() => void>
let onChangedMock: Mock<() => void>

const state = {
  me: buildMember(),
  models: [] as LinduoChatModelView[],
  allModels: [] as LinduoChatModelView[],
  preferred: null as string | null
}

const flush = async () => {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
    await new Promise(resolve => setTimeout(resolve, 0))
    await Promise.resolve()
  })
}

const mount = async () => {
  await act(async () => {
    root.render(<LinduoPreferenceModal onClose={onCloseMock} onChanged={onChangedMock} />)
  })
  await flush()
}

const clickEl = async (el: HTMLElement) => {
  await act(async () => { el.click() })
  await flush()
}

const rowByName = (name: string) =>
  Array.from(document.querySelectorAll('li.linduo-preference-row')).find(
    li => li.querySelector('.linduo-picker-name')?.textContent === name
  ) as HTMLLIElement

const radioByName = (name: string) => rowByName(name).querySelector('input[type="radio"]') as HTMLInputElement
const allRadios = () => Array.from(document.querySelectorAll('input[name="linduo-preferred"]')) as HTMLInputElement[]
const closeBtn = () => document.querySelector('button.linduo-picker-close') as HTMLButtonElement
const footBtns = () => Array.from(document.querySelectorAll('.linduo-picker-card .linduo-assignment-foot button')) as HTMLButtonElement[]
const excBtn = () => footBtns()[0]
const footCloseBtn = () => footBtns()[1]
const subtitle = () => document.querySelector('.linduo-picker-head small')?.textContent ?? ''
const errorTextContent = () => document.querySelector('.linduo-picker-card .linduo-picker-error')?.textContent ?? null

beforeEach(() => {
  const dom = new Window({ url: 'http://localhost' })
  dom.innerWidth = 1440
  for (const name of ['window', 'document', 'HTMLElement', 'HTMLImageElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
    vi.stubGlobal(name, (dom as unknown as Record<string, unknown>)[name])
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  state.models = [
    buildModel('m1', '模型A', 'openai'),
    buildModel('m2', '模型B', 'google'),
    buildModel('m3', '模型C', 'openai')
  ]
  state.allModels = [...state.models]
  state.me = buildMember([{ modelId: 'm2', kind: 'GRANT' }])
  state.preferred = 'm1'

  onCloseMock = vi.fn()
  onChangedMock = vi.fn()

  apiMocks.fetchAllLinduoChatModels.mockReset().mockImplementation(async () => state.allModels)
  apiMocks.fetchLinduoChatModels.mockReset().mockImplementation(async () => state.models)
  apiMocks.fetchLinduoMyTierAndExceptions.mockReset().mockImplementation(async () => state.me)
  apiMocks.fetchLinduoPreferredModel.mockReset().mockImplementation(async () => ({ modelId: state.preferred }))
  apiMocks.setLinduoPreferredModel.mockReset().mockImplementation(async (modelId: string | null) => {
    state.preferred = modelId
    return { modelId }
  })

  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('LinduoPreferenceModal 写入互斥、在途锁定与刷新对齐（hq-linduo-mall L25/L34/L48，online-advisor L28/L51）', () => {
  it('同一帧连点与在途重入只发 1 笔 PUT，saving 期间锁定全部关闭/特例/单选入口，完成后再放行下一笔且不写 Codex localStorage', async () => {
    await mount()
    expect(document.querySelector('h2')?.textContent).toBe('我的 Linduo 模型偏好')
    expect(subtitle()).toContain('默认模型:模型A')
    expect(subtitle()).toContain('1 个特例')
    expect(radioByName('模型A').checked).toBe(true)
    expect(rowByName('不使用 Linduo 模型').textContent).toContain('回退到 Codex 默认')

    const pending = deferred<{ modelId: string | null }>()
    apiMocks.setLinduoPreferredModel.mockReturnValueOnce(pending.promise)

    await act(async () => {
      radioByName('模型B').click()
      radioByName('模型C').click()
    })
    await flush()

    expect(apiMocks.setLinduoPreferredModel).toHaveBeenCalledTimes(1)
    expect(apiMocks.setLinduoPreferredModel).toHaveBeenCalledWith('m2')
    expect(allRadios().every(r => r.disabled)).toBe(true)
    expect(closeBtn().disabled).toBe(true)
    expect(footCloseBtn().disabled).toBe(true)
    expect(excBtn().disabled).toBe(true)

    closeBtn().dispatchEvent(new MouseEvent('click', { bubbles: true }))
    footCloseBtn().dispatchEvent(new MouseEvent('click', { bubbles: true }))
    excBtn().dispatchEvent(new MouseEvent('click', { bubbles: true }))
    radioByName('模型C').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    const forcedRadio = radioByName('模型C')
    forcedRadio.disabled = false
    await clickEl(forcedRadio)

    expect(onCloseMock).not.toHaveBeenCalled()
    expect(document.querySelector('[data-testid="stub-exception-modal"]')).toBeNull()
    expect(apiMocks.setLinduoPreferredModel).toHaveBeenCalledTimes(1)

    await act(async () => { pending.resolve({ modelId: 'm2' }) })
    await flush()

    expect(radioByName('模型B').checked).toBe(true)
    expect(subtitle()).toContain('默认模型:模型B')
    expect(closeBtn().disabled).toBe(false)
    expect(footCloseBtn().disabled).toBe(false)
    expect(excBtn().disabled).toBe(false)
    expect(onChangedMock).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem('deepseek-codex.preferred-model')).toBeNull()

    await clickEl(footCloseBtn())
    expect(onCloseMock).toHaveBeenCalledTimes(1)
  })

  it('保存失败保留原偏好并解锁控件，错误文案按 TypeError / ApiError / 普通 Error 分层，成功后清错并仅通知一次', async () => {
    await mount()

    apiMocks.setLinduoPreferredModel.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await clickEl(radioByName('模型B'))
    expect(errorTextContent()).toBe('无法连接服务器')
    expect(radioByName('模型A').checked).toBe(true)
    expect(radioByName('模型B').checked).toBe(false)
    expect(onChangedMock).not.toHaveBeenCalled()
    expect(radioByName('模型B').disabled).toBe(false)
    expect(closeBtn().disabled).toBe(false)

    apiMocks.setLinduoPreferredModel.mockRejectedValueOnce(
      new apiMocks.ApiError(403, 'LINDUO_MODEL_NOT_GRANTED', '当前用户未被授权使用该模型')
    )
    await clickEl(radioByName('模型B'))
    expect(errorTextContent()).toBe('当前用户未被授权使用该模型')
    expect(radioByName('模型A').checked).toBe(true)

    apiMocks.setLinduoPreferredModel.mockRejectedValueOnce(new Error('socket hang up'))
    await clickEl(radioByName('模型B'))
    expect(errorTextContent()).toBe('设置失败')

    await clickEl(radioByName('模型B'))
    expect(errorTextContent()).toBeNull()
    expect(radioByName('模型B').checked).toBe(true)
    expect(apiMocks.setLinduoPreferredModel).toHaveBeenLastCalledWith('m2')
    expect(onChangedMock).toHaveBeenCalledTimes(1)

    await clickEl(radioByName('不使用 Linduo 模型'))
    expect(apiMocks.setLinduoPreferredModel).toHaveBeenLastCalledWith(null)
    expect(subtitle()).toContain('默认模型:未设置(使用 Codex 默认)')
    expect(radioByName('不使用 Linduo 模型').checked).toBe(true)
  })

  it('特例 onSaved 后 refresh 重拉服务端偏好：删除例外自动清空 preferred 时副标题与 radio 立即对齐并刷新可用池', async () => {
    state.preferred = 'm1'
    state.models = [state.models[0], state.models[1]]
    state.me = buildMember([])
    await mount()
    expect(radioByName('模型A').checked).toBe(true)
    expect(subtitle()).toContain('默认模型:模型A')
    expect(subtitle()).toContain('0 个特例')

    await clickEl(excBtn())
    expect(document.querySelector('[data-testid="stub-exception-modal"]')).not.toBeNull()

    // 模拟服务端 DELETE /exceptions 事务：例外删除后自动把 preferredLinduoModelId 清空，且 m1 不再可用
    state.me = buildMember([{ modelId: 'm2', kind: 'REVOKE' }])
    state.models = [buildModel('m2', '模型B', 'google')]
    state.preferred = null

    const savedStub = document.querySelector('[data-testid="stub-exc-saved"]') as HTMLButtonElement
    await clickEl(savedStub)

    expect(apiMocks.fetchLinduoPreferredModel).toHaveBeenCalledTimes(2)
    expect(apiMocks.fetchLinduoMyTierAndExceptions).toHaveBeenCalledTimes(2)
    expect(apiMocks.fetchLinduoChatModels).toHaveBeenCalledTimes(2)
    expect(subtitle()).toContain('1 个特例')
    expect(subtitle()).toContain('默认模型:未设置(使用 Codex 默认)')
    expect(radioByName('不使用 Linduo 模型').checked).toBe(true)
    expect(rowByName('模型A')).toBeUndefined()
    expect(radioByName('模型B').checked).toBe(false)
    expect(onChangedMock).toHaveBeenCalledTimes(1)
  })

  it('此前偏好设置失败留下的红条在特例刷新成功后清除，不残留过期报错误导用户', async () => {
    await mount()
    apiMocks.setLinduoPreferredModel.mockRejectedValueOnce(new Error('socket hang up'))
    await clickEl(radioByName('模型B'))
    expect(errorTextContent()).toBe('设置失败')
    expect(radioByName('模型A').checked).toBe(true)

    await clickEl(excBtn())
    expect(document.querySelector('[data-testid="stub-exception-modal"]')).not.toBeNull()

    state.preferred = null
    await clickEl(document.querySelector('[data-testid="stub-exc-saved"]') as HTMLButtonElement)

    expect(errorTextContent()).toBeNull()
    expect(radioByName('不使用 Linduo 模型').checked).toBe(true)
    expect(subtitle()).toContain('默认模型:未设置(使用 Codex 默认)')
    expect(onChangedMock).toHaveBeenCalledTimes(1)
  })

  it('特例 refresh 失败按 errorText 分层提示且不触发 onChanged，也不谎报已刷新', async () => {
    await mount()
    await clickEl(excBtn())

    apiMocks.fetchLinduoChatModels.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await clickEl(document.querySelector('[data-testid="stub-exc-saved"]') as HTMLButtonElement)
    expect(errorTextContent()).toBe('无法连接服务器')
    expect(onChangedMock).not.toHaveBeenCalled()

    apiMocks.fetchLinduoMyTierAndExceptions.mockRejectedValueOnce(new Error('boom'))
    await clickEl(document.querySelector('[data-testid="stub-exc-saved"]') as HTMLButtonElement)
    expect(errorTextContent()).toBe('刷新失败')
    expect(onChangedMock).not.toHaveBeenCalled()
  })

  it('首载失败按 errorText 分层提示，无可用模型固化空态文案逐字保留', async () => {
    apiMocks.fetchLinduoPreferredModel.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await mount()
    expect(errorTextContent()).toBe('无法连接服务器')
    expect(errorTextContent()).not.toContain('Failed to fetch')

    await act(async () => { root.unmount() })
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    apiMocks.fetchLinduoMyTierAndExceptions.mockRejectedValueOnce(
      new apiMocks.ApiError(403, 'FORBIDDEN', '无权限查看')
    )
    await mount()
    expect(errorTextContent()).toBe('无权限查看')

    await act(async () => { root.unmount() })
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    state.models = []
    state.preferred = null
    await mount()
    expect(document.querySelector('.linduo-picker-empty')?.textContent).toBe(
      '当前账号未分配任何 Linduo 模型,请联系管理员在「系统管理 → Linduo 等级」中配置。'
    )
  })
})
