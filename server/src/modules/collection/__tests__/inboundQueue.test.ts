import { describe, expect, it } from 'vitest'
import { planReturnTarget, resolveConfirmTarget, returnSnapshotFromWarehouse } from '../inboundQueue.js'

describe('resolveConfirmTarget（确认入库服务端解析闸门，与本地 AppDatabase 同口径）', () => {
  const snapshot = { warehouseCode: 'GIGACLOUD', sourceUrl: 'https://giga.test/p/1' }

  it('显式关联键查无→「关联的正式仓商品不存在」（共享行仅服务端时不再误抛）', () => {
    expect(() => resolveConfirmTarget(
      { warehouseProductId: 'wh-1', origin: 'WAREHOUSE', selectionId: '', snapshot },
      { byId: undefined, bySelection: [] }
    )).toThrow('关联的正式仓商品不存在，请人工处理')
  })

  it('显式关联键命中→返回该行', () => {
    const target = resolveConfirmTarget(
      { warehouseProductId: 'wh-1', origin: 'WAREHOUSE', selectionId: '', snapshot },
      { byId: { id: 'wh-1', status: 'ACTIVE' }, bySelection: [] }
    )
    expect(target).toEqual({ id: 'wh-1', status: 'ACTIVE' })
  })

  it('无关联键按 warehouseCode+sourceUrl 回落', () => {
    const target = resolveConfirmTarget(
      { warehouseProductId: null, origin: 'ERP', selectionId: '', snapshot },
      { byCodeUrl: { id: 'wh-2', status: 'ACTIVE' }, bySelection: [] }
    )
    expect(target?.id).toBe('wh-2')
  })

  it('SELECTION origin 按 selectionId 回落；多匹配→人工处理', () => {
    const input = { warehouseProductId: null, origin: 'SELECTION', selectionId: 'sel-1', snapshot }
    expect(resolveConfirmTarget(input, { bySelection: [{ id: 'wh-3', status: 'ACTIVE' }] })?.id).toBe('wh-3')
    expect(() => resolveConfirmTarget(input, { bySelection: [{ id: 'a', status: 'ACTIVE' }, { id: 'b', status: 'ACTIVE' }] }))
      .toThrow('历史入库记录关联到多个正式仓商品，请人工处理')
  })

  it('DELISTED 闸门优先于写入', () => {
    expect(() => resolveConfirmTarget(
      { warehouseProductId: 'wh-1', origin: 'WAREHOUSE', selectionId: '', snapshot },
      { byId: { id: 'wh-1', status: 'DELISTED' }, bySelection: [] }
    )).toThrow('已下架商品请先恢复后再确认入库')
  })

  it('全不命中→null（新建仓行）', () => {
    expect(resolveConfirmTarget(
      { warehouseProductId: null, origin: 'ERP', selectionId: '', snapshot },
      { bySelection: [] }
    )).toBeNull()
  })
})

describe('planReturnTarget（单件退回闸门）', () => {
  it('非 ACTIVE / 不存在→拒绝', () => {
    expect(() => planReturnTarget(undefined, 0)).toThrow('正式入库商品不存在或已归档')
    expect(() => planReturnTarget({ id: 'wh-1', status: 'ARCHIVED', selectionId: null }, 0)).toThrow('正式入库商品不存在或已归档')
  })

  it('多队列关联→人工处理', () => {
    expect(() => planReturnTarget({ id: 'wh-1', status: 'ACTIVE', selectionId: null }, 2)).toThrow('正式仓商品关联到多个入库队列，请人工处理')
  })

  it('有 selectionId→SELECTION origin；否则 ERP', () => {
    expect(planReturnTarget({ id: 'wh-1', status: 'ACTIVE', selectionId: 'sel-1' }, 1)).toEqual({ origin: 'SELECTION', sourceId: 'sel-1' })
    expect(planReturnTarget({ id: 'wh-1', status: 'ACTIVE', selectionId: null }, 0)).toEqual({ origin: 'ERP', sourceId: 'wh-1' })
  })
})

describe('returnSnapshotFromWarehouse（退回快照与本地同口径）', () => {
  it('从仓行字段构建 InboundSnapshot 形状并继承 tags', () => {
    const snapshot = returnSnapshotFromWarehouse({
      warehouseCode: 'GIGACLOUD', productId: 'P1', title: 'T', imageUrl: 'https://img', priceText: '$1',
      category: '家居', subcategory: '户外', tertiaryCategory: '庭院', sourceUrl: 'https://giga.test/p/1'
    }, ['标签A'], '2026-12-25T00:00:00.000Z')
    expect(snapshot).toMatchObject({
      platformCode: 'GIGACLOUD', warehouseCode: 'GIGACLOUD', itemCode: 'P1', title: 'T',
      imageUrl: 'https://img', priceText: '$1', category: '家居', subcategory: '户外', tertiaryCategory: '庭院',
      sourceUrl: 'https://giga.test/p/1', tags: ['标签A'], collectedAt: '2026-12-25T00:00:00.000Z'
    })
  })
})