import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../../../..')
const pageSource = readFileSync(path.join(ROOT, 'src/renderer/erp/PalletWarehousePage.tsx'), 'utf8')
const dbSource = readFileSync(path.join(ROOT, 'src/main/database/AppDatabase.ts'), 'utf8')

describe('我的货盘移除＝打回货盘仓库待选', () => {
  it('移除成功须给中文打回反馈并刷新双列表', () => {
    const seg = pageSource.split('const removeFromMyPallet = (warehouseProductIds: string[]) => {')[1]?.split('const checkedWarehouseIds')[0] ?? ''
    expect(seg).toContain('已打回货盘仓库待选')
    expect(seg).toContain('syncMyPallet(list)')
    expect(pageSource).toContain('erp-banner-ok')
  })
  it('移除只删入选 join，不删仓库/正式入库/eBay 本地行', () => {
    const seg = dbSource.split('removeMyPalletItems(warehouseProductIds: string[]): PalletWarehouseItem[] {')[1]?.split('listInbound()')[0] ?? ''
    expect(seg).toContain('DELETE FROM my_pallet_items')
    expect(seg).not.toContain('DELETE FROM pallet_warehouse_items')
    expect(seg).not.toContain('DELETE FROM supply_warehouse_products')
    expect(seg).not.toContain('DELETE FROM ebay_local_products')
  })
  it('仓库侧待选按钮口径：未入选显示加入我的货盘', () => {
    expect(pageSource).toContain("? <button className=\"my-pallet-added\" title=\"点击移出我的货盘\"")
    expect(pageSource).toContain(': <button onClick={() => addToMyPallet([item.warehouseProductId])}>加入我的货盘</button>')
  })
})
