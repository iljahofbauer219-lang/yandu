import type { FastifyInstance, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { requirePermissions } from '../../auth/guards.js'
import { cleanContentHtml } from './sanitize.js'
import { activeFeatureCodes, canAccessPaidContent } from '../billing/access.js'
import { writeAudit } from '../audit.js'

const isHttpUrl = (v: string) => /^https?:\/\//i.test(v) && z.string().url().safeParse(v).success
const isSafeSitePath = (v: string) => v.startsWith('/') && !v.startsWith('//')

const optionalUrl = z.string().max(500).refine((v) => v === '' || isHttpUrl(v) || isSafeSitePath(v), '地址须为合法 http(s) 链接或 / 开头的站内路径').default('')

const httpSourceUrlSchema = z.string().trim().max(500).refine(
  (v) => v === '' || isHttpUrl(v),
  '原文链接须为 http:// 或 https:// 开头的合法网址，或留空',
).default('')

const articleWriteSchema = z.object({
  category: z.enum(['NEWS', 'MECHANISM', 'LEARN']),
  title: z.string().trim().min(1, '请填写标题').max(150),
  summary: z.string().trim().max(500).default(''),
  coverUrl: optionalUrl,
  contentHtml: z.string().min(1, '请填写正文内容').max(200000),
  sourceName: z.string().trim().max(80).default(''),
  sourceUrl: httpSourceUrlSchema,
  tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
  isFeatured: z.boolean().default(false),
  isPremium: z.boolean().default(false),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  sort: z.number().int().min(0).default(0),
})

const lessonSchema = z.object({
  title: z.string().trim().min(1).max(120),
  videoUrl: z.string().trim().min(1).max(500).refine((v) => isHttpUrl(v) || isSafeSitePath(v), '课时视频地址须为合法 http(s) 链接或 / 开头的站内路径'),
  durationSec: z.number().int().min(0).nullable().optional(),
  content: z.string().max(20000).default(''),
  isFree: z.boolean().default(true),
  sort: z.number().int().min(0).optional(),
})

function assignLessonSorts(lessons: Array<{ sort?: number | undefined }>): number[] {
  const result: number[] = new Array(lessons.length).fill(-1)
  const used = new Set<number>()
  for (let i = 0; i < lessons.length; i++) {
    const s = lessons[i].sort
    if (s !== undefined && !used.has(s)) {
      result[i] = s
      used.add(s)
    }
  }
  let next = 0
  for (let i = 0; i < lessons.length; i++) {
    if (result[i] !== -1) continue
    while (used.has(next)) next++
    result[i] = next
    used.add(next)
  }
  return result
}

const courseWriteSchema = z.object({
  title: z.string().trim().min(1, '请填写课程标题').max(150),
  summary: z.string().trim().max(500).default(''),
  coverUrl: optionalUrl,
  level: z.string().trim().max(30).default('入门'),
  category: z.string().trim().max(40).default('平台运营'),
  isFree: z.boolean().default(true),
  priceCents: z.number().int().min(0).default(0),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  sort: z.number().int().min(0).default(0),
  lessons: z.array(lessonSchema).max(200).default([]),
})

async function optionalUserId(req: FastifyRequest): Promise<string | undefined> {
  try {
    await req.jwtVerify<{ sub: string; tokenVersion?: number }>()
    const payload = req.user as unknown as { sub: string; tokenVersion?: number } | null
    if (!payload?.sub || typeof payload.tokenVersion !== 'number') return undefined
    const u = await req.server.prisma.user.findUnique({ where: { id: payload.sub }, select: { status: true, tokenVersion: true } })
    return u?.status === 'ACTIVE' && u.tokenVersion === payload.tokenVersion ? payload.sub : undefined
  } catch {
    return undefined
  }
}

export async function registerContentRoutes(app: FastifyInstance) {
  // ---------- 公开学习/资讯/视频读取 ----------
  app.get('/public/articles', async (req) => {
    const q = z.object({
      category: z.enum(['NEWS', 'MECHANISM', 'LEARN', 'ALL']).default('ALL'),
      keyword: z.string().trim().max(80).default(''),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(50).default(20),
    }).parse(req.query)
    const where = {
      status: 'PUBLISHED' as const,
      ...(q.category !== 'ALL' ? { category: q.category } : {}),
      ...(q.keyword ? { OR: [{ title: { contains: q.keyword } }, { summary: { contains: q.keyword } }] } : {}),
    }
    const [total, items] = await Promise.all([
      app.prisma.article.count({ where }),
      app.prisma.article.findMany({
        where,
        orderBy: [{ isFeatured: 'desc' }, { sort: 'asc' }, { publishedAt: 'desc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        select: {
          id: true, category: true, title: true, summary: true, coverUrl: true, tags: true,
          isFeatured: true, isPremium: true, sourceName: true, publishedAt: true, createdAt: true,
        },
      }),
    ])
    return { total, page: q.page, pageSize: q.pageSize, items }
  })

  app.get('/public/articles/:id', async (req, reply) => {
    const { id } = req.params as { id: string }
    const article = await app.prisma.article.findFirst({ where: { id, status: 'PUBLISHED' } })
    if (!article) return reply.code(404).send({ message: '文章不存在或未发布' })
    const userId = await optionalUserId(req)
    const features = await activeFeatureCodes(app.prisma, userId)
    const unlocked = !article.isPremium || canAccessPaidContent(features, 'learn:premium')
    return { article: { ...article, contentHtml: unlocked ? article.contentHtml : '', unlocked } }
  })

  app.get('/public/courses', async (req) => {
    const q = z.object({
      keyword: z.string().trim().max(80).default(''),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(50).default(20),
    }).parse(req.query)
    const where = { status: 'PUBLISHED' as const, ...(q.keyword ? { title: { contains: q.keyword } } : {}) }
    const [total, items] = await Promise.all([
      app.prisma.course.count({ where }),
      app.prisma.course.findMany({
        where,
        orderBy: [{ sort: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
        select: {
          id: true, title: true, summary: true, coverUrl: true, level: true, category: true,
          isFree: true, priceCents: true, _count: { select: { lessons: true } },
        },
      }),
    ])
    return { total, page: q.page, pageSize: q.pageSize, items: items.map((c) => ({ ...c, lessonCount: c._count.lessons, _count: undefined })) }
  })

  app.get('/public/courses/:id', async (req, reply) => {
    const { id } = req.params as { id: string }
    const course = await app.prisma.course.findFirst({
      where: { id, status: 'PUBLISHED' },
      include: { lessons: { orderBy: [{ sort: 'asc' }, { id: 'asc' }] } },
    })
    if (!course) return reply.code(404).send({ message: '课程不存在或未发布' })
    const userId = await optionalUserId(req)
    const features = await activeFeatureCodes(app.prisma, userId)
    const unlockedCourse = course.isFree || course.priceCents === 0 || canAccessPaidContent(features, `course:${course.id}`)
    return {
      course: {
        id: course.id, title: course.title, summary: course.summary, coverUrl: course.coverUrl,
        level: course.level, category: course.category, isFree: course.isFree, priceCents: course.priceCents,
        unlocked: unlockedCourse,
        lessons: course.lessons.map((l) => {
          const unlocked = unlockedCourse || l.isFree
          return {
            id: l.id, title: l.title, durationSec: l.durationSec, content: unlocked ? l.content : '', isFree: l.isFree, sort: l.sort,
            unlocked, videoUrl: unlocked ? l.videoUrl : '',
          }
        }),
      },
    }
  })

  // ---------- 后台内容发布（文章＋课程视频） ----------
  app.get('/admin/content/articles', { preHandler: requirePermissions('content:manage') }, async (req) => {
    const q = req.query as { category?: string; status?: string; keyword?: string }
    const items = await app.prisma.article.findMany({
      where: {
        ...(q.category === 'NEWS' || q.category === 'MECHANISM' || q.category === 'LEARN' ? { category: q.category } : {}),
        ...(q.status === 'DRAFT' || q.status === 'PUBLISHED' || q.status === 'ARCHIVED' ? { status: q.status } : {}),
        ...(q.keyword ? { title: { contains: q.keyword } } : {}),
      },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      take: 200,
    })
    return { items }
  })

  app.post('/admin/content/articles', { preHandler: requirePermissions('content:manage') }, async (req, reply) => {
    const body = articleWriteSchema.parse(req.body)
    const created = await app.prisma.article.create({
      data: {
        category: body.category,
        title: body.title,
        summary: body.summary,
        coverUrl: body.coverUrl,
        contentHtml: cleanContentHtml(body.contentHtml),
        sourceName: body.sourceName || null,
        sourceUrl: body.sourceUrl || null,
        tags: body.tags,
        isFeatured: body.isFeatured,
        isPremium: body.isPremium,
        status: body.status,
        publishedAt: body.status === 'PUBLISHED' ? new Date() : null,
        sort: body.sort,
        authorId: req.currentUser!.id,
      },
    })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: 'article.create',
      targetType: 'article',
      targetId: created.id,
      detail: { title: created.title, category: created.category, status: created.status, isPremium: created.isPremium },
      ip: req.ip,
    })
    return reply.code(201).send({ article: created })
  })

  app.patch('/admin/content/articles/:id', { preHandler: requirePermissions('content:manage') }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const body = articleWriteSchema.partial().parse(req.body)
    const existing = await app.prisma.article.findUnique({ where: { id } })
    if (!existing) return reply.code(404).send({ message: '文章不存在' })
    const updated = await app.prisma.article.update({
      where: { id },
      data: {
        ...(body.category !== undefined ? { category: body.category } : {}),
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.summary !== undefined ? { summary: body.summary } : {}),
        ...(body.coverUrl !== undefined ? { coverUrl: body.coverUrl } : {}),
        ...(body.contentHtml !== undefined ? { contentHtml: cleanContentHtml(body.contentHtml) } : {}),
        ...(body.sourceName !== undefined ? { sourceName: body.sourceName || null } : {}),
        ...(body.sourceUrl !== undefined ? { sourceUrl: body.sourceUrl || null } : {}),
        ...(body.tags !== undefined ? { tags: body.tags } : {}),
        ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
        ...(body.isPremium !== undefined ? { isPremium: body.isPremium } : {}),
        ...(body.sort !== undefined ? { sort: body.sort } : {}),
        ...(body.status !== undefined
          ? { status: body.status, publishedAt: body.status === 'PUBLISHED' ? (existing.publishedAt ?? new Date()) : null }
          : {}),
      },
    })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: 'article.update',
      targetType: 'article',
      targetId: id,
      detail: { title: updated.title, fields: Object.keys(body), isPremium: updated.isPremium, status: updated.status },
      ip: req.ip,
    })
    return { article: updated }
  })

  app.delete('/admin/content/articles/:id', { preHandler: requirePermissions('content:manage') }, async (req, reply) => {
    const { id } = req.params as { id: string }
    let deleted
    try {
      deleted = await app.prisma.article.delete({ where: { id } })
    } catch (err) {
      if ((err as { code?: string }).code === 'P2025') return reply.code(404).send({ message: '文章不存在' })
      throw err
    }
    await writeAudit(app.prisma, { actorId: req.currentUser!.id, action: 'article.delete', targetType: 'article', targetId: id, detail: { title: deleted.title }, ip: req.ip })
    return { ok: true }
  })

  app.get('/admin/content/courses', { preHandler: requirePermissions('content:manage') }, async () => {
    const items = await app.prisma.course.findMany({ orderBy: [{ sort: 'asc' }, { updatedAt: 'desc' }, { id: 'asc' }], include: { lessons: { orderBy: [{ sort: 'asc' }, { id: 'asc' }] } } })
    return { items }
  })

  app.post('/admin/content/courses', { preHandler: requirePermissions('content:manage') }, async (req, reply) => {
    const body = courseWriteSchema.parse(req.body)
    const { lessons, ...courseFields } = body
    const sorts = assignLessonSorts(lessons)
    const created = await app.prisma.course.create({
      data: {
        ...courseFields,
        coverUrl: body.coverUrl || null,
        lessons: { create: lessons.map((l, idx) => ({ title: l.title, videoUrl: l.videoUrl, isFree: l.isFree, durationSec: l.durationSec ?? null, content: cleanContentHtml(l.content || ''), sort: sorts[idx] })) },
      },
      include: { lessons: { orderBy: [{ sort: 'asc' }, { id: 'asc' }] } },
    })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: 'course.create',
      targetType: 'course',
      targetId: created.id,
      detail: { title: created.title, isFree: created.isFree, priceCents: created.priceCents, status: created.status },
      ip: req.ip,
    })
    return reply.code(201).send({ course: created })
  })

  app.patch('/admin/content/courses/:id', { preHandler: requirePermissions('content:manage') }, async (req, reply) => {
    const { id } = req.params as { id: string }
    const body = courseWriteSchema.partial().parse(req.body)
    const existing = await app.prisma.course.findUnique({ where: { id } })
    if (!existing) return reply.code(404).send({ message: '课程不存在' })
    const { lessons, ...courseFields } = body
    const sorts = lessons ? assignLessonSorts(lessons) : []
    const updated = await app.prisma.$transaction(async (tx) => {
      if (lessons) await tx.lesson.deleteMany({ where: { courseId: id } })
      return tx.course.update({
        where: { id },
        data: {
          ...courseFields,
          ...(body.coverUrl !== undefined ? { coverUrl: body.coverUrl || null } : {}),
          ...(lessons
            ? { lessons: { create: lessons.map((l, idx) => ({ title: l.title, videoUrl: l.videoUrl, isFree: l.isFree, durationSec: l.durationSec ?? null, content: cleanContentHtml(l.content || ''), sort: sorts[idx] })) } }
            : {}),
        },
        include: { lessons: { orderBy: [{ sort: 'asc' }, { id: 'asc' }] } },
      })
    })
    await writeAudit(app.prisma, {
      actorId: req.currentUser!.id,
      action: 'course.update',
      targetType: 'course',
      targetId: id,
      detail: { title: updated.title, fields: Object.keys(body), isFree: updated.isFree, priceCents: updated.priceCents, status: updated.status },
      ip: req.ip,
    })
    return { course: updated }
  })

  app.delete('/admin/content/courses/:id', { preHandler: requirePermissions('content:manage') }, async (req, reply) => {
    const { id } = req.params as { id: string }
    let deleted
    try {
      deleted = await app.prisma.course.delete({ where: { id } })
    } catch (err) {
      if ((err as { code?: string }).code === 'P2025') return reply.code(404).send({ message: '课程不存在' })
      throw err
    }
    await writeAudit(app.prisma, { actorId: req.currentUser!.id, action: 'course.delete', targetType: 'course', targetId: id, detail: { title: deleted.title }, ip: req.ip })
    return { ok: true }
  })
}
