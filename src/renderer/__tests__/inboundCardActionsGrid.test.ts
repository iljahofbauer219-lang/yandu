import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (rel: string) => readFileSync(rel, 'utf8').replace(/\r\n/g, '\n')

const pallet = read('src/renderer/erp/PalletWarehousePage.tsx')
const styles = read('src/renderer/styles.css')

describe('入库处理卡片底部按钮 3 列栅格口径', () => {
  it('入库卡按钮容器挂独立 inbound-card-actions 类，保存/取消编辑行保持原类不动', () => {
    expect(pallet).toContain('<div className="product-actions candidate-next-actions inbound-card-actions">\n                    {item.status === \'PENDING\' && <>')
    expect(pallet).toContain('<div className="product-actions candidate-next-actions"><button className="primary" disabled={!caps?.canEdit} onClick={() => saveInboundEdit(item)}>保存</button>')
  })

  it('按钮 DOM 顺序与条件渲染门禁保持原样（确认入库/驳回仍仅 PENDING）', () => {
    const start = pallet.indexOf('inbound-card-actions">\n                    {item.status === \'PENDING\'')
    expect(start).toBeGreaterThan(-1)
    const block = pallet.slice(start, pallet.indexOf('</div>', start))
    const anchors = ["item.status === 'PENDING'", '重新编辑', '确认入库', '驳回', '查看页面', '自动分类', '手动分类']
    let prev = -1
    for (const a of anchors) {
      const idx = block.indexOf(a)
      expect(idx, `缺少锚点 ${a}`).toBeGreaterThan(prev)
      prev = idx
    }
    expect(block).toContain('disabled={!caps?.canEdit}')
  })

  it('styles.css 以高于 .supply-source-card .candidate-next-actions 的特异度声明 3 列等宽栅格且不覆写共享类', () => {
    expect(styles).toMatch(/\.product-card \.product-actions\.inbound-card-actions\s*\{[^}]*display:grid;[^}]*grid-template-columns:repeat\(3,\s*minmax\(0,\s*1fr\)\);/)
    expect(styles).toMatch(/\.product-card \.inbound-card-actions button\s*\{[^}]*min-width:0;[^}]*white-space:nowrap;/)
    expect(styles).toContain('.candidate-next-actions { grid-template-columns:1.45fr .8fr .55fr; gap:5px; }')
  })
})
