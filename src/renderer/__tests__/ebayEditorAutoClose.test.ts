import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

const app = readFileSync('src/renderer/App.tsx', 'utf8').replace(/\r\n/g, '\n')
const slice = (start: string) => {
  const from = app.indexOf(start)
  expect(from, `${start} 必须存在`).toBeGreaterThan(-1)
  const next = app.indexOf('\n  const ', from + start.length)
  return app.slice(from, next === -1 ? undefined : next)
}

describe('刷新后重新编辑保留本地内容', () => {
  const run = (cached: string | null) => {
    const source = app.match(/function readPublishEditorDraft\([\s\S]*?\n}\n/)?.[0] || 'function readPublishEditorDraft(){ return {} }'
    const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText
    return runInNewContext(`${js}; readPublishEditorDraft({id:'p1',latestSnapshotId:'v2'})`, {
      localStorage: { getItem: () => cached },
      scopedStorageKey: (_prefix: string, id: string) => id,
      readScopedItem: (_storage: unknown, _key: string) => cached,
      ebayLocalProductDraft: () => ({title:'本地已保存标题',descriptionHtml:'<p>本地描述</p>',price:'12'})
    })
  }
  it('已有本地版本时保留标题、HTML和价格，不回退旧优品内容', () => {
    expect(run(null)).toEqual({title:'本地已保存标题',descriptionHtml:'<p>本地描述</p>',price:'12'})
  })
  it('同版本刷新后保留未提交编辑，旧版本缓存不覆盖新快照', () => {
    expect(run(JSON.stringify({snapshotId:'v2',draft:{title:'未提交修改',price:'15'}}))).toEqual({title:'未提交修改',price:'15'})
    expect(run(JSON.stringify({snapshotId:'v1',draft:{title:'过期修改'}})).title).toBe('本地已保存标题')
  })
})

describe('eBay保存发布开页后自动关闭编辑器', () => {
  it('发布内联编辑器开页成功后关闭会话与编辑器状态', () => {
    const pub = slice('const preparePublishEditorInSellerHub=async')
    expect(pub).toContain("setPublishEditorDraftId('')")
    expect(pub).toContain("setPublishEditorProduct(null)")
    expect(pub).toContain("setPublishEditorDraft(null)")
    expect(pub.indexOf("setPublishEditorDraftId('')")).toBeGreaterThan(pub.indexOf('prepareLocalProductRevision'))
  })

  it('本地编辑器切浏览器页签即关闭，失败再恢复编辑器与已保存草稿', () => {
    const local = slice('const prepareLocalEditorInSellerHub=async')
    const closeAt = local.indexOf("setLocalEditorProductId('')")
    const prepareAt = local.indexOf('prepareLocalProductRevision')
    expect(closeAt).toBeGreaterThan(-1)
    expect(closeAt).toBeLessThan(prepareAt)
    expect(local).toContain('setLocalEditorProductId(productId)')
    expect(local.indexOf('setLocalEditorProductId(productId)')).toBeGreaterThan(prepareAt)
  })
})
