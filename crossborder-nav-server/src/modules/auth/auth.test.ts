import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { FastifyInstance } from 'fastify'
import type { PrismaClient } from '@prisma/client'
import { buildApp } from '../../app.js'
import { requirePermissions } from '../../auth/guards.js'
import { DevEchoSmsSender } from '../../sms/sender.js'
import { startTestDb } from '../../test/pgHarness.js'

let db: Awaited<ReturnType<typeof startTestDb>>
let prisma: PrismaClient
let app: FastifyInstance
let sms: DevEchoSmsSender

beforeAll(async () => {
  db = await startTestDb()
  prisma = db.prisma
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
    prisma,
    smsSender: sms,
  })
  app.get('/api/v1/admin-only-test', { preHandler: requirePermissions('user:manage') }, async () => ({ ok: true }))
  await app.ready()
})

afterAll(async () => {
  await app.close()
  await db.close()
})

describe('auth API (SMS register / phone+password login / RBAC / reset)', () => {
  const phone = '13800138001'
  const password = 'UserPass123!'

  it('production without SMS keys rejects sms-code with 502 and persists no code or cooldown', async () => {
    const { createSmsSender } = await import('../../sms/sender.js')
    const prodApp = await buildApp({
      config: {
        DATABASE_URL: db.databaseUrl,
        HOST: '127.0.0.1',
        PORT: 8790,
        JWT_SECRET: 'test-secret-0123456789abcdef',
        JWT_EXPIRES_IN: '7d',
        NODE_ENV: 'production',
        ALIYUN_SMS_ACCESS_KEY_ID: '',
        ALIYUN_SMS_ACCESS_KEY_SECRET: '',
        ALIYUN_SMS_SIGN_NAME: '',
        ALIYUN_SMS_TEMPLATE_CODE: '',
      },
      prisma,
      smsSender: createSmsSender({
        DATABASE_URL: db.databaseUrl, HOST: '127.0.0.1', PORT: 8790,
        JWT_SECRET: 'test-secret-0123456789abcdef', JWT_EXPIRES_IN: '7d', NODE_ENV: 'production',
        ALIYUN_SMS_ACCESS_KEY_ID: '', ALIYUN_SMS_ACCESS_KEY_SECRET: '', ALIYUN_SMS_SIGN_NAME: '', ALIYUN_SMS_TEMPLATE_CODE: '',
      }),
    })
    await prodApp.ready()
    try {
      const res = await prodApp.inject({ method: 'POST', url: '/api/v1/auth/sms-code', payload: { phone: '13700009999', scene: 'REGISTER' } })
      expect(res.statusCode).toBe(502)
      expect(res.json().message).toContain('尚未配置')
      expect(await prisma.smsCode.count({ where: { phone: '13700009999' } })).toBe(0)
      const health = await prodApp.inject({ method: 'GET', url: '/health' })
      expect(health.statusCode).toBe(200)
    } finally {
      await prodApp.close()
    }
  })

  it('rejects invalid phone and sends REGISTER sms code with cooldown', async () => {
    const bad = await app.inject({ method: 'POST', url: '/api/v1/auth/sms-code', payload: { phone: '123', scene: 'REGISTER' } })
    expect(bad.statusCode).toBe(400)

    const ok = await app.inject({ method: 'POST', url: '/api/v1/auth/sms-code', payload: { phone, scene: 'REGISTER' } })
    expect(ok.statusCode).toBe(200)
    expect(sms.lastSent.at(-1)?.phone).toBe(phone)

    const again = await app.inject({ method: 'POST', url: '/api/v1/auth/sms-code', payload: { phone, scene: 'REGISTER' } })
    expect(again.statusCode).toBe(429)
  })

  it('registers with SMS code, rejects wrong code, blocks duplicate', async () => {
    const code = sms.lastSent.at(-1)!.code
    const wrong = await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload: { phone, code: code === '111111' ? '222222' : '111111', password } })
    expect(wrong.statusCode).toBe(400)

    const reg = await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload: { phone, code, password } })
    expect(reg.statusCode).toBe(200)
    const body = reg.json()
    expect(body.token).toBeTruthy()
    expect(body.user.phone).toBe(phone)
    expect(body.user.roles).toContain('USER')
    expect(body.user.passwordHash).toBeUndefined()

    const dupSms = await app.inject({ method: 'POST', url: '/api/v1/auth/sms-code', payload: { phone, scene: 'REGISTER' } })
    expect(dupSms.statusCode).toBe(409)
  })

  it('logs in with phone+password, guards RBAC by permission, rejects unauthenticated', async () => {
    const badLogin = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password: 'wrong-pass' } })
    expect(badLogin.statusCode).toBe(401)

    const login = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password } })
    expect(login.statusCode).toBe(200)
    const token = login.json().token as string

    const me = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${token}` } })
    expect(me.statusCode).toBe(200)
    expect(me.json().user.phone).toBe(phone)

    const unauth = await app.inject({ method: 'GET', url: '/api/v1/auth/me' })
    expect(unauth.statusCode).toBe(401)

    const forbidden = await app.inject({ method: 'GET', url: '/api/v1/admin-only-test', headers: { authorization: `Bearer ${token}` } })
    expect(forbidden.statusCode).toBe(403)

    const adminLogin = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: '13800000001', password: 'Admin12345!' } })
    const adminOk = await app.inject({ method: 'GET', url: '/api/v1/admin-only-test', headers: { authorization: `Bearer ${adminLogin.json().token}` } })
    expect(adminOk.statusCode).toBe(200)
  })

  it('changes password when logged in: validates input/old password, revokes other tokens, returns fresh token', async () => {
    const cpPhone = '13900139001'
    const origPass = 'OrigPass123!'
    const nextPass = 'BrandNew789!'

    await app.inject({ method: 'POST', url: '/api/v1/auth/sms-code', payload: { phone: cpPhone, scene: 'REGISTER' } })
    const code = sms.lastSent.at(-1)!.code
    const reg = await app.inject({ method: 'POST', url: '/api/v1/auth/register', payload: { phone: cpPhone, code, password: origPass } })
    expect(reg.statusCode).toBe(200)

    const loginA = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: cpPhone, password: origPass } })
    const tokenA = loginA.json().token as string
    const loginB = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: cpPhone, password: origPass } })
    const tokenB = loginB.json().token as string

    const unauth = await app.inject({ method: 'POST', url: '/api/v1/auth/change-password', payload: { oldPassword: origPass, newPassword: nextPass } })
    expect(unauth.statusCode).toBe(401)

    const shortNew = await app.inject({
      method: 'POST', url: '/api/v1/auth/change-password',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { oldPassword: origPass, newPassword: '123' },
    })
    expect(shortNew.statusCode).toBe(400)

    const wrongOld = await app.inject({
      method: 'POST', url: '/api/v1/auth/change-password',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { oldPassword: 'WrongOld999!', newPassword: nextPass },
    })
    expect(wrongOld.statusCode).toBe(400)
    expect(wrongOld.json().message).toContain('当前密码')
    const meAfterWrong = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${tokenA}` } })
    expect(meAfterWrong.statusCode).toBe(200)

    const changed = await app.inject({
      method: 'POST', url: '/api/v1/auth/change-password',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: { oldPassword: origPass, newPassword: nextPass },
    })
    expect(changed.statusCode).toBe(200)
    const newToken = changed.json().token as string
    expect(newToken).toBeTruthy()
    expect(changed.json().user.phone).toBe(cpPhone)

    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${tokenA}` } })).statusCode).toBe(401)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${tokenB}` } })).statusCode).toBe(401)
    expect((await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${newToken}` } })).statusCode).toBe(200)

    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: cpPhone, password: origPass } })).statusCode).toBe(401)
    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone: cpPhone, password: nextPass } })).statusCode).toBe(200)
  })

  it('resets password via SMS, revokes old token and enforces account disable', async () => {
    const oldLogin = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password } })
    const oldToken = oldLogin.json().token as string

    await app.inject({ method: 'POST', url: '/api/v1/auth/sms-code', payload: { phone, scene: 'RESET_PASSWORD' } })
    const resetCode = sms.lastSent.at(-1)!.code
    const reset = await app.inject({ method: 'POST', url: '/api/v1/auth/reset-password', payload: { phone, code: resetCode, password: 'NewPass456!' } })
    expect(reset.statusCode).toBe(200)

    const oldTokenMe = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${oldToken}` } })
    expect(oldTokenMe.statusCode).toBe(401)

    expect((await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password } })).statusCode).toBe(401)
    const newLogin = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password: 'NewPass456!' } })
    expect(newLogin.statusCode).toBe(200)

    await prisma.user.update({ where: { phone }, data: { status: 'DISABLED' } })
    const disabledMe = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { authorization: `Bearer ${newLogin.json().token}` },
    })
    expect(disabledMe.statusCode).toBe(401)
    const disabledLogin = await app.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { phone, password: 'NewPass456!' } })
    expect(disabledLogin.statusCode).toBe(403)
  })

  async function registerFreshUser(phoneNumber: string, pass: string, remoteAddress: string) {
    const smsRes = await app.inject({
      method: 'POST', url: '/api/v1/auth/sms-code', remoteAddress,
      payload: { phone: phoneNumber, scene: 'REGISTER' },
    })
    expect(smsRes.statusCode).toBe(200)
    const code = sms.lastSent.at(-1)!.code
    const reg = await app.inject({
      method: 'POST', url: '/api/v1/auth/register', remoteAddress,
      payload: { phone: phoneNumber, code, password: pass },
    })
    expect(reg.statusCode).toBe(200)
    return reg.json().token as string
  }

  it('limits login failures per IP+phone and lets the owner in from another IP', async () => {
    const p = '13822220001'
    const pass = 'PairPass123!'
    await registerFreshUser(p, pass, '10.12.0.1')

    for (let i = 0; i < 10; i++) {
      const res = await app.inject({
        method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.11.0.1',
        payload: { phone: p, password: 'WrongPass999!' },
      })
      expect(res.statusCode).toBe(401)
    }
    const blocked = await app.inject({
      method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.11.0.1',
      payload: { phone: p, password: 'WrongPass999!' },
    })
    expect(blocked.statusCode).toBe(429)
    expect(blocked.json().message).toContain('频繁')
    expect(blocked.json().retryAfterSec).toBeGreaterThan(0)

    const evenCorrectBlocked = await app.inject({
      method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.11.0.1',
      payload: { phone: p, password: pass },
    })
    expect(evenCorrectBlocked.statusCode).toBe(429)

    const otherIp = await app.inject({
      method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.11.0.2',
      payload: { phone: p, password: pass },
    })
    expect(otherIp.statusCode).toBe(200)
  })

  it('clears login failure counters on successful login', async () => {
    const p = '13822220002'
    const pass = 'ResetPass123!'
    await registerFreshUser(p, pass, '10.12.0.2')

    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 8; i++) {
        const res = await app.inject({
          method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.11.0.4',
          payload: { phone: p, password: 'WrongPass999!' },
        })
        expect(res.statusCode).toBe(401)
      }
      const ok = await app.inject({
        method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.11.0.4',
        payload: { phone: p, password: pass },
      })
      expect(ok.statusCode).toBe(200)
    }
  })

  it('limits login attempts per single IP across many phone numbers', async () => {
    for (let i = 0; i < 30; i++) {
      const res = await app.inject({
        method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.11.0.3',
        payload: { phone: `1371111${String(1000 + i).slice(-4)}`, password: 'WrongPass999!' },
      })
      expect(res.statusCode).toBe(401)
    }
    const blocked = await app.inject({
      method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.11.0.3',
      payload: { phone: '13711119999', password: 'WrongPass999!' },
    })
    expect(blocked.statusCode).toBe(429)
  })

  it('limits change-password old-password failures with 429 without revoking token', async () => {
    const p = '13822220003'
    const token = await registerFreshUser(p, 'OrigPass123!', '10.12.0.3')
    const remoteAddress = '10.11.0.6'

    for (let i = 0; i < 10; i++) {
      const res = await app.inject({
        method: 'POST', url: '/api/v1/auth/change-password', remoteAddress,
        headers: { authorization: `Bearer ${token}` },
        payload: { oldPassword: 'WrongOld999!', newPassword: 'NextPass456!' },
      })
      expect(res.statusCode).toBe(400)
    }
    const blocked = await app.inject({
      method: 'POST', url: '/api/v1/auth/change-password', remoteAddress,
      headers: { authorization: `Bearer ${token}` },
      payload: { oldPassword: 'WrongOld999!', newPassword: 'NextPass456!' },
    })
    expect(blocked.statusCode).toBe(429)

    const me = await app.inject({ method: 'GET', url: '/api/v1/auth/me', headers: { authorization: `Bearer ${token}` } })
    expect(me.statusCode).toBe(200)
  })

  it('limits SMS code requests per IP and trusts X-Forwarded-For only from loopback proxy', async () => {
    for (let i = 0; i < 20; i++) {
      const res = await app.inject({
        method: 'POST', url: '/api/v1/auth/sms-code', remoteAddress: '10.11.0.5',
        payload: { phone: `1363333${String(1000 + i).slice(-4)}`, scene: 'REGISTER' },
      })
      expect(res.statusCode).toBe(200)
    }
    const blockedSms = await app.inject({
      method: 'POST', url: '/api/v1/auth/sms-code', remoteAddress: '10.11.0.5',
      payload: { phone: '13633339999', scene: 'REGISTER' },
    })
    expect(blockedSms.statusCode).toBe(429)

    for (let i = 0; i < 10; i++) {
      const res = await app.inject({
        method: 'POST', url: '/api/v1/auth/login', remoteAddress: '127.0.0.1',
        headers: { 'x-forwarded-for': `203.0.113.${i + 1}, 10.99.0.1` },
        payload: { phone: '13822220001', password: 'WrongPass999!' },
      })
      expect(res.statusCode).toBe(401)
    }
    const blockedXff = await app.inject({
      method: 'POST', url: '/api/v1/auth/login', remoteAddress: '127.0.0.1',
      headers: { 'x-forwarded-for': '203.0.113.250, 10.99.0.1' },
      payload: { phone: '13822220001', password: 'WrongPass999!' },
    })
    expect(blockedXff.statusCode).toBe(429)

    const directLoopback = await app.inject({
      method: 'POST', url: '/api/v1/auth/login', remoteAddress: '127.0.0.1',
      payload: { phone: '13822220002', password: 'ResetPass123!' },
    })
    expect(directLoopback.statusCode).toBe(200)
  })

  it('consumes a reset SMS code atomically so concurrent reuse cannot reset twice', async () => {
    const p = '13844440001'
    const origPass = 'OrigPass123!'
    await registerFreshUser(p, origPass, '10.33.0.1')
    const beforeUser = await prisma.user.findUniqueOrThrow({ where: { phone: p } })

    const smsRes = await app.inject({
      method: 'POST', url: '/api/v1/auth/sms-code', remoteAddress: '10.33.0.1',
      payload: { phone: p, scene: 'RESET_PASSWORD' },
    })
    expect(smsRes.statusCode).toBe(200)
    const code = sms.lastSent.at(-1)!.code

    const passA = 'ConcurrentA1!pass'
    const passB = 'ConcurrentB2!pass'
    const [ra, rb] = await Promise.all([
      app.inject({ method: 'POST', url: '/api/v1/auth/reset-password', remoteAddress: '10.33.0.2', payload: { phone: p, code, password: passA } }),
      app.inject({ method: 'POST', url: '/api/v1/auth/reset-password', remoteAddress: '10.33.0.3', payload: { phone: p, code, password: passB } }),
    ])
    const statuses = [ra.statusCode, rb.statusCode].sort((a, b) => a - b)
    expect(statuses[0]).toBe(200)
    expect(statuses[1]).toBeGreaterThanOrEqual(400)
    expect(statuses[1]).toBeLessThan(500)

    const afterUser = await prisma.user.findUniqueOrThrow({ where: { phone: p } })
    expect(afterUser.tokenVersion).toBe(beforeUser.tokenVersion + 1)
    expect(await prisma.auditLog.count({ where: { action: 'user.password.reset', targetId: afterUser.id } })).toBe(1)

    const okPass = ra.statusCode === 200 ? passA : passB
    const failPass = ra.statusCode === 200 ? passB : passA
    const okLogin = await app.inject({ method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.33.0.4', payload: { phone: p, password: okPass } })
    expect(okLogin.statusCode).toBe(200)
    const failLogin = await app.inject({ method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.33.0.5', payload: { phone: p, password: failPass } })
    expect(failLogin.statusCode).toBe(401)
    const oldLogin = await app.inject({ method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.33.0.6', payload: { phone: p, password: origPass } })
    expect(oldLogin.statusCode).toBe(401)
  })

  it('caps SMS code attempts strictly at 5 under concurrent wrong codes and blocks the real code afterwards', async () => {
    const p = '13844440002'
    const origPass = 'OrigPass123!'
    await registerFreshUser(p, origPass, '10.33.1.1')

    const smsRes = await app.inject({
      method: 'POST', url: '/api/v1/auth/sms-code', remoteAddress: '10.33.1.1',
      payload: { phone: p, scene: 'RESET_PASSWORD' },
    })
    expect(smsRes.statusCode).toBe(200)
    const code = sms.lastSent.at(-1)!.code
    const wrongCodes = Array.from({ length: 30 }, (_, i) => String((Number(code) + i + 1) % 1000000).padStart(6, '0'))

    const results = await Promise.all(wrongCodes.map((c, i) => app.inject({
      method: 'POST', url: '/api/v1/auth/reset-password', remoteAddress: `10.33.2.${i + 1}`,
      payload: { phone: p, code: c, password: 'HackedPass999!' },
    })))
    for (const r of results) expect([400, 429]).toContain(r.statusCode)

    const rec = await prisma.smsCode.findFirstOrThrow({
      where: { phone: p, scene: 'RESET_PASSWORD' },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    })
    expect(rec.attempts).toBe(5)
    expect(rec.consumedAt).toBeNull()

    const withRealCode = await app.inject({
      method: 'POST', url: '/api/v1/auth/reset-password', remoteAddress: '10.33.2.40',
      payload: { phone: p, code, password: 'HackedPass999!' },
    })
    expect(withRealCode.statusCode).toBe(429)

    const origLogin = await app.inject({
      method: 'POST', url: '/api/v1/auth/login', remoteAddress: '10.33.1.2',
      payload: { phone: p, password: origPass },
    })
    expect(origLogin.statusCode).toBe(200)
  })
})
