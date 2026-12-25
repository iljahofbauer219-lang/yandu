/**
 * 组织级 AI/模型设置合并进运行时 env（仅内存，不落盘）。
 * 组织设置优先于本机 .env；仅白名单 AI/模型类键（eBay 凭据/OAuth 不在此列）。
 * 主进程拉取组织设置后调用，使所有懒读 process.env 的服务/ helper 自动继承 owner 配置。
 */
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

export function isOrgAiSettingKey(key: string): boolean {
  return (ORG_AI_SETTING_KEYS as readonly string[]).includes(key)
}

/** 组织设置覆盖本机 env（仅白名单、仅非空字符串）；返回合并结果，不修改入参 */
export function mergeOrgAiSettingsIntoEnv(env: Record<string, string>, settings: Record<string, unknown>): Record<string, string> {
  const next = { ...env }
  for (const key of ORG_AI_SETTING_KEYS) {
    const value = settings[key]
    if (typeof value === 'string' && value.trim()) next[key] = value
  }
  return next
}