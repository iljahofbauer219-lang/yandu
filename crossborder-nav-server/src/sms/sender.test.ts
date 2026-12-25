import { afterEach, describe, expect, it, vi } from 'vitest'
import { AliyunSmsSender, buildAliyunSendSmsRequest, SmsSendError } from './sender.js'

const params = { accessKeyId: 'AKID', accessKeySecret: 'SECRET', signName: '砚都跨境', templateCode: 'SMS_123456' }

describe('AliyunSmsSender', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('builds canonical sorted params and signature', () => {
    const req = buildAliyunSendSmsRequest(params, '13800138000', '654321', 'nonce-1', new Date('2026-01-02T03:04:05.000Z'))
    expect(req.url).toBe('https://dysmsapi.aliyuncs.com')
    expect(req.body).toContain('Signature=')
    expect(decodeURIComponent(req.body)).toContain('TemplateParam={"code":"654321"}')
    expect(req.stringToSign.startsWith('POST&%2F&')).toBe(true)
  })

  it('sends via fetch and returns bizId on OK', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ Code: 'OK', BizId: 'biz-1' }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const sender = new AliyunSmsSender(params)
    const res = await sender.sendVerificationCode('13800138000', '123456')
    expect(res.bizId).toBe('biz-1')
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('maps business limit control to friendly error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ Code: 'isv.BUSINESS_LIMIT_CONTROL', Message: 'limit' }), { status: 200 })))
    const sender = new AliyunSmsSender(params)
    await expect(sender.sendVerificationCode('13800138000', '123456')).rejects.toThrow('短信发送过于频繁')
  })

  it('rejects missing credentials at construction', () => {
    expect(() => new AliyunSmsSender({ ...params, accessKeySecret: '' })).toThrow()
  })
})

describe('createSmsSender environment policy', () => {
  const baseCfg = {
    DATABASE_URL: 'postgresql://u:p@127.0.0.1:5432/db',
    HOST: '127.0.0.1',
    PORT: 8790,
    JWT_SECRET: '0123456789abcdef',
    JWT_EXPIRES_IN: '7d',
    ALIYUN_SMS_ACCESS_KEY_ID: '',
    ALIYUN_SMS_ACCESS_KEY_SECRET: '',
    ALIYUN_SMS_SIGN_NAME: '',
    ALIYUN_SMS_TEMPLATE_CODE: '',
  }

  it('never falls back to DevEcho in production when keys missing; throws SMS_NOT_CONFIGURED on send', async () => {
    const { createSmsSender, DevEchoSmsSender } = await import('./sender.js')
    const sender = createSmsSender({ ...baseCfg, NODE_ENV: 'production' })
    expect(sender).not.toBeInstanceOf(DevEchoSmsSender)
    await expect(sender.sendVerificationCode('13700009999', '123456')).rejects.toMatchObject({
      name: 'Error',
      code: 'SMS_NOT_CONFIGURED',
    } satisfies Partial<SmsSendError>)
  })

  it('uses DevEcho only outside production when keys missing', async () => {
    const { createSmsSender, DevEchoSmsSender } = await import('./sender.js')
    const sender = createSmsSender({ ...baseCfg, NODE_ENV: 'test' })
    expect(sender).toBeInstanceOf(DevEchoSmsSender)
  })
})
