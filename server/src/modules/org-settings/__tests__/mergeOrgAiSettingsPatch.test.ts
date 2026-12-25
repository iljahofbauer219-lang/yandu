import { describe, expect, it } from 'vitest'
import { mergeOrgAiSettingsPatch } from '../merge.js'

const KEYS = ['BAILIAN_API_KEY', 'DEEPSEEK_API_KEY', 'OMKAR_API_KEY'] as const

describe('mergeOrgAiSettingsPatch（组织设置 PUT 合并语义）', () => {
  it('单键补丁保留既有其余键（根治整行覆盖抹掉其他密钥）', () => {
    const existing = { BAILIAN_API_KEY: 'bailian-org', DEEPSEEK_API_KEY: 'deepseek-org' }
    const merged = mergeOrgAiSettingsPatch(existing, { OMKAR_API_KEY: 'omkar-org' }, KEYS)
    expect(merged).toEqual({ BAILIAN_API_KEY: 'bailian-org', DEEPSEEK_API_KEY: 'deepseek-org', OMKAR_API_KEY: 'omkar-org' })
  })

  it('显式空串清除该键，其余键保留', () => {
    const existing = { BAILIAN_API_KEY: 'bailian-org', DEEPSEEK_API_KEY: 'deepseek-org' }
    const merged = mergeOrgAiSettingsPatch(existing, { BAILIAN_API_KEY: '' }, KEYS)
    expect(merged).toEqual({ DEEPSEEK_API_KEY: 'deepseek-org' })
  })

  it('非白名单键与非字符串值忽略', () => {
    const merged = mergeOrgAiSettingsPatch({}, { EBAY_CLIENT_SECRET: 'x', BAILIAN_API_KEY: 123, OMKAR_API_KEY: 'ok' }, KEYS)
    expect(merged).toEqual({ OMKAR_API_KEY: 'ok' })
  })

  it('值去首尾空白；纯空白视为清除', () => {
    const existing = { OMKAR_API_KEY: 'old' }
    const merged = mergeOrgAiSettingsPatch(existing, { OMKAR_API_KEY: '  new  ', BAILIAN_API_KEY: '   ' }, KEYS)
    expect(merged).toEqual({ OMKAR_API_KEY: 'new' })
  })

  it('不修改入参', () => {
    const existing = { BAILIAN_API_KEY: 'bailian-org' }
    const body = { BAILIAN_API_KEY: 'changed' }
    mergeOrgAiSettingsPatch(existing, body, KEYS)
    expect(existing.BAILIAN_API_KEY).toBe('bailian-org')
    expect(body.BAILIAN_API_KEY).toBe('changed')
  })
})