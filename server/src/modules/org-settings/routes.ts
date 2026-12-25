/**
 * 组织级 AI/模型设置共享（2026-12-24）：owner 配置一次、组织成员读取继承，
 * 消除成员机器「未配置百炼 API Key」。value 以 AES-256-GCM 密文存 org_settings，
 * 密钥派生自 JWT_SECRET（生产必存），不新增 env、不复用 linduo pricing 的 dev 兜底密钥。
 * 读接口对组织成员返回解密值（成员端内存使用、不落盘明文）；写仅 owner/role.manage。
 */
import type { FastifyInstance } from 'fastify'
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto'
import { z } from 'zod'
import { writeAudit } from '../../lib/audit.js'
import { prisma } from '../../lib/prisma.js'
import { mergeOrgAiSettingsPatch } from './merge.js'

const ALGO = 'aes-256-gcm'
const IV_LENGTH = 12
const KDF_SALT = 'yandu-org-settings-v1'

function masterKey(): Buffer {
  const secret = String(process.env.JWT_SECRET || '').trim()
  if (!secret) throw new Error('[org-settings] 缺少 JWT_SECRET，无法派生设置加密密钥')
  return scryptSync(secret, KDF_SALT, 32)
}

export function encryptSetting(plain: string): string {
  if (!plain) return ''
  const iv = randomBytes(IV_LENGTH)
  const cipher = createCipheriv(ALGO, masterKey(), iv)
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString('base64')
}

export function decryptSetting(payload: string): string {
  if (!payload) return ''
  const buf = Buffer.from(payload, 'base64')
  if (buf.length < IV_LENGTH + 16) throw new Error('密文长度不足')
  const decipher = createDecipheriv(ALGO, masterKey(), buf.subarray(0, IV_LENGTH))
  decipher.setAuthTag(buf.subarray(IV_LENGTH, IV_LENGTH + 16))
  return Buffer.concat([decipher.update(buf.subarray(IV_LENGTH + 16)), decipher.final()]).toString('utf8')
}

/** 允许组织级共享的 AI/模型类 env 键（eBay 店铺凭据/OAuth 不在此列）；与 src/shared/aiSettingsEnv.ts 对账守卫 */
export const ORG_AI_SETTING_KEYS = [
  'BAILIAN_API_KEY',
  'BAILIAN_BASE_URL',
  'BAILIAN_QUERY_MODEL',
  'BAILIAN_CORE_TERM_MODEL',
  'BAILIAN_CLASSIFY_MODEL',
  'BAILIAN_TITLE_MODEL',
  'BAILIAN_VISION_MODEL',
  'BAILIAN_IMAGE_GROUNDING_MODEL',
  'DEEPSEEK_API_KEY',
  'DEEPSEEK_BASE_URL',
  'DEEPSEEK_MODEL',
  'ARK_API_KEY',
  'ARK_BASE_URL',
  'VOLC_TTS_APP_ID',
  'VOLC_TTS_ACCESS_TOKEN',
  'OMKAR_API_KEY',
  'OPENAI_IMAGE_API_KEY',
  'LINDUO_API_KEY'
] as const

const aiSettingsSchema = z.record(z.string()).default({})

function pickAiSettings(input: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const key of ORG_AI_SETTING_KEYS) {
    const value = input[key]
    if (typeof value === 'string') out[key] = value
  }
  return out
}

export async function orgSettingsRoutes(app: FastifyInstance) {
  app.addHook('preHandler', app.authenticate)

  // 成员读继承：返回解密后的组织 AI 设置（无配置返回 {}）
  app.get('/settings/ai', async request => {
    const row = await prisma.orgSetting.findUnique({ where: { orgId_key: { orgId: request.currentUser.orgId, key: 'ai' } } })
    if (!row || !row.value) return {}
    try {
      return JSON.parse(decryptSetting(row.value)) as Record<string, string>
    } catch {
      return {}
    }
  })

  // owner/role.manage 写：密文存储，审计不含明文；补丁合并保留未提及键（单键编辑不抹掉其余密钥）
  app.put('/settings/ai', { preHandler: [app.requirePermission('role.manage')] }, async request => {
    const body = aiSettingsSchema.parse(request.body)
    const row = await prisma.orgSetting.findUnique({ where: { orgId_key: { orgId: request.currentUser.orgId, key: 'ai' } } })
    let existing: Record<string, string> = {}
    if (row?.value) {
      try { existing = JSON.parse(decryptSetting(row.value)) as Record<string, string> } catch { /* 密文损坏按空重建 */ }
    }
    const settings = mergeOrgAiSettingsPatch(existing, body, ORG_AI_SETTING_KEYS)
    const value = encryptSetting(JSON.stringify(settings))
    const now = new Date().toISOString()
    await prisma.orgSetting.upsert({
      where: { orgId_key: { orgId: request.currentUser.orgId, key: 'ai' } },
      create: { orgId: request.currentUser.orgId, key: 'ai', value, updatedAt: now },
      update: { value, updatedAt: now }
    })
    await writeAudit(prisma, {
      orgId: request.currentUser.orgId, userId: request.currentUser.id, action: 'org.settings.ai.update',
      targetType: 'ORG', targetId: request.currentUser.orgId, detail: { keys: Object.keys(pickAiSettings(body)) }, ip: request.ip
    })
    return { ok: true, keys: Object.keys(settings) }
  })
}