import { execFile } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { PrismaClient } from '@prisma/client'
import { runSeed, type SeedData } from '../src/seed/runSeed.js'
import { buildApp } from '../src/app.js'
import { loadConfig } from '../src/config.js'
import { DevEchoSmsSender } from '../src/sms/sender.js'

const execFileAsync = promisify(execFile)
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

async function pickFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = createServer()
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address()
      if (!addr || typeof addr === 'string') return reject(new Error('无法分配端口'))
      const port = addr.port
      srv.close(() => resolve(port))
    })
    srv.on('error', reject)
  })
}

const dataDir = path.join(rootDir, '.dev-data', 'pglite')
mkdirSync(dataDir, { recursive: true })
const db = new PGlite(dataDir)
const port = await pickFreePort()
const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 50 })
await server.start()
await db.waitReady
await db.query('SELECT 1')

const databaseUrl = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`
await execFileAsync(path.join(rootDir, 'node_modules/.bin/prisma'), ['migrate', 'deploy'], {
  cwd: rootDir,
  env: { ...process.env, DATABASE_URL: databaseUrl },
})

const prismaUrl = `${databaseUrl}?connection_limit=1&pgbouncer=true`
const prisma = new PrismaClient({ datasources: { db: { url: prismaUrl } } })
const data = JSON.parse(readFileSync(path.join(rootDir, 'prisma/seed-data.json'), 'utf8')) as SeedData
const adminPhone = process.env.ADMIN_INITIAL_PHONE || '13800000001'
const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || 'Admin12345!'
const seeded = await runSeed(prisma, data, { adminPhone, adminPassword })
console.log('[dev-local] 种子完成：', JSON.stringify(seeded))

const config = loadConfig({ ...process.env, DATABASE_URL: prismaUrl, NODE_ENV: 'development', JWT_SECRET: process.env.JWT_SECRET || 'dev-local-only-secret-key-0123456789abcdef' })
class LoggingSmsSender extends DevEchoSmsSender {
  override async sendVerificationCode(phone: string, code: string) {
    console.log(`[dev-local-sms] phone=${phone} code=${code}`)
    return super.sendVerificationCode(phone, code)
  }
}
const smsSender = new LoggingSmsSender()
const app = await buildApp({ config, prisma, smsSender })
await app.listen({ host: config.HOST, port: config.PORT })
console.log(`[dev-local] API listening on http://${config.HOST}:${config.PORT}（测试短信走 DevEcho，验证码见 DB SmsCode 或短信日志；管理员 ${adminPhone}）`)

const shutdown = async () => {
  await app.close()
  await prisma.$disconnect()
  await server.stop()
  await db.close()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
