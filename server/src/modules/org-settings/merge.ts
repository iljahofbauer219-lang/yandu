/** 组织设置 PUT 合并语义：补丁覆盖同名键、显式空串清除、未提及键保留（根治整行覆盖抹掉其他密钥）。 */
export function mergeOrgAiSettingsPatch(
  existing: Record<string, string>,
  body: Record<string, unknown>,
  allowedKeys: readonly string[]
): Record<string, string> {
  const next = { ...existing }
  for (const key of allowedKeys) {
    const value = body[key]
    if (typeof value !== 'string') continue
    const trimmed = value.trim()
    if (trimmed) next[key] = trimmed
    else delete next[key]
  }
  return next
}