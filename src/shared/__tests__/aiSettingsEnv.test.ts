import { describe, expect, it } from 'vitest'
import { isOrgAiSettingKey, mergeOrgAiSettingsIntoEnv } from '../aiSettingsEnv'

describe('mergeOrgAiSettingsIntoEnv', () => {
  it('组织设置覆盖本机 env（成员继承 owner 密钥）', () => {
    const env = { BAILIAN_API_KEY: 'local-key', BAILIAN_BASE_URL: 'https://local' }
    const merged = mergeOrgAiSettingsIntoEnv(env, { BAILIAN_API_KEY: 'org-key' })
    expect(merged.BAILIAN_API_KEY).toBe('org-key')
    expect(merged.BAILIAN_BASE_URL).toBe('https://local')
  })

  it('本机无密钥时组织密钥生效（消除未配置）', () => {
    const merged = mergeOrgAiSettingsIntoEnv({}, { BAILIAN_API_KEY: 'org-key' })
    expect(merged.BAILIAN_API_KEY).toBe('org-key')
  })

  it('仅白名单键生效，eBay 凭据等非 AI 键被忽略', () => {
    const merged = mergeOrgAiSettingsIntoEnv({}, { EBAY_CLIENT_SECRET: 'x', BAILIAN_API_KEY: 'org-key', RANDOM: 'y' })
    expect(merged.EBAY_CLIENT_SECRET).toBeUndefined()
    expect(merged.RANDOM).toBeUndefined()
    expect(merged.BAILIAN_API_KEY).toBe('org-key')
    expect(isOrgAiSettingKey('EBAY_CLIENT_SECRET')).toBe(false)
  })

  it('空串/非字符串不覆盖本机值', () => {
    const env = { BAILIAN_API_KEY: 'local-key' }
    const merged = mergeOrgAiSettingsIntoEnv(env, { BAILIAN_API_KEY: '', DEEPSEEK_API_KEY: 123 })
    expect(merged.BAILIAN_API_KEY).toBe('local-key')
    expect(merged.DEEPSEEK_API_KEY).toBeUndefined()
  })

  it('不修改入参 env', () => {
    const env = { BAILIAN_API_KEY: 'local-key' }
    mergeOrgAiSettingsIntoEnv(env, { BAILIAN_API_KEY: 'org-key' })
    expect(env.BAILIAN_API_KEY).toBe('local-key')
  })

  it('Omkar/Amazon 抓取 Key 与 OpenAI/零度大模型 Key 纳入组织级继承', () => {
    for (const key of ['OMKAR_API_KEY', 'OPENAI_IMAGE_API_KEY', 'LINDUO_API_KEY']) {
      expect(isOrgAiSettingKey(key)).toBe(true)
    }
    const merged = mergeOrgAiSettingsIntoEnv({}, {
      OMKAR_API_KEY: 'omkar-org', OPENAI_IMAGE_API_KEY: 'openai-org', LINDUO_API_KEY: 'linduo-org', IMAGE_PROXY_URL: 'http://127.0.0.1:7890'
    })
    expect(merged.OMKAR_API_KEY).toBe('omkar-org')
    expect(merged.OPENAI_IMAGE_API_KEY).toBe('openai-org')
    expect(merged.LINDUO_API_KEY).toBe('linduo-org')
    expect(merged.IMAGE_PROXY_URL).toBeUndefined()
  })
})