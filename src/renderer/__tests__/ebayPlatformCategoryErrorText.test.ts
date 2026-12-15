import { describe, expect, it } from 'vitest'
import { readablePlatformCategoryError } from '../useEbayPlatformCategory'

/**
 * 用户口径（2026-12-15 截图红框）：平台类目选择区显示的报错带英文技术串
 * 「Error invoking remote method 'ebay:local-products:platform-categories': Error: …」，
 * 违反「错误与提示必须是完整中文、不得出现英文技术串」。Electron IPC 会把主进程错误包一层前缀，
 * 这里在渲染层剥掉前缀，只留主进程给出的完整中文原因。
 */
describe('平台类目错误文案 · 剥离 IPC 英文前缀', () => {
  it('剥掉 remote method 前缀与 Error: 包装，只留中文原因', () => {
    const raw = new Error("Error invoking remote method 'ebay:local-products:platform-categories': Error: 未能从 eBay 识别出可用的推荐类目。请点「重新获取」重试。")
    const text = readablePlatformCategoryError(raw)
    expect(text).toBe('未能从 eBay 识别出可用的推荐类目。请点「重新获取」重试。')
    expect(text).not.toContain('Error invoking remote method')
    expect(text).not.toContain('Error:')
  })
  it('主进程直接给中文（无前缀）时原样保留', () => {
    expect(readablePlatformCategoryError(new Error('请先填写核心商品词'))).toBe('请先填写核心商品词')
  })
  it('非 Error 或空原因回落完整中文兜底', () => {
    expect(readablePlatformCategoryError('获取平台类目失败')).toBe('获取平台类目失败')
    expect(readablePlatformCategoryError(new Error(''))).toBe('获取平台类目失败')
    expect(readablePlatformCategoryError(undefined)).toBe('获取平台类目失败')
  })
  it('hook 两个失败分支都走同一剥离函数', () => {
    expect(readablePlatformCategoryError(new Error('Error: 保存平台类目失败'))).toBe('保存平台类目失败')
  })
})
