import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../../app.js'
import { DevEchoSmsSender } from '../../sms/sender.js'
import { startTestDb } from '../../test/pgHarness.js'

let db: Awaited<ReturnType<typeof startTestDb>>
let app: FastifyInstance
let sms: DevEchoSmsSender
let adminToken = ''
let userToken = ''
let userPhone = '13800138002'

async function registerAndLogin(phone: string, password: string) {
  await app.inject({ method: 'POST', url: '/api/v1/auth/sms-code', payload: { phone, scene: 'REGISTER' } })
  const code = sms.lastSent.at(-1)!.code
  const res = await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload: { phone, code, password } })
  expect(res.statusCode).toBe(200)
  return res.json().token as string
}

beforeAll(async () => {
  db = await startTestDb()
  sms = new DevEchoSmsSender()
  app = await buildApp({
    config: {
      DATABASE_URL: db.databaseUrl,
      HOST: '127.0.0.1',
      PORT: 8790,
      JWT_SECRET: 'test-secret-0123456789abcdef',
      JWT_EXPIRES_IN: '7d',
      NODE_ENV: 'test',
      ALIYUN_SMS_ACCESS_KEY_ID: '',
      ALIYUN_SMS_ACCESS_KEY_SECRET: '',
      ALIYUN_SMS_SIGN_NAME: '',
      ALIYUN_SMS_TEMPLATE_CODE: '',
    },
    prisma: db.prisma,
    smsSender: sms,
  })
  await app.ready()
  adminToken = await (await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: '13800000001', password: 'Admin12345!' } })).json().token
  userToken = await registerAndLogin(userPhone, 'UserPass123!')
})

afterAll(async () => {
  await app.close()
  await db.close()
})

describe('admin CMS, permissions and submission review', () => {
  it('admin manually creates category and site (no AI, approved immediately), public nav exposes it', async () => {
    const catRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/categories',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { kind: 'TOOL', name: '手工工具栏', sort: 50 },
    })
    expect(catRes.statusCode).toBe(201)
    const categoryId = catRes.json().category.id as string

    const siteRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/sites',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { categoryId, name: '手工站点A', url: 'https://example.com/a', desc: '管理员手工录入', sort: 1 },
    })
    expect(siteRes.statusCode).toBe(201)
    expect(siteRes.json().site.origin).toBe('ADMIN')
    expect(siteRes.json().site.status).toBe('APPROVED')

    const pub = await app.inject({ method: 'GET', url: '/api/v1/public/nav' })
    const found = pub.json().categories.find((c: { id: string }) => c.id === categoryId)
    expect(found.sites.some((s: { name: string }) => s.name === '手工站点A')).toBe(true)

    // 普通用户不能访问后台用户/分栏接口
    const forbidden = await app.inject({ method: 'GET', url: '/api/v1/admin/users', headers: { authorization: `Bearer ${userToken}` } })
    expect(forbidden.statusCode).toBe(403)

    // 非空分栏禁止直接删除
    const siteId = siteRes.json().site.id as string
    expect((await app.inject({ method: 'DELETE', url: `/api/v1/admin/categories/${categoryId}`, headers: { authorization: `Bearer ${adminToken}` } })).statusCode).toBe(400)
    expect((await app.inject({ method: 'DELETE', url: `/api/v1/admin/sites/${siteId}`, headers: { authorization: `Bearer ${adminToken}` } })).statusCode).toBe(200)
    expect((await app.inject({ method: 'DELETE', url: `/api/v1/admin/categories/${categoryId}`, headers: { authorization: `Bearer ${adminToken}` } })).statusCode).toBe(200)
  })

  it('user submits URL -> PENDING (hidden from public) -> review queue -> reject/approve with audit note', async () => {
    const cats = await db.prisma.navCategory.create({ data: { code: 'tool-review', name: '投稿分栏', kind: 'TOOL', sort: 1 } })

    const unauth = await app.inject({ method: 'POST', url: '/api/v1/submissions', payload: { categoryId: cats.id, name: 'X', url: 'https://x.com' } })
    expect(unauth.statusCode).toBe(401)

    const badUrl = await app.inject({
      method: 'POST',
      url: '/api/v1/submissions',
      headers: { authorization: `Bearer ${userToken}` },
      payload: { categoryId: cats.id, name: '恶意脚本', url: 'javascript:alert(1)' },
    })
    expect(badUrl.statusCode).toBe(400)

    const sub1 = await app.inject({
      method: 'POST',
      url: '/api/v1/submissions',
      headers: { authorization: `Bearer ${userToken}` },
      payload: { categoryId: cats.id, name: '用户投稿1', url: 'https://user1.example.com', desc: '投稿说明' },
    })
    expect(sub1.statusCode).toBe(201)
    expect(sub1.json().submission.status).toBe('PENDING')
    const sub1Id = sub1.json().submission.id as string

    // 待审核内容不出现在公开导航
    const pubBefore = await app.inject({ method: 'GET', url: '/api/v1/public/nav' })
    const catBefore = pubBefore.json().categories.find((c: { id: string }) => c.id === cats.id)
    expect(catBefore.sites.length).toBe(0)

    // 队列出现在后台
    const queue = await app.inject({ method: 'GET', url: '/api/v1/admin/submissions', headers: { authorization: `Bearer ${adminToken}` } })
    expect(queue.json().submissions.some((s: { id: string }) => s.id === sub1Id)).toBe(true)

    // 驳回必须填意见
    const noNote = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/submissions/${sub1Id}/review`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { decision: 'REJECTED', reviewNote: '' },
    })
    expect(noNote.statusCode).toBe(400)
    const rej = await app.inject({
      method: 'POST',
      url: `/api/v1/admin/submissions/${sub1Id}/review`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { decision: 'REJECTED', reviewNote: '描述太简单' },
    })
    expect(rej.statusCode).toBe(200)
    expect(rej.json().submission.status).toBe('REJECTED')

    // 第二个投稿审核通过并公开可见
    await app.inject({
      method: 'POST',
      url: '/api/v1/submissions',
      headers: { authorization: `Bearer ${userToken}` },
      payload: { categoryId: cats.id, name: '用户投稿2', url: 'https://user2.example.com' },
    })
    const subsMine = await app.inject({ method: 'GET', url: '/api/v1/submissions/mine', headers: { authorization: `Bearer ${userToken}` } })
    const s2 = subsMine.json().submissions.find((s: { name: string }) => s.name === '用户投稿2')
    await app.inject({
      method: 'POST',
      url: `/api/v1/admin/submissions/${s2.id}/review`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { decision: 'APPROVED', reviewNote: '' },
    })
    const pubAfter = await app.inject({ method: 'GET', url: '/api/v1/public/nav' })
    const catAfter = pubAfter.json().categories.find((c: { id: string }) => c.id === cats.id)
    expect(catAfter.sites.map((s: { name: string }) => s.name)).toEqual(['用户投稿2'])
    expect(catAfter.sites.map((s: { name: string }) => s.name)).not.toContain('用户投稿1')
  })

  it('manages roles & user role assignment with backend enforcement and account disable', async () => {
    const roleRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/roles',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { code: 'EDITOR', name: '内容编辑', description: '只发内容', permissionCodes: ['content:manage'] },
    })
    expect(roleRes.statusCode).toBe(201)
    const editorRoleId = roleRes.json().role.id as string

    // 锁定超管角色权限修改
    const rolesList = await app.inject({ method: 'GET', url: '/api/v1/admin/roles', headers: { authorization: `Bearer ${adminToken}` } })
    const superRole = rolesList.json().roles.find((r: { code: string }) => r.code === 'SUPER_ADMIN')
    const lockRes = await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/roles/${superRole.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { permissionCodes: [] },
    })
    expect(lockRes.statusCode).toBe(400)
    expect((await app.inject({ method: 'DELETE', url: `/api/v1/admin/roles/${superRole.id}`, headers: { authorization: `Bearer ${adminToken}` } })).statusCode).toBe(400)

    // 创建普通角色用户（仅 content:manage，无 user:manage），再改派角色
    const opPhone = '13800138003'
    await registerAndLogin(opPhone, 'OpPass12345!')
    const opUser = await db.prisma.user.findUniqueOrThrow({ where: { phone: opPhone } })
    await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/users/${opUser.id}/roles`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { roleIds: [editorRoleId] },
    })
    const opLogin = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: opPhone, password: 'OpPass12345!' } })
    const opToken = opLogin.json().token as string
    expect(opLogin.json().user.permissions).toContain('content:manage')
    expect(opLogin.json().user.permissions).not.toContain('user:manage')
    expect((await app.inject({ method: 'GET', url: '/api/v1/admin/users', headers: { authorization: `Bearer ${opToken}` } })).statusCode).toBe(403)

    // 停用用户后旧 token 立即失效
    const adminId = db.prisma.user.findUnique({ where: { phone: '13800000001' } })
    const meAdmin = (await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${adminToken}` } })).json().user
    expect((await app.inject({ method: 'PATCH', url: `/api/v1/admin/users/${meAdmin.id}/status`, headers: { authorization: `Bearer ${adminToken}` }, payload: { status: 'DISABLED' } })).statusCode).toBe(400)
    expect(adminId).toBeTruthy()

    await app.inject({
      method: 'PATCH',
      url: `/api/v1/admin/users/${opUser.id}/status`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { status: 'DISABLED' },
    })
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${opToken}` } })).statusCode).toBe(401)
  })
  it('paginates deterministically when sort and createdAt tie (sites and users)', async () => {
    const stamp = new Date('2026-01-02T03:04:05.000Z')
    const catRes = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/categories',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { kind: 'TOOL', code: 'tie-sort-cat', name: '同分排序测试栏', sort: 77 },
    })
    expect(catRes.statusCode).toBe(201)
    const categoryId = catRes.json().category.id as string
    await db.prisma.navSite.createMany({
      data: Array.from({ length: 12 }, (_, i) => ({
        categoryId, name: `同分站点${i}`, url: `https://tie-${i}.example.com`, sort: 0, createdAt: stamp,
      })),
    })
    const createdSites = await db.prisma.navSite.findMany({ where: { categoryId } })
    const expectedIds = createdSites.map((s) => s.id).sort()

    const gotIds: string[] = []
    for (let page = 1; page <= 3; page++) {
      const r = await app.inject({
        method: 'GET',
        url: `/api/v1/admin/sites?categoryId=${categoryId}&page=${page}&pageSize=4`,
        headers: { authorization: `Bearer ${adminToken}` },
      })
      expect(r.statusCode).toBe(200)
      gotIds.push(...r.json().sites.map((s: { id: string }) => s.id))
    }
    expect(gotIds).toEqual(expectedIds)
    expect(new Set(gotIds).size).toBe(12)

    const uStamp = new Date('2026-01-03T03:04:05.000Z')
    await db.prisma.user.createMany({
      data: Array.from({ length: 8 }, (_, i) => ({
        phone: `13977${String(100000 + i).slice(1)}`,
        passwordHash: 'x',
        nickname: '同时间用户',
        createdAt: uStamp,
      })),
    })
    const createdUsers = await db.prisma.user.findMany({ where: { nickname: '同时间用户' } })
    const expectedUserIds = createdUsers.map((u) => u.id).sort()
    const gotUserIds: string[] = []
    for (let page = 1; page <= 2; page++) {
      const r = await app.inject({
        method: 'GET',
        url: `/api/v1/admin/users?keyword=13977&page=${page}&pageSize=5`,
        headers: { authorization: `Bearer ${adminToken}` },
      })
      expect(r.statusCode).toBe(200)
      gotUserIds.push(...r.json().users.map((u: { id: string }) => u.id))
    }
    expect(gotUserIds).toEqual(expectedUserIds)
  })

  it('admin manually creates user without SMS, user logs in immediately, validates input and permissions', async () => {
    const plainToken = await registerAndLogin('13800139991', 'PlainPass123!')
    expect((await app.inject({
      method: 'POST', url: '/api/v1/admin/users',
      headers: { authorization: `Bearer ${plainToken}` },
      payload: { phone: '13866660001', password: 'InitPass123!' },
    })).statusCode).toBe(403)

    const invalidPhone = await app.inject({
      method: 'POST', url: '/api/v1/admin/users',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone: '12345', password: 'InitPass123!' },
    })
    expect(invalidPhone.statusCode).toBe(400)

    const shortPass = await app.inject({
      method: 'POST', url: '/api/v1/admin/users',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone: '13866660001', password: '123' },
    })
    expect(shortPass.statusCode).toBe(400)

    const badRole = await app.inject({
      method: 'POST', url: '/api/v1/admin/users',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone: '13866660001', password: 'InitPass123!', roleIds: ['no-such-role-id'] },
    })
    expect(badRole.statusCode).toBe(400)

    const created = await app.inject({
      method: 'POST', url: '/api/v1/admin/users',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone: '13866660001', password: 'InitPass123!', nickname: '  手工开通用户  ' },
    })
    expect(created.statusCode).toBe(201)
    const u = created.json().user
    expect(u.phone).toBe('13866660001')
    expect(u.nickname).toBe('手工开通用户')
    expect(u.status).toBe('ACTIVE')
    expect(u.roles.map((r: { code: string }) => r.code)).toContain('USER')
    expect(u.passwordHash).toBeUndefined()

    const dup = await app.inject({
      method: 'POST', url: '/api/v1/admin/users',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone: '13866660001', password: 'InitPass123!' },
    })
    expect(dup.statusCode).toBe(409)

    const login = await app.inject({
      method: 'POST', url: '/api/v1/auth/login',
      payload: { phone: '13866660001', password: 'InitPass123!' },
    })
    expect(login.statusCode).toBe(200)
    expect(login.json().user.phone).toBe('13866660001')

    const audits = await db.prisma.auditLog.findMany({ where: { action: 'user.create', targetId: u.id } })
    expect(audits.length).toBe(1)
    expect(JSON.stringify(audits[0].detail)).not.toContain('InitPass123!')
  })

  it('admin resets user password without SMS, revokes old sessions and requires new password', async () => {
    const plainToken = await registerAndLogin('13800139992', 'PlainPass123!')
    const created = await app.inject({
      method: 'POST', url: '/api/v1/admin/users',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone: '13866660002', password: 'OldPass123!' },
    })
    expect(created.statusCode).toBe(201)
    const targetId = created.json().user.id as string
    expect(created.json().user.nickname).toBeTruthy()

    expect((await app.inject({
      method: 'POST', url: `/api/v1/admin/users/${targetId}/reset-password`,
      headers: { authorization: `Bearer ${plainToken}` },
      payload: { newPassword: 'NewPass456!' },
    })).statusCode).toBe(403)

    const loginOld = await app.inject({
      method: 'POST', url: '/api/v1/auth/login',
      payload: { phone: '13866660002', password: 'OldPass123!' },
    })
    expect(loginOld.statusCode).toBe(200)
    const oldToken = loginOld.json().token as string

    expect((await app.inject({
      method: 'POST', url: `/api/v1/admin/users/${targetId}/reset-password`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { newPassword: 'short' },
    })).statusCode).toBe(400)

    expect((await app.inject({
      method: 'POST', url: '/api/v1/admin/users/nonexistent-user-id/reset-password',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { newPassword: 'NewPass456!' },
    })).statusCode).toBe(404)

    const reset = await app.inject({
      method: 'POST', url: `/api/v1/admin/users/${targetId}/reset-password`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { newPassword: 'NewPass456!' },
    })
    expect(reset.statusCode).toBe(200)
    expect(reset.json().ok).toBe(true)

    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${oldToken}` } })).statusCode).toBe(401)
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: '13866660002', password: 'OldPass123!' } })).statusCode).toBe(401)
    const newLogin = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: '13866660002', password: 'NewPass456!' } })
    expect(newLogin.statusCode).toBe(200)

    const audits = await db.prisma.auditLog.findMany({ where: { action: 'user.password.reset', targetId } })
    expect(audits.length).toBe(1)
    expect(JSON.stringify(audits[0].detail)).not.toContain('NewPass456!')
  })

  it('blocks non-super user:manage operators from granting SUPER_ADMIN or touching super admin accounts', async () => {
    const rolesList = await app.inject({ method: 'GET', url: '/api/v1/admin/roles', headers: { authorization: `Bearer ${adminToken}` } })
    const superRoleId = rolesList.json().roles.find((r: { code: string }) => r.code === 'SUPER_ADMIN').id as string
    const normalRoleId = rolesList.json().roles.find((r: { code: string }) => r.code === 'USER').id as string

    const mgrRole = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/roles',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { code: 'USER_MGR_ONLY', name: '仅用户开通管理员', permissionCodes: ['user:manage'] },
    })
    expect(mgrRole.statusCode).toBe(201)
    const mgrRoleId = mgrRole.json().role.id as string

    const targetSuper = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/users',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone: '13866661001', password: 'SuperOrig123!', roleIds: [superRoleId] },
    })
    expect(targetSuper.statusCode).toBe(201)
    const targetSuperId = targetSuper.json().user.id as string

    const opCreated = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/users',
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone: '13866661002', password: 'OpManage123!', roleIds: [mgrRoleId] },
    })
    expect(opCreated.statusCode).toBe(201)
    const opUserId = opCreated.json().user.id as string
    const opToken = (await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: '13866661002', password: 'OpManage123!' } })).json().token as string
    const opH = { authorization: `Bearer ${opToken}` }

    const selfPromote = await app.inject({ method: 'PUT', url: `/api/v1/admin/users/${opUserId}/roles`, headers: opH, payload: { roleIds: [mgrRoleId, superRoleId] } })
    expect(selfPromote.statusCode).toBe(403)

    const createSuper = await app.inject({
      method: 'POST', url: '/api/v1/admin/users', headers: opH,
      payload: { phone: '13866661003', password: 'CreateSuper123!', roleIds: [superRoleId] },
    })
    expect(createSuper.statusCode).toBe(403)

    const resetSuper = await app.inject({ method: 'POST', url: `/api/v1/admin/users/${targetSuperId}/reset-password`, headers: opH, payload: { newPassword: 'HijackPass123!' } })
    expect(resetSuper.statusCode).toBe(403)

    const disableSuper = await app.inject({ method: 'PATCH', url: `/api/v1/admin/users/${targetSuperId}/status`, headers: opH, payload: { status: 'DISABLED' } })
    expect(disableSuper.statusCode).toBe(403)

    const stripSuper = await app.inject({ method: 'PUT', url: `/api/v1/admin/users/${targetSuperId}/roles`, headers: opH, payload: { roleIds: [normalRoleId] } })
    expect(stripSuper.statusCode).toBe(403)

    const targetMe = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: opH })
    expect(targetMe.json().user.roles).not.toContain('SUPER_ADMIN')
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: '13866661003', password: 'CreateSuper123!' } })).statusCode).toBe(401)
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: '13866661001', password: 'SuperOrig123!' } })).statusCode).toBe(200)

    const normalUser = await app.inject({
      method: 'POST', url: '/api/v1/admin/users', headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone: '13866661004', password: 'NormalPass123!', roleIds: [] },
    })
    const normalUserId = normalUser.json().user.id as string
    expect((await app.inject({ method: 'PUT', url: `/api/v1/admin/users/${normalUserId}/roles`, headers: opH, payload: { roleIds: [normalRoleId] } })).statusCode).toBe(200)
    expect((await app.inject({ method: 'PATCH', url: `/api/v1/admin/users/${normalUserId}/status`, headers: opH, payload: { status: 'DISABLED' } })).statusCode).toBe(200)
    expect((await app.inject({ method: 'POST', url: `/api/v1/admin/users/${normalUserId}/reset-password`, headers: opH, payload: { newPassword: 'ResetNormal123!' } })).statusCode).toBe(200)

    expect((await app.inject({ method: 'PATCH', url: `/api/v1/admin/users/${targetSuperId}/status`, headers: { authorization: `Bearer ${adminToken}` }, payload: { status: 'ACTIVE' } })).statusCode).toBe(200)
    expect((await app.inject({ method: 'PUT', url: `/api/v1/admin/users/${normalUserId}/roles`, headers: { authorization: `Bearer ${adminToken}` }, payload: { roleIds: [superRoleId] } })).statusCode).toBe(200)
  })

  it('enforces submission rate limit, duplicate active URL rejection per category, and writes submission.create audit', async () => {
    const catA = await db.prisma.navCategory.create({ data: { code: 'sub-guard-a', name: '投稿防刷A栏', kind: 'TOOL', sort: 61 } })
    const catB = await db.prisma.navCategory.create({ data: { code: 'sub-guard-b', name: '投稿防刷B栏', kind: 'TOOL', sort: 62 } })

    const token1 = await registerAndLogin('13866662001', 'SubPass123!')
    const h1 = { authorization: `Bearer ${token1}` }
    const s1 = await app.inject({ method: 'POST', url: '/api/v1/submissions', headers: h1, payload: { categoryId: catA.id, name: '投稿甲', url: 'https://dup-check.example.com' } })
    expect(s1.statusCode).toBe(201)

    const dup = await app.inject({ method: 'POST', url: '/api/v1/submissions', headers: h1, payload: { categoryId: catA.id, name: '投稿甲换名', url: 'https://dup-check.example.com' } })
    expect(dup.statusCode).toBe(409)

    const otherCat = await app.inject({ method: 'POST', url: '/api/v1/submissions', headers: h1, payload: { categoryId: catB.id, name: '跨栏同名网址', url: 'https://dup-check.example.com' } })
    expect(otherCat.statusCode).toBe(201)

    await app.inject({
      method: 'POST',
      url: `/api/v1/admin/submissions/${s1.json().submission.id}/review`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { decision: 'REJECTED', reviewNote: '测试驳回后可重投' },
    })
    const afterReject = await app.inject({ method: 'POST', url: '/api/v1/submissions', headers: h1, payload: { categoryId: catA.id, name: '驳回后重投', url: 'https://dup-check.example.com' } })
    expect(afterReject.statusCode).toBe(201)

    const audit = await db.prisma.auditLog.findFirst({ where: { action: 'submission.create', targetId: s1.json().submission.id } })
    expect(audit).toBeTruthy()
    expect((audit!.detail as Record<string, unknown>).url).toBe('https://dup-check.example.com')
    expect(JSON.stringify(audit!.detail)).not.toContain('SubPass123!')

    const token2 = await registerAndLogin('13866662002', 'SubPass123!')
    const h2 = { authorization: `Bearer ${token2}` }
    for (let i = 0; i < 10; i++) {
      const r = await app.inject({ method: 'POST', url: '/api/v1/submissions', headers: h2, payload: { categoryId: catA.id, name: `限流样本${i}`, url: `https://limit-${i}.example.com` } })
      expect(r.statusCode).toBe(201)
    }
    const eleventh = await app.inject({ method: 'POST', url: '/api/v1/submissions', headers: h2, payload: { categoryId: catA.id, name: '限流第11次', url: 'https://limit-10.example.com' } })
    expect(eleventh.statusCode).toBe(429)
    expect(eleventh.json().retryAfterSec).toBeGreaterThan(0)
  })

  it('writes audit logs for self-service register, change-password, sms reset-password, and course update/delete without secrets', async () => {
    const phone = '13866663001'
    const regToken = await registerAndLogin(phone, 'InitPass123!')
    const me = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${regToken}` } })
    const uid = me.json().user.id as string

    const regAudit = await db.prisma.auditLog.findFirst({ where: { action: 'user.register', targetId: uid } })
    expect(regAudit).toBeTruthy()
    expect(regAudit!.actorId).toBe(uid)

    const changed = await app.inject({
      method: 'POST', url: '/api/v1/auth/change-password', headers: { authorization: `Bearer ${regToken}` },
      payload: { oldPassword: 'InitPass123!', newPassword: 'ChangedPass456!' },
    })
    expect(changed.statusCode).toBe(200)
    const cpAudit = await db.prisma.auditLog.findFirst({ where: { action: 'user.password.change', targetId: uid } })
    expect(cpAudit).toBeTruthy()
    expect(cpAudit!.actorId).toBe(uid)
    expect(JSON.stringify(cpAudit!.detail)).not.toContain('InitPass123!')
    expect(JSON.stringify(cpAudit!.detail)).not.toContain('ChangedPass456!')

    await app.inject({ method: 'POST', url: '/api/v1/auth/sms-code', payload: { phone, scene: 'RESET_PASSWORD' } })
    const code = sms.lastSent.at(-1)!.code
    const resetRes = await app.inject({ method: 'POST', url: '/api/v1/auth/reset-password', payload: { phone, code, password: 'SmsReset789!' } })
    expect(resetRes.statusCode).toBe(200)
    const smsResetAudits = await db.prisma.auditLog.findMany({ where: { action: 'user.password.reset', targetId: uid } })
    expect(smsResetAudits.length).toBe(1)
    expect((smsResetAudits[0].detail as Record<string, unknown>).via).toBe('sms')
    expect(JSON.stringify(smsResetAudits[0].detail)).not.toContain('SmsReset789!')

    const course = await app.inject({
      method: 'POST', url: '/api/v1/admin/content/courses', headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        title: '审计课程原标题', summary: '', level: '入门', category: '平台运营', isFree: true, priceCents: 0, status: 'DRAFT', sort: 1,
        lessons: [{ title: '第1课', videoUrl: 'https://example.com/l1.mp4', isFree: true, content: '<p>讲义</p>', durationSec: 30, sort: 0 }],
      },
    })
    expect(course.statusCode).toBe(201)
    const cid = course.json().course.id as string

    const upd = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/content/courses/${cid}`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { title: '审计课程新标题', status: 'PUBLISHED' },
    })
    expect(upd.statusCode).toBe(200)
    const updAudit = await db.prisma.auditLog.findFirst({ where: { action: 'course.update', targetId: cid } })
    expect(updAudit).toBeTruthy()
    expect(updAudit!.actorId).toBeTruthy()

    const del = await app.inject({ method: 'DELETE', url: `/api/v1/admin/content/courses/${cid}`, headers: { authorization: `Bearer ${adminToken}` } })
    expect(del.statusCode).toBe(200)
    const delAudit = await db.prisma.auditLog.findFirst({ where: { action: 'course.delete', targetId: cid } })
    expect(delAudit).toBeTruthy()
    expect(JSON.stringify(delAudit!.detail)).not.toContain('passwordHash')
  })

  it('records identifiable detail (phone/before-after roles/via/title) for admin and content audits', async () => {
    const phone = '13877770091'
    const created = await app.inject({
      method: 'POST', url: '/api/v1/admin/users', headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone, password: 'UserPass123!', nickname: '审计定位用户' },
    })
    expect(created.statusCode).toBe(201)
    const uid = created.json().user.id as string

    const disable = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/users/${uid}/status`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { status: 'DISABLED' },
    })
    expect(disable.statusCode).toBe(200)
    const disableAudit = await db.prisma.auditLog.findFirst({ where: { action: 'user.disable', targetId: uid } })
    expect(disableAudit).toBeTruthy()
    expect(disableAudit!.detail).toMatchObject({ phone, status: 'DISABLED' })
    expect(JSON.stringify(disableAudit!.detail)).not.toContain('passwordHash')

    const enable = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/users/${uid}/status`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { status: 'ACTIVE' },
    })
    expect(enable.statusCode).toBe(200)
    const enableAudit = await db.prisma.auditLog.findFirst({ where: { action: 'user.enable', targetId: uid } })
    expect(enableAudit!.detail).toMatchObject({ phone, status: 'ACTIVE' })

    const roles = await db.prisma.role.findMany({ where: { code: { in: ['USER', 'ADMIN'] } } })
    const userRole = roles.find((r) => r.code === 'USER')!
    const adminRole = roles.find((r) => r.code === 'ADMIN')!
    const putUserRole = await app.inject({
      method: 'PUT', url: `/api/v1/admin/users/${uid}/roles`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { roleIds: [userRole.id] },
    })
    expect(putUserRole.statusCode).toBe(200)
    const putAdminRole = await app.inject({
      method: 'PUT', url: `/api/v1/admin/users/${uid}/roles`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { roleIds: [adminRole.id] },
    })
    expect(putAdminRole.statusCode).toBe(200)
    const roleAudits = await db.prisma.auditLog.findMany({ where: { action: 'user.roles.update', targetId: uid }, orderBy: { createdAt: 'asc' } })
    expect(roleAudits.length).toBe(2)
    expect(roleAudits[1].detail).toMatchObject({ phone, beforeRoleCodes: ['USER'], roleCodes: ['ADMIN'] })

    const resetPw = await app.inject({
      method: 'POST', url: `/api/v1/admin/users/${uid}/reset-password`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { newPassword: 'AdminNewPass999!' },
    })
    expect(resetPw.statusCode).toBe(200)
    const resetAudit = await db.prisma.auditLog.findFirst({ where: { action: 'user.password.reset', targetId: uid } })
    expect(resetAudit).toBeTruthy()
    expect(resetAudit!.detail).toMatchObject({ via: 'admin', phone })
    expect(JSON.stringify(resetAudit!.detail)).not.toContain('AdminNewPass999!')

    const artTitle = '审计定位文章原标题'
    const artTitle2 = '审计定位文章新标题'
    const art = await app.inject({
      method: 'POST', url: '/api/v1/admin/content/articles', headers: { authorization: `Bearer ${adminToken}` },
      payload: { category: 'LEARN', title: artTitle, contentHtml: '<p>审计定位正文</p>', status: 'DRAFT' },
    })
    expect(art.statusCode).toBe(201)
    const artId = art.json().article.id as string
    const artCreateAudit = await db.prisma.auditLog.findFirst({ where: { action: 'article.create', targetId: artId } })
    expect(artCreateAudit?.detail).toMatchObject({ title: artTitle, status: 'DRAFT' })

    const artPatch = await app.inject({
      method: 'PATCH', url: `/api/v1/admin/content/articles/${artId}`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { title: artTitle2 },
    })
    expect(artPatch.statusCode).toBe(200)
    const artUpdAudit = await db.prisma.auditLog.findFirst({ where: { action: 'article.update', targetId: artId } })
    expect(artUpdAudit?.detail).toMatchObject({ title: artTitle2 })

    const courseTitle = '审计定位课程标题'
    const course = await app.inject({
      method: 'POST', url: '/api/v1/admin/content/courses', headers: { authorization: `Bearer ${adminToken}` },
      payload: { title: courseTitle, isFree: true, priceCents: 0, status: 'DRAFT', lessons: [] },
    })
    expect(course.statusCode).toBe(201)
    const cid = course.json().course.id as string
    const courseCreateAudit = await db.prisma.auditLog.findFirst({ where: { action: 'course.create', targetId: cid } })
    expect(courseCreateAudit?.detail).toMatchObject({ title: courseTitle })
  })

  it('orders public nav categories and sites by (sort, id) when sort ties, plus admin categories/roles id fallback', async () => {
    const catIdsDesc = ['zz_tie_cat_05', 'zz_tie_cat_04', 'zz_tie_cat_03', 'zz_tie_cat_02', 'zz_tie_cat_01']
    for (const id of catIdsDesc) {
      await db.prisma.navCategory.create({
        data: { id, code: `tie-cat-${id.slice(-2)}`, name: `同分测试分栏 ${id}`, kind: 'TOOL', sort: 54322, enabled: true },
      })
    }
    const siteIdsDesc = ['zz_tie_site_05', 'zz_tie_site_04', 'zz_tie_site_03', 'zz_tie_site_02', 'zz_tie_site_01']
    // name 字典序故意与 id 升序相反，确保走 (categoryId, name) 索引扫描或堆扫描时自然顺序都不是 id 升序
    const siteNames: Record<string, string> = {
      zz_tie_site_01: '同分站点-zz-01', zz_tie_site_02: '同分站点-yy-02', zz_tie_site_03: '同分站点-xx-03',
      zz_tie_site_04: '同分站点-ww-04', zz_tie_site_05: '同分站点-vv-05',
    }
    for (const id of siteIdsDesc) {
      await db.prisma.navSite.create({
        data: {
          id, categoryId: 'zz_tie_cat_05', name: siteNames[id], url: `https://tie-nav.example.com/${id.slice(-2)}`,
          href: `https://tie-nav.example.com/${id.slice(-2)}`, status: 'APPROVED', origin: 'ADMIN', sort: 77,
        },
      })
    }

    // 前置准备：通过逆序 update 把元组新版本写到堆尾，使无 orderBy 的自然返回顺序与 id 升序不同
    const expectedCatIds = [...catIdsDesc].sort()
    let physCatIds: string[] = []
    for (let attempt = 0; attempt < 20; attempt++) {
      const order = attempt % 2 === 0 ? catIdsDesc : [...catIdsDesc].reverse()
      for (const id of order) {
        await db.prisma.navCategory.update({ where: { id }, data: { name: `同分测试分栏 ${id} #${attempt}` } })
      }
      const physCats = await db.prisma.navCategory.findMany({ where: { sort: 54322 }, select: { id: true } })
      physCatIds = physCats.map((c) => c.id)
      if (physCatIds.join(',') !== expectedCatIds.join(',')) break
    }
    expect(physCatIds).toHaveLength(5)
    expect([...physCatIds].sort()).toEqual(expectedCatIds)
    expect(physCatIds).not.toEqual(expectedCatIds)

    const expectedSiteIds = [...siteIdsDesc].sort()
    let physSiteIds: string[] = []
    for (let attempt = 0; attempt < 20; attempt++) {
      const order = attempt % 2 === 0 ? siteIdsDesc : [...siteIdsDesc].reverse()
      for (const id of order) {
        await db.prisma.navSite.update({ where: { id }, data: { desc: `同分测试说明 #${attempt}` } })
      }
      const physSites = await db.prisma.navSite.findMany({ where: { categoryId: 'zz_tie_cat_05', status: 'APPROVED', sort: 77 }, select: { id: true } })
      physSiteIds = physSites.map((s) => s.id)
      if (physSiteIds.join(',') !== expectedSiteIds.join(',')) break
    }
    expect(physSiteIds).toHaveLength(5)
    expect([...physSiteIds].sort()).toEqual(expectedSiteIds)
    expect(physSiteIds).not.toEqual(expectedSiteIds)

    const pub = await app.inject({ method: 'GET', url: '/api/v1/public/nav' })
    expect(pub.statusCode).toBe(200)
    const cats = pub.json().categories as Array<{ id: string; sort: number; sites: Array<{ id: string; sort: number }> }>

    // 全局严格 (sort, id) 单调不减（同键唯一）
    for (let i = 1; i < cats.length; i++) {
      const prev = cats[i - 1]
      const cur = cats[i]
      expect(prev.sort < cur.sort || (prev.sort === cur.sort && prev.id < cur.id)).toBe(true)
      for (let j = 1; j < cur.sites.length; j++) {
        const sp = cur.sites[j - 1]
        const sc = cur.sites[j]
        expect(sp.sort < sc.sort || (sp.sort === sc.sort && sp.id < sc.id)).toBe(true)
      }
    }

    const filteredCatIds = cats.filter((c) => c.id.startsWith('zz_tie_cat_')).map((c) => c.id)
    expect(filteredCatIds).toEqual([...catIdsDesc].sort())
    const targetCat = cats.find((c) => c.id === 'zz_tie_cat_05')!
    const filteredSiteIds = targetCat.sites.filter((s) => s.id.startsWith('zz_tie_site_')).map((s) => s.id)
    expect(filteredSiteIds).toEqual([...siteIdsDesc].sort())

    // 后台分栏列表在 (kind, sort) 相同时按 id 升序
    const adminCats = await app.inject({
      method: 'GET', url: '/api/v1/admin/categories', headers: { authorization: `Bearer ${adminToken}` },
    })
    expect(adminCats.statusCode).toBe(200)
    const adminCatList = (adminCats.json().categories || adminCats.json().items || []) as Array<{ id: string; kind: string; sort: number }>
    const tieAdminCats = adminCatList.filter((c) => c.id.startsWith('zz_tie_cat_')).map((c) => c.id)
    expect(tieAdminCats).toEqual([...catIdsDesc].sort())
  })
})
