import fs from 'node:fs'
import path from 'node:path'
import { DEV_RULE_REGISTRY, devRuleFileName, type DevRuleDocument } from '../../shared/devRules'

const MAX_RULE_CHARS = 200_000

export type DevRuleFetch = (url: string, init?: RequestInit) => Promise<Response>

export async function requireDevRuleOwner(accessToken: unknown, fetchImpl: DevRuleFetch, serverUrl: string): Promise<void> {
  if (typeof accessToken !== 'string' || !accessToken.trim()) throw new Error('登录状态缺失，请重新登录后重试')
  let response: Response
  try {
    response = await fetchImpl(`${serverUrl.replace(/\/+$/, '')}/api/auth/me`, {
      headers: { authorization: `Bearer ${accessToken}` }
    })
  } catch {
    throw new Error('主帐号权限校验失败，请检查网络后重试')
  }
  if (response.status === 401 || response.status === 403) throw new Error('仅主帐号可查看或修改开发规则')
  if (!response.ok) throw new Error('主帐号权限校验失败，请检查网络后重试')
  const data = await response.json().catch(() => null) as { isOwner?: unknown } | null
  if (!data || data.isOwner !== true) throw new Error('仅主帐号可查看或修改开发规则')
}

export function findRepoRootFrom(startDir: string): string | null {
  let current = path.resolve(startDir)
  for (let depth = 0; depth < 12; depth += 1) {
    if (fs.existsSync(path.join(current, 'pnpm-workspace.yaml')) && fs.existsSync(path.join(current, 'package.json'))) {
      return current
    }
    const parent = path.dirname(current)
    if (parent === current) break
    current = parent
  }
  return null
}

function resolveRuleFilePath(rootDir: string, pageKey: unknown): { filePath: string; fileName: string; relativePath: string } {
  const fileName = devRuleFileName(pageKey)
  const dir = path.resolve(rootDir, 'docs', 'dev-rules')
  const filePath = path.resolve(dir, fileName)
  if (!filePath.startsWith(`${dir}${path.sep}`)) throw new Error('非法规则文件路径')
  return { filePath, fileName, relativePath: DEV_RULE_REGISTRY[pageKey as string].relativePath }
}

export function readDevRuleFile(rootDir: string, pageKey: unknown): DevRuleDocument {
  const key = pageKey as string
  const { filePath, fileName, relativePath } = resolveRuleFilePath(rootDir, pageKey)
  if (!fs.existsSync(filePath)) {
    return { pageKey: key, fileName, relativePath, content: '', exists: false, updatedAt: null }
  }
  const stat = fs.statSync(filePath)
  return { pageKey: key, fileName, relativePath, content: fs.readFileSync(filePath, 'utf8'), exists: true, updatedAt: stat.mtime.toISOString() }
}

export function writeDevRuleFile(rootDir: string, pageKey: unknown, content: unknown): DevRuleDocument & { ok: boolean } {
  const key = pageKey as string
  const { filePath, fileName, relativePath } = resolveRuleFilePath(rootDir, pageKey)
  if (typeof content !== 'string') throw new Error('规则内容必须是文本')
  if (content.length > MAX_RULE_CHARS) throw new Error(`规则内容过长（上限 ${MAX_RULE_CHARS} 字）`)
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const tempPath = `${filePath}.tmp-${process.pid}`
  fs.writeFileSync(tempPath, content, 'utf8')
  fs.renameSync(tempPath, filePath)
  const stat = fs.statSync(filePath)
  return { ok: true, pageKey: key, fileName, relativePath, content, exists: true, updatedAt: stat.mtime.toISOString() }
}
