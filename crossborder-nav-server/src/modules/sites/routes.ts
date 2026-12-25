import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authenticate } from '../../auth/guards.js'
import { createRateLimiter } from '../../auth/rateLimit.js'
import { writeAudit } from '../audit.js'

export const httpUrlSchema = z
  .string()
  .min(1, '请填写网址')
  .max(500)
  .url('网址格式不正确')
  .refine((v) => /^https?:\/\//i.test(v), '网址须以 http:// 或 https:// 开头')

export const logoSchema = z.string().max(500).refine((v) => v === '' || v.startsWith('./') || (v.startsWith('/') && !v.startsWith('//')) || /^https?:\/\//i.test(v), 'logo 路径不合法').default('')

export const submissionBodySchema = z.object({
  categoryId: z.string().min(1, '请选择分栏'),
  name: z.string().trim().min(1, '请填写名称').max(80),
  url: httpUrlSchema,
  desc: z.string().trim().max(500).default(''),
  logo: logoSchema,
  guide: z.string().trim().max(2000).default(''),
})

export const SUBMISSION_NAME_CONFLICT_MESSAGE = '该分栏下已存在同名网址，请换个名称或分栏'
export const SUBMISSION_URL_CONFLICT_MESSAGE = '该网址在此分栏已有待审核或已收录记录，请勿重复投稿'

export function isP2002(err: unknown): boolean {
  return (err as { code?: string } | null | undefined)?.code === 'P2002'
}

export function uniqueConflictTarget(err: unknown): string {
  const target = (err as { meta?: { target?: unknown } } | null | undefined)?.meta?.target
  if (Array.isArray(target)) return target.map((v) => String(v)).join(',')
  return typeof target === 'string' ? target : ''
}

export async function registerSiteRoutes(app: FastifyInstance) {
  const submissionLimiter = createRateLimiter({ windowMs: 10 * 60_000, max: 10 })

  app.get('/public/nav', async (_req, reply) => {
    const categories = await app.prisma.navCategory.findMany({
      where: { enabled: true },
      orderBy: [{ sort: 'asc' }, { id: 'asc' }],
      include: {
        sites: {
          where: { status: 'APPROVED' },
          orderBy: [{ sort: 'asc' }, { id: 'asc' }],
          select: { id: true, name: true, url: true, href: true, logo: true, desc: true, guide: true, slug: true, sort: true },
        },
      },
    })
    return {
      categories: categories.map((c) => ({
        id: c.id,
        code: c.code,
        name: c.name,
        kind: c.kind,
        sort: c.sort,
        sites: c.sites,
      })),
    }
  })

  app.post('/submissions', { preHandler: authenticate }, async (req, reply) => {
    const userId = req.currentUser!.id
    const limitCheck = submissionLimiter.check(userId)
    if (!limitCheck.allowed) {
      return reply.code(429).send({ message: `投稿过于频繁，请 ${limitCheck.retryAfterSec} 秒后再试`, retryAfterSec: limitCheck.retryAfterSec })
    }
    const body = submissionBodySchema.parse(req.body)
    const category = await app.prisma.navCategory.findUnique({ where: { id: body.categoryId } })
    if (!category || !category.enabled) return reply.code(400).send({ message: '分栏不存在或已停用' })
    const dup = await app.prisma.navSite.findUnique({
      where: { categoryId_name: { categoryId: category.id, name: body.name } },
    })
    if (dup) return reply.code(409).send({ message: SUBMISSION_NAME_CONFLICT_MESSAGE })
    const dupUrl = await app.prisma.navSite.findFirst({
      where: { categoryId: category.id, url: body.url, status: { in: ['PENDING', 'APPROVED'] } },
      select: { id: true },
    })
    if (dupUrl) return reply.code(409).send({ message: SUBMISSION_URL_CONFLICT_MESSAGE })

    let created
    try {
      created = await app.prisma.navSite.create({
        data: {
          categoryId: category.id,
          name: body.name,
          url: body.url,
          href: body.url,
          logo: body.logo,
          desc: body.desc,
          guide: body.guide,
          origin: 'USER',
          status: 'PENDING',
          submitterId: userId,
        },
      })
    } catch (err) {
      if (!isP2002(err)) throw err
      const target = uniqueConflictTarget(err)
      if (target.includes('name')) return reply.code(409).send({ message: SUBMISSION_NAME_CONFLICT_MESSAGE })
      if (target.includes('url')) return reply.code(409).send({ message: SUBMISSION_URL_CONFLICT_MESSAGE })
      const nameTaken = await app.prisma.navSite.findUnique({
        where: { categoryId_name: { categoryId: category.id, name: body.name } },
        select: { id: true },
      })
      return reply.code(409).send({ message: nameTaken ? SUBMISSION_NAME_CONFLICT_MESSAGE : SUBMISSION_URL_CONFLICT_MESSAGE })
    }
    submissionLimiter.hit(userId)
    await writeAudit(app.prisma, {
      actorId: userId,
      action: 'submission.create',
      targetType: 'site',
      targetId: created.id,
      detail: { name: body.name, url: body.url, categoryId: category.id },
      ip: req.ip,
    })
    return reply.code(201).send({ submission: created })
  })

  app.get('/submissions/mine', { preHandler: authenticate }, async (req) => {
    const submissions = await app.prisma.navSite.findMany({
      where: { submitterId: req.currentUser!.id, origin: 'USER' },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 200,
      include: { category: { select: { id: true, name: true } } },
    })
    return { submissions }
  })
}
