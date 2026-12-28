import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import type { Root } from 'react-dom/client'
import type { MemberView, RoleView } from '../serverApi'
import { ALL_LEVEL1_MENU_CODES } from '../../shared/menuPermissionTree'
import { OPERATION_LABELS } from '../../shared/operationPermissions'

const domModule = 'happy-dom'
const { Window } = await import(/* @vite-ignore */ domModule)
const domWindow = new Window({ url: 'http://localhost' })
for (const name of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'HTMLSelectElement', 'Element', 'Node', 'SVGElement', 'Event', 'MouseEvent', 'localStorage', 'sessionStorage']) {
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

const { createRoot } = await import('react-dom/client')
const { default: SystemAdmin } = await import('../SystemAdmin')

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

const baseMembers = (): MemberView[] => [
  makeMember({ id: 'owner-1', name: '朱云初', isOwner: true, roles: [{ id: 'ro', key: 'OWNER', name: '主帐号' }] }),
  makeMember({ id: 'sa-1', name: '超管甲', adminLevel: 'SUPER_ADMIN' }),
  makeMember({ id: 'sa-2', name: '超管乙', adminLevel: 'SUPER_ADMIN' }),
  makeMember({ id: 'na-2', name: '普管乙', adminLevel: 'NORMAL_ADMIN' }),
  makeMember({ id: 'm1', name: '成员甲' })
]

const roleFixture: RoleView[] = [{
  id: 'r1',
  key: 'CUSTOM',
  name: '运营角色',
  isSystem: false,
  permissions: [...ALL_LEVEL1_MENU_CODES],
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

const mount = async () => {
  await act(async () => { root.render(<SystemAdmin onDevRuleTabChange={() => {}} />) })
  await flush()
}

const clickEl = async (el: HTMLElement) => {
  await act(async () => { el.click() })
  await flush()
}

const setInputValue = async (input: HTMLInputElement, value: string) => {
  const setter = Object.getOwnPropertyDescriptor((domWindow as unknown as { HTMLInputElement: { prototype: object } }).HTMLInputElement.prototype, 'value')?.set
  await act(async () => {
    setter?.call(input, value)
    input.dispatchEvent(new (domWindow as unknown as { Event: typeof Event }).Event('input', { bubbles: true }))
  })
  await flush()
}

const setSelectValue = async (select: HTMLSelectElement, value: string) => {
  const proto = (domWindow as unknown as { HTMLSelectElement: { prototype: object } }).HTMLSelectElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
  await act(async () => {
    setter?.call(select, value)
    select.dispatchEvent(new (domWindow as unknown as { Event: typeof Event }).Event('change', { bubbles: true }))
  })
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

const memberRow = (name: string) =>
  Array.from(host.querySelectorAll('tr.sysadmin-member-row')).find(r => r.querySelector('b')?.textContent === name) as HTMLTableRowElement

const rowButton = (name: string, text: string) => findButton(memberRow(name), text)

const editPanelForRow = (name: string) => {
  const next = memberRow(name).nextElementSibling
  return next?.classList.contains('sysadmin-edit-row') ? (next as HTMLTableRowElement) : null
}

const opCheckbox = (panel: HTMLElement, label: string) =>
  (Array.from(panel.querySelectorAll('label.role-check')).find(l => l.textContent?.includes(label))?.querySelector('input[type="checkbox"]')) as HTMLInputElement

beforeEach(() => {
  sessionState.profile = { id: 'owner-1', name: '朱云初', email: '13900000000', isOwner: true, adminLevel: null, permissions: 'ALL', org: { name: '测试组织' } }
  membersData = baseMembers()
  confirmMock = vi.fn<(message?: string) => boolean>().mockReturnValue(true)
  window.confirm = confirmMock

  apiMocks.fetchMembers.mockReset().mockImplementation(async () => membersData.map(m => ({ ...m })))
  apiMocks.fetchRoles.mockReset().mockResolvedValue(roleFixture)
  apiMocks.fetchPendingMembers.mockReset().mockResolvedValue([])
  apiMocks.fetchLinduoTiers.mockReset().mockResolvedValue([])
  apiMocks.fetchAllLinduoChatModels.mockReset().mockResolvedValue([])
  apiMocks.fetchLinduoMemberTier.mockReset().mockImplementation(async (id: string) => ({ memberId: id, tier: null, exceptions: [] }))
  apiMocks.setMemberAdminLevel.mockReset().mockImplementation(async (id: string, level: string | null) => {
    const found = membersData.find(m => m.id === id)!
    return { ...found, adminLevel: level }
  })
  apiMocks.createMember.mockReset().mockImplementation(async (input: { email: string; name: string }) => makeMember({ id: 'new-1', email: input.email, name: input.name }))
  apiMocks.updateMemberPermissions.mockReset().mockResolvedValue(undefined)
  apiMocks.updateMember.mockReset().mockImplementation(async (id: string) => membersData.find(m => m.id === id))
  apiMocks.setLinduoMemberTier.mockReset()
  apiMocks.deleteMember.mockReset()

  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  document.body.innerHTML = ''
})

describe('SystemAdmin 三级管理等级组件门禁', () => {
  it('主帐号可见等级徽章与管理等级下拉；confirm 确认后调用接口并静默刷新，取消则不调', async () => {
    await mount()
    expect(memberRow('超管甲').querySelector('.admin-level-badge')?.textContent).toBe('超级管理员')
    expect(memberRow('普管乙').querySelector('.admin-level-badge')?.textContent).toBe('普通管理员')
    expect(memberRow('成员甲').querySelector('.admin-level-badge')).toBeNull()
    expect(memberRow('朱云初').querySelector('select[aria-label^="管理等级-"]')).toBeNull()
    expect(findButton(memberRow('朱云初'), '修改密码')).toBeTruthy()

    const sel = host.querySelector('select[aria-label="管理等级-成员甲"]') as HTMLSelectElement
    expect(sel).toBeTruthy()

    confirmMock.mockReturnValueOnce(false)
    await setSelectValue(sel, 'NORMAL_ADMIN')
    expect(apiMocks.setMemberAdminLevel).not.toHaveBeenCalled()

    const fetchBefore = apiMocks.fetchMembers.mock.calls.length
    confirmMock.mockReturnValueOnce(true)
    await setSelectValue(sel, 'NORMAL_ADMIN')
    expect(apiMocks.setMemberAdminLevel).toHaveBeenCalledWith('m1', 'NORMAL_ADMIN')
    expect(apiMocks.fetchMembers.mock.calls.length).toBeGreaterThan(fetchBefore)
    expect(confirmMock.mock.calls.at(-1)?.[0]).toContain('普通管理员')
  })

  it('主帐号建号：选普通管理员预填一级菜单并传 adminLevel；普通成员 payload 不带 adminLevel 键', async () => {
    await mount()
    await clickEl(findButton(host, '＋ 新增成员'))
    const form = host.querySelector('.sysadmin-create-form') as HTMLFormElement
    const levelSelect = form.querySelector('select[aria-label="新建成员管理等级"]') as HTMLSelectElement
    expect(levelSelect).toBeTruthy()

    await setInputValue(form.querySelector('input[placeholder="11位手机号"]') as HTMLInputElement, '13712345678')
    await setInputValue(form.querySelector('input[placeholder="成员姓名"]') as HTMLInputElement, '新普管')
    await setInputValue(form.querySelector('input[type="password"]') as HTMLInputElement, 'Passw0rd1')

    await setSelectValue(levelSelect, 'NORMAL_ADMIN')
    const checkedMenus = Array.from(form.querySelectorAll('.menu-perm-level1 input[type="checkbox"]')).filter(c => (c as HTMLInputElement).checked)
    expect(checkedMenus.length).toBeGreaterThanOrEqual(ALL_LEVEL1_MENU_CODES.length)

    await submitForm(form)
    expect(apiMocks.createMember).toHaveBeenCalledTimes(1)
    const firstPayload = apiMocks.createMember.mock.calls[0][0]
    expect(firstPayload.adminLevel).toBe('NORMAL_ADMIN')
    expect(firstPayload.permissions.length).toBeGreaterThan(0)

    await clickEl(findButton(host, '＋ 新增成员'))
    const form2 = host.querySelector('.sysadmin-create-form') as HTMLFormElement
    await setInputValue(form2.querySelector('input[placeholder="11位手机号"]') as HTMLInputElement, '13712345679')
    await setInputValue(form2.querySelector('input[placeholder="成员姓名"]') as HTMLInputElement, '普通员')
    await setInputValue(form2.querySelector('input[type="password"]') as HTMLInputElement, 'Passw0rd1')
    await clickEl(findButton(form2, '使用权限（可多选）') ?? form2.querySelector('.menu-perm-level1 input[type="checkbox"]') as HTMLElement)
    await submitForm(form2)
    expect(apiMocks.createMember).toHaveBeenCalledTimes(2)
    expect('adminLevel' in apiMocks.createMember.mock.calls[1][0]).toBe(false)
  })

  it('超管视角：无管理等级下拉与主帐号「修改密码」；可管普通成员/普通管理员，不可管另一超管', async () => {
    sessionState.profile = {
      id: 'sa-1', name: '超管甲', email: '13700000002', isOwner: false, adminLevel: 'SUPER_ADMIN',
      permissions: [...ALL_LEVEL1_MENU_CODES, 'menu.hq.admin', 'member.manage', 'role.manage', 'store.manage'], org: { name: '测试组织' }
    }
    await mount()
    expect(host.querySelector('select[aria-label^="管理等级-"]')).toBeNull()
    expect(findButton(memberRow('朱云初'), '修改密码')).toBeUndefined()
    expect(memberRow('超管甲').querySelector('.admin-level-badge')?.textContent).toBe('超级管理员')

    for (const name of ['普管乙', '成员甲']) {
      expect(rowButton(name, '编辑').disabled).toBe(false)
      expect(rowButton(name, '禁用').disabled).toBe(false)
      expect(rowButton(name, '删除').disabled).toBe(false)
    }
    expect(rowButton('超管乙', '编辑').disabled).toBe(true)
    expect(rowButton('超管乙', '禁用').disabled).toBe(true)
    expect(rowButton('超管乙', '删除').disabled).toBe(true)
    expect(rowButton('超管乙', 'Linduo 例外').disabled).toBe(true)
    expect((memberRow('超管乙').querySelector('.linduo-tier-select select') as HTMLSelectElement).disabled).toBe(true)

    await clickEl(findButton(host, '＋ 新增成员'))
    expect(host.querySelector('select[aria-label="新建成员管理等级"]')).toBeNull()
  })

  it('普通管理员视角：超管与普通管理员行操作全禁用；普通成员可管且自身未持有操作码不可勾', async () => {
    sessionState.profile = {
      id: 'na-1', name: '普管甲', email: '13700000003', isOwner: false, adminLevel: 'NORMAL_ADMIN',
      permissions: [...ALL_LEVEL1_MENU_CODES, 'menu.hq.admin', 'member.manage'], org: { name: '测试组织' }
    }
    membersData = [makeMember({ id: 'na-1', name: '普管甲', adminLevel: 'NORMAL_ADMIN' }), ...baseMembers()]
    await mount()

    for (const target of ['超管甲', '普管乙']) {
      expect(rowButton(target, '编辑').disabled).toBe(true)
      expect(rowButton(target, '禁用').disabled).toBe(true)
      expect(rowButton(target, '删除').disabled).toBe(true)
      expect(rowButton(target, 'Linduo 例外').disabled).toBe(true)
      expect((memberRow(target).querySelector('.linduo-tier-select select') as HTMLSelectElement).disabled).toBe(true)
    }
    await clickEl(rowButton('超管甲', '编辑'))
    expect(editPanelForRow('超管甲')).toBeNull()

    expect(rowButton('成员甲', '编辑').disabled).toBe(false)
    await clickEl(rowButton('成员甲', '编辑'))
    const panel = editPanelForRow('成员甲')
    expect(panel).toBeTruthy()
    expect(opCheckbox(panel!, OPERATION_LABELS['role.manage']).disabled).toBe(true)
    expect(opCheckbox(panel!, OPERATION_LABELS['store.manage']).disabled).toBe(true)
    expect(opCheckbox(panel!, OPERATION_LABELS['member.manage']).disabled).toBe(false)

    await clickEl(findButton(panel!, '保存修改'))
    expect(apiMocks.updateMemberPermissions).toHaveBeenCalledTimes(1)
    const codes = apiMocks.updateMemberPermissions.mock.calls[0][1] as string[]
    expect(codes).not.toContain('role.manage')
    expect(codes).not.toContain('store.manage')
  })
})
