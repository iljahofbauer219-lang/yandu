import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import * as utils from '../utils.js'

const maybePlan = (utils as unknown as { planCollectedMarksBackfill?: typeof import('../utils.js').planCollectedMarksBackfill }).planCollectedMarksBackfill
const planCollectedMarksBackfill = (...args: Parameters<NonNullable<typeof maybePlan>>) => maybePlan!(...args)

const row = (url: string, platformCode: string, deletedAt: string | null) => ({ url, platformCode, deletedAt })
const item = (url: string, platformCode = 'GIGACLOUD') => ({ url, platformCode, productId: url.split('product_id=')[1] || '', title: 't' })

const routes = readFileSync(path.resolve(process.cwd(), 'server/src/modules/collection/routes.ts'), 'utf8')
const repo = readFileSync(path.resolve(process.cwd(), 'server/src/modules/collection/repository.ts'), 'utf8')
const seg = repo.split('async backfillCollectedMarks(')[1]?.split('\n  async ')[0] ?? ''

describe('老 HISTORY 组织池回填（born-deleted，仅补缺行）', () => {
  it('提供 planCollectedMarksBackfill 纯函数', () => {
    expect(typeof maybePlan).toBe('function')
  })
  it('无已有行才进 create，且同 url+平台去重', () => {
    const plan = planCollectedMarksBackfill([], [item('https://x/1'), item('https://x/1'), item('https://x/2')])
    expect(plan.create.map(p => p.url)).toEqual(['https://x/1', 'https://x/2'])
    expect(plan.skipped).toBe(1)
  })
  it('已有存活候选一律跳过：不得软删同事正在用的行', () => {
    const plan = planCollectedMarksBackfill([row('https://x/1', 'GIGACLOUD', null)], [item('https://x/1')])
    expect(plan.create).toEqual([])
    expect(plan.skipped).toBe(1)
  })
  it('已有软删行跳过：不重复建、不改其 deletedAt', () => {
    const plan = planCollectedMarksBackfill([row('https://x/1', 'GIGACLOUD', '2026-07-13T00:00:00.000Z')], [item('https://x/1')])
    expect(plan.create).toEqual([])
    expect(plan.skipped).toBe(1)
  })
  it('同 url 不同平台不算已有行', () => {
    const plan = planCollectedMarksBackfill([row('https://x/1', '1688', null)], [item('https://x/1')])
    expect(plan.create.map(p => p.url)).toEqual(['https://x/1'])
  })
  it('空输入零创建', () => {
    expect(planCollectedMarksBackfill([row('https://x/1', 'GIGACLOUD', null)], []).create).toEqual([])
  })
  it('路由带权限闸与审计留痕', () => {
    expect(routes).toContain("app.post('/candidates/backfill-collected-marks'")
    const routeSeg = routes.split("app.post('/candidates/backfill-collected-marks'")[1]?.split('app.post(')[0] ?? ''
    expect(routeSeg).toContain("requirePermission('collection.run')")
    expect(routeSeg).toContain('collection.candidates.backfill-collected-marks')
    expect(routeSeg).toContain('.max(500)')
  })
  it('仓库回填行出生即软删且绝不置 null、绝不 update 已有行', () => {
    expect(seg).toContain('planCollectedMarksBackfill(')
    expect(seg).toContain('deletedAt: now')
    expect(seg).not.toContain('deletedAt: null')
    expect(seg).not.toContain('.update(')
    expect(seg).not.toContain('.upsert(')
  })
})