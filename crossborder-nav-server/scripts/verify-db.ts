import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { PrismaClient } from '@prisma/client'
import { verifyPassword } from '../src/auth/password.js'
import { buildApp } from '../src/app.js'
import { runSeed, type SeedData } from '../src/seed/runSeed.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const port = Number(process.env.VERIFY_DB_PORT ?? 55439)
const dataDir = mkdtempSync(path.join(tmpdir(), 'nav-pg-verify-'))
const databaseUrl = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`
const adminPhone = '13800138000'
const adminPassword = 'TestAdmin123!'

async function main() {
  const db = new PGlite(dataDir)
  const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 50 })
  await server.start()
  await db.waitReady
  await db.query('SELECT 1')
  let prisma: PrismaClient | undefined
  try {
    const bin = path.join(root, 'node_modules/.bin/prisma')
    for (let attempt = 1; ; attempt++) {
      try {
        await execFileAsync(bin, ['migrate', 'deploy'], {
          cwd: root,
          env: { ...process.env, DATABASE_URL: databaseUrl },
        })
        break
      } catch (err) {
        if (attempt >= 5) throw err
        await new Promise((r) => setTimeout(r, 1500))
      }
    }
    console.log('[verify-db] prisma migrate deploy OK')

    const prismaUrl = `${databaseUrl}?connection_limit=1`
    prisma = new PrismaClient({ datasources: { db: { url: prismaUrl } } })
    await prisma.$queryRaw`SELECT 1`

    const data = JSON.parse(readFileSync(path.join(root, 'prisma/seed-data.json'), 'utf8')) as SeedData
    const first = await runSeed(prisma, data, { adminPhone, adminPassword })
    const second = await runSeed(prisma, data, { adminPhone, adminPassword })
    if (first.sites !== data.sites.length || second.sites !== data.sites.length) {
      throw new Error(`种子站点数不一致：expected=${data.sites.length} first=${first.sites} second=${second.sites}`)
    }

    const admin = await prisma.user.findUniqueOrThrow({
      where: { phone: adminPhone },
      include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
    })
    if (!verifyPassword(adminPassword, admin.passwordHash)) throw new Error('管理员密码校验失败')
    const roleCodes = admin.roles.map((r) => r.role.code).sort()
    const permCodes = new Set(admin.roles.flatMap((r) => r.role.permissions.map((p) => p.permission.code)))

    const categoryBreakdown = await prisma.navCategory.findMany({
      include: { _count: { select: { sites: true } } },
      orderBy: { sort: 'asc' },
    })
    const pendingCount = await prisma.navSite.count({ where: { status: 'PENDING' } })

    const app = await buildApp({
      config: { DATABASE_URL: prismaUrl, HOST: '127.0.0.1', PORT: 8790, JWT_SECRET: '0123456789abcdef', JWT_EXPIRES_IN: '7d', NODE_ENV: 'test', ALIYUN_SMS_ACCESS_KEY_ID: '', ALIYUN_SMS_ACCESS_KEY_SECRET: '', ALIYUN_SMS_SIGN_NAME: '', ALIYUN_SMS_TEMPLATE_CODE: '' },
      prisma,
    })
    const health = await app.inject({ method: 'GET', url: '/health' })
    await app.close()
    if (health.statusCode !== 200) throw new Error('/health 非 200')

    console.log('[verify-db] 汇总：', JSON.stringify({
      first,
      second,
      roleCodes,
      adminPermissionCount: permCodes.size,
      categoryCount: categoryBreakdown.length,
      categorySiteCounts: categoryBreakdown.map((c) => `${c.name}:${c._count.sites}`),
      pendingCount,
    }, null, 2))
  } finally {
    if (prisma) await prisma.$disconnect()
    await server.stop()
    await db.close()
    rmSync(dataDir, { recursive: true, force: true })
  }
}

main().catch((err) => {
  console.error('[verify-db] FAILED:', err)
  process.exit(1)
})
