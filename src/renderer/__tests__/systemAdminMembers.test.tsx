import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import type { MemberView, RoleView } from '../serverApi'
import { ALL_LEVEL1_MENU_CODES } from '../../shared/menuPermissionTree'
import type { LinduoModelTierView } from '../../shared/contracts'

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

const linduoModalSpy = vi.hoisted(() => vi.fn())

vi.mock('../serverApi', () => apiMocks)
vi.mock('../SessionGate', () => ({ useSession: () => ({ profile: sessionState.profile }) }))
vi.mock('../LinduoExceptionModal', () => ({
  LinduoExceptionModal: (props: Record<string, unknown>) => {
    linduoModalSpy(props)
    return null
  }
}))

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
    roles: [{ id: 'r1', key: 'CUSTOM', name: '运营角色' }],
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
let confirmMock: ReturnType<typeof vi.fn<(message?: string) => boolean>>

const flush = async () => {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
    await new Promise(resolve => setTimeout(resolve, 0))
    await Promise.resolve()
  })
}

const onDevRuleTabChange = vi.fn()

const mount = async () => {
  await act(async () => {
    root.render(<SystemAdmin onDevRuleTabChange={onDevRuleTabChange} />)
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

const submitForm = async (form: HTMLFormElement) => {
  await act(async () => {
    form.dispatchEvent(new (domWindow as unknown as { Event: typeof Event }).Event('submit', { bubbles: true, cancelable: true }))
  })
  await flush()
}

const findButton = (scope: ParentNode, text: string) =>
  Array.from(scope.querySelectorAll('button')).find(b => b.textContent === text) as HTMLButtonElement

const createForm = () => host.querySelector('.sysadmin-create-form') as HTMLFormElement
const createMsg = () => createForm()?.querySelector('.sysadmin-msg')?.textContent ?? null

const openCreateForm = async () => {
  await clickEl(findButton(host, '＋ 新增成员'))
}

const memberRow = (name: string) =>
  Array.from(host.querySelectorAll('tr.sysadmin-member-row')).find(r => r.querySelector('b')?.textContent === name) as HTMLTableRowElement

const editPanelForRow = (row: HTMLTableRowElement) => {
  const next = row.nextElementSibling
  return next?.classList.contains('sysadmin-edit-row') ? (next as HTMLTableRowElement) : null
}

beforeEach(() => {
  sessionState.profile = { id: 'owner-1', name: '主帐号', email: '13900000000', isOwner: true, permissions: 'ALL', org: { name: '测试组织' } }
  membersData = [makeMember()]
  onDevRuleTabChange.mockReset()
  linduoModalSpy.mockReset()
  confirmMock = vi.fn<(message?: string) => boolean>().mockReturnValue(false)
  window.confirm = confirmMock

  apiMocks.fetchMembers.mockReset().mockImplementation(async () => membersData.map(m => ({ ...m })))
  apiMocks.fetchRoles.mockReset().mockResolvedValue(roleFixture)
  apiMocks.fetchPendingMembers.mockReset().mockResolvedValue([])
  apiMocks.fetchLinduoTiers.mockReset().mockResolvedValue([])
  apiMocks.fetchAllLinduoChatModels.mockReset().mockResolvedValue([])
  apiMocks.fetchLinduoMemberTier.mockReset().mockImplementation(async (id: string) => ({ memberId: id, tier: null, exceptions: [] }))
  apiMocks.createMember.mockReset().mockImplementation(async (input: { email: string; name: string }) => {
    const created = makeMember({ id: 'm-new', email: input.email, name: input.name })
    membersData = [...membersData, created]
    return created
  })
  apiMocks.resetMemberPassword.mockReset().mockImplementation(async (id: string) => {
    membersData = membersData.map(m => (m.id === id ? { ...m, mustChangePassword: true } : m))
  })
  apiMocks.updateMemberPermissions.mockReset().mockResolvedValue(undefined)
  apiMocks.deleteMember.mockReset().mockResolvedValue(undefined)
  apiMocks.changePassword.mockReset().mockResolvedValue(undefined)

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

describe('SystemAdmin 成员管理规则门禁（system-admin-members L25/L31/L37/L47-L51）', () => {
  it('创建子帐号：前端拦截非 11 位手机号与弱初始密码不发接口，trim 后 11 位合法手机号与强密码正常提交', async () => {
    await mount()
    await openCreateForm()

    const form = createForm()
    const inputs = Array.from(form.querySelectorAll('input'))
    const phoneInput = inputs.find(i => i.getAttribute('placeholder') === '11位手机号') as HTMLInputElement
    const nameInput = inputs.find(i => i.getAttribute('placeholder') === '成员姓名') as HTMLInputElement
    const pwdInput = form.querySelector('input[type="password"]') as HTMLInputElement

    const firstPermCheckbox = form.querySelector('.menu-perm-tree input[type="checkbox"]') as HTMLInputElement
    await clickEl(firstPermCheckbox)
    await fillInput(nameInput, '新员工')

    for (const badPhone of ['1380013800', '138001380001', '23800138000', 'abc13800138']) {
      await fillInput(phoneInput, badPhone)
      await fillInput(pwdInput, 'Passw0rd')
      await submitForm(form)
      expect(apiMocks.createMember).not.toHaveBeenCalled()
      expect(createMsg()).toBe('手机号格式不正确')
    }

    await fillInput(phoneInput, '13800138000')
    for (const weakPwd of ['', '12345678', 'abcdefgh', 'ab12345']) {
      await fillInput(pwdInput, weakPwd)
      await submitForm(form)
      expect(apiMocks.createMember).not.toHaveBeenCalled()
      expect(createMsg()).toBe('密码需为 8~72 位，且同时包含字母和数字')
    }

    await fillInput(phoneInput, ' 13800138000 ')
    await fillInput(pwdInput, 'Passw0rd')
    await submitForm(form)
    expect(apiMocks.createMember).toHaveBeenCalledTimes(1)
    const payload = apiMocks.createMember.mock.calls[0][0] as { email: string; name: string; password: string; permissions: string[] }
    expect(payload.email).toBe('13800138000')
    expect(payload.name).toBe('新员工')
    expect(payload.password).toBe('Passw0rd')
    expect(Array.isArray(payload.permissions) && payload.permissions.length > 0).toBe(true)
  })

  it('成员行重置密码：空密码与弱密码前端拦截不发接口，强密码重置成功保留固化文案并局部回显「待改密」徽章', async () => {
    await mount()
    const row = memberRow('成员甲')
    expect(row.textContent).not.toContain('待改密')

    await clickEl(findButton(row, '编辑'))
    const panel = editPanelForRow(memberRow('成员甲'))
    expect(panel).not.toBeNull()

    const pwdInput = panel!.querySelector('input[type="password"]') as HTMLInputElement
    const resetBtn = findButton(panel!, '重置')
    const panelMsg = () => panel!.querySelector('.sysadmin-msg')?.textContent ?? null

    await clickEl(resetBtn)
    expect(apiMocks.resetMemberPassword).not.toHaveBeenCalled()
    expect(panelMsg()).toBe('请输入新密码')

    for (const weakPwd of ['12345678', 'abcdefgh', 'abc123']) {
      await fillInput(pwdInput, weakPwd)
      await clickEl(resetBtn)
      expect(apiMocks.resetMemberPassword).not.toHaveBeenCalled()
      expect(panelMsg()).toBe('密码需为 8~72 位，且同时包含字母和数字')
    }

    await fillInput(pwdInput, 'NewPass123')
    await clickEl(resetBtn)
    expect(apiMocks.resetMemberPassword).toHaveBeenCalledTimes(1)
    expect(apiMocks.resetMemberPassword).toHaveBeenCalledWith('m1', 'NewPass123')
    expect(panelMsg()).toBe('密码已重置，该成员下次登录需修改密码')
    expect(memberRow('成员甲').textContent).toContain('待改密')
  })

  it('创建初始密码 placeholder 对齐规则固化文案「至少8位含字母数字」，手机号输入不截断带首尾空格的粘贴', async () => {
    await mount()
    await openCreateForm()
    const form = createForm()
    const phoneInput = form.querySelector('input[type="tel"]') as HTMLInputElement
    const pwdInput = form.querySelector('input[type="password"]') as HTMLInputElement
    expect(pwdInput.getAttribute('placeholder')).toBe('至少8位含字母数字')
    expect(Number(phoneInput.getAttribute('maxlength'))).toBeGreaterThan(11)
  })

  it('基线守护：权限非空提示优先、权限非空门禁、删除确认文案、非管理员分流与个人自助改密文案逐字不变', async () => {
    await mount()
    await openCreateForm()
    const form = createForm()
    const phoneInput = form.querySelector('input[type="tel"]') as HTMLInputElement
    const pwdInput = form.querySelector('input[type="password"]') as HTMLInputElement
    await fillInput(phoneInput, '13800138000')
    await fillInput(pwdInput, 'Passw0rd')
    await submitForm(form)
    expect(apiMocks.createMember).not.toHaveBeenCalled()
    expect(createMsg()).toBe('请为子帐号选择使用权限')

    const row = memberRow('成员甲')
    await clickEl(findButton(row, '删除'))
    expect(confirmMock).toHaveBeenCalledWith('确定删除成员「成员甲」？删除后立即无法登录，此操作不可恢复（审计日志保留，手机号可重新注册）。')
    expect(apiMocks.deleteMember).not.toHaveBeenCalled()

    confirmMock.mockReturnValue(true)
    await clickEl(findButton(memberRow('成员甲'), '删除'))
    expect(apiMocks.deleteMember).toHaveBeenCalledWith('m1')

    await clickEl(findButton(memberRow('成员甲'), '编辑'))
    const panel = editPanelForRow(memberRow('成员甲'))!
    await clickEl(panel.querySelector('.menu-perm-tree input[type="checkbox"]') as HTMLInputElement)
    await clickEl(findButton(panel, '保存修改'))
    expect(panel.querySelector('.sysadmin-msg')?.textContent).toBe('请至少勾选一个使用权限')
    expect(apiMocks.updateMemberPermissions).not.toHaveBeenCalled()

    await act(async () => { root.unmount() })
    host.remove()
    sessionState.profile = { id: 'u2', name: '普通成员', email: '13800000000', isOwner: false, permissions: ['menu.collect'], org: { name: '测试组织' } }
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await mount()

    expect(host.textContent).toContain('个人自助')
    expect(host.textContent).not.toContain('成员管理')
    expect(onDevRuleTabChange).toHaveBeenCalledWith(null)

    const selfForm = host.querySelector('form') as HTMLFormElement
    await submitForm(selfForm)
    expect(host.querySelector('.sysadmin-msg')?.textContent).toBe('请输入原密码与新密码')

    const selfInputs = Array.from(selfForm.querySelectorAll('input[type="password"]')) as HTMLInputElement[]
    await fillInput(selfInputs[0], 'OldPass123')
    await fillInput(selfInputs[1], 'NewPass123')
    await fillInput(selfInputs[2], 'OtherPass123')
    await submitForm(selfForm)
    expect(host.querySelector('.sysadmin-msg')?.textContent).toBe('两次输入的新密码不一致')
    expect(apiMocks.changePassword).not.toHaveBeenCalled()
  })

  it('Linduo 例外打开互斥：同一回合连点与在途跨行连点只发一笔请求，完成后弹对成员且失败释放锁并走中文错误分层', async () => {
    membersData = [makeMember(), makeMember({ id: 'm2', email: '13700002222', name: '成员乙' })]
    await mount()
    apiMocks.fetchLinduoMemberTier.mockClear()

    const firstLoad = deferred<{ memberId: string; tier: null; exceptions: unknown[] }>()
    apiMocks.fetchLinduoMemberTier.mockImplementation((id: string) => {
      if (id === 'm1') return firstLoad.promise
      return Promise.resolve({ memberId: id, tier: null, exceptions: [] })
    })

    const btnA = findButton(memberRow('成员甲'), 'Linduo 例外')
    expect(btnA.disabled).toBe(false)
    await act(async () => { btnA.click(); btnA.click() })
    await flush()
    expect(apiMocks.fetchLinduoMemberTier).toHaveBeenCalledTimes(1)
    expect(apiMocks.fetchLinduoMemberTier).toHaveBeenCalledWith('m1')
    expect(host.querySelector('.linduo-picker-backdrop')?.textContent).toContain('正在加载 Linduo 例外…')

    await clickEl(findButton(memberRow('成员乙'), 'Linduo 例外'))
    expect(apiMocks.fetchLinduoMemberTier).toHaveBeenCalledTimes(1)

    await act(async () => { firstLoad.resolve({ memberId: 'm1', tier: null, exceptions: [] }) })
    await flush()
    expect(host.querySelector('.linduo-picker-backdrop')).toBeNull()
    expect(linduoModalSpy.mock.lastCall?.[0]).toMatchObject({ targetUserId: 'm1' })

    await clickEl(findButton(memberRow('成员乙'), 'Linduo 例外'))
    expect(apiMocks.fetchLinduoMemberTier).toHaveBeenLastCalledWith('m2')
    expect(linduoModalSpy.mock.lastCall?.[0]).toMatchObject({ targetUserId: 'm2' })

    await act(async () => {
      (linduoModalSpy.mock.lastCall?.[0] as { onClose: () => void }).onClose()
    })
    await flush()

    apiMocks.fetchLinduoMemberTier.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await clickEl(findButton(memberRow('成员甲'), 'Linduo 例外'))
    expect(host.querySelector('[role="alert"]')?.textContent).toBe('无法连接服务器')
    expect(host.textContent).not.toContain('Failed to fetch')
    expect(host.querySelector('.linduo-picker-backdrop')).toBeNull()

    await clickEl(findButton(memberRow('成员甲'), 'Linduo 例外'))
    expect(host.querySelector('[role="alert"]')).toBeNull()
    expect(linduoModalSpy.mock.lastCall?.[0]).toMatchObject({ targetUserId: 'm1' })
  })
})

describe('SystemAdmin 成员管理静默刷新与 Linduo tier 非阻塞加载', () => {
  const tierA: LinduoModelTierView = {
    id: 't-basic', key: 'basic', name: '基础组', description: null,
    displayOrder: 1, isSystem: true, grantCount: 3
  }
  const tierB: LinduoModelTierView = {
    id: 't-adv', key: 'advanced', name: '进阶组', description: null,
    displayOrder: 2, isSystem: true, grantCount: 8
  }

  beforeEach(() => {
    apiMocks.updateMember.mockReset().mockResolvedValue(undefined)
    apiMocks.setLinduoMemberTier.mockReset().mockResolvedValue(undefined)
  })

  const menuCheckboxes = (panel: HTMLTableRowElement) =>
    Array.from(panel.querySelectorAll('.menu-perm-tree input[type="checkbox"]')) as HTMLInputElement[]

  const messageUnderRow = (row: HTMLTableRowElement) => {
    const sibling = row.nextElementSibling
    return sibling?.classList.contains('sysadmin-edit-row') ? null : (sibling?.querySelector('.sysadmin-msg')?.textContent ?? null)
  }

  const holdRefreshFetchMembers = () => {
    const pending = deferred<MemberView[]>()
    let calls = 0
    apiMocks.fetchMembers.mockImplementation(() => {
      calls += 1
      return calls === 1 ? Promise.resolve(membersData.map(m => ({ ...m }))) : pending.promise
    })
    return pending
  }

  const setSelectValue = async (select: HTMLSelectElement, value: string) => {
    const proto = (domWindow as unknown as { HTMLSelectElement: { prototype: object } }).HTMLSelectElement.prototype
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
    await act(async () => {
      if (setter) setter.call(select, value)
      else select.value = value
      select.dispatchEvent(new (domWindow as unknown as { Event: typeof Event }).Event('change', { bubbles: true }))
    })
    await flush()
  }

  it('全员 Linduo tier 请求在途不阻塞成员列表首屏，tier 返回后正常回填下拉框', async () => {
    const slowTier = deferred<{ memberId: string; tier: LinduoModelTierView; exceptions: unknown[] }>()
    apiMocks.fetchLinduoTiers.mockResolvedValue([tierA, tierB])
    apiMocks.fetchLinduoMemberTier.mockImplementation(() => slowTier.promise)

    await mount()
    expect(host.querySelector('.sysadmin-loading')).toBeNull()
    expect(host.querySelectorAll('tr.sysadmin-member-row')).toHaveLength(1)
    const selectBefore = memberRow('成员甲').querySelector('.linduo-tier-select select') as HTMLSelectElement
    expect(selectBefore.value).toBe('')

    await act(async () => { slowTier.resolve({ memberId: 'm1', tier: tierA, exceptions: [] }) })
    await flush()
    expect((memberRow('成员甲').querySelector('.linduo-tier-select select') as HTMLSelectElement).value).toBe('t-basic')
  })

  it('保存成员权限走静默刷新：本行保留「已保存」，其它成员未保存的编辑面板与勾选草稿不丢', async () => {
    membersData = [makeMember(), makeMember({ id: 'm2', email: '13700002222', name: '成员乙' })]
    const pendingRefresh = holdRefreshFetchMembers()
    await mount()

    await clickEl(findButton(memberRow('成员乙'), '编辑'))
    const panelB = editPanelForRow(memberRow('成员乙'))!
    await clickEl(menuCheckboxes(panelB)[1])
    expect(menuCheckboxes(editPanelForRow(memberRow('成员乙'))!)[1].checked).toBe(true)

    await clickEl(findButton(memberRow('成员甲'), '编辑'))
    const panelA = editPanelForRow(memberRow('成员甲'))!
    await clickEl(menuCheckboxes(panelA)[1])
    await clickEl(findButton(panelA, '保存修改'))

    expect(apiMocks.updateMemberPermissions).toHaveBeenCalledTimes(1)
    expect(memberRow('成员甲')).toBeTruthy()
    expect(host.querySelector('.sysadmin-loading')).toBeNull()
    expect(messageUnderRow(memberRow('成员甲'))).toBe('已保存')
    expect(editPanelForRow(memberRow('成员乙'))).not.toBeNull()
    expect(menuCheckboxes(editPanelForRow(memberRow('成员乙'))!)[1].checked).toBe(true)

    await act(async () => { pendingRefresh.resolve(membersData.map(m => ({ ...m }))) })
    await flush()
    expect(memberRow('成员甲')).toBeTruthy()
    expect(messageUnderRow(memberRow('成员甲'))).toBe('已保存')
    expect(editPanelForRow(memberRow('成员乙'))).not.toBeNull()
    expect(menuCheckboxes(editPanelForRow(memberRow('成员乙'))!)[1].checked).toBe(true)
  })

  it('启用成员走静默刷新：「已启用」提示在刷新前后都保留且表格不卸载', async () => {
    membersData = [makeMember({ status: 'DISABLED' })]
    apiMocks.updateMember.mockImplementation(async (id: string, patch: Partial<MemberView>) => {
      membersData = membersData.map(m => (m.id === id ? { ...m, ...patch } : m))
      return membersData.find(m => m.id === id)
    })
    const pendingRefresh = holdRefreshFetchMembers()
    await mount()

    await clickEl(findButton(memberRow('成员甲'), '启用'))
    expect(apiMocks.updateMember).toHaveBeenCalledWith('m1', { status: 'ACTIVE' })
    expect(memberRow('成员甲')).toBeTruthy()
    expect(host.querySelector('.sysadmin-loading')).toBeNull()
    expect(messageUnderRow(memberRow('成员甲'))).toBe('已启用')

    await act(async () => { pendingRefresh.resolve(membersData.map(m => ({ ...m }))) })
    await flush()
    expect(memberRow('成员甲')).toBeTruthy()
    expect(messageUnderRow(memberRow('成员甲'))).toBe('已启用')
  })

  it('在途的旧 tier 批次结果不得覆盖其后手动切换成功的 Linduo 等级', async () => {
    const staleBatch = deferred<{ memberId: string; tier: LinduoModelTierView; exceptions: unknown[] }>()
    apiMocks.fetchLinduoTiers.mockResolvedValue([tierA, tierB])
    apiMocks.fetchLinduoMemberTier.mockReturnValueOnce(staleBatch.promise)
    apiMocks.setLinduoMemberTier.mockResolvedValue({ memberId: 'm1', tier: tierB, exceptions: [] })

    await mount()
    expect(host.querySelectorAll('tr.sysadmin-member-row')).toHaveLength(1)

    const select = memberRow('成员甲').querySelector('.linduo-tier-select select') as HTMLSelectElement
    await setSelectValue(select, 't-adv')
    expect(apiMocks.setLinduoMemberTier).toHaveBeenCalledWith('m1', 't-adv')
    expect((memberRow('成员甲').querySelector('.linduo-tier-select select') as HTMLSelectElement).value).toBe('t-adv')

    await act(async () => { staleBatch.resolve({ memberId: 'm1', tier: tierA, exceptions: [] }) })
    await flush()
    expect((memberRow('成员甲').querySelector('.linduo-tier-select select') as HTMLSelectElement).value).toBe('t-adv')
  })

  it('创建子帐号成功后静默刷新列表：新成员出现且其它成员未保存的编辑草稿不丢', async () => {
    membersData = [makeMember(), makeMember({ id: 'm2', email: '13700002222', name: '成员乙' })]
    const pendingRefresh = holdRefreshFetchMembers()
    await mount()

    await clickEl(findButton(memberRow('成员乙'), '编辑'))
    await clickEl(menuCheckboxes(editPanelForRow(memberRow('成员乙'))!)[1])
    expect(menuCheckboxes(editPanelForRow(memberRow('成员乙'))!)[1].checked).toBe(true)

    await openCreateForm()
    const form = createForm()
    const inputs = Array.from(form.querySelectorAll('input'))
    const phoneInput = inputs.find(i => i.getAttribute('placeholder') === '11位手机号') as HTMLInputElement
    const nameInput = inputs.find(i => i.getAttribute('placeholder') === '成员姓名') as HTMLInputElement
    const pwdInput = form.querySelector('input[type="password"]') as HTMLInputElement
    await fillInput(phoneInput, '13800138000')
    await fillInput(nameInput, '新同事')
    await fillInput(pwdInput, 'Passw0rd')
    await clickEl(form.querySelector('.menu-perm-tree input[type="checkbox"]') as HTMLInputElement)
    await submitForm(form)

    expect(apiMocks.createMember).toHaveBeenCalledTimes(1)
    expect(memberRow('成员乙')).toBeTruthy()
    expect(host.querySelector('.sysadmin-loading')).toBeNull()
    expect(editPanelForRow(memberRow('成员乙'))).not.toBeNull()
    expect(menuCheckboxes(editPanelForRow(memberRow('成员乙'))!)[1].checked).toBe(true)

    await act(async () => { pendingRefresh.resolve(membersData.map(m => ({ ...m }))) })
    await flush()
    expect(memberRow('新同事')).toBeTruthy()
    expect(editPanelForRow(memberRow('成员乙'))).not.toBeNull()
    expect(menuCheckboxes(editPanelForRow(memberRow('成员乙'))!)[1].checked).toBe(true)
  })

  it('打开 Linduo 例外顺手缓存的最新 tier 不被在途旧批次覆盖', async () => {
    const staleBatch = deferred<{ memberId: string; tier: LinduoModelTierView; exceptions: unknown[] }>()
    let tierCalls = 0
    apiMocks.fetchLinduoTiers.mockResolvedValue([tierA, tierB])
    apiMocks.fetchLinduoMemberTier.mockImplementation((id: string) => {
      tierCalls += 1
      if (tierCalls === 1) return staleBatch.promise
      return Promise.resolve({ memberId: id, tier: tierB, exceptions: [] })
    })

    await mount()
    expect(host.querySelectorAll('tr.sysadmin-member-row')).toHaveLength(1)

    await clickEl(findButton(memberRow('成员甲'), 'Linduo 例外'))
    expect(linduoModalSpy.mock.lastCall?.[0]).toMatchObject({ targetUserId: 'm1' })
    expect((memberRow('成员甲').querySelector('.linduo-tier-select select') as HTMLSelectElement).value).toBe('t-adv')

    await act(async () => { staleBatch.resolve({ memberId: 'm1', tier: tierA, exceptions: [] }) })
    await flush()
    expect((memberRow('成员甲').querySelector('.linduo-tier-select select') as HTMLSelectElement).value).toBe('t-adv')
  })

  it('Linduo 例外 onSaved 回调走静默刷新：重拉服务端真值但不冲掉其它成员未保存的编辑草稿', async () => {
    membersData = [makeMember(), makeMember({ id: 'm2', email: '13700002222', name: '成员乙' })]
    const pendingRefresh = holdRefreshFetchMembers()
    await mount()

    await clickEl(findButton(memberRow('成员乙'), '编辑'))
    await clickEl(menuCheckboxes(editPanelForRow(memberRow('成员乙'))!)[1])
    await clickEl(findButton(memberRow('成员甲'), 'Linduo 例外'))
    const modalProps = linduoModalSpy.mock.lastCall?.[0] as { onSaved?: () => void } | undefined
    expect(modalProps?.onSaved).toBeTypeOf('function')

    act(() => { modalProps!.onSaved!() })
    await flush()

    expect(memberRow('成员乙')).toBeTruthy()
    expect(host.querySelector('.sysadmin-loading')).toBeNull()
    expect(editPanelForRow(memberRow('成员乙'))).not.toBeNull()
    expect(menuCheckboxes(editPanelForRow(memberRow('成员乙'))!)[1].checked).toBe(true)

    membersData = membersData.map(m => m.id === 'm1' ? { ...m, name: '成员甲服务端新名' } : { ...m })
    await act(async () => { pendingRefresh.resolve(membersData.map(m => ({ ...m }))) })
    await flush()
    expect(memberRow('成员甲服务端新名')).toBeTruthy()
    expect(editPanelForRow(memberRow('成员乙'))).not.toBeNull()
    expect(menuCheckboxes(editPanelForRow(memberRow('成员乙'))!)[1].checked).toBe(true)
  })
})
