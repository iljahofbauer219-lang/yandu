import { describe, expect, it } from 'vitest'
import { copiedWarehouseIds, rejectedWarehouseIds } from '../copiedPallet'

const row = (origin: string, warehouseProductId: string | null, status = 'PENDING') => ({ origin, warehouseProductId, status })

describe('copiedWarehouseIds（已抄送货盘状态派生）', () => {
  it('空队列返回空数组', () => {
    expect(copiedWarehouseIds([])).toEqual([])
  })

  it('仅收 WAREHOUSE 来源行的 warehouseProductId 并去重', () => {
    expect(copiedWarehouseIds([row('WAREHOUSE', 'wh-1'), row('ERP', 'wh-2'), row('WAREHOUSE', null), row('WAREHOUSE', 'wh-1')])).toEqual(['wh-1'])
  })

  it('驳回（REJECTED）行不算已抄送，确认（CONFIRMED）行仍算', () => {
    expect(copiedWarehouseIds([row('WAREHOUSE', 'wh-1', 'REJECTED'), row('WAREHOUSE', 'wh-2', 'CONFIRMED')])).toEqual(['wh-2'])
  })

  it('rejectedWarehouseIds 仅收 WAREHOUSE 的 REJECTED 行并去重，排除人工退回（SELECTION/ERP）与非驳回行', () => {
    expect(rejectedWarehouseIds([
      row('WAREHOUSE', 'wh-1', 'REJECTED'),
      row('WAREHOUSE', 'wh-1', 'REJECTED'),
      row('WAREHOUSE', 'wh-2', 'PENDING'),
      row('SELECTION', 'wh-3', 'REJECTED'),
      row('ERP', 'wh-4', 'REJECTED'),
      row('WAREHOUSE', null, 'REJECTED')
    ])).toEqual(['wh-1'])
  })
})
