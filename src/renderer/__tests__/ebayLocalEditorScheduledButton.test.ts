import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const editor = readFileSync('src/renderer/EbayLocalListingEditor.tsx', 'utf8')
const app = readFileSync('src/renderer/App.tsx', 'utf8')

describe('本地产品编辑底部操作栏', () => {
  it('删除本地定时发布按钮及其独占保存入口', () => {
    expect(editor).not.toContain('本地定时发布')
    expect(editor).not.toContain('onSave')
    expect(editor).not.toContain('saving')
    expect(app).not.toContain('saveLocalEditor')
    expect(app).not.toContain('local-save:')
  })

  it('保留取消与 eBay 保存发布入口', () => {
    expect(editor).toContain('onClick={onClose}>取消</button>')
    expect(editor).toContain('onClick={onPrepare}')
    expect(editor).toContain('ebay-revise-footer')
  })
})
