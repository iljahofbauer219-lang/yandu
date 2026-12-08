/**
 * 「确认所有最终图片」接线守卫：
 * 简版③排序区尾右槽显式人工确认键；缺类沿用已选原图补齐落采纳态并持久化 preConfirmKept 供撤销；
 * 手动改采纳即作废确认；存优品门禁判据（imageAdoptionComplete）本身不放宽。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(__dirname, '../../..')
const panel = readFileSync(path.join(root, 'src/renderer/EbayImageStagePanel.tsx'), 'utf8')
const app = readFileSync(path.join(root, 'src/renderer/App.tsx'), 'utf8')
const css = readFileSync(path.join(root, 'src/renderer/ebay-image-stage-panel.css'), 'utf8')

describe('确认键与补齐接线', () => {
  it('排序区尾右槽渲染确认行', () => {
    expect(panel).toContain('className="ebay-stage-final-confirm-row"')
    expect(css).toContain('.ebay-stage-final-confirm-row {')
  })

  it('确认键文案与撤销态文案齐备', () => {
    expect(panel).toContain('>确认所有最终图片</button>')
    expect(panel).toContain('✓ 已确认所有最终图片 · 点击撤销</button>')
  })

  it('补齐走共享纯函数并落采纳态＋持久化＋回传下游', () => {
    expect(panel).toContain("import { fillMissingFinalCategories } from '../shared/ebayFinalSetConfirmFill'")
    expect(panel).toContain('const filled = fillMissingFinalCategories({')
    expect(panel).toContain('persist({ keptByCategory: filled, preConfirmKept: keptByCategory })')
    expect(panel).toContain('emit(filled)')
  })

  it('撤销恢复确认前采纳态并清 preConfirmKept', () => {
    expect(panel).toContain('persist({ keptByCategory: restore, preConfirmKept: null })')
    expect(panel).toContain('emit(restore)')
  })

  it('只有手动改采纳清确认快照，转存和其他持久化保留撤销历史', () => {
    expect(panel).toContain('persist({ keptByCategory: next, preConfirmKept: null })')
    expect(panel).toContain('const state = { ...latest.current, ...next }')
  })

  it('无排序图时确认键禁用', () => {
    expect(panel).toContain('disabled={!simpleOrderEffective.length} onClick={confirmAllFinalImages}')
  })

  it('确认补齐先剔除不可用采纳引用，缺类优先可用生成图', () => {
    expect(panel).toContain('const usableKept =')
    expect(panel).toContain('kept: usableKept(),')
  })

  it('简版排序回传在已确认态以排序为底补确认缺类，不被排序合并降级', () => {
    expect(panel).toContain('emit(preConfirmKept ? { ...usableKept(), ...merged } : merged)')
  })
})

describe('门禁判据不放宽', () => {
  it('存优品仍须 imageAdoptionComplete（确认键通过补齐采纳态满足它）', () => {
    expect(app).toContain("if(!imageAdoptionComplete){setEbayError('请先完成图片自然化处理并确认所有最终图片。')")
    expect(app).toContain('const imageAdoptionComplete=Boolean(allImagePurposesAccepted&&confirmedGeneratedImageUrls.length)')
  })

  it('售价门禁清单与保存守卫同口径：四类未齐逐条点名缺类，绿按钮不弹回', () => {
    expect(app).toContain("!imageAdoptionComplete?`四类图片仅确认 ${acceptedImagePurposes.length}/${ebayImagePurposes.length} 类（缺：${ebayImagePurposes.filter(purpose=>!acceptedImagePurposes.includes(purpose)).map(purpose=>ebayImagePurposeLabels[purpose]).join('、')}）`")
  })
})