import { describe, expect, it } from 'vitest'
import {
  applyOwnScheduleToProduct, applyScheduleConfigToAll, customRunIso, DEFAULT_SCHEDULE_PLAN,
  dueScheduledPublish, jitterMinutes, normalizeScheduledPublish, toggleScheduledPublish,
  type EbayScheduledPublishMap, type EbaySchedulePlan,
} from '../ebayScheduledPublish'

/**
 * 两套独立的时间设置（2026-12-16 用户拍板）：
 * 单个产品点「自动发布」→ 单独弹时间设置，只对该产品有效（ownPlan 存在该产品自己的调度记录上）；
 * 点「全选自动发布」→ 另弹时间设置，对当前全部候选有效（写全店计划并清掉单设）。
 * 单设产品不占全店批次名额、到点按自己的行判定；全店统一写回时单设作废。
 */
const WEST: EbaySchedulePlan = { rows: [{ tz: 'America/Los_Angeles', start: '18:00', end: '20:00', ratio: 100, selected: true }] }
const NOW = '2026-11-16T09:00:00.000Z'

describe('单产品自动发布 · 只写这一条调度记录', () => {
  it('applyOwnScheduleToProduct：别的条目原样不动，本条开启并落自己的三行计划', () => {
    const map: EbayScheduledPublishMap = { a: { enabled: false, at: 'x' }, b: { enabled: true, at: 'y', mode: 'daily' } }
    const next = applyOwnScheduleToProduct(map, 'a', WEST, NOW)
    expect(next.b).toBe(map.b)
    expect(next.a.enabled).toBe(true)
    expect(next.a.mode).toBe('daily')
    expect(next.a.ownPlan).toEqual(WEST)
    expect(next.a.lastRunAt).toBe('')
  })
  it('自行设置分钟：落 once 且 at=now+分钟，仍只写这一个产品', () => {
    const map: EbayScheduledPublishMap = { a: { enabled: false, at: '' }, b: { enabled: true, at: 'y' } }
    const plan: EbaySchedulePlan = { rows: DEFAULT_SCHEDULE_PLAN.rows.map(r => ({ ...r, selected: false })), custom: { selected: true, minutes: 45 } }
    const next = applyOwnScheduleToProduct(map, 'a', plan, NOW)
    expect(next.a.mode).toBe('once')
    expect(next.a.at).toBe(customRunIso(45, NOW))
    expect(next.a.enabled).toBe(true)
    expect(next.a.ownPlan?.custom).toEqual({ selected: true, minutes: 45 })
    expect(next.b).toBe(map.b)
  })
  it('关掉单设产品不清它的时间设置（再次开启仍按自己的时间）', () => {
    const map: EbayScheduledPublishMap = { a: { enabled: true, at: '', mode: 'daily', ownPlan: WEST } }
    const off = toggleScheduledPublish(map, 'a', false, '', NOW)
    expect(off.a.enabled).toBe(false)
    expect(off.a.ownPlan).toEqual(WEST)
  })
  it('normalize：合法 ownPlan 保留（主进程读得到单设），非法/空行丢弃', () => {
    expect(normalizeScheduledPublish({ a: { enabled: true, at: 'x', ownPlan: WEST } }).a.ownPlan).toEqual(WEST)
    expect(normalizeScheduledPublish({ a: { enabled: true, at: 'x', ownPlan: { rows: 'nope' } } }).a.ownPlan).toBeUndefined()
    expect(normalizeScheduledPublish({ a: { enabled: true, at: 'x', ownPlan: { rows: [] } } }).a.ownPlan).toBeUndefined()
  })
  it('全店统一写回（时间设置/全选自动发布）覆盖单设：ownPlan 被清掉', () => {
    const map: EbayScheduledPublishMap = { a: { enabled: true, at: '', mode: 'daily', ownPlan: WEST } }
    expect(applyScheduleConfigToAll(map, ['a'], { mode: 'daily', enabled: true }, NOW).a.ownPlan).toBeUndefined()
  })
})

describe('单产品自动发布 · 到点按自己的行判定', () => {
  it('全店计划此刻不到点，自己的美西行已到点 → 单设产品到点', () => {
    const jA = jitterMinutes('a', '2026-11-15', 120)
    const laBase = Date.UTC(2026, 10, 16, 2, 0) // 美西 11-15 18:00 PST
    const map: EbayScheduledPublishMap = { a: { enabled: true, at: '', mode: 'daily', ownPlan: WEST } }
    expect(dueScheduledPublish(map, new Date(laBase + jA * 60000 + 1000).toISOString(), DEFAULT_SCHEDULE_PLAN)).toEqual(['a'])
  })
  it('单设产品不占全店批次名额：另一产品由美西行改归美东行并按美东窗口到点', () => {
    const jB = jitterMinutes('b', '2026-11-15', 120)
    const nyBase = Date.UTC(2026, 10, 16, 0, 0) // 美东 11-15 19:00 EST
    const nowIso = new Date(nyBase + jB * 60000 + 1000).toISOString()
    const map: EbayScheduledPublishMap = { a: { enabled: true, at: '', mode: 'daily', ownPlan: WEST }, b: { enabled: true, at: '', mode: 'daily' } }
    expect(dueScheduledPublish(map, nowIso, DEFAULT_SCHEDULE_PLAN)).toEqual(['b'])
  })
})
