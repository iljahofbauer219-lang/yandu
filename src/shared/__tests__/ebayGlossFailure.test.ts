/**
 * 释义失败原因中文化守卫：
 * 主进程与渲染层共用同一套中文原因；英文技术串（含百炼 400「输入长度超限」）不得外泄到界面，
 * 且确定性的失败不得被写成「稍后重试」这类无效建议。
 */
import { describe, expect, it } from 'vitest'
import { describeEbayGlossFailure } from '../ebayGlossFailure'

describe('市场词释义失败原因中文化', () => {
  it('缺 Key 给出配置入口', () => {
    const text = describeEbayGlossFailure(new Error('未配置百炼 API Key（BAILIAN_KEY_MISSING）：请到 AI总部 → 大模型API Key 保存后重试'))
    expect(text).toContain('百炼 API Key')
    expect(text).toContain('AI总部')
    expect(text).not.toContain('BAILIAN_KEY_MISSING')
  })

  it('额度不足与限流分开提示', () => {
    expect(describeEbayGlossFailure(new Error('翻译服务额度不足：insufficient balance'))).toContain('额度不足')
    expect(describeEbayGlossFailure(new Error('翻译服务请求过于频繁：429 too many requests'))).toContain('过于频繁')
  })

  it('连接失败给出可执行的中文原因', () => {
    const text = describeEbayGlossFailure(new Error('网页翻译失败：fetch failed'))
    expect(text).toContain('连接失败')
    expect(text).not.toMatch(/fetch failed/i)
  })

  it('输入超长给确定性中文原因，不误报「稍后重试」', () => {
    const text = describeEbayGlossFailure(new Error('网页翻译失败：Range of input length should be [1, 8192]'))
    expect(text).toContain('过长')
    expect(text).toContain('缩短')
    expect(text).not.toMatch(/Range of input length/i)
    expect(text).not.toContain('稍后重试')
  })

  it('未知英文错误只给中文兜底，不外泄技术串', () => {
    const text = describeEbayGlossFailure(new Error("No handler registered for 'ebay:market-research:gloss'"))
    expect(text).toContain('翻译服务')
    expect(text).not.toMatch(/No handler registered/i)
    expect(text).not.toMatch(/[A-Za-z]{4,}/)
  })

  it('已是中文的业务原因原样保留', () => {
    expect(describeEbayGlossFailure(new Error('数据库尚未初始化'))).toBe('数据库尚未初始化。')
  })

  it('IPC 信封前缀被剥离后再判定', () => {
    const text = describeEbayGlossFailure(new Error("Error invoking remote method 'ebay:market-research:gloss': Error: 数据库尚未初始化"))
    expect(text).toBe('数据库尚未初始化。')
  })
})
