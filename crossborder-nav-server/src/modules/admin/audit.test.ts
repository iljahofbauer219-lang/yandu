import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../../app.js'
import { DevEchoSmsSender } from '../../sms/sender.js'
import { startTestDb } from '../../test/pgHarness.js'

let db: Awaited<ReturnType<typeof startTestDb>>
let app: FastifyInstance
let adminToken = ''

function getLogs(query: string, token = adminToken) {
  return app.inject({ method: 'GET', url: `/api/v1/admin/audit-logs${query}`, headers: token ? { authorization: `Bearer ${token}` } : {} })
}

describe('admin audit log read-only query and permission gating', () => {
  beforeAll(async () => {
    db = await startTestDb()
    app = await buildApp({
      config: {
        DATABASE_URL: db.databaseUrl, HOST: '127.0.0.1', PORT: 8790,
        JWT_SECRET: 'test-secret-0123456789abcdef', JWT_EXPIRES_IN: '7d', NODE_ENV: 'test',
        ALIYUN_SMS_ACCESS_KEY_ID: '', ALIYUN_SMS_ACCESS_KEY_SECRET: '', ALIYUN_SMS_SIGN_NAME: '', ALIYUN_SMS_TEMPLATE_CODE: '',
      },
      prisma: db.prisma,
      smsSender: new DevEchoSmsSender(),
    })
    await app.ready()
    adminToken = (await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: '13800000001', password: 'Admin12345!' } })).json().token
  })

  afterAll(async () => {
    await app.close()
    await db.close()
  })

  it('requires authentication and audit:view permission, allowing SUPER_ADMIN and granted roles only', async () => {
    expect((await getLogs('', '')).statusCode).toBe(401)

    const editorRole = await app.inject({
      method: 'POST', url: '/api/v1/admin/roles', headers: { authorization: `Bearer ${adminToken}` },
      payload: { code: 'AUDIT_EDITOR', name: '仅内容编辑', permissionCodes: ['content:manage'] },
    })
    expect(editorRole.statusCode).toBe(201)

    const phone = '13700000001'
    const created = await app.inject({
      method: 'POST', url: '/api/v1/admin/users', headers: { authorization: `Bearer ${adminToken}` },
      payload: { phone, password: 'SecretPass999!', roleIds: [editorRole.json().role.id] },
    })
    expect(created.statusCode).toBe(201)
    const token = (await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password: 'SecretPass999!' } })).json().token

    const denied = await getLogs('', token)
    expect(denied.statusCode).toBe(403)
    expect(denied.json().missingPermissions).toContain('audit:view')

    // 授予 audit:view 权限的角色可以查看（验证权限目录已含 audit:view 且入库可绑定）
    const auditorRole = await app.inject({
      method: 'POST', url: '/api/v1/admin/roles', headers: { authorization: `Bearer ${adminToken}` },
      payload: { code: 'AUDITOR_VIEWER', name: '审计查看员', permissionCodes: ['audit:view'] },
    })
    expect(auditorRole.statusCode).toBe(201)
    await app.inject({
      method: 'PUT', url: `/api/v1/admin/users/${created.json().user.id}/roles`, headers: { authorization: `Bearer ${adminToken}` },
      payload: { roleIds: [auditorRole.json().role.id] },
    })
    const tokenAfterGrant = (await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password: 'SecretPass999!' } })).json().token
    expect((await getLogs('', tokenAfterGrant)).statusCode).toBe(200)
    expect((await getLogs('')).statusCode).toBe(200)
  })

  it('paginates stably with action/keyword filters and never leaks passwordHash or plaintext passwords', async () => {
    for (let i = 0; i < 3; i++) {
      const p = await app.inject({
        method: 'POST', url: '/api/v1/admin/billing/plans', headers: { authorization: `Bearer ${adminToken}` },
        payload: { code: `audit_test_plan_${i}`, name: `审计分页测试套餐${i}`, priceCents: 1000, durationDays: 30, features: ['all_access'] },
      })
      expect(p.statusCode).toBe(201)
    }

    const res = await getLogs('?page=1&pageSize=5')
    expect(res.statusCode).toBe(200)
    const body = res.json()
    expect(body.page).toBe(1)
    expect(body.pageSize).toBe(5)
    expect(typeof body.total).toBe('number')
    expect(Array.isArray(body.logs)).toBe(true)
    expect(body.logs.length).toBe(5)
    for (const log of body.logs) {
      expect(log.id).toBeTruthy()
      expect(log.action).toBeTruthy()
      expect(log.createdAt).toBeTruthy()
      expect('passwordHash' in log).toBe(false)
      if (log.actor) {
        expect('passwordHash' in log.actor).toBe(false)
        expect(typeof log.actor.phone).toBe('string')
      }
    }
    expect(JSON.stringify(body)).not.toContain('SecretPass999!')
    expect(JSON.stringify(body)).not.toContain('passwordHash')

    // 操作人手机号关键词过滤
    const byActorPhone = await getLogs('?keyword=13800000001&pageSize=100')
    expect(byActorPhone.statusCode).toBe(200)
    expect(byActorPhone.json().total).toBeGreaterThan(0)
    expect(byActorPhone.json().logs.every((l: { actor: { phone: string } | null }) => l.actor?.phone === '13800000001')).toBe(true)

    // action 精确过滤 + targetId/keyword 过滤
    const byAction = await getLogs('?action=user.create&pageSize=100')
    expect(byAction.json().total).toBeGreaterThan(0)
    expect(byAction.json().logs.every((l: { action: string }) => l.action === 'user.create')).toBe(true)

    const noMatch = await getLogs('?keyword=zz_nonexistent_keyword_99999')
    expect(noMatch.json().total).toBe(0)
    expect(noMatch.json().logs).toEqual([])

    // 构造相同 createdAt 的固定 ID 审计行，验证 (createdAt desc, id desc) 跨页不重复、顺序稳定
    const fixedTime = new Date('2026-12-21T00:00:00.000Z')
    await db.prisma.auditLog.create({ data: { id: 'zz_audit_tie_a', action: 'zz.tie.action', createdAt: fixedTime } })
    await db.prisma.auditLog.create({ data: { id: 'zz_audit_tie_b', action: 'zz.tie.action', createdAt: fixedTime } })

    const p1 = await getLogs('?action=zz.tie.action&page=1&pageSize=1')
    const p2 = await getLogs('?action=zz.tie.action&page=2&pageSize=1')
    expect(p1.json().total).toBe(2)
    expect(p1.json().logs.map((l: { id: string }) => l.id)).toEqual(['zz_audit_tie_b'])
    expect(p2.json().logs.map((l: { id: string }) => l.id)).toEqual(['zz_audit_tie_a'])
  })
})
