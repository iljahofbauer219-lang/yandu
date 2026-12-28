import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import type { MemberView, RoleView } from '../serverApi'
import { ALL_LEVEL1_MENU_CODES, expandMenuSelection } from '../../shared/menuPermissionTree'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const domWindow = new Window({ url: 'http://localhost' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
  vi.stubGlobal(name, (domWindow as unknown as Record<string, unknown>)[name])
}
vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

const sessionState = vi.hoisted(() => ({
  profile: null as Record<string, unknown> | null
}))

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
    approveMember: vi.fn(),
    changePassword: vi.fn(),
    createMember: vi.fn(),
    deleteMember: vi.fn(),
    fetchLinduoTiers: vi.fn(),
    fetchMembers: vi.fn(),
    fetchPendingMembers: vi.fn(),
    fetchRoles: vi.fn(),
    hasPermission: (p: { isOwner?: boolean; permissions?: string[] | 'ALL' } | null | undefined, code: string) =>
      !!p && (p.isOwner === true || p.permissions === 'ALL' || (Array.isArray(p.permissions) && p.permissions.includes(code))),
    rejectMember: vi.fn(),
    resetMemberPassword: vi.fn(),
    setLinduoMemberTier: vi.fn(),
    setMemberAdminLevel: vi.fn(),
    updateMember: vi.fn(),
    updateMemberPermissions: vi.fn(),
    fetchAllLinduoChatModels: vi.fn(),
    fetchLinduoMemberTier: vi.fn()
  }
})

vi.mock('../serverApi', () => apiMocks)
vi.mock('../SessionGate', () => ({ useSession: () => ({ profile: sessionState.profile }) }))
vi.mock('../LinduoExceptionModal', () => ({ LinduoExceptionModal: () => null }))

interface MockCrawlerConfig {
  installPath: string
  webUiUrl: string
  dataDir: string
  autoStart: boolean
}

function makeCrawlerStatus(overrides: Record<string, unknown> = {}, configOverrides: Partial<MockCrawlerConfig> = {}) {
  return {
    state: 'STOPPED',
    config: {
      installPath: '/persisted/crawler',
      webUiUrl: 'http://localhost:3021',
      dataDir: '/persisted/data',
      autoStart: false,
      ...configOverrides
    },
    dockerAvailable: true,
    dockerComposeAvailable: true,
    installPathValid: true,
    dataDirValid: true,
    webUiReachable: false,
    message: 'NewsCrawler 尚未启动',
    lastCheckedAt: '2026-12-26T00:00:00.000Z',
    ...overrides
  }
}

const crawlerMocks = {
  status: vi.fn(),
  saveConfig: vi.fn(),
  pickInstallPath: vi.fn(),
  start: vi.fn(),
  stop: vi.fn(),
  openInstallDir: vi.fn(),
  openDataDir: vi.fn()
}

;(domWindow as unknown as Record<string, unknown>).desktop = { articleCrawler: crawlerMocks }

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

const { createRoot } = await import('react-dom/client')
const { default: SystemAdmin } = await import('../SystemAdmin')

const LEVEL1 = ALL_LEVEL1_MENU_CODES[0]

function makeMember(overrides: Partial<MemberView> = {}): MemberView {
  return {
    id: 'm1',
    email: '13700001111',
    name: '成员甲',
    isOwner: false,
    status: 'ACTIVE',
    mustChangePassword: false,
    lastLoginAt: null,
    createdAt: '2026-12-26T00:00:00.000Z',
    roles: [],
    stores: [],
    ...overrides
  }
}

const roleFixture: RoleView[] = [{
  id: 'r1',
  key: 'CUSTOM',
  name: '运营角色',
  isSystem: false,
  permissions: [LEVEL1],
  memberCount: 1,
  createdAt: '2026-12-26T00:00:00.000Z'
}]

let host: HTMLDivElement
let root: Root
let membersData: MemberView[]
let pendingData: MemberView[]
let rolesData: RoleView[]
let confirmMock: ReturnType<typeof vi.fn<(message?: string) => boolean>>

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
    root.render(<SystemAdmin />)
  })
  await flush()
}

const fillInput = async (input: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor((domWindow as unknown as { HTMLInputElement: { prototype: object } }).HTMLInputElement.prototype, 'value')?.set
  await act(async () => {
    if (setter) setter.call(input, value)
    else input.value = value
    input.dispatchEvent(new (domWindow as unknown as { Event: typeof Event }).Event('input', { bubbles: true }))
  })
  await flush()
}

const clickEl = async (el: HTMLElement) => {
  await act(async () => { el.click() })
  await flush()
}

const findButton = (scope: ParentNode, text: string) =>
  Array.from(scope.querySelectorAll('button')).find(b => b.textContent === text) as HTMLButtonElement

const findButtonIncludes = (scope: ParentNode, part: string) =>
  Array.from(scope.querySelectorAll('button')).find(b => (b.textContent || '').includes(part)) as HTMLButtonElement

const openTab = async (tabText: string) => {
  const tabBtn = Array.from(host.querySelectorAll('button[role="tab"]')).find(b => (b.textContent || '').startsWith(tabText)) as HTMLButtonElement
  await clickEl(tabBtn)
}

const openCrawler = async () => {
  await openTab('文章抓取')
}

const crawlerMessage = () => host.querySelector('.crawler-config-tab [role="status"].yd-notice')?.textContent ?? null

const rowByName = (name: string) =>
  Array.from(host.querySelectorAll('tr.sysadmin-member-row')).find(r => r.querySelector('b')?.textContent === name) as HTMLTableRowElement

beforeEach(() => {
  sessionState.profile = { id: 'owner-1', name: '主帐号', email: '13900000000', isOwner: true, permissions: 'ALL', org: { id: 'org-1', name: '测试组织' } }
  membersData = [makeMember()]
  pendingData = []
  rolesData = roleFixture.map(r => ({ ...r }))
  confirmMock = vi.fn<(message?: string) => boolean>().mockReturnValue(true)
  window.confirm = confirmMock

  apiMocks.fetchMembers.mockReset().mockImplementation(async () => membersData.map(m => ({ ...m })))
  apiMocks.fetchRoles.mockReset().mockImplementation(async () => rolesData)
  apiMocks.fetchPendingMembers.mockReset().mockImplementation(async () => pendingData.map(m => ({ ...m })))
  apiMocks.fetchLinduoTiers.mockReset().mockResolvedValue([])
  apiMocks.fetchAllLinduoChatModels.mockReset().mockResolvedValue([])
  apiMocks.fetchLinduoMemberTier.mockReset().mockImplementation(async (id: string) => ({ memberId: id, tier: null, exceptions: [] }))
  apiMocks.approveMember.mockReset().mockResolvedValue(undefined)
  apiMocks.rejectMember.mockReset().mockResolvedValue(undefined)

  const persisted: MockCrawlerConfig = { installPath: '/persisted/crawler', webUiUrl: 'http://localhost:3021', dataDir: '/persisted/data', autoStart: false }
  crawlerMocks.status.mockReset().mockImplementation(async () => makeCrawlerStatus({}, persisted))
  crawlerMocks.saveConfig.mockReset().mockImplementation(async (input: Partial<MockCrawlerConfig>) => {
    Object.assign(persisted, input)
    return { ...persisted }
  })
  crawlerMocks.pickInstallPath.mockReset().mockImplementation(async () => {
    persisted.installPath = '/picked/new'
    return '/picked/new'
  })
  crawlerMocks.start.mockReset().mockImplementation(async () => makeCrawlerStatus({ state: 'RUNNING', webUiReachable: true, message: '已启动' }, persisted))
  crawlerMocks.stop.mockReset().mockImplementation(async () => makeCrawlerStatus({ state: 'STOPPED', webUiReachable: false, message: '已停止' }, persisted))
  crawlerMocks.openInstallDir.mockReset().mockResolvedValue(undefined)
  crawlerMocks.openDataDir.mockReset().mockResolvedValue(undefined)

  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('系统管理 → 文章抓取（system-admin-crawler L23/L32/L35/L41/L42/L43）', () => {
  it('选择目录：更新本地 installPath 与提示，但不冲掉未保存的 webUiUrl/autoStart 草稿；取消保留原路径不报错', async () => {
    await mount()
    await openCrawler()

    const scope = host.querySelector('.crawler-config-tab') as HTMLElement
    const installInput = scope.querySelector('input[placeholder*="NewsCrawler"]') as HTMLInputElement
    const webUiInput = scope.querySelector('input[placeholder="http://localhost:3021"]') as HTMLInputElement
    const autoStartInput = scope.querySelector('.crawler-checkbox input[type="checkbox"]') as HTMLInputElement
    expect(installInput.value).toBe('/persisted/crawler')

    await fillInput(webUiInput, 'http://localhost:3999')
    await clickEl(autoStartInput)
    expect(webUiInput.value).toBe('http://localhost:3999')
    expect(autoStartInput.checked).toBe(true)

    await clickEl(findButtonIncludes(scope, '选择目录'))
    expect(installInput.value).toBe('/picked/new')
    expect(webUiInput.value).toBe('http://localhost:3999')
    expect(autoStartInput.checked).toBe(true)
    expect(crawlerMessage()).toBe('已选择安装目录：/picked/new')
    expect(crawlerMocks.saveConfig).not.toHaveBeenCalled()

    crawlerMocks.pickInstallPath.mockResolvedValueOnce(null)
    await clickEl(findButtonIncludes(scope, '选择目录'))
    expect(installInput.value).toBe('/picked/new')
    expect(webUiInput.value).toBe('http://localhost:3999')
    expect(crawlerMessage() ?? '').not.toContain('失败')
  })

  it('选目录后仅回填最新 status 派生态：无效目录换成有效目录即解锁启动与打开按钮且保留 webUiUrl/autoStart 草稿', async () => {
    let currentValid = false
    let currentPath = '/bad/old'
    crawlerMocks.status.mockImplementation(async () =>
      makeCrawlerStatus({ installPathValid: currentValid, dataDirValid: currentValid }, { installPath: currentPath })
    )
    await mount()
    await openCrawler()

    const scope = host.querySelector('.crawler-config-tab') as HTMLElement
    const installInput = scope.querySelector('input[placeholder*="NewsCrawler"]') as HTMLInputElement
    const webUiInput = scope.querySelector('input[placeholder="http://localhost:3021"]') as HTMLInputElement
    const autoStartInput = scope.querySelector('.crawler-checkbox input[type="checkbox"]') as HTMLInputElement
    const startBtn = findButtonIncludes(scope, '启动 NewsCrawler')
    const openInstallBtn = findButton(scope, '📁 打开安装目录')
    const openDataBtn = findButton(scope, '📂 打开数据目录')
    const composeMetric = () =>
      Array.from(scope.querySelectorAll('.crawler-runtime-grid > div'))
        .find(d => (d.textContent || '').includes('docker-compose.yml'))
        ?.querySelector('b')?.textContent

    expect(installInput.value).toBe('/bad/old')
    expect(startBtn.disabled).toBe(true)
    expect(composeMetric()).toBe('✗ 未找到')

    await fillInput(webUiInput, 'http://localhost:3999')
    await clickEl(autoStartInput)

    crawlerMocks.pickInstallPath.mockImplementationOnce(async () => {
      currentValid = true
      currentPath = '/picked/valid'
      return '/picked/valid'
    })
    await clickEl(findButtonIncludes(scope, '选择目录'))

    expect(installInput.value).toBe('/picked/valid')
    expect(startBtn.disabled).toBe(false)
    expect(openInstallBtn.disabled).toBe(false)
    expect(openDataBtn.disabled).toBe(false)
    expect(composeMetric()).toBe('✓ 找到')
    expect(webUiInput.value).toBe('http://localhost:3999')
    expect(autoStartInput.checked).toBe(true)
    expect(crawlerMessage()).toBe('已选择安装目录：/picked/valid')
    expect(crawlerMocks.saveConfig).not.toHaveBeenCalled()
  })

  it('选目录后仅回填最新 status 派生态：有效目录换成无效目录即禁用启动且不谎报可启动', async () => {
    let currentValid = true
    crawlerMocks.status.mockImplementation(async () =>
      makeCrawlerStatus({ installPathValid: currentValid, dataDirValid: currentValid })
    )
    await mount()
    await openCrawler()

    const scope = host.querySelector('.crawler-config-tab') as HTMLElement
    const installInput = scope.querySelector('input[placeholder*="NewsCrawler"]') as HTMLInputElement
    const webUiInput = scope.querySelector('input[placeholder="http://localhost:3021"]') as HTMLInputElement
    const startBtn = findButtonIncludes(scope, '启动 NewsCrawler')
    expect(startBtn.disabled).toBe(false)

    await fillInput(webUiInput, 'http://localhost:3999')
    crawlerMocks.pickInstallPath.mockImplementationOnce(async () => {
      currentValid = false
      return '/picked/invalid'
    })
    await clickEl(findButtonIncludes(scope, '选择目录'))

    expect(installInput.value).toBe('/picked/invalid')
    expect(startBtn.disabled).toBe(true)
    expect(webUiInput.value).toBe('http://localhost:3999')
    expect(crawlerMessage()).toBe('已选择安装目录：/picked/invalid')
    expect(crawlerMocks.saveConfig).not.toHaveBeenCalled()
  })

  it('选目录已成功但随后 status 刷新失败：不报「选择失败」误导，提示目录已选并说明状态暂未刷新', async () => {
    await mount()
    await openCrawler()

    const scope = host.querySelector('.crawler-config-tab') as HTMLElement
    const installInput = scope.querySelector('input[placeholder*="NewsCrawler"]') as HTMLInputElement
    crawlerMocks.pickInstallPath.mockResolvedValueOnce('/picked/valid')
    crawlerMocks.status.mockRejectedValueOnce(new Error("Error invoking remote method 'article-crawler:status': Error: 状态读取失败"))

    await clickEl(findButtonIncludes(scope, '选择目录'))

    expect(installInput.value).toBe('/picked/valid')
    expect(crawlerMessage()).toBe('已选择安装目录：/picked/valid（状态暂未刷新，可点重新检测）')
    expect(crawlerMessage()).not.toContain('选择失败')
    expect(host.querySelector('.crawler-config-tab [role="status"]')?.className).toContain('yd-notice--info')
    expect(crawlerMocks.saveConfig).not.toHaveBeenCalled()
  })

  it('busy 互斥：任一操作在途时启动/停止/保存/选目录/重新检测均禁用且 handler 早退，finally 恢复 busy 不卡死', async () => {
    crawlerMocks.status.mockImplementation(async () => makeCrawlerStatus({ state: 'RUNNING', webUiReachable: true, message: '运行中' }))
    await mount()
    await openCrawler()

    const scope = host.querySelector('.crawler-config-tab') as HTMLElement
    const saveBtn = findButtonIncludes(scope, '保存配置')
    const pickBtn = findButtonIncludes(scope, '选择目录')
    const startBtn = findButtonIncludes(scope, '启动 NewsCrawler')
    const stopBtn = findButton(scope, '■ 停止')
    const refreshBtn = findButtonIncludes(scope, '重新检测')

    expect(startBtn.disabled).toBe(false)
    expect(stopBtn.disabled).toBe(false)

    const saveDeferred = deferred<MockCrawlerConfig>()
    crawlerMocks.saveConfig.mockReturnValueOnce(saveDeferred.promise)
    await act(async () => { saveBtn.click() })
    await flush()

    expect(saveBtn.disabled).toBe(true)
    expect(pickBtn.disabled).toBe(true)
    expect(startBtn.disabled).toBe(true)
    expect(stopBtn.disabled).toBe(true)
    expect(refreshBtn.disabled).toBe(true)

    const statusCallsBefore = crawlerMocks.status.mock.calls.length
    await act(async () => {
      refreshBtn.click()
      pickBtn.click()
      startBtn.click()
      stopBtn.click()
    })
    await flush()
    expect(crawlerMocks.status.mock.calls.length).toBe(statusCallsBefore)
    expect(crawlerMocks.pickInstallPath).not.toHaveBeenCalled()
    expect(crawlerMocks.start).not.toHaveBeenCalled()
    expect(crawlerMocks.stop).not.toHaveBeenCalled()

    await act(async () => { saveDeferred.resolve({ installPath: '/persisted/crawler', webUiUrl: 'http://localhost:3021', dataDir: '/persisted/data', autoStart: false }) })
    await flush()
    expect(saveBtn.disabled).toBe(false)
    expect(pickBtn.disabled).toBe(false)
    expect(startBtn.disabled).toBe(false)
    expect(stopBtn.disabled).toBe(false)
    expect(refreshBtn.disabled).toBe(false)
    expect(crawlerMessage()).toBe('已保存配置')

    const startDeferred = deferred<ReturnType<typeof makeCrawlerStatus>>()
    crawlerMocks.start.mockReturnValueOnce(startDeferred.promise)
    await act(async () => { startBtn.click(); startBtn.click() })
    await flush()
    expect(crawlerMocks.start).toHaveBeenCalledTimes(1)

    crawlerMocks.start.mockRejectedValueOnce(new Error("Error invoking remote method 'article-crawler:start': Error: 未找到 docker-compose.yml：/x"))
    await act(async () => { startDeferred.reject(new Error('启动中断')) })
    await flush()
    expect(crawlerMessage()).toBe('启动失败：启动中断')
    expect(startBtn.disabled).toBe(false)
    expect(saveBtn.disabled).toBe(false)
  })

  it('错误文案：save/status/start/stop/pick 均剥离 Electron IPC 包装前缀并带中文前缀，START_FAILED 不亮成功色且保留 message', async () => {
    await mount()
    await openCrawler()
    const scope = host.querySelector('.crawler-config-tab') as HTMLElement

    crawlerMocks.saveConfig.mockRejectedValueOnce(new Error("Error invoking remote method 'article-crawler:config:save': Error: 安装目录不可写"))
    await clickEl(findButtonIncludes(scope, '保存配置'))
    expect(crawlerMessage()).toBe('保存失败：安装目录不可写')
    expect(host.querySelector('.crawler-config-tab [role="status"]')?.className).toContain('yd-notice--danger')

    crawlerMocks.pickInstallPath.mockRejectedValueOnce(new Error("Error invoking remote method 'article-crawler:pick-install-path': TypeError: 选择框异常"))
    await clickEl(findButtonIncludes(scope, '选择目录'))
    expect(crawlerMessage()).toBe('选择失败：选择框异常')

    crawlerMocks.start.mockResolvedValueOnce(makeCrawlerStatus({ state: 'START_FAILED', webUiReachable: true, message: '容器退出码 1：配置错误' }))
    await clickEl(findButtonIncludes(scope, '启动 NewsCrawler'))
    expect(crawlerMessage()).toBe('容器退出码 1：配置错误')
    expect(host.querySelector('.crawler-config-tab [role="status"]')?.className).toContain('yd-notice--danger')
    expect(scope.querySelector('.crawler-state-tag')?.textContent).toBe('启动失败')

    crawlerMocks.stop.mockRejectedValueOnce(new Error("Error invoking remote method 'article-crawler:stop': Error: 停止超时"))
    crawlerMocks.status.mockResolvedValueOnce(makeCrawlerStatus({ state: 'RUNNING', webUiReachable: true, message: '运行中' }))
    await clickEl(findButtonIncludes(scope, '重新检测'))
    await clickEl(findButton(scope, '■ 停止'))
    expect(crawlerMessage()).toBe('停止失败：停止超时')

    crawlerMocks.openInstallDir.mockRejectedValueOnce(new Error("Error invoking remote method 'article-crawler:open-install-dir': Error: 目录不存在"))
    await clickEl(findButton(scope, '📁 打开安装目录'))
    expect(crawlerMessage()).not.toContain('Error invoking remote method')
    expect(crawlerMessage()).toContain('目录不存在')
  })

  it('status 初始检测失败：展示中文前缀与剥离包装后的原因，不裸显英文 IPC 串', async () => {
    crawlerMocks.status.mockRejectedValueOnce(new Error("Error invoking remote method 'article-crawler:status': Error: 状态读取失败"))
    await mount()
    await openCrawler()
    expect(crawlerMessage()).toBe('状态检测失败：状态读取失败')
    expect(crawlerMessage()).not.toContain('Error invoking remote method')
  })
})

describe('系统管理 → 注册审核（system-admin-review L18/L24-L29/L37/L38）', () => {
  it('待审核列表只展示 PENDING；空权限拦截、展开二级提交、同回合连点在途只发 1 笔、静默移除该行且其它行勾选草稿不丢', async () => {
    const p1 = makeMember({ id: 'p1', name: '申请甲', status: 'PENDING', roles: [] })
    const p2 = makeMember({ id: 'p2', name: '申请乙', status: 'PENDING', roles: [] })
    const nonPending = makeMember({ id: 'p3', name: '非待审混入', status: 'ACTIVE' })
    pendingData = [p1, p2, nonPending]

    await mount()
    await openTab('注册审核')

    expect(rowByName('非待审混入')).toBeUndefined()
    expect(rowByName('申请甲')).toBeDefined()
    expect(rowByName('申请乙')).toBeDefined()
    expect(findButtonIncludes(host, '注册审核').textContent).toContain('（2）')

    const row1 = rowByName('申请甲')
    await clickEl(findButton(row1, '通过'))
    expect(apiMocks.approveMember).not.toHaveBeenCalled()
    expect(row1.querySelector('[role="alert"]')?.textContent).toBe('请勾选使用权限')

    const p2Row = rowByName('申请乙')
    const p2Checkbox = p2Row.querySelector('.menu-perm-tree input[type="checkbox"]') as HTMLInputElement
    await clickEl(p2Checkbox)
    expect(p2Checkbox.checked).toBe(true)

    const row1Again = rowByName('申请甲')
    await clickEl(row1Again.querySelector('.menu-perm-tree input[type="checkbox"]') as HTMLInputElement)

    const approveDeferred = deferred<MemberView>()
    apiMocks.approveMember.mockImplementationOnce(async () => approveDeferred.promise)
    const approveBtn = findButton(rowByName('申请甲'), '通过')
    await act(async () => { approveBtn.click(); approveBtn.click() })
    await flush()

    expect(apiMocks.approveMember).toHaveBeenCalledTimes(1)
    expect(apiMocks.approveMember).toHaveBeenCalledWith('p1', expandMenuSelection([LEVEL1]))
    expect(rowByName('申请甲')).toBeDefined()
    expect(findButton(rowByName('申请甲'), '拒绝').disabled).toBe(true)
    expect((rowByName('申请甲').querySelector('.menu-perm-tree input[type="checkbox"]') as HTMLInputElement).disabled).toBe(true)

    const refreshDeferred = deferred<MemberView[]>()
    pendingData = [p2]
    apiMocks.fetchPendingMembers.mockImplementationOnce(async () => refreshDeferred.promise)

    await act(async () => { approveDeferred.resolve(makeMember({ id: 'p1', status: 'ACTIVE' })) })
    await flush()

    expect(rowByName('申请乙')).toBeDefined()
    expect((rowByName('申请乙').querySelector('.menu-perm-tree input[type="checkbox"]') as HTMLInputElement).checked).toBe(true)

    await act(async () => { refreshDeferred.resolve([{ ...p2 }]) })
    await flush()

    expect(rowByName('申请甲')).toBeUndefined()
    expect(rowByName('申请乙')).toBeDefined()
    expect((rowByName('申请乙').querySelector('.menu-perm-tree input[type="checkbox"]') as HTMLInputElement).checked).toBe(true)
    expect(findButtonIncludes(host, '注册审核').textContent).toContain('（1）')
  })

  it('拒绝需 confirm 确认；失败保留行与已勾选权限、走 errorText 分层且不锁死可重试', async () => {
    pendingData = [makeMember({ id: 'p1', name: '申请甲', status: 'PENDING', roles: [] })]
    await mount()
    await openTab('注册审核')

    const row = () => rowByName('申请甲')
    const checkbox = () => row().querySelector('.menu-perm-tree input[type="checkbox"]') as HTMLInputElement
    await clickEl(checkbox())

    confirmMock.mockReturnValueOnce(false)
    await clickEl(findButton(row(), '拒绝'))
    expect(confirmMock).toHaveBeenCalledWith('确定拒绝「申请甲」的注册申请？')
    expect(apiMocks.rejectMember).not.toHaveBeenCalled()

    apiMocks.rejectMember.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await clickEl(findButton(row(), '拒绝'))
    expect(apiMocks.rejectMember).toHaveBeenCalledTimes(1)
    expect(apiMocks.rejectMember).toHaveBeenCalledWith('p1')
    expect(row()).toBeDefined()
    expect(checkbox().checked).toBe(true)
    expect(row().querySelector('[role="alert"]')?.textContent).toBe('无法连接服务器')
    expect(findButton(row(), '通过').disabled).toBe(false)
    expect(findButton(row(), '拒绝').disabled).toBe(false)

    apiMocks.rejectMember.mockRejectedValueOnce(new apiMocks.ApiError(404, 'NOT_FOUND', '申请不存在或已处理'))
    await clickEl(findButton(row(), '拒绝'))
    expect(row().querySelector('[role="alert"]')?.textContent).toBe('申请不存在或已处理')
  })
})

describe('系统管理 → 组织信息（system-admin-org L27/L28/L38）', () => {
  it('org 缺失或 profile 字段缺省走可选链兜底不白屏；memberCount 缺省不渲染 undefined/NaN', async () => {
    sessionState.profile = { id: 'owner-1', name: '主帐号', email: '13900000000', isOwner: true, permissions: 'ALL' }
    rolesData = [{ ...roleFixture[0], memberCount: undefined as unknown as number }]

    await mount()
    await openTab('组织信息')

    const dl = host.querySelector('.sysadmin-org-info') as HTMLElement
    expect(dl).not.toBeNull()
    expect(dl.textContent).toContain('组织名称')
    expect(dl.textContent).toContain('主帐号 · 拥有全部权限')
    expect(dl.textContent).toContain('运营角色（0人）')
    expect(dl.textContent).not.toContain('undefined')
    expect(dl.textContent).not.toContain('NaN')
  })

  it('正常数据按既有文案展示组织名、角色人数；子帐号管理员身份显示「子帐号」', async () => {
    sessionState.profile = { id: 'admin-2', name: '子管', email: '13800000000', isOwner: false, permissions: ['menu.hq.admin'], org: { id: 'org-1', name: '砚都跨境' } }
    rolesData = [{ ...roleFixture[0], name: '运营角色', memberCount: 3 }]

    await mount()
    await openTab('组织信息')

    const dl = host.querySelector('.sysadmin-org-info') as HTMLElement
    expect(dl.textContent).toContain('砚都跨境')
    expect(dl.textContent).toContain('子管（13800000000）')
    expect(dl.textContent).toContain('子帐号')
    expect(dl.textContent).not.toContain('主帐号 · 拥有全部权限')
    expect(dl.textContent).toContain('运营角色（3人）')
  })
})
