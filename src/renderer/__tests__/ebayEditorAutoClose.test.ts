import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')
const slice = (start: string) => {
  const from = app.indexOf(start)
  expect(from, `${start} 必须存在`).toBeGreaterThan(-1)
  const next = app.indexOf('\n  const ', from + start.length)
  return app.slice(from, next === -1 ? undefined : next)
}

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
