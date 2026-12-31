import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')

const runReadable = (message: string) => {
  const source = app.match(/const readableError = [\s\S]*?\r?\n}\r?\n/)?.[0] || ''
  expect(source).toContain('const readableError')
  const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
  return runInNewContext(`${js}; readableError(new Error(${JSON.stringify(message)}), '标题审核保存失败')`, {})
}

describe('标题审核确认报错文案清洗', () => {
  it('剥掉 Electron IPC 与 EbayCloudApiError 双层英文前缀，保留服务端中文根因', () => {
    const raw = "Error invoking remote method 'ebay:title-decision:confirm': EbayCloudApiError: 标题方案编号与当前优化来源不匹配，请重新生成标题方案后再确认"
    expect(runReadable(raw)).toBe('标题方案编号与当前优化来源不匹配，请重新生成标题方案后再确认')
  })

  it('原有 Error: / TypeError: 前缀剥离不回归', () => {
    expect(runReadable("Error invoking remote method 'x': Error: 下载页内容已变化，请重新生成并审核标题")).toBe('下载页内容已变化，请重新生成并审核标题')
    expect(runReadable("Error invoking remote method 'x': TypeError: 参数类型错误")).toBe('参数类型错误')
  })

  it('confirmTitleDecision 捕获到笼统「请求参数不合法」时给出具体中文根因＋补救动作', () => {
    const start = app.indexOf('const confirmTitleDecision=async()=>')
    const end = app.indexOf("finally{setBusy('')}}", start)
    const slice = app.slice(start, end)
    expect(slice).toContain('服务端未接受标题确认参数')
    expect(slice).toContain('升级')
  })
})
