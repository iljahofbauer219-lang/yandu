import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 用户口径（2026-11-29 21:29 截图）：优品进入 AI优化后万相2.7 Pro 应用场景图生成卡与排序行破图；
 * 既有要求＝AI 生成图必须存自有服务器。实锤：多生图/场景图任务 outputUrl 留 20260804 dashscope 临时链
 * （rehost 接线前的存量），且生成当刻 permanentize 失败/未登录时 renderer 忽略 notice 静默留临时链。
 * 修复＝生成当刻 ensureServerHostedUrl 强制服务器地址（失败中文报错不留临时链）＋读取存量时愈合为
 * 「生成图临时链已过期或未转存自有服务器，请重新生成」（FAILED、清空破图 URL）。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')

describe('AI生成图必须落自有服务器', () => {
  it('临时链宿主表＋生成当刻强制服务器地址（单张与批量两路）', () => {
    expect(app).toContain('const PROVIDER_TEMP_HOST=/^https?:\\/\\/[^/]*(dashscope|aliyuncs|bfl|blackforest|volces|ark)/i')
    expect(app).toContain('function ensureServerHostedUrl(url:string,notice?:string):string {')
    expect(app).toContain('生成图未能转存自有服务器（')
    expect(app).toContain("const outputUrl=ensureServerHostedUrl(result.imageUrls[0]||'',result.notice)")
    expect(app).toContain("outputUrl=ensureServerHostedUrl(result.imageUrls[0]||'',result.notice);if(!outputUrl)throw new Error('模型没有返回图片')")
  })
  it('存量临时链记录读取时愈合为请重新生成（不渲染破图）', () => {
    expect(app).toContain('function healLegacyProviderTasks(project:ImageProductionProject):ImageProductionProject {')
    expect(app).toContain('value.map(item=>healLegacyProviderTasks(withDefaultStyleLock(item)))')
    expect(app).toContain('生成图临时链已过期或未转存自有服务器，请重新生成')
    expect(app).toContain("outputUrl:'',finalOutputUrl:''")
  })
  it('主进程生成与仅转存恢复分别接入持久化服务', () => {
    const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
    expect(main).toContain("ipcMain.handle('image:generate'")
    expect(main).toContain("return generatePersistedImage(request, { serverUrl: readServerUrl(), accessToken: typeof accessToken === 'string' ? accessToken : '' }, dispatchImageGeneration, recoverable === true)")
    expect(main).toContain("ipcMain.handle('image:recover-assets'")
    expect(main).toContain('return await savePersistedOptimizationDraft(input,')
    expect(main).not.toContain('if(!accessToken)return database.saveEbayOptimizationDraft(input)')
  })
})
