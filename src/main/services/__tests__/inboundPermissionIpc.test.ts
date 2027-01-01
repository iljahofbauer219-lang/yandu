import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

function readSource(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), 'utf8')
}

describe('货盘删除权限接线', () => {
  it('主进程在删除货盘前强制校验 erp.warehouse.edit', () => {
    const source = readSource('src/main/main.ts')
    expect(source).toMatch(/ipcMain\.handle\('pallet:remove', async \(_event, ids: string\[\], accessToken: string\) => \{[\s\S]*?await requireInboundEditPermission\(accessToken\)[\s\S]*?database\.removePalletItems/)
  })

  it('preload 与渲染器传递 access token 并通过会话重试调用', () => {
    const preload = readSource('src/preload/preload.ts')
    const declarations = readSource('src/renderer/global.d.ts')
    const page = readSource('src/renderer/erp/PalletWarehousePage.tsx')

    expect(preload).toContain("remove: (ids: string[], accessToken: string): Promise<PalletWarehouseItem[]> => ipcRenderer.invoke('pallet:remove', ids, accessToken)")
    expect(declarations).toContain('remove(ids: string[], accessToken: string): Promise<PalletWarehouseItem[]>')
    expect(page).toMatch(/runWithSessionRetry\(token => window\.desktop\.inbound\.return\(orgId, wpId, token\)\)/)
    expect(page).not.toContain('window.desktop.pallet.remove(')
  })

  it('无编辑权限时不渲染批量删除与退回入库处理入口', () => {
    const page = readSource('src/renderer/erp/PalletWarehousePage.tsx')
    expect(page).toMatch(/canEdit && scope === 'warehouse' && <button className="danger"[\s\S]*?removeItems/)
    expect(page).toMatch(/scope === 'warehouse' && canEdit && <button onClick=\{\(\) => returnPalletItem\(item\)\}>/)
  })
})

describe('候选与正式入库重读权限接线', () => {
  it('主进程先校验 erp.warehouse.edit，再打开供应站读取，服务端成功后才更新仓库', () => {
    const source = readSource('src/main/ipc/sharedCandidateIpc.ts')
    const start = source.indexOf("handle('candidate:reread'")
    const handler = source.slice(start, source.indexOf("handle('elimination:list'", start))
    expect(handler).toContain('accessToken: string')
    expect(handler.indexOf('await requireEditPermission(accessToken)')).toBeGreaterThanOrEqual(0)
    expect(handler.indexOf('await requireEditPermission(accessToken)')).toBeLessThan(handler.indexOf('workspace.rereadSupplyCandidate'))
    expect(handler.indexOf('workspace.rereadSupplyCandidate')).toBeLessThan(handler.indexOf('applyRereadFacts'))
    expect(handler.indexOf('applyRereadFacts')).toBeLessThan(handler.indexOf('database.updateSupplyWarehouseFacts'))
  })

  it('preload、类型声明和渲染器传递 orgId 与 access token 并支持会话重试', () => {
    const preload = readSource('src/preload/preload.ts')
    const declarations = readSource('src/renderer/global.d.ts')
    const app = readSource('src/renderer/App.tsx')
    expect(preload).toContain("reread: (request: { orgId: string; platformCode: string; url: string }, accessToken: string): Promise<SharedCandidateView> => ipcRenderer.invoke('candidate:reread', request, accessToken)")
    expect(declarations).toContain('reread(request: { orgId: string; platformCode: string; url: string }, accessToken: string): Promise<SharedCandidateView>')
    expect(app).toContain('runWithSessionRetry(token => window.desktop.candidates.reread({ orgId: sharedOrgId, platformCode, url }, token))')
  })

  it('重读成功后同时刷新候选、正式入库和下架列表', () => {
    const app = readSource('src/renderer/App.tsx')
    const start = app.indexOf('const rereadSource = async')
    const handler = app.slice(start, app.indexOf('const rereadCandidate', start))
    expect(handler).toContain('loadSharedWarehouse()')
    expect(handler).toContain('loadSharedDelisted()')
    expect(handler).toContain('setWarehouseProducts(active)')
    expect(handler).toContain('setDelistedWarehouseProducts(delisted)')
    expect(handler).toContain('await refreshSelectionAndCandidates()')
  })
})
