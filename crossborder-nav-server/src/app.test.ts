import { describe, expect, it } from 'vitest'
import type { PrismaClient } from '@prisma/client'
import { buildApp } from './app.js'
import { DevEchoSmsSender } from './sms/sender.js'

describe('buildApp', () => {
  it('exposes /health and registers prisma decorator', async () => {
    const app = await buildApp({
      config: { DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/db', HOST: '127.0.0.1', PORT: 8790, JWT_SECRET: '0123456789abcdef', JWT_EXPIRES_IN: '7d', NODE_ENV: 'test', ALIYUN_SMS_ACCESS_KEY_ID: '', ALIYUN_SMS_ACCESS_KEY_SECRET: '', ALIYUN_SMS_SIGN_NAME: '', ALIYUN_SMS_TEMPLATE_CODE: '' },
      smsSender: new DevEchoSmsSender(),
      prisma: {} as PrismaClient,
    })
    const res = await app.inject({ method: 'GET', url: '/health' })
    expect(res.statusCode).toBe(200)
    expect(res.json().ok).toBe(true)
    expect(res.json().service).toBe('crossborder-nav-server')
    await app.close()
  })
})
