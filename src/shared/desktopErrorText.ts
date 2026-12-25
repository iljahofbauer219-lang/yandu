/**
 * 桌面 IPC 错误中文化：把底层英文技术串（Error invoking remote method / No handler registered / 超时等）
 * 转成中文全文提示；未知错误中文兜底并保留原文含义，供横幅全文展示（配合动作按钮，不截断不直显英文串）。
 *
 * 关键区分（2026-12-23 根治 Windows「inbound:confirm 未注册」误标）：
 * - 「No handler registered for 'X'」＝通道真未注册（main 旧于渲染器/未重启）→ 重启指引；
 * - 「Error invoking remote method 'X': Error: …」＝通道存在但 handler 抛错 → 剥离包装 surfaced 内层真实错误，
 *   不得误标「未注册」把用户引去无效的重启/重装。
 */
import { isNetworkError } from './networkError'

const IPC_WRAPPER = /^Error invoking remote method '[^']+':\s*/
const ERROR_PREFIX = /^(?:Uncaught\s+)?(?:TypeError|RangeError|Error):\s*/
const EN_TECH_SIGNAL = /[A-Za-z]+Error\b|net::|ERR_[A-Z_]{3,}|ECONN|ETIMEDOUT|ENOENT|ENOSPC|^\s*at\s|\(https?:\/\/|HTTP \d{3}/
const HAS_CJK = /[一-鿿]/

/** 剥离 Electron IPC reject 的英文包装（可多层），露出内层真实错误文本 */
export function unwrapIpcError(raw: string): string {
  let text = (raw || '').trim()
  for (let pass = 0; pass < 3; pass += 1) {
    const next = text.replace(IPC_WRAPPER, '').replace(ERROR_PREFIX, '').trim()
    if (next === text) break
    text = next
  }
  return text
}

/** SQLite 约束裸英文串→中文语义（本地缓存与组织真值不一致类），不直出技术串 */
export function describeDbConstraint(text: string): string | null {
  if (/FOREIGN KEY constraint failed/i.test(text)) return '本地缓存与组织共享数据关联不一致'
  if (/NOT NULL constraint failed/i.test(text)) return '本地缓存记录缺少必填字段'
  if (/UNIQUE constraint failed/i.test(text)) return '本地缓存记录重复'
  return null
}

export function describeDesktopError(reason: unknown, context: string): string {
  const raw = reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : ''
  const message = raw.trim()
  if (!message) return `${context}失败：未知错误。请重试，仍失败请重启应用后再试`
  const missingChannel = message.match(/No handler registered for '([^']+)'/)?.[1]
  if (missingChannel) {
    return `${context}失败：本地服务通道『${missingChannel}』未注册，通常为应用未重启加载新版本。请重启应用后重试`
  }
  const inner = unwrapIpcError(message)
  if (/SERVER_SESSION_EXPIRED/.test(inner)) return `${context}失败：登录会话已过期，刷新后将自动重试一次，仍失败请重新登录`
  if (/timeout|timed out|ETIMEDOUT/i.test(inner)) return `${context}失败：服务响应超时，请检查网络或服务器状态后重试`
  if (isNetworkError(inner)) return `${context}失败：网络异常，请检查网络或服务器状态后重试`
  const dbConstraint = describeDbConstraint(inner)
  if (dbConstraint) return `${context}失败：${dbConstraint}。请重试，仍失败请重启应用后再试`
  if (inner && !HAS_CJK.test(inner) && EN_TECH_SIGNAL.test(inner)) return `${context}失败：服务处理异常，请重试，仍失败请重启应用后再试`
  return `${context}失败：${inner || '未知错误'}。请重试，仍失败请重启应用后再试`
}