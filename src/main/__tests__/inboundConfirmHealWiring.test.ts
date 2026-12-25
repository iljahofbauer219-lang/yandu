/**
 * 确认入库自愈接线守卫：服务端已 CONFIRMED（上次物化中断）时重试不再抛「仅待确认产品可确认入库」，
 * 而是取服务端队列＋仓行真值物化本地缓存后返回成功（梁宇皓 1.0.39 图2 根治）。
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
const confirm = main.slice(main.indexOf("ipcMain.handle('inbound:confirm'"), main.indexOf("ipcMain.handle('inbound:reject'"))

describe('inbound:confirm 自愈分支接线', () => {
  it('捕获已确认错误并取服务端真值物化', () => {
    expect(confirm).toContain('isAlreadyConfirmedInboundError(error)')
    expect(confirm).toContain('workflowOf().listInbound(orgId, accessToken)')
    expect(confirm).toContain('workflowOf().getWarehouseProduct(orgId, accessToken, row.warehouseProductId)')
    expect(confirm).toContain("row.status !== 'CONFIRMED'")
  })

  it('本地物化跨缓存 selectionId 净化（保留 FK 解绑语义）', () => {
    const database = readFileSync(path.resolve(process.cwd(), 'src/main/database/AppDatabase.ts'), 'utf8')
    expect(database).toContain('private localSelectionIdOrNull(')
    expect(database).toContain('this.localSelectionIdOrNull(product.selectionId)')
    expect(database).toContain('this.localSelectionIdOrNull(item.selectionId)')
  })

  it('服务端 confirm 对无效 selectionId 净化防 FK', () => {
    const repository = readFileSync(path.resolve(process.cwd(), 'server/src/modules/collection/repository.ts'), 'utf8')
    const confirm = repository.slice(repository.indexOf('async confirmInboundQueue('), repository.indexOf('async rejectInboundQueue('))
    expect(confirm).toContain('selectionRecord.findFirst')
    expect(confirm).toContain('const selectionId =')
  })
})