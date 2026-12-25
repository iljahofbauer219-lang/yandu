import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { PrismaClient } from '@prisma/client'
import { PHONE_REGEX } from '../src/rbac/permissions.js'
import { runSeed, type SeedData } from '../src/seed/runSeed.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const seedCandidates = [
  path.join(__dirname, '../prisma/seed-data.json'),
  path.join(__dirname, '../../prisma/seed-data.json'),
]
const seedPath = seedCandidates.find((p) => existsSync(p))
if (!seedPath) throw new Error(`未找到 seed-data.json（尝试过：${seedCandidates.join(', ')}）`)
const data = JSON.parse(readFileSync(seedPath, 'utf8')) as SeedData

const adminPhone = process.env.ADMIN_INITIAL_PHONE || undefined
const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || undefined
if (adminPhone && !PHONE_REGEX.test(adminPhone)) {
  throw new Error('ADMIN_INITIAL_PHONE 不符合手机号格式 /^1\\d{10}$/')
}
if (adminPhone && (!adminPassword || adminPassword.length < 8)) {
  throw new Error('配置 ADMIN_INITIAL_PHONE 时须提供至少 8 位的 ADMIN_INITIAL_PASSWORD')
}

const prisma = new PrismaClient()
try {
  const result = await runSeed(prisma, data, { adminPhone, adminPassword })
  console.log('[seed] 完成：', JSON.stringify(result))
} finally {
  await prisma.$disconnect()
}
