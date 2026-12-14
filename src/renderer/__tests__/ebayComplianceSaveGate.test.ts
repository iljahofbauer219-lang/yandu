/**
 * 售价设定「确认并存入优品仓库」的显示判据必须与保存守卫同集合：
 * 按钮可点 ⇔ 守卫放行，绿按钮绝不弹回；灰按钮逐条列缺项并给可点的补救入口。
 * 合规结论过期（指纹对不上）时必须提供「立即重新检查」，不再让用户干等一个永远不会完成的自动重检。
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const app = readFileSync('src/renderer/App.tsx', 'utf8')

const blockers = () => {
  const start = app.indexOf('const pricingSaveBlockers=[')
  return app.slice(start, app.indexOf('].filter(Boolean)', start))
}
const saveGuard = () => {
  const start = app.indexOf('const saveToPremium=async()=>{')
  return app.slice(start, app.indexOf("if(complianceCheck.gateStatus==='BLOCKED'", start))
}
const manualCheck = () => {
  const start = app.indexOf('const runComplianceCheckNow=async()=>{')
  return app.slice(start, start + 800)
}
const footer = () => {
  const end = app.indexOf('按当前核算售价与最终图集存入优品仓库')
  return app.slice(Math.max(0, end - 1500), end)
}
const badgeActions = () => {
  const start = app.indexOf('className="ebay-compliance-actions"')
  return app.slice(start, app.indexOf('</div></header>', start))
}

describe('售价设定 · 保存判据与守卫同口径', () => {
  it('合规结论过期时按钮判据列为缺项', () => {
    expect(blockers()).toContain("complianceCheck&&!complianceIsCurrent?'合规检查结论与当前内容不一致，需重新检查':''")
  })

  it('保存守卫不再让用户干等，也不再弹回图片环节', () => {
    expect(saveGuard()).toContain("if(!complianceCheck||!complianceIsCurrent){setEbayError('当前内容尚未完成最新合规检查，请点击「立即重新检查」后再存入优品仓库。');return}")
    expect(app).not.toContain('请等待自动重检完成')
  })

  it('提供手动重新检查入口，且直接调用主进程检查', () => {
    expect(app).toContain('const runComplianceCheckNow=async()=>{')
    expect(manualCheck()).toContain('window.desktop.compliance.check(complianceRequest)')
    expect(manualCheck()).toContain('setComplianceCheck(result)')
  })

  it('图片环节徽标区与售价页脚都能点「立即重新检查」', () => {
    expect(app.match(/onClick=\{\(\)=>void runComplianceCheckNow\(\)\}/g)?.length).toBe(2)
    expect(badgeActions()).toContain('立即重新检查')
    expect(footer()).toContain('立即重新检查')
  })

  it('页脚「合规门禁已通过」只在缺项清单为空时出现', () => {
    expect(app).toContain('pricingSaveBlockers.length?`还差 ${pricingSaveBlockers.length} 步：${pricingSaveBlockers.join(\' · \')}`:`合规门禁已通过')
  })
})
