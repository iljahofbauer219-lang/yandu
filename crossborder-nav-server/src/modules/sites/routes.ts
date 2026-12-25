import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { authenticate } from '../../auth/guards.js'

export const httpUrlSchema = z
  .string()
  .min(1, '请填写网址')
  .max(500)
  .url('网址格式不正确')
  .refine((v) => /^https?:\/\//i.test(v), '网址须以 http:// 或 https:// 开头')

export const logoSchema = z.string().max(500).refine((v) => v === '' || v.startsWith('./') || v.startsWith('/') || /^https?:\/\//i.test(v), 'logo 路径不合法').default('')

export const submissionBodySchema = z.object({
  categoryId: z.string().min(1, '请选择分栏'),
  name: z.string().trim().min(1, '请填写名称').max(80),
  url: httpUrlSchema,
  desc: z.string().trim().max(500).default(''),
  logo: logoSchema,
  guide: z.string().trim().max(2000).default(''),
})

export async function registerSiteRoutes(app: FastifyInstance) {
  app.get('/public/nav', async (_req, reply) => {
    const categories = await app.prisma.navCategory.findMany({
      where: { enabled: true },
      orderBy: { sort: 'asc' },
      include: {
        sites: {
          where: { status: 'APPROVED' },
          orderBy: { sort: 'asc' },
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
    const body = submissionBodySchema.parse(req.body)
    const category = await app.prisma.navCategory.findUnique({ where: { id: body.categoryId } })
    if (!category || !category.enabled) return reply.code(400).send({ message: '分栏不存在或已停用' })
    const dup = await app.prisma.navSite.findUnique({
      where: { categoryId_name: { categoryId: category.id, name: body.name } },
    })
    if (dup) return reply.code(409).send({ message: '该分栏下已存在同名网址，请换个名称或分栏' })

    const created = await app.prisma.navSite.create({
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
        submitterId: req.currentUser!.id,
      },
    })
    return reply.code(201).send({ submission: created })
  })

  app.get('/submissions/mine', { preHandler: authenticate }, async (req) => {
    const submissions = await app.prisma.navSite.findMany({
      where: { submitterId: req.currentUser!.id, origin: 'USER' },
      orderBy: { createdAt: 'desc' },
      include: { category: { select: { id: true, name: true } } },
    })
    return { submissions }
  })
}
