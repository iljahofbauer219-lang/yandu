import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { LinduoAssignmentModal } from '../LinduoAssignmentModal'
import type { LinduoChatModelView, LinduoModelTierView } from '../../shared/contracts'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)

const apiMocks = vi.hoisted(() => ({
  fetchLinduoTiers: vi.fn(),
  fetchAllLinduoChatModels: vi.fn(),
  fetchLinduoTierModels: vi.fn(),
  setLinduoTierModels: vi.fn()
}))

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

function buildTier(id: string, key: LinduoModelTierView['key'], name: string, grantCount: number): LinduoModelTierView {
  return { id, key, name, description: null, displayOrder: 0, isSystem: true, grantCount }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

let host: HTMLDivElement
let root: Root
let tiers: LinduoModelTierView[]
let models: LinduoChatModelView[]
let defaultGrants: Record<string, string[]>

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
    root.render(<LinduoAssignmentModal onClose={() => undefined} />)
  })
  await flush()
}

const saveBtn = () => host.querySelector('.linduo-assignment-foot button.primary') as HTMLButtonElement
const tierRadio = (name: string) =>
  Array.from(host.querySelectorAll('button.linduo-assignment-tier')).find(btn => btn.textContent?.includes(name)) as HTMLButtonElement
const activeTierName = () =>
  Array.from(host.querySelectorAll('button.linduo-assignment-tier'))
    .find(btn => btn.getAttribute('aria-checked') === 'true')
    ?.querySelector('.linduo-assignment-tier-name')?.textContent ?? ''
const rightCol = () => host.querySelectorAll('.linduo-assignment-transfer .linduo-assignment-col')[1] as HTMLDivElement | undefined
const rightText = () => rightCol()?.textContent ?? ''
const clickEl = async (el: HTMLElement) => {
  await act(async () => { el.click() })
  await flush()
}

beforeEach(() => {
  const dom = new Window({ url: 'http://localhost' })
  dom.innerWidth = 1440
  for (const name of ['window', 'document', 'HTMLElement', 'HTMLImageElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
    vi.stubGlobal(name, (dom as unknown as Record<string, unknown>)[name])
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

  tiers = [
    buildTier('t-basic', 'basic', '基础版', 1),
    buildTier('t-adv', 'advanced', '高级版', 2),
    buildTier('t-full', 'full', '全开版', 4)
  ]
  models = [
    buildModel('m1', '模型A'),
    buildModel('m2', '模型B'),
    buildModel('m3', '模型C'),
    buildModel('m4', '模型D'),
    buildModel('m-off', '停用模型', false)
  ]
  defaultGrants = { 't-basic': ['m3'], 't-adv': ['m1', 'm2'], 't-full': ['m1', 'm2', 'm3', 'm4'] }

  apiMocks.fetchLinduoTiers.mockReset().mockResolvedValue(tiers)
  apiMocks.fetchAllLinduoChatModels.mockReset().mockResolvedValue(models)
  apiMocks.fetchLinduoTierModels.mockReset().mockImplementation(async (tierId: string) => ({
    tier: tiers.find(t => t.id === tierId)!,
    models: models.filter(m => (defaultGrants[tierId] ?? []).includes(m.id))
  }))
  apiMocks.setLinduoTierModels.mockReset().mockImplementation(async (tierId: string) => tiers.find(t => t.id === tierId)!)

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

describe('LinduoAssignmentModal 等级授权隔离与保存门禁（hq-linduo-mall L24/L34/L48）', () => {
  it('首次挂载在 advanced 授权未返回前，不把空集当作已分配清单且保存禁用、不可触发 PUT', async () => {
    const advDeferred = deferred<{ tier: LinduoModelTierView; models: LinduoChatModelView[] }>()
    apiMocks.fetchLinduoTierModels.mockImplementation((tierId: string) => {
      if (tierId === 't-adv') return advDeferred.promise
      return Promise.resolve({ tier: tiers.find(t => t.id === tierId)!, models: [] })
    })

    await mount()
    expect(activeTierName()).toBe('高级版')
    expect(saveBtn().disabled).toBe(true)

    await clickEl(saveBtn())
    expect(apiMocks.setLinduoTierModels).not.toHaveBeenCalled()

    await act(async () => {
      advDeferred.resolve({ tier: tiers[1], models: models.filter(m => m.id === 'm1' || m.id === 'm2') })
    })
    await flush()
    expect(rightText()).toContain('已分配(2)')
    expect(rightText()).toContain('模型A')
    expect(saveBtn().disabled).toBe(false)
  })

  it('切到 basic 后授权未返回期间不串显 advanced 已分配项、保存禁用，返回后只提交 basic 自己的模型', async () => {
    const basicDeferred = deferred<{ tier: LinduoModelTierView; models: LinduoChatModelView[] }>()
    apiMocks.fetchLinduoTierModels.mockImplementation((tierId: string) => {
      if (tierId === 't-basic') return basicDeferred.promise
      return Promise.resolve({
        tier: tiers.find(t => t.id === tierId)!,
        models: models.filter(m => (defaultGrants[tierId] ?? []).includes(m.id))
      })
    })

    await mount()
    expect(activeTierName()).toBe('高级版')
    expect(rightText()).toContain('模型A')

    await clickEl(tierRadio('基础版'))
    expect(activeTierName()).toBe('基础版')
    expect(rightText()).not.toContain('模型A')
    expect(saveBtn().disabled).toBe(true)

    await clickEl(saveBtn())
    expect(apiMocks.setLinduoTierModels).not.toHaveBeenCalled()

    await act(async () => {
      basicDeferred.resolve({ tier: tiers[0], models: models.filter(m => m.id === 'm3') })
    })
    await flush()
    expect(rightText()).toContain('已分配(1)')
    expect(rightText()).toContain('模型C')
    expect(rightText()).not.toContain('模型A')
    expect(saveBtn().disabled).toBe(false)

    await clickEl(saveBtn())
    expect(apiMocks.setLinduoTierModels).toHaveBeenCalledTimes(1)
    expect(apiMocks.setLinduoTierModels).toHaveBeenCalledWith('t-basic', ['m3'])
    expect(host.querySelector('.linduo-picker-info')?.textContent).toBe('已保存「基础版」的 1 个模型')
  })

  it('切换目标等级授权拉取失败后展示错误，且不残留上一等级模型、保存保持禁用', async () => {
    await mount()
    expect(rightText()).toContain('模型A')

    apiMocks.fetchLinduoTierModels.mockImplementationOnce(async () => {
      throw new Error('网络断开，授权读取失败')
    })
    await clickEl(tierRadio('基础版'))

    expect(activeTierName()).toBe('基础版')
    expect(host.querySelector('.linduo-picker-error')?.textContent).toContain('网络断开，授权读取失败')
    expect(rightText()).not.toContain('模型A')
    expect(saveBtn().disabled).toBe(true)

    await clickEl(saveBtn())
    expect(apiMocks.setLinduoTierModels).not.toHaveBeenCalled()
  })

  it('保存进行中禁止切换等级与重复保存；full 只读与成功文案保持规则原文', async () => {
    await mount()

    await clickEl(tierRadio('全开版'))
    expect(host.querySelector('.linduo-assignment-readonly')).not.toBeNull()
    expect(host.querySelector('.linduo-assignment-readonly')?.textContent).toContain('全部 4 个已开放')
    expect(saveBtn().disabled).toBe(true)

    await clickEl(tierRadio('高级版'))
    expect(rightText()).toContain('模型A')
    expect(saveBtn().disabled).toBe(false)

    const saveDeferred = deferred<LinduoModelTierView>()
    apiMocks.setLinduoTierModels.mockReturnValueOnce(saveDeferred.promise)

    await act(async () => { saveBtn().click() })
    await flush()
    expect(saveBtn().textContent).toBe('正在保存…')
    expect(saveBtn().disabled).toBe(true)
    expect(apiMocks.setLinduoTierModels).toHaveBeenCalledTimes(1)
    expect(apiMocks.setLinduoTierModels).toHaveBeenCalledWith('t-adv', expect.arrayContaining(['m1', 'm2']))

    const radios = Array.from(host.querySelectorAll('button.linduo-assignment-tier')) as HTMLButtonElement[]
    expect(radios.every(btn => btn.disabled)).toBe(true)
    await clickEl(tierRadio('基础版'))
    expect(activeTierName()).toBe('高级版')
    expect(apiMocks.setLinduoTierModels).toHaveBeenCalledTimes(1)

    await act(async () => { saveDeferred.resolve({ ...tiers[1], grantCount: 2 }) })
    await flush()
    expect(host.querySelector('.linduo-picker-info')?.textContent).toBe('已保存「高级版」的 2 个模型')
    expect((Array.from(host.querySelectorAll('button.linduo-assignment-tier')) as HTMLButtonElement[]).every(btn => !btn.disabled)).toBe(true)
  })
})
