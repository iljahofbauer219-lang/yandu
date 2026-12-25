import fs from 'node:fs'
import path from 'node:path'
import { DEV_RULE_REGISTRY, devRuleFileName, type DevRuleAppendResult, type DevRuleDocument, type DevRuleOptimizeResult, type DevRuleSectionSaveResult } from '../../shared/devRules'
import { appendDevRuleSection, replaceDevRuleSection } from '../../shared/devRuleSections'
import { describeLlmHttpStatus } from '../../shared/llmTransportError'

const MAX_RULE_CHARS = 200_000
const MAX_OPTIMIZE_INPUT_CHARS = 20_000

const OPTIMIZE_SYSTEM_PROMPT = [
  '你是跨境电商桌面应用的开发规则整理助手，专门把主帐号口述/粗略输入的草稿整理成开发大模型可直接遵守的规则条款。',
  '输出要求：',
  '1. 直接输出精简的中文规则条款正文（可用「适用场景：…」开头并配若干「- 」要点），不要用代码围栏包裹。',
  '2. 每条规则写清触发条件与具体要求，强制项用「必须」，禁止项用「不得」或「禁止」明确写出。',
  '3. 不得臆造草稿中没有的功能、字段、阈值或数字指标；含义含糊但无法确认时保留原意并写成明确检查项。',
  '4. 只输出规则条款本身，不要输出「目标/上下文/步骤」等提示词小节标题，不要解释你做了什么。'
].join('\n')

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

function atomicWriteDevRuleContent(rootDir: string, pageKey: unknown, content: string): { ok: boolean; pageKey: string; fileName: string; relativePath: string; content: string; exists: boolean; updatedAt: string } {
  const key = pageKey as string
  const { filePath, fileName, relativePath } = resolveRuleFilePath(rootDir, pageKey)
  if (content.length > MAX_RULE_CHARS) throw new Error(`规则内容过长（上限 ${MAX_RULE_CHARS} 字）`)
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  const tempPath = `${filePath}.tmp-${process.pid}`
  fs.writeFileSync(tempPath, content, 'utf8')
  fs.renameSync(tempPath, filePath)
  const stat = fs.statSync(filePath)
  return { ok: true, pageKey: key, fileName, relativePath, content, exists: true, updatedAt: stat.mtime.toISOString() }
}

export function writeDevRuleSection(rootDir: string, pageKey: unknown, sectionIndex: unknown, heading: unknown, body: unknown): DevRuleSectionSaveResult {
  const doc = readDevRuleFile(rootDir, pageKey)
  if (!doc.exists) throw new Error('规则文件尚不存在，请先新增规则或初始化文件')
  const nextContent = replaceDevRuleSection(doc.content, sectionIndex, heading, body)
  return { ...atomicWriteDevRuleContent(rootDir, pageKey, nextContent), sectionIndex: sectionIndex as number }
}

export function appendDevRuleFile(rootDir: string, pageKey: unknown, title: unknown, body: unknown): DevRuleAppendResult {
  const doc = readDevRuleFile(rootDir, pageKey)
  const appended = appendDevRuleSection(doc.exists ? doc.content : '', title, body)
  return { ...atomicWriteDevRuleContent(rootDir, pageKey, appended.content), heading: appended.heading, sectionIndex: appended.sectionIndex }
}

export interface DeepSeekOptimizeConfig {
  apiKey?: string
  baseUrl?: string
  model?: string
}

export async function optimizeDevRuleDraft(draft: unknown, fetchImpl: DevRuleFetch, config?: DeepSeekOptimizeConfig): Promise<DevRuleOptimizeResult> {
  if (typeof draft !== 'string' || !draft.trim()) throw new Error('请先输入要优化的规则草稿内容')
  if (draft.length > MAX_OPTIMIZE_INPUT_CHARS) throw new Error(`草稿内容过长（上限 ${MAX_OPTIMIZE_INPUT_CHARS} 字），请拆分后再优化`)
  const apiKey = (config && config.apiKey !== undefined ? config.apiKey : String(process.env.DEEPSEEK_API_KEY || '')).trim()
  if (!apiKey) throw new Error('未配置 DeepSeek API Key，请先在「大模型 API Key」页配置后再使用输入优化')
  const baseUrl = String(config?.baseUrl ?? process.env.DEEPSEEK_BASE_URL ?? '').trim() || 'https://api.deepseek.com'
  const model = String(config?.model ?? process.env.DEEPSEEK_MODEL ?? '').trim() || 'deepseek-v4-flash'
  const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`

  let response: Response
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 1_200,
        thinking: { type: 'disabled' },
        messages: [
          { role: 'system', content: OPTIMIZE_SYSTEM_PROMPT },
          { role: 'user', content: draft }
        ]
      })
    })
  } catch {
    throw new Error('输入优化网络请求失败或超时，请检查网络连接后重试')
  }
  const payload = await response.json().catch(() => null) as { choices?: Array<{ message?: { content?: string | null } }>; error?: { message?: string } } | null
  if (!response.ok) {
    throw new Error(describeLlmHttpStatus(response.status, payload?.error?.message, 'DeepSeek'))
  }
  const raw = String(payload?.choices?.[0]?.message?.content ?? '').trim()
  const unfenced = raw.replace(/^```(?:markdown|md|text)?\s*\r?\n?/i, '').replace(/\r?\n?```$/, '').trim()
  if (!unfenced) throw new Error('模型未返回有效的优化内容，请调整草稿后重试')
  return { ok: true, content: unfenced }
}
