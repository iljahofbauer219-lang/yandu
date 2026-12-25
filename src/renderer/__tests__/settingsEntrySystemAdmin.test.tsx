import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import SystemAdmin from '../SystemAdmin'

// 顶栏「设置」改跳系统管理页（与 AI 总部卡片同行为）；普通用户进页见个人自助（修改密码），
// 管理员模块页内门禁不放宽；原 Linduo 弹窗入口移模型广场页（按权限分支）。
const appSource = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')
const adminSource = readFileSync(path.resolve(__dirname, '../SystemAdmin.tsx'), 'utf8')
const mallSource = readFileSync(path.resolve(__dirname, '../LinduoModelMallPage.tsx'), 'utf8')

const settingsButton = (() => {
  const start = appSource.indexOf('title="设置"')
  return appSource.slice(start, appSource.indexOf('</button>', start))
})()

describe('顶栏设置入口改跳系统管理', () => {
  it('设置按钮 onClick 跳 system-admin，不再直开 Linduo 弹窗', () => {
    expect(settingsButton).toContain("setPage('system-admin')")
    expect(settingsButton).not.toContain('setLinduoModal')
  })

  it('system-admin 页全员可达（个人自助），可达性复核不再按管理员菜单码踢人', () => {
    expect(appSource).toContain("p === 'system-admin'")
    const reachable = appSource.slice(appSource.indexOf('const pageReachable'), appSource.indexOf('const [page, setPage]'))
    expect(reachable).toContain("p === 'system-admin'")
  })

  it('AI 总部系统管理卡片仍仅管理员可见（入口收口不放宽卡片）', () => {
    expect(appSource).toContain("hasPermission(profile,'menu.hq.admin')&&<div className=\"ai-crossborder-card clickable\" onClick={()=>setPage('system-admin')}")
  })

  it('模型广场页接 onOpenLinduo，弹窗状态仍由 App 持有', () => {
    expect(appSource).toContain('onOpenLinduo={mode => setLinduoModal(mode)}')
  })
})

describe('模型广场页 Linduo 入口', () => {
  it('声明 onOpenLinduo prop 并按 member.manage 分支文案', () => {
    expect(mallSource).toContain("onOpenLinduo: (mode: 'assignment' | 'preference') => void")
    expect(mallSource).toContain("hasPermission(profile, 'member.manage')")
    expect(mallSource).toContain('模型分配')
    expect(mallSource).toContain('个人偏好')
  })
})

describe('系统管理页个人自助分流', () => {
  it('默认导出按 menu.hq.admin 分流 AdminConsole / PersonalSelfService', () => {
    expect(adminSource).toContain("const isAdmin = hasPermission(profile, 'menu.hq.admin')")
    expect(adminSource).toContain('isAdmin ? <AdminConsole onDevRuleTabChange={onDevRuleTabChange} /> : <PersonalSelfService />')
    expect(adminSource).toContain('function PersonalSelfService()')
    expect(adminSource).toContain('await changePassword(oldPassword, newPassword)')
  })
})

const h = vi.hoisted(() => {
  const state: { profile: Record<string, unknown> | null } = { profile: null }
  return { state }
})
vi.mock('../SessionGate', () => ({ useSession: () => ({ profile: h.state.profile }) }))
vi.mock('../serverApi', () => {
  const empty = vi.fn(async () => [])
  return {
    hasPermission: (p: { isOwner?: boolean; permissions?: string[] | 'ALL' } | null, code: string) =>
      !!p && (p.isOwner === true || p.permissions === 'ALL' || (Array.isArray(p.permissions) && p.permissions.includes(code))),
    changePassword: vi.fn(async () => undefined),
    ApiError: class ApiError extends Error {},
    approveMember: empty,
    createMember: empty,
    deleteMember: empty,
    fetchLinduoTiers: empty,
    fetchMembers: empty,
    fetchPendingMembers: empty,
    fetchRoles: empty,
    rejectMember: empty,
    resetMemberPassword: empty,
    setLinduoMemberTier: empty,
    updateMember: empty,
    updateMemberPermissions: empty,
    fetchAllLinduoChatModels: empty,
    fetchLinduoMemberTier: vi.fn(async () => ({ tier: null })),
    revokeLinduoException: empty,
    setLinduoException: empty,
  }
})

describe('系统管理页双角色渲染', () => {
  it('普通用户见个人自助与修改密码，不见成员管理栏目', () => {
    h.state.profile = { name: '张三', email: '13800000000', isOwner: false, permissions: ['menu.collect'] }
    const html = renderToStaticMarkup(<SystemAdmin />)
    expect(html).toContain('个人自助')
    expect(html).toContain('修改密码')
    expect(html).toContain('确认新密码')
    expect(html).not.toContain('成员管理')
  })

  it('管理员仍见成员管理等管理栏目，不见个人自助版', () => {
    h.state.profile = { name: '主帐号', email: '13900000000', isOwner: true, permissions: [] }
    const html = renderToStaticMarkup(<SystemAdmin />)
    expect(html).toContain('成员管理')
    expect(html).toContain('注册审核')
    expect(html).not.toContain('个人自助')
  })
})