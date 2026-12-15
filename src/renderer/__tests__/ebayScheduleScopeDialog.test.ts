import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 两套独立的时间设置（2026-12-16 用户拍板）：
 * 单个产品点「自动发布」→ 单独弹时间设置，确认后只对该产品有效；
 * 点「全选自动发布」→ 另弹时间设置，确认后对当前全部候选有效；两套互不覆盖。
 * 弹窗仍只有一个实例（复用现有 UI 与校验），靠 scheduleScope 分流三个入口。
 */
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const sched = readFileSync(path.resolve(process.cwd(), 'src/shared/ebayScheduledPublish.ts'), 'utf8')

const line = (anchor: string) => app.split(anchor)[1]?.split('\n')[0] ?? ''
const rowBlock = () => app.split('<div className="ebay-scheduled-actions">')[1]?.split('</div>')[0] ?? ''
const headBlock = () => app.split('<div className="ebay-scheduled-head-actions">')[1]?.split('</div>')[0] ?? ''
const dialog = () => app.split('{schedulePlanDraft&&<div className="ebay-store-dialog-backdrop"')[1]?.split('{storeFormOpen&&')[0] ?? ''

describe('单产品自动发布 · 单独弹时间设置', () => {
  it('行内按钮不再当场开关，改为打开单产品范围的时间设置', () => {
    const block = rowBlock()
    expect(block).toContain("setScheduleScope({kind:'product',id:product.id})")
    expect(block).not.toContain('toggleScheduledPublish(scheduledPublish,product.id,!sch.enabled')
    expect(block).toContain("sch.enabled?'自动发布·开':'自动发布'")
  })
  it('单产品确认只写这一条调度记录：不写全店计划、不碰其它产品', () => {
    const seg = line('const confirmProductSchedule=')
    expect(seg).toContain('validateSchedulePlan(schedulePlanDraft)')
    expect(seg).toContain('applyOwnScheduleToProduct(scheduledPublish,id,schedulePlanDraft,nowIso)')
    expect(seg).toContain('clearScheduleRunTraces(')
    expect(seg).not.toContain('writeSchedulePlan(')
    expect(seg).not.toContain('localProducts')
    expect(seg).not.toContain('scheduledCandidates')
  })
  it('已开启的单产品可在弹窗里关掉（清留痕口径不变）', () => {
    const seg = line('const turnOffProductSchedule=')
    expect(seg).toContain('clearScheduleRunTraces(toggleScheduledPublish(')
    expect(seg).toContain('false')
    expect(seg).toContain('closeScheduleDialog()')
  })
  it('单设产品不占全店批次名额：chip 与到点同源，自己的行优先', () => {
    expect(app).toContain('const ownRow=sch.ownPlan?allocateBatches([product.id],sch.ownPlan,')
    expect(app).toContain('scheduledCandidates.filter(p=>scheduledPublish[p.id]?.enabled&&!scheduledPublish[p.id]?.ownPlan).map(p=>p.id)')
  })
})

describe('全选自动发布 · 另弹时间设置', () => {
  it('表头全选按钮只开弹窗，不再当场套用时间', () => {
    const head = headBlock()
    expect(head).toContain("setScheduleScope({kind:'select'})")
    expect(head).not.toContain('applyScheduleConfigToAll(')
    expect(head).toContain('>全选自动发布</button>')
    expect(head).toContain('>时间设置</button>')
  })
  it('全选确认：写全店计划并套到当前全部候选', () => {
    const seg = line('const confirmSelectSchedule=')
    expect(seg).toContain('validateSchedulePlan(schedulePlanDraft)')
    expect(seg).toContain('writeSchedulePlan(schedulePlanDraft)')
    expect(seg).toContain('applyScheduleConfigToAll(scheduledPublish,scheduledCandidates.map(p=>p.id)')
    expect(seg).toContain('clearScheduleRunTraces(')
  })
  it('表头时间设置仍是全店计划入口（原口径不变）', () => {
    const head = headBlock()
    expect(head).toContain("setScheduleScope({kind:'plan'})")
    expect(head).toContain('setSchedulePlanDraft({rows:schedulePlan.rows.map(r=>({...r}))})')
    expect(line('const confirmSchedulePlan=')).toContain('writeScheduledPublish(clearScheduleRunTraces(applyScheduleConfigToAll(scheduledPublish,localProducts.map(p=>p.id),{mode:')
  })
})

describe('弹窗 · 作用范围与关闭口径', () => {
  it('取消/×/背景点击统一走 closeScheduleDialog（不改任何原值）', () => {
    expect(app).toContain('const closeScheduleDialog=()=>{setSchedulePlanDraft(null);setScheduleScope(null)}')
    const dlg = dialog()
    expect(dlg).toContain('onClick={closeScheduleDialog}')
    expect(dlg).toContain('if(event.target===event.currentTarget)closeScheduleDialog()')
  })
  it('弹窗点名作用范围：单产品/全部候选各有中文说明，确认按范围分流', () => {
    const dlg = dialog()
    expect(dlg).toContain('只对「')
    expect(dlg).toContain('」生效')
    expect(dlg).toContain('对当前列出的全部 {scheduledCandidates.length} 个产品生效')
    expect(dlg).toContain('>关闭自动发布</button>')
    expect(dlg).toContain('confirmProductSchedule(scheduleScopeProductId)')
    expect(dlg).toContain('confirmSelectSchedule()')
    expect(dlg).toContain('confirmSchedulePlan()')
  })
  it('单设产品的时间设置存自己的记录：shared 提供纯函数且 App 引入', () => {
    expect(sched).toContain('export const applyOwnScheduleToProduct')
    expect(app).toContain('applyOwnScheduleToProduct')
  })
})
