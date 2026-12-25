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
})
