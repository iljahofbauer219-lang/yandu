import Fastify, { type FastifyInstance } from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import { ZodError } from 'zod'
import type { PrismaClient } from '@prisma/client'
import type { AppConfig } from './config.js'
import { registerAuthRoutes } from './modules/auth/routes.js'
import { registerAdminRoutes } from './modules/admin/routes.js'
import { registerSiteRoutes } from './modules/sites/routes.js'
import { registerContentRoutes } from './modules/content/routes.js'
import { registerBillingRoutes } from './modules/billing/routes.js'
import { createSmsSender, type SmsSender } from './sms/sender.js'

export interface BuildAppOptions {
  config: AppConfig
  prisma: PrismaClient
  smsSender?: SmsSender
}

export async function buildApp(opts: BuildAppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: false, trustProxy: '127.0.0.1' })
  await app.register(cors, { origin: true })
  await app.register(jwt, { secret: opts.config.JWT_SECRET })

  app.decorate('prisma', opts.prisma)
  app.decorateRequest('currentUser', null)

  app.setErrorHandler((err: unknown, _req, reply) => {
    if (err instanceof ZodError) {
      return reply.code(400).send({ message: err.issues[0]?.message ?? '参数格式错误' })
    }
    const e = err as { statusCode?: number; message?: string }
    const statusCode = e.statusCode ?? 500
    if (statusCode >= 500) app.log.error(err)
    return reply.code(statusCode).send({ message: statusCode >= 500 ? '服务器内部错误' : (e.message ?? '请求失败') })
  })

  app.get('/health', async () => ({
    ok: true,
    service: 'crossborder-nav-server',
    timestamp: new Date().toISOString(),
  }))

  await app.register(
    async (scope) => {
      await registerAuthRoutes(scope, {
        smsSender: opts.smsSender ?? createSmsSender(opts.config),
        jwtExpiresIn: opts.config.JWT_EXPIRES_IN,
        jwtSecret: opts.config.JWT_SECRET,
      })
      await registerSiteRoutes(scope)
      await registerContentRoutes(scope)
      await registerBillingRoutes(scope)
      await scope.register(registerAdminRoutes, { prefix: '/admin' })
    },
    { prefix: '/api/v1' },
  )

  return app
}

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient
  }
}
