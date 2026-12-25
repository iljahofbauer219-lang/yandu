/**
 * Amazon 数据源配置页组织级化接线守卫（源码字面串断言）。
 * owner 保存→组织密文同步＋refreshAiSettings；成员只读继承、无保存/清除入口。
 * 大模型 API Key 页 OpenAI/零度并入组织级映射。
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const llmKeys = readFileSync(path.resolve(process.cwd(), 'src/renderer/LlmApiKeysPage.tsx'), 'utf8')
const page = app.slice(app.indexOf('function AmazonDataSourcePage('), app.indexOf('\n}', app.indexOf('function AmazonDataSourcePage(')) + 2)

describe('Amazon 数据源配置页组织级继承', () => {
  it('按 role.manage 区分 owner/成员，成员无保存与清除入口', () => {
    expect(page).toContain("hasPermission(profile, 'role.manage')")
    expect(page).toContain('canEditOrg')
    expect(page).toContain('组织级密钥由主帐号配置，成员自动继承')
  })

  it('owner 保存/清除同步组织密文并刷新主进程 env', () => {
    expect(page).toContain('updateOrgAiSettings({ OMKAR_API_KEY:')
    expect(page).toContain('window.desktop.org.refreshAiSettings(token)')
  })
})

describe('大模型 API Key 页组织级映射扩围', () => {
  it('OpenAI 与零度并入组织级（成员继承，无需本机 .env）', () => {
    expect(llmKeys).toContain("openai: 'OPENAI_IMAGE_API_KEY'")
    expect(llmKeys).toContain("linduo: 'LINDUO_API_KEY'")
  })
})