import { createHmac, randomUUID } from 'node:crypto'
import type { AppConfig } from '../config.js'

export interface SmsSender {
  sendVerificationCode(phone: string, code: string): Promise<{ bizId?: string }>
}

export class SmsSendError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

function percentEncode(value: string): string {
  return encodeURIComponent(value)
    .replace(/\+/g, '%20')
    .replace(/\*/g, '%2A')
    .replace(/%7E/g, '~')
}

export interface AliyunSmsParams {
  accessKeyId: string
  accessKeySecret: string
  signName: string
  templateCode: string
}

export function buildAliyunSendSmsRequest(params: AliyunSmsParams, phone: string, code: string, nonce: string = randomUUID(), now: Date = new Date()) {
  const common: Record<string, string> = {
    Format: 'JSON',
    Version: '2017-05-25',
    AccessKeyId: params.accessKeyId,
    SignatureMethod: 'HMAC-SHA1',
    Timestamp: now.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    SignatureVersion: '1.0',
    SignatureNonce: nonce,
    Action: 'SendSms',
    RegionId: 'cn-hangzhou',
  }
  const biz: Record<string, string> = {
    PhoneNumbers: phone,
    SignName: params.signName,
    TemplateCode: params.templateCode,
    TemplateParam: JSON.stringify({ code }),
  }
  const all = { ...common, ...biz }
  const canonical = Object.keys(all)
    .sort()
    .map((k) => `${percentEncode(k)}=${percentEncode(all[k]!)}`)
    .join('&')
  const stringToSign = `POST&%2F&${percentEncode(canonical)}`
  const signature = createHmac('sha1', `${params.accessKeySecret}&`).update(stringToSign).digest('base64')
  const finalParams: Record<string, string> = { ...all, Signature: signature }
  const body = Object.keys(finalParams)
    .sort()
    .map((k) => `${percentEncode(k)}=${percentEncode(finalParams[k]!)}`)
    .join('&')
  return { url: 'https://dysmsapi.aliyuncs.com', body, signature, stringToSign }
}

export class AliyunSmsSender implements SmsSender {
  constructor(private readonly params: AliyunSmsParams) {
    if (!params.accessKeyId || !params.accessKeySecret || !params.signName || !params.templateCode) {
      throw new Error('阿里云短信凭据不完整（AccessKeyId/AccessKeySecret/SignName/TemplateCode）')
    }
  }

  async sendVerificationCode(phone: string, code: string): Promise<{ bizId?: string }> {
    const req = buildAliyunSendSmsRequest(this.params, phone, code)
    let res: Response
    try {
      res = await fetch(req.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: req.body,
        signal: AbortSignal.timeout(10000),
      })
    } catch {
      throw new SmsSendError('NETWORK_ERROR', '短信服务网络请求失败')
    }
    const data = (await res.json().catch(() => ({}))) as { Code?: string; Message?: string; BizId?: string }
    if (!res.ok || data.Code !== 'OK') {
      const codeStr = data.Code ?? `HTTP_${res.status}`
      const friendly = codeStr === 'isv.BUSINESS_LIMIT_CONTROL' ? '短信发送过于频繁，请稍后再试' : `短信发送失败（${codeStr}）`
      throw new SmsSendError(codeStr, friendly)
    }
    return { bizId: data.BizId }
  }
}

export class DevEchoSmsSender implements SmsSender {
  public lastSent: { phone: string; code: string }[] = []
  async sendVerificationCode(phone: string, code: string): Promise<{ bizId?: string }> {
    this.lastSent.push({ phone, code })
    return { bizId: 'dev-echo' }
  }
}

export class UnconfiguredSmsSender implements SmsSender {
  async sendVerificationCode(): Promise<{ bizId?: string }> {
    throw new SmsSendError('SMS_NOT_CONFIGURED', '短信服务尚未配置阿里云参数，请联系管理员开通后再试')
  }
}

export function createSmsSender(config: AppConfig): SmsSender {
  const hasAliyun = Boolean(
    config.ALIYUN_SMS_ACCESS_KEY_ID &&
      config.ALIYUN_SMS_ACCESS_KEY_SECRET &&
      config.ALIYUN_SMS_SIGN_NAME &&
      config.ALIYUN_SMS_TEMPLATE_CODE,
  )
  if (!hasAliyun) {
    if (config.NODE_ENV === 'production') {
      console.warn('[sms] 生产环境未配置完整 ALIYUN_SMS_*，已禁用测试回声通道：验证码接口将明确报错且不写库，其余功能正常服务')
      return new UnconfiguredSmsSender()
    }
    return new DevEchoSmsSender()
  }
  return new AliyunSmsSender({
    accessKeyId: config.ALIYUN_SMS_ACCESS_KEY_ID,
    accessKeySecret: config.ALIYUN_SMS_ACCESS_KEY_SECRET,
    signName: config.ALIYUN_SMS_SIGN_NAME,
    templateCode: config.ALIYUN_SMS_TEMPLATE_CODE,
  })
}
