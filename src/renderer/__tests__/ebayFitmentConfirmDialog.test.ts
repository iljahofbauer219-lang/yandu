import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 适用性确认清单（2026-12-16 用户拍板）：点「自动填写」时先弹清单，
 * 列出将从标题与描述解析出的品牌/车型/年份/车款，用户确认后才写页；取消则本次一个字段都不写。
 * 守卫盯的是「确认前绝不写」与「取消绝不写」这两条，UI 文案必须是完整中文。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')

const between = (start: string, end: string) => {
  const from = app.indexOf(start)
  expect(from, `锚点必须存在：${start}`).toBeGreaterThan(-1)
  const to = app.indexOf(end, from + start.length)
  return to === -1 ? app.slice(from) : app.slice(from, to)
}

const entry = () => between('const runCurrentTabFill=', 'const fillCurrentTabNow=')
const confirm = () => between('const confirmFitmentFill=', 'const cancelFitmentFill=')
const cancel = () => between('const cancelFitmentFill=', 'const openListingDetails=')
const dialog = () => between('{fitmentConfirm&&', '{storeFormOpen&&')

describe('自动填写入口 · 先过适用性确认', () => {
  it('auto 档先取适用性计划，有计划就弹清单并整次停住', () => {
    const seg = entry()
    expect(seg).toContain('window.desktop.ebay.fitmentPlan(fillId)')
    expect(seg).toContain('setFitmentConfirm({productId:fillId,plan})')
    expect(seg).toContain("if(mode==='auto')")
  })

  it('确认前绝不写页：入口段里没有适用性写入，也没有绕过确认直接写页', () => {
    const seg = entry()
    expect(seg).not.toContain('applyFitment(')
    expect(seg).not.toContain('window.desktop.ebay.fillCurrentTab(')
  })

  it('取计划失败不阻断原有自动填写（固定填写档完全不受影响）', () => {
    const seg = entry()
    expect(seg).toContain('catch')
    expect(seg).toContain("return fillCurrentTabNow(fillId,mode)")
  })
})

describe('确认 · 才写属性与适用性', () => {
  it('确认后先按原口径填属性，再写适用性并把结果上屏', () => {
    const seg = confirm()
    expect(seg).toContain("fillCurrentTabNow(pending.productId,'auto')")
    expect(seg).toContain('window.desktop.ebay.applyFitment(pending.productId,pending.plan)')
    expect(seg).toContain('尚未提交，最终提交仍由您在 eBay 页面点击')
  })

  it('取消只关清单并说明本次什么都没写，绝不写页', () => {
    const seg = cancel()
    expect(seg).toContain('setFitmentConfirm(null)')
    expect(seg).toContain('没有写入任何字段')
    expect(seg).not.toContain('fillCurrentTabNow(')
    expect(seg).not.toContain('applyFitment(')
  })
})

describe('确认清单弹窗 · 中文与两键', () => {
  it('清单列出品牌/车型/年份/车款，并说明取消不写入', () => {
    const dlg = dialog()
    expect(dlg).toContain('适用性确认清单')
    expect(dlg).toContain('品牌')
    expect(dlg).toContain('车型')
    expect(dlg).toContain('年份')
    expect(dlg).toContain('车款')
    expect(dlg).toContain('describeEbayFitmentPlan(')
    expect(dlg).toContain('>取消</button>')
    expect(dlg).toContain('>确认并自动填写</button>')
  })

  it('关闭（×/背景点击）与取消同一口径，都不写页', () => {
    const dlg = dialog()
    expect(dlg).toContain('cancelFitmentFill()')
    expect(dlg).toContain('if(event.target===event.currentTarget)cancelFitmentFill()')
  })

  it('App 引入 shared 计划模块，类型来自同一处', () => {
    expect(app).toContain("from '../shared/ebayFitmentPlan'")
    expect(app).toContain('describeEbayFitmentPlan')
    expect(app).toContain('EbayFitmentPlan')
  })
})
