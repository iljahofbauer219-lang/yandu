/**
 * 入库队列服务端先写接线守卫（源码字面串断言）。
 * 根治图2「确认入库失败：关联的正式仓商品不存在」：队列真值上服务端，
 * 确认/退回闸门服务端裁决，本地 SQLite 降为缓存物化（共享行不再因本地查无而抛错）。
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const main = readFileSync(path.resolve(process.cwd(), 'src/main/main.ts'), 'utf8')
const preload = readFileSync(path.resolve(process.cwd(), 'src/preload/preload.ts'), 'utf8')
const page = readFileSync(path.resolve(process.cwd(), 'src/renderer/erp/PalletWarehousePage.tsx'), 'utf8')
const app = readFileSync(path.resolve(process.cwd(), 'src/renderer/App.tsx'), 'utf8')
const routes = readFileSync(path.resolve(process.cwd(), 'server/src/modules/collection/routes.ts'), 'utf8')
const repository = readFileSync(path.resolve(process.cwd(), 'server/src/modules/collection/repository.ts'), 'utf8')
const slice = (source: string, start: string, end: string) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)))

describe('入库队列服务端先写接线', () => {
  it('inbound:list/confirm/reject/reedit/return 全走服务端并同步本地缓存', () => {
    const list = slice(main, "ipcMain.handle('inbound:list'", "ipcMain.handle('erp:intake'")
    expect(list).toContain('workflowOf().listInbound(orgId, accessToken)')
    expect(list).toContain('database.syncInboundCache(items)')
    const confirm = slice(main, "ipcMain.handle('inbound:confirm'", "ipcMain.handle('inbound:reject'")
    expect(confirm).toContain('workflowOf().confirmInbound(orgId, accessToken, id)')
    expect(confirm).toContain('database.upsertWarehouseProductFromServer(result.warehouseProduct)')
    expect(confirm).toContain('database.confirmInbound(id)')
    const ret = slice(main, "ipcMain.handle('inbound:return'", "ipcMain.handle('marketplace-selection:list'")
    expect(ret).toContain('workflowOf().returnInbound(orgId, accessToken, warehouseProductId)')
    expect(ret).toContain('database.deletePalletByWarehouseProduct(warehouseProductId)')
  })

  it('抄送货盘服务端先写：权限闸→取服务端产品→构建快照→intake 落真值→同步缓存', () => {
    const copy = slice(main, "ipcMain.handle('warehouse:copy-pallet'", "ipcMain.handle('warehouse:delete-product'")
    expect(copy).toContain('requireInboundEditPermission(accessToken)')
    expect(copy).toContain('workflowOf().getWarehouseProduct(orgId, accessToken, id)')
    expect(copy).toContain('database.buildPalletInboundRow(product)')
    expect(copy).toContain('workflowOf().intakeInbound(orgId, accessToken, [{ ...row, resetConfirmed: true }])')
    expect(copy).toContain('database.syncInboundCache(items)')
    expect(preload).toContain("copyPallet: (orgId: string, id: string, accessToken: string): Promise<InboundProcessingItem[]> => ipcRenderer.invoke('warehouse:copy-pallet', orgId, id, accessToken)")
  })

  it('入库队列读共享写按权限码，删除已选走服务端退回', () => {
    expect(page).not.toContain('无入库处理权限')
    expect(page).toContain('window.desktop.inbound.list(orgId, token)')
    const remove = slice(page, 'const removeItems = (ids: string[]) => {', 'const syncMyPallet')
    expect(remove).toContain('warehouseProductId')
    expect(remove).toContain('inbound.return(orgId, wpId, token)')
    const reject = slice(main, "ipcMain.handle('inbound:return'", "ipcMain.handle('marketplace-selection:list'")
    expect(reject).toContain('requireInboundEditPermission')
  })

  it('preload/渲染层签名带 orgId，登录迁移纳入队列存量', () => {
    expect(preload).toContain("list: (orgId: string, accessToken: string): Promise<InboundProcessingItem[]> => ipcRenderer.invoke('inbound:list', orgId, accessToken)")
    expect(page).toContain('window.desktop.inbound.list(orgId, token)')
    expect(page).toContain('window.desktop.inbound.confirm(orgId, id, token)')
    expect(app).toContain('!history.inbound.length')
    expect(app).toContain('!preview.inboundToCreate')
  })

  it('服务端确认端点 erp.warehouse.edit 门禁＋闸门纯函数裁决', () => {
    expect(routes).toContain("app.post('/inbound/:id/confirm', { preHandler: [app.requirePermission('erp.warehouse.edit')] }")
    expect(routes).toContain("app.post('/inbound/return', { preHandler: [app.requirePermission('erp.warehouse.edit')] }")
    const confirm = slice(repository, 'async confirmInboundQueue(', 'async rejectInboundQueue(')
    expect(confirm).toContain('resolveConfirmTarget(')
    expect(confirm).toContain("status: 'CONFIRMED'")
    const ret = slice(repository, 'async returnInboundQueue(', '// ---------------------------------------------------------------- 平台选品')
    expect(ret).toContain('planReturnTarget(')
    expect(ret).toContain("status: 'ARCHIVED'")
  })
})