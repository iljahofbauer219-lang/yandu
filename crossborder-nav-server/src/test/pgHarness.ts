import { execFile } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { PrismaClient } from '@prisma/client'
import { runSeed } from '../seed/runSeed.js'

const execFileAsync = promisify(execFile)
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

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

export async function startTestDb() {
  const port = await pickFreePort()
  const dataDir = mkdtempSync(path.join(tmpdir(), 'nav-pg-test-'))
  const db = new PGlite(dataDir)
  const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 50 })
  await server.start()
  await db.waitReady
  await db.query('SELECT 1')

  const databaseUrl = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres`
  await execFileAsync(path.join(rootDir, 'node_modules/.bin/prisma'), ['migrate', 'deploy'], {
    cwd: rootDir,
    env: { ...process.env, DATABASE_URL: databaseUrl },
  })

  const prismaUrl = `${databaseUrl}?connection_limit=1`
  const prisma = new PrismaClient({ datasources: { db: { url: prismaUrl } } })
  await runSeed(prisma, { categories: [], sites: [] }, { adminPhone: '13800000001', adminPassword: 'Admin12345!' })

  return {
    prisma,
    databaseUrl: prismaUrl,
    close: async () => {
      await prisma.$disconnect()
      await server.stop()
      await db.close()
      rmSync(dataDir, { recursive: true, force: true })
    },
  }
}
