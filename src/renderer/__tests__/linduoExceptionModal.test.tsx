import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { LinduoExceptionModal } from '../LinduoExceptionModal'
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
    setLinduoException: vi.fn(),
    revokeLinduoException: vi.fn()
  }
})

vi.mock('../serverApi', () => apiMocks)

function buildModel(id: string, displayName: string, enabled = true): LinduoChatModelView {
  return {
    id,
    modelId: `vendor/${id}`,
    vendor: 'openai',
    displayName,
    description: null,
    contextLabel: null,
    capabilities: ['CHAT'],
    effort: 'medium',
    enabled
  }
}

function buildMember(exceptions: Array<{ modelId: string; kind: 'GRANT' | 'REVOKE' }>): LinduoMemberTierView {
  const names: Record<string, string> = { m1: '模型A', m2: '模型B', m3: '模型C', m4: '模型D' }
  return {
    memberId: 'u1',
    memberName: '张三',
    memberEmail: 'u1@example.com',
    isOwner: false,
    tier: { id: 't-basic', key: 'basic', name: '基础版', description: null, displayOrder: 0, isSystem: true, grantCount: 1 },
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
let models: LinduoChatModelView[]
let onCloseMock: Mock<() => void>
let onSavedMock: Mock<() => void>

const flush = async () => {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
    await new Promise(resolve => setTimeout(resolve, 0))
    await Promise.resolve()
  })
}

const mount = async (member: LinduoMemberTierView) => {
  await act(async () => {
    root.render(
      <LinduoExceptionModal
        onClose={onCloseMock}
        onSaved={onSavedMock}
        member={member}
        allModels={models}
        targetUserId="u1"
      />
    )
  })
  await flush()
}

const clickEl = async (el: HTMLElement) => {
  await act(async () => { el.click() })
  await flush()
}

const rowInCol = (colIndex: 0 | 1, name: string) => {
  const col = host.querySelectorAll('.linduo-assignment-transfer .linduo-assignment-col')[colIndex]
  return Array.from(col.querySelectorAll('li.linduo-assignment-item'))
    .find(li => li.querySelector('.linduo-picker-name')?.textContent === name) as HTMLLIElement
}
const clickRow = (colIndex: 0 | 1, name: string) => clickEl(rowInCol(colIndex, name))

const addArrow = () => host.querySelector('button[aria-label="添加为例外(GRANT)"]') as HTMLButtonElement
const removeArrow = () => host.querySelector('button[aria-label="删除例外"]') as HTMLButtonElement
const moveAllBtns = () => Array.from(host.querySelectorAll('button.linduo-assignment-move-all')) as HTMLButtonElement[]
const checkboxes = () => Array.from(host.querySelectorAll('.linduo-assignment-item input[type="checkbox"]')) as HTMLInputElement[]
const kindBtn = (name: string) => rowInCol(1, name).querySelector('.linduo-exception-kind') as HTMLButtonElement
const closeBtn = () => host.querySelector('button.linduo-picker-close') as HTMLButtonElement
const cancelBtn = () => host.querySelectorAll('.linduo-assignment-foot button')[0] as HTMLButtonElement
const saveBtn = () => host.querySelector('.linduo-assignment-foot button.primary') as HTMLButtonElement
const infoText = () => host.querySelector('.linduo-picker-info')?.textContent ?? null
const errorTextContent = () => host.querySelector('.linduo-picker-error')?.textContent ?? null
const rightHeadText = () =>
  host.querySelectorAll('.linduo-assignment-col-head')[1]?.textContent ?? ''

beforeEach(() => {
  const dom = new Window({ url: 'http://localhost' })
  dom.innerWidth = 1440
  for (const name of ['window', 'document', 'HTMLElement', 'HTMLImageElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
    vi.stubGlobal(name, (dom as unknown as Record<string, unknown>)[name])
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  models = [
    buildModel('m1', '模型A'),
    buildModel('m2', '模型B'),
    buildModel('m3', '模型C'),
    buildModel('m4', '模型D')
  ]

  onCloseMock = vi.fn()
  onSavedMock = vi.fn()
  apiMocks.fetchAllLinduoChatModels.mockReset()
  apiMocks.setLinduoException.mockReset().mockResolvedValue({})
  apiMocks.revokeLinduoException.mockReset().mockResolvedValue({})

  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('LinduoExceptionModal 保存基线收敛与部分写入一致性（system-admin-members L24/L45/L52）', () => {
  it('保存成功后基线立即对齐（父组件未更新 member prop 时 dirty 归零、保存键即禁用、重复点击零重发）', async () => {
    await mount(buildMember([{ modelId: 'm1', kind: 'GRANT' }, { modelId: 'm2', kind: 'REVOKE' }]))
    expect(rightHeadText()).toContain('当前例外(2)')
    expect(saveBtn().disabled).toBe(true)

    await clickRow(1, '模型A')
    await clickEl(removeArrow())
    await clickRow(0, '模型C')
    await clickEl(addArrow())
    expect(rightHeadText()).toContain('当前例外(2)')
    expect(saveBtn().disabled).toBe(false)

    await clickEl(saveBtn())
    expect(apiMocks.setLinduoException).toHaveBeenCalledTimes(1)
    expect(apiMocks.setLinduoException).toHaveBeenCalledWith('u1', 'm3', 'GRANT')
    expect(apiMocks.revokeLinduoException).toHaveBeenCalledTimes(1)
    expect(apiMocks.revokeLinduoException).toHaveBeenCalledWith('u1', 'm1')
    expect(infoText()).toBe('已保存 2 个例外')
    expect(onSavedMock).toHaveBeenCalledTimes(1)
    expect(saveBtn().disabled).toBe(true)

    await clickEl(saveBtn())
    expect(apiMocks.setLinduoException).toHaveBeenCalledTimes(1)
    expect(apiMocks.revokeLinduoException).toHaveBeenCalledTimes(1)
    expect(onSavedMock).toHaveBeenCalledTimes(1)
  })

  it('保存进行中锁定勾选、搬运、种类切换与右上角关闭，强制触发行点击也不改草稿，完成后草稿不漂移', async () => {
    await mount(buildMember([{ modelId: 'm1', kind: 'GRANT' }]))
    await clickRow(0, '模型C')
    await clickEl(addArrow())
    await clickRow(0, '模型D')
    await clickRow(1, '模型A')
    expect(addArrow().disabled).toBe(false)
    expect(removeArrow().disabled).toBe(false)

    const pending = deferred<unknown>()
    apiMocks.setLinduoException.mockReturnValueOnce(pending.promise)
    await act(async () => { saveBtn().click() })
    await flush()

    expect(saveBtn().textContent).toBe('正在保存…')
    expect(saveBtn().disabled).toBe(true)
    expect(apiMocks.setLinduoException).toHaveBeenCalledTimes(1)
    expect(closeBtn().disabled).toBe(true)
    expect(cancelBtn().disabled).toBe(true)
    expect(moveAllBtns().every(btn => btn.disabled)).toBe(true)
    expect(addArrow().disabled).toBe(true)
    expect(removeArrow().disabled).toBe(true)
    expect(checkboxes().every(box => box.disabled)).toBe(true)
    expect(kindBtn('模型A').disabled).toBe(true)

    await clickRow(0, '模型D')
    expect(rowInCol(0, '模型D').getAttribute('aria-selected')).toBe('true')
    await clickEl(kindBtn('模型A'))
    expect(kindBtn('模型A').textContent).toBe('✓ GRANT')
    await clickEl(closeBtn())
    expect(onCloseMock).not.toHaveBeenCalled()

    await act(async () => { pending.resolve({}) })
    await flush()
    expect(infoText()).toBe('已保存 2 个例外')
    expect(saveBtn().disabled).toBe(true)
    expect(closeBtn().disabled).toBe(false)
  })

  it('部分写入失败时 fail-fast、已确认项并入基线、通知父级刷新且 TypeError 显示无法连接服务器；重试只补未写项', async () => {
    await mount(buildMember([{ modelId: 'm1', kind: 'GRANT' }]))
    await clickRow(1, '模型A')
    await clickEl(removeArrow())
    await clickRow(0, '模型C')
    await clickRow(0, '模型D')
    await clickEl(addArrow())
    expect(rightHeadText()).toContain('当前例外(2)')

    apiMocks.setLinduoException.mockImplementation(async (_userId: string, modelId: string) => {
      if (modelId === 'm3') return {}
      throw new TypeError('Failed to fetch')
    })

    await clickEl(saveBtn())
    expect(apiMocks.setLinduoException).toHaveBeenCalledTimes(2)
    expect(apiMocks.revokeLinduoException).not.toHaveBeenCalled()
    expect(onSavedMock).toHaveBeenCalledTimes(1)
    expect(infoText()).toBeNull()
    const partialErr = errorTextContent() ?? ''
    expect(partialErr).toContain('无法连接服务器')
    expect(partialErr).not.toContain('Failed to fetch')
    expect(partialErr).toContain('部分')
    expect(saveBtn().disabled).toBe(false)

    apiMocks.setLinduoException.mockImplementation(async () => ({}))
    await clickEl(saveBtn())

    expect(apiMocks.setLinduoException).toHaveBeenCalledTimes(3)
    expect(apiMocks.setLinduoException).toHaveBeenNthCalledWith(3, 'u1', 'm4', 'GRANT')
    expect(apiMocks.revokeLinduoException).toHaveBeenCalledTimes(1)
    expect(apiMocks.revokeLinduoException).toHaveBeenCalledWith('u1', 'm1')
    expect(errorTextContent()).toBeNull()
    expect(infoText()).toBe('已保存 2 个例外')
    expect(saveBtn().disabled).toBe(true)
    expect(onSavedMock).toHaveBeenCalledTimes(2)
  })

  it('首项即失败（零服务端写入）时不谎报部分写入也不触发 onSaved，错误文案按 ApiError/兜底规则分层', async () => {
    await mount(buildMember([]))
    await clickRow(0, '模型C')
    await clickEl(addArrow())

    apiMocks.setLinduoException.mockRejectedValueOnce(new apiMocks.ApiError(403, 'FORBIDDEN', '权限不足'))
    await clickEl(saveBtn())
    expect(errorTextContent()).toBe('权限不足')
    expect(errorTextContent()).not.toContain('部分')
    expect(infoText()).toBeNull()
    expect(onSavedMock).not.toHaveBeenCalled()
    expect(saveBtn().disabled).toBe(false)

    apiMocks.setLinduoException.mockRejectedValueOnce(new Error('unexpected socket error'))
    await clickEl(saveBtn())
    expect(errorTextContent()).toBe('保存失败')
    expect(onSavedMock).not.toHaveBeenCalled()
    expect(saveBtn().disabled).toBe(false)
  })
})
