import { createHash } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { hashPassword, verifyPassword } from '../../auth/password.js'
import { authenticate } from '../../auth/guards.js'
import { createRateLimiter } from '../../auth/rateLimit.js'
import { PHONE_REGEX } from '../../rbac/permissions.js'
import type { SmsSender } from '../../sms/sender.js'
import { SmsSendError } from '../../sms/sender.js'
import { writeAudit } from '../audit.js'

const phoneSchema = z.string().regex(PHONE_REGEX, '请输入 11 位大陆手机号（1 开头）')
const passwordSchema = z.string().min(8, '密码至少 8 位').max(72, '密码最多 72 位')
const codeSchema = z.string().regex(/^\d{6}$/, '验证码须为 6 位数字')
const sceneSchema = z.enum(['REGISTER', 'RESET_PASSWORD'])

const smsCodeBody = z.object({ phone: phoneSchema, scene: sceneSchema })
const registerBody = z.object({ phone: phoneSchema, code: codeSchema, password: passwordSchema })
const loginBody = z.object({ phone: phoneSchema, password: z.string().min(1, '请输入密码').max(72) })
const resetBody = z.object({ phone: phoneSchema, code: codeSchema, password: passwordSchema })

const CODE_TTL_MS = 5 * 60 * 1000
const CODE_RESEND_INTERVAL_MS = 60 * 1000
const CODE_DAILY_LIMIT = 10
const CODE_MAX_ATTEMPTS = 5

function hashSmsCode(code: string, jwtSecret: string): string {
  return createHash('sha256').update(`${jwtSecret}:${code}`).digest('hex')
}

async function checkSmsCodeForConsumption(
  prisma: FastifyInstance['prisma'],
  jwtSecret: string,
  phone: string,
  scene: string,
  code: string,
): Promise<string> {
  const record = await prisma.smsCode.findFirst({
    where: { phone, scene, consumedAt: null },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })
  if (!record || record.expiresAt.getTime() < Date.now()) {
    throw Object.assign(new Error('验证码不存在或已过期'), { statusCode: 400 })
  }
  if (record.attempts >= CODE_MAX_ATTEMPTS) {
    throw Object.assign(new Error('验证码错误次数过多，请重新获取'), { statusCode: 429 })
  }
  const actual = hashSmsCode(code, jwtSecret)
  if (actual !== record.codeHash) {
    const inc = await prisma.smsCode.updateMany({
      where: { id: record.id, consumedAt: null, attempts: { lt: CODE_MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    })
    if (inc.count !== 1) {
      throw Object.assign(new Error('验证码错误次数过多，请重新获取'), { statusCode: 429 })
    }
    throw Object.assign(new Error('验证码不正确'), { statusCode: 400 })
  }
  return record.id
}

async function consumeSmsCode(tx: Prisma.TransactionClient, recordId: string, phone: string, scene: string) {
  const consumed = await tx.smsCode.updateMany({
    where: { id: recordId, consumedAt: null, attempts: { lt: CODE_MAX_ATTEMPTS } },
    data: { consumedAt: new Date() },
  })
  if (consumed.count !== 1) {
    throw Object.assign(new Error('验证码已被使用或已失效，请重新获取'), { statusCode: 400 })
  }
  await tx.smsCode.updateMany({
    where: { phone, scene, consumedAt: null, id: { not: recordId } },
    data: { consumedAt: new Date() },
  })
}

async function loadPublicUser(prisma: FastifyInstance['prisma'], userId: string) {
  const u = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
  })
  return {
    id: u.id,
    phone: u.phone,
    nickname: u.nickname,
    status: u.status,
    roles: u.roles.map((r) => r.role.code),
    permissions: Array.from(new Set(u.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.code)))),
  }
}

export interface AuthRouteOptions {
  smsSender: SmsSender
  jwtExpiresIn: string
  jwtSecret: string
}

export async function registerAuthRoutes(app: FastifyInstance, opts: AuthRouteOptions) {
  const loginIpLimiter = createRateLimiter({ windowMs: 5 * 60_000, max: 30 })
  const loginPairLimiter = createRateLimiter({ windowMs: 10 * 60_000, max: 10 })
  const changePwLimiter = createRateLimiter({ windowMs: 10 * 60_000, max: 10 })
  const smsIpLimiter = createRateLimiter({ windowMs: 10 * 60_000, max: 20 })

  app.post('/auth/sms-code', async (req, reply) => {
    const { phone, scene } = smsCodeBody.parse(req.body)
    const smsIpCheck = smsIpLimiter.check(req.ip)
    if (!smsIpCheck.allowed) {
      return reply.code(429).send({ message: `发送太频繁，请 ${smsIpCheck.retryAfterSec} 秒后再试`, retryAfterSec: smsIpCheck.retryAfterSec })
    }
    smsIpLimiter.hit(req.ip)
    const now = new Date()

    const existing = await app.prisma.user.findUnique({ where: { phone } })
    if (scene === 'REGISTER' && existing) {
      return reply.code(409).send({ message: '该手机号已注册，请直接登录' })
    }
    if (scene === 'RESET_PASSWORD' && !existing) {
      return reply.code(400).send({ message: '该手机号尚未注册' })
    }

    const latest = await app.prisma.smsCode.findFirst({
      where: { phone, scene },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    })
    if (latest && now.getTime() - latest.createdAt.getTime() < CODE_RESEND_INTERVAL_MS) {
      const retryAfterSec = Math.ceil((latest.createdAt.getTime() + CODE_RESEND_INTERVAL_MS - now.getTime()) / 1000)
      return reply.code(429).send({ message: `发送太频繁，请 ${retryAfterSec} 秒后再试`, retryAfterSec })
    }

    const dayStart = new Date(now)
    dayStart.setUTCHours(0, 0, 0, 0)
    const todayCount = await app.prisma.smsCode.count({ where: { phone, scene, createdAt: { gte: dayStart } } })
    if (todayCount >= CODE_DAILY_LIMIT) {
      return reply.code(429).send({ message: '今日验证码发送次数已达上限' })
    }

    const code = String(Math.floor(100000 + Math.random() * 900000))
    try {
      await opts.smsSender.sendVerificationCode(phone, code)
    } catch (err) {
      if (err instanceof SmsSendError) return reply.code(502).send({ message: err.message })
      throw err
    }

    await app.prisma.smsCode.create({
      data: {
        phone,
        scene,
        codeHash: hashSmsCode(code, opts.jwtSecret),
        expiresAt: new Date(now.getTime() + CODE_TTL_MS),
      },
    })
    return { ok: true, expiresInSec: CODE_TTL_MS / 1000, resendIntervalSec: CODE_RESEND_INTERVAL_MS / 1000 }
  })

  app.post('/auth/register', async (req, reply) => {
    const { phone, code, password } = registerBody.parse(req.body)
    if (await app.prisma.user.findUnique({ where: { phone } })) {
      return reply.code(409).send({ message: '该手机号已注册，请直接登录' })
    }
    const userRole = await app.prisma.role.findUnique({ where: { code: 'USER' } })
    if (!userRole) throw Object.assign(new Error('默认角色未初始化'), { statusCode: 500 })

    const passwordHash = hashPassword(password)
    const recordId = await checkSmsCodeForConsumption(app.prisma, opts.jwtSecret, phone, 'REGISTER', code)
    let user
    try {
      user = await app.prisma.$transaction(async (tx) => {
        await consumeSmsCode(tx, recordId, phone, 'REGISTER')
        const created = await tx.user.create({
          data: {
            phone,
            passwordHash,
            nickname: `用户${phone.slice(-4)}`,
            roles: { create: [{ roleId: userRole.id }] },
          },
        })
        return tx.user.update({ where: { id: created.id }, data: { lastLoginAt: new Date() } })
      })
    } catch (err) {
      if ((err as { code?: string }).code === 'P2002') {
        return reply.code(409).send({ message: '该手机号已注册，请直接登录' })
      }
      throw err
    }
    await writeAudit(app.prisma, {
      actorId: user.id,
      action: 'user.register',
      targetType: 'user',
      targetId: user.id,
      detail: { phone },
      ip: req.ip,
    })
    const token = await reply.jwtSign(
      { sub: user.id, phone: user.phone, tokenVersion: user.tokenVersion },
      { expiresIn: opts.jwtExpiresIn },
    )
    return { token, user: await loadPublicUser(app.prisma, user.id) }
  })

  app.post('/auth/login', async (req, reply) => {
    const { phone, password } = loginBody.parse(req.body)
    const ipKey = req.ip
    const pairKey = `${req.ip}|${phone}`
    const ipCheck = loginIpLimiter.check(ipKey)
    const pairCheck = loginPairLimiter.check(pairKey)
    if (!ipCheck.allowed || !pairCheck.allowed) {
      const retryAfterSec = Math.max(ipCheck.retryAfterSec, pairCheck.retryAfterSec)
      return reply.code(429).send({ message: `登录尝试过于频繁，请 ${retryAfterSec} 秒后再试`, retryAfterSec })
    }
    const user = await app.prisma.user.findUnique({ where: { phone } })
    if (!user || !verifyPassword(password, user.passwordHash)) {
      loginIpLimiter.hit(ipKey)
      loginPairLimiter.hit(pairKey)
      return reply.code(401).send({ message: '手机号或密码错误' })
    }
    if (user.status !== 'ACTIVE') {
      return reply.code(403).send({ message: '账号已被停用，请联系管理员' })
    }
    loginIpLimiter.reset(ipKey)
    loginPairLimiter.reset(pairKey)
    await app.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })
    const token = await reply.jwtSign(
      { sub: user.id, phone: user.phone, tokenVersion: user.tokenVersion },
      { expiresIn: opts.jwtExpiresIn },
    )
    return { token, user: await loadPublicUser(app.prisma, user.id) }
  })

  app.post('/auth/reset-password', async (req, reply) => {
    const { phone, code, password } = resetBody.parse(req.body)
    const user = await app.prisma.user.findUnique({ where: { phone } })
    if (!user) return reply.code(400).send({ message: '该手机号尚未注册' })
    if (user.status !== 'ACTIVE') {
      return reply.code(403).send({ message: '账号已被停用，请联系管理员' })
    }
    const passwordHash = hashPassword(password)
    const recordId = await checkSmsCodeForConsumption(app.prisma, opts.jwtSecret, phone, 'RESET_PASSWORD', code)
    await app.prisma.$transaction(async (tx) => {
      await consumeSmsCode(tx, recordId, phone, 'RESET_PASSWORD')
      const updated = await tx.user.updateMany({
        where: { id: user.id, status: 'ACTIVE' },
        data: { passwordHash, tokenVersion: { increment: 1 } },
      })
      if (updated.count !== 1) {
        throw Object.assign(new Error('账号已被停用，请联系管理员'), { statusCode: 403 })
      }
    })
    await writeAudit(app.prisma, {
      actorId: user.id,
      action: 'user.password.reset',
      targetType: 'user',
      targetId: user.id,
      detail: { via: 'sms' },
      ip: req.ip,
    })
    return { ok: true }
  })

  const changePasswordBody = z.object({ oldPassword: z.string().min(1, '请输入当前密码').max(72), newPassword: passwordSchema })
  app.post('/auth/change-password', { preHandler: authenticate }, async (req, reply) => {
    const { oldPassword, newPassword } = changePasswordBody.parse(req.body)
    const userId = req.currentUser!.id
    const pwKey = `${req.ip}|${userId}`
    const pwCheck = changePwLimiter.check(pwKey)
    if (!pwCheck.allowed) {
      return reply.code(429).send({ message: `尝试过于频繁，请 ${pwCheck.retryAfterSec} 秒后再试`, retryAfterSec: pwCheck.retryAfterSec })
    }
    const user = await app.prisma.user.findUniqueOrThrow({ where: { id: userId } })
    if (!verifyPassword(oldPassword, user.passwordHash)) {
      changePwLimiter.hit(pwKey)
      return reply.code(400).send({ message: '当前密码不正确' })
    }
    changePwLimiter.reset(pwKey)
    const updated = await app.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: hashPassword(newPassword), tokenVersion: { increment: 1 } },
    })
    await writeAudit(app.prisma, {
      actorId: userId,
      action: 'user.password.change',
      targetType: 'user',
      targetId: userId,
      detail: { via: 'self' },
      ip: req.ip,
    })
    const token = await reply.jwtSign(
      { sub: updated.id, phone: updated.phone, tokenVersion: updated.tokenVersion },
      { expiresIn: opts.jwtExpiresIn },
    )
    return { token, user: await loadPublicUser(app.prisma, updated.id) }
  })

  app.get('/auth/me', { preHandler: authenticate }, async (req) => {
    return { user: await loadPublicUser(app.prisma, req.currentUser!.id) }
  })
}
