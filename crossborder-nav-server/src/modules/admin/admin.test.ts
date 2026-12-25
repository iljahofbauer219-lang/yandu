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
})
