import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseDevRuleSections } from '../../shared/devRuleSections'

const ROOT = path.resolve(__dirname, '../../..')
const read = (rel: string) => readFileSync(path.join(ROOT, rel), 'utf8')

const app = read('src/renderer/App.tsx')
const palletPage = read('src/renderer/erp/PalletWarehousePage.tsx')
const workspace = app.slice(app.indexOf('function SupplyWarehouseWorkspace('), app.indexOf('const imageProductionStorageKey='))

describe('大健云仓共建共享商品池 · 源码接线与规则守卫', () => {
  it('App 引入共享池合并纯函数与队列类型，并经 runWithSessionRetry 拉取共享入库队列', () => {
    expect(app).toContain("from '../shared/sharedPoolMerge'")
    expect(app).toContain('mergeSharedPoolReviewRows')
    expect(app).toContain('collectSharedPoolSourceUrls')
    expect(app).toContain('runWithSessionRetry(token => window.desktop.inbound.list(sharedOrgId, token))')
  })

  it('正式入库进入时同时刷新正式仓与共享队列，避免入库处理后返回列表丢项', () => {
    expect(app).toContain("page==='review'")
    expect(app).toMatch(/\[sharedOrgId,\s*page\]/)
  })

  it('正式入库徽标计数与 review 分支对大健云仓使用合并并集，其它仓保持原 warehouseProducts 口径', () => {
    const countSeg = app.slice(app.indexOf('const warehouseCount='), app.indexOf('const warehouseCandidateCount='))
    expect(countSeg).toContain('mergeSharedPoolReviewRows(code, warehouseProducts, inboundQueueItems).length')
    expect(app).toContain("activeWarehouse==='GIGACLOUD'")
    expect(app).toContain('mergeSharedPoolReviewRows(activeWarehouse, warehouseProducts, inboundQueueItems)')
  })

  it('SupplyWarehouseWorkspace 队列项只渲染待入库确认分层按钮与只读原址入口，不渲染正式仓写操作与已退回重开按钮', () => {
    expect(workspace).toContain('onOpenInboundPending')
    expect(workspace).not.toContain('onReopenInboundPending')
    const start = workspace.indexOf('if(item.pendingInboundItem)')
    expect(start).toBeGreaterThan(-1)
    const nextReturn = workspace.indexOf('return <article className="product-card candidate-product-card supply-source-card"', start)
    expect(nextReturn).toBeGreaterThan(start)
    const pendingSeg = workspace.slice(start, nextReturn)
    expect(pendingSeg).toContain('待入库确认')
    expect(pendingSeg).toContain('去入库处理确认')
    expect(pendingSeg).toContain('onOpenInboundPending')
    expect(pendingSeg).toContain('onOpenSource(item)')
    for (const forbidden of ['已退回', '重新送入确认', 'reopenPending(', 'reopeningIds', 'onSetRegion(', 'onRereadSource(', 'onDelist(', 'onReturnPreferred(', 'onDownload(', 'warehouse-region-select', '查看页面']) {
      expect(pendingSeg).not.toContain(forbidden)
    }
    expect(workspace.split('{reviewSlice.items.map(item=>').length - 1).toBe(2)
  })

  it('驳回＝真打回候选：reopen 全链路已撤除（渲染层/preload/主进程/coordinator/服务端），reject 服务端先写与权限双闸保留', () => {
    expect(app).not.toContain('inbound.reopen')
    expect(app).not.toContain('reopenInboundPendingItem')
    expect(app).not.toContain('onReopenInboundPending')
    const preload = read('src/preload/preload.ts')
    expect(preload).not.toContain('inbound:reopen')
    const main = read('src/main/main.ts')
    expect(main).not.toContain("ipcMain.handle('inbound:reopen'")
    const rejectIpc = main.slice(main.indexOf("ipcMain.handle('inbound:reject'"), main.indexOf("ipcMain.handle('inbound:return'"))
    expect(rejectIpc).toContain('requireInboundEditPermission(accessToken)')
    expect(rejectIpc).toContain('workflowOf().rejectInbound(orgId, accessToken, id)')
    expect(rejectIpc).toContain('database.syncInboundCache(items)')
    const coordinator = read('src/main/services/SharedWorkflowCoordinator.ts')
    expect(coordinator).not.toContain('reopenInbound')
    expect(coordinator).toContain('/reject`, accessToken, \'POST\'')
    const routes = read('server/src/modules/collection/routes.ts')
    expect(routes).not.toContain('/inbound/:id/reopen')
    expect(routes).toContain('rejectInboundQueue(id)')
    const repository = read('server/src/modules/collection/repository.ts')
    expect(repository).not.toContain('reopenInboundQueue')
    expect(repository).toContain('returnInboundRowToCandidates')
    expect(palletPage).toContain('确认驳回该产品？驳回后不写入正式入库与货盘仓库。')
    expect(palletPage).toContain('已驳回，商品已打回采集候选')
  })

  it('跳转「入库处理」链路接通 App → PalletWarehousePage（保留默认初始页签与切 tab 重置契约）', () => {
    expect(app).toContain("setPage('ai-hub-warehouse')")
    expect(app).toContain('hubTabRequest={warehouseHubTabRequest}')
    expect(app).toContain("tab: '入库处理'")
    expect(palletPage).toContain('hubTabRequest')
    expect(palletPage).toContain("useState<HubTab>('全部产品')")
    expect(palletPage).toContain('setBatchMode(false)')
    expect(palletPage).toContain('setActiveInboundId(\'\')')
    expect(palletPage).toContain('setManualPick(null)')
  })

  it('采集候选对 GIGACLOUD 按共享池 sourceUrl 去重，空态文案与规则固化文案一致', () => {
    const excludeSeg = app.slice(app.indexOf('const isExcludedSupply ='), app.indexOf('const preferredHiddenCandidateCount'))
    expect(excludeSeg).toContain('gigaSharedPoolUrls')
    expect(app).toContain('已优选、已入正式仓或待入库确认商品已纳入共享商品池，不再重复显示在采集候选。')
    const candidatesDoc = read('docs/dev-rules/collect-candidates.md')
    expect(candidatesDoc).toContain('已优选、已入正式仓或待入库确认商品已纳入共享商品池，不再重复显示在采集候选')
    expect(candidatesDoc).toContain('PENDING')
    expect(candidatesDoc).toContain('真打回采集候选')
    expect(candidatesDoc).not.toContain('已退回')
  })

  it('规则落盘：单卡替换冲突旧句后 collect-review 6 节、app-global 7 节、collect-candidates 5 节、warehouse-inbound 8 节且 gigacloud 第 7 节标题逐字不变', () => {
    const reviewDoc = read('docs/dev-rules/collect-review.md')
    expect(reviewDoc.match(/^## /gm)).toHaveLength(6)
    expect(reviewDoc).toContain('pendingInboundItem')
    expect(reviewDoc).toContain('collect-platform-gigacloud.md')
    expect(reviewDoc).toContain('去入库处理确认')
    expect(reviewDoc).toContain('真打回采集候选')
    expect(reviewDoc).not.toContain('重新送入确认')
    expect(reviewDoc).not.toContain('已退回')
    expect(reviewDoc).not.toContain('inbound.reopen')

    const candDoc = read('docs/dev-rules/collect-candidates.md')
    expect(candDoc.match(/^## /gm)).toHaveLength(5)

    const warehouseInboundDoc = read('docs/dev-rules/warehouse-inbound.md')
    expect(warehouseInboundDoc.match(/^## /gm)).toHaveLength(8)
    expect(warehouseInboundDoc).not.toContain('/reopen')
    expect(warehouseInboundDoc).toContain('已驳回，商品已打回采集候选')
    expect(warehouseInboundDoc).toContain('return-to-candidates')
    expect(warehouseInboundDoc).toContain('确认驳回该产品？驳回后不写入正式入库与货盘仓库。')

    const gigaDoc = read('docs/dev-rules/collect-platform-gigacloud.md')
    const { sections: gigaSections } = parseDevRuleSections(gigaDoc)
    expect(gigaSections.at(-1)?.heading).toBe('7. 共建共享商品池与正式入库合并展示（对 collect-review 正式仓单一 ACTIVE 口径的平台细化）')
    expect(gigaSections.at(-1)?.body).toContain('sourceUrl')
    expect(gigaSections.at(-1)?.body).toContain('待入库确认')
    expect(gigaSections.at(-1)?.body).not.toContain('已退回')
    expect(gigaSections.at(-1)?.body).not.toContain('重新送入确认')
    expect(gigaSections.at(-1)?.body).toContain('REJECTED')
    expect(gigaSections.at(-1)?.body).toContain('return-to-candidates')
    expect(gigaSections.at(-1)?.body).not.toMatch(/固定为\s*46|恒为\s*46/)

    const globalDoc = read('docs/dev-rules/app-global.md')
    expect(globalDoc.match(/^## /gm)).toHaveLength(7)
    expect(globalDoc).toContain('共建共享')
    expect(globalDoc).toContain('同一平台')
    expect(globalDoc).toContain('真打回采集候选')
    expect(globalDoc).not.toContain('inbound.reopen')
  })
})
