import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseDevRuleSections } from '../../shared/devRuleSections'

const ROOT = path.resolve(__dirname, '../../..')
const read = (rel: string) => readFileSync(path.join(ROOT, rel), 'utf8')

const app = read('src/renderer/App.tsx')
const palletPage = read('src/renderer/erp/PalletWarehousePage.tsx')
const workspace = app.slice(app.indexOf('function SupplyWarehouseWorkspace('), app.indexOf('const imageProductionStorageKey='))

describe('正式入库直入正式仓口径 · 源码接线与规则守卫', () => {
  it('App 候选排除保留 collectSharedPoolSourceUrls，正式入库不再使用队列合并函数，并仍拉取共享数据', () => {
    expect(app).toContain("from '../shared/sharedPoolMerge'")
    expect(app).toContain('collectSharedPoolSourceUrls')
    expect(app).not.toContain('mergeSharedPoolReviewRows')
    expect(app).toContain('runWithSessionRetry(token => window.desktop.inbound.list(sharedOrgId, token))')
  })

  it('正式入库进入时仍保留正式仓/共享数据刷新 effect，避免返回列表丢项', () => {
    expect(app).toContain("page==='review'")
    expect(app).toMatch(/\[sharedOrgId,\s*page\]/)
  })

  it('正式入库徽标计数、paths 与 products 对 1688/GIGACLOUD 统一取当前仓正式仓产品，不合并队列行', () => {
    const countSeg = app.slice(app.indexOf('const warehouseCount='), app.indexOf('const warehouseCandidateCount='))
    expect(countSeg).toContain('warehouseProducts.filter(item=>item.warehouseCode===code).length')
    expect(countSeg).not.toContain('inboundQueueItems')
    expect(app).toContain('warehouseProducts.filter(item=>item.warehouseCode===activeWarehouse)')
    expect(app).not.toContain('pendingInboundItem')
  })

  it('SupplyWarehouseWorkspace 所有卡均渲染正式仓 6 键操作，无队列待确认分层卡', () => {
    expect(workspace).not.toContain('pendingInboundItem')
    expect(workspace).not.toContain('onOpenInboundPending')
    expect(workspace).not.toContain('去入库处理确认')
    for (const label of ['抄送货盘', '下架产品', '打回优选', '查看页面', '原址', 'onSetRegion', 'onDownload(item)']) {
      expect(workspace).toContain(label)
    }
    expect(workspace).toContain('优选产品点击「通过」后直接进入本仓正式入库，无需经过「入库处理」确认。')
    expect(workspace.split('{reviewSlice.items.map(item=>').length - 1).toBe(2)
  })

  it('入库处理只承接抄送与人工退回：取消 ERP COLLECTED 自动入队且服务端 intake 仅放行 WAREHOUSE', () => {
    expect(palletPage).not.toContain('fetchErpProducts')
    expect(palletPage).not.toContain('inbound.erpIntake')
    expect(palletPage).toContain('void reloadInbound()')
    expect(palletPage).toContain('这里只显示「正式入库」页抄送过来的商品与从「全部产品」退回的商品')
    const repository = read('server/src/modules/collection/repository.ts')
    const intakeSeg = repository.slice(repository.indexOf('async intakeInboundQueue('), repository.indexOf('async reeditInboundQueue('))
    expect(intakeSeg).toContain("row.origin !== 'WAREHOUSE'")
    const decisionSeg = repository.slice(repository.indexOf('async updateSelectionDecision('), repository.indexOf('async updateSelectionCategory('))
    expect(decisionSeg).toContain('await this.upsertSupplyWarehouseProduct(payload)')
    expect(decisionSeg).not.toContain('intakeInboundQueue')
  })

  it('驳回＝队列置 REJECTED 保留且不打回采集候选：reopen 全链路已撤除，reject 服务端先写与权限双闸保留', () => {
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
    const rejectSeg = repository.slice(repository.indexOf('async rejectInboundQueue('), repository.indexOf('async returnRejectedInboundToCandidates('))
    expect(rejectSeg).toContain("status: 'REJECTED', confirmedAt: null")
    expect(rejectSeg).not.toContain('returnInboundRowToCandidates')
    expect(palletPage).not.toContain('确认驳回该产品？驳回后不写入正式入库与货盘仓库。')
    expect(palletPage).toContain('确认驳回该次抄送？商品仍保留在正式入库，可稍后重新抄送。')
    expect(palletPage).toContain('已驳回该次抄送，商品保留在正式入库，可点击重新抄送')
    expect(palletPage).toContain('const pageVisible = useContext(PageVisibilityContext)')
    expect(palletPage).toContain("if (!wasVisible && pageVisible && hubTab === '入库处理') void reloadInbound()")
  })

  it('PalletWarehousePage 保留默认初始页签、session 记忆与切 tab 重置契约', () => {
    expect(palletPage).toContain('hubTabRequest?: { tab: string; nonce: number } | null')
    expect(palletPage).toContain("'全部产品')")
    expect(palletPage).toContain('setBatchMode(false)')
    expect(palletPage).toContain('setActiveInboundId(\'\')')
    expect(palletPage).toContain('setManualPick(null)')
    expect(app).toContain('onDevRuleTabChange={setWarehouseRuleTab}')
  })

  it('采集候选对 GIGACLOUD 按共享池 sourceUrl 去重，空态文案与规则固化文案一致', () => {
    const excludeSeg = app.slice(app.indexOf('const isExcludedSupply ='), app.indexOf('const preferredHiddenCandidateCount'))
    expect(excludeSeg).toContain('gigaSharedPoolUrls')
    expect(app).toContain('已优选、已入正式仓或待入库确认商品已纳入共享商品池，不再重复显示在采集候选。')
    const candidatesDoc = read('docs/dev-rules/collect-candidates.md')
    expect(candidatesDoc).toContain('已优选、已入正式仓或待入库确认商品已纳入共享商品池，不再重复显示在采集候选')
    expect(candidatesDoc).toContain('PENDING')
    expect(candidatesDoc).toContain('不回流候选页')
    expect(candidatesDoc).not.toContain('真打回采集候选')
    expect(candidatesDoc).not.toContain('已退回')
  })

  it('规则落盘：优选/正式入库/全局/平台规则同步为直写 ACTIVE 口径且章节数与关键标题不变', () => {
    const selectionDoc = read('docs/dev-rules/collect-selection.md')
    expect(selectionDoc.match(/^## /gm)).toHaveLength(6)
    expect(selectionDoc).toContain('upsertSupplyWarehouseProduct')
    expect(selectionDoc).not.toContain('写入 SELECTION 共享入库队列')

    const reviewDoc = read('docs/dev-rules/collect-review.md')
    expect(reviewDoc.match(/^## /gm)).toHaveLength(6)
    expect(reviewDoc).not.toContain('pendingInboundItem')
    expect(reviewDoc).toContain('collect-platform-gigacloud.md')
    expect(reviewDoc).toContain('重新抄送')
    expect(reviewDoc).toContain('copy-rejected')
    expect(reviewDoc).not.toContain('真打回采集候选')
    expect(reviewDoc).not.toContain('重新送入确认')
    expect(reviewDoc).not.toContain('已退回')
    expect(reviewDoc).not.toContain('inbound.reopen')

    const candDoc = read('docs/dev-rules/collect-candidates.md')
    expect(candDoc.match(/^## /gm)).toHaveLength(6)

    const warehouseInboundDoc = read('docs/dev-rules/warehouse-inbound.md')
    expect(warehouseInboundDoc.match(/^## /gm)).toHaveLength(8)
    expect(warehouseInboundDoc).not.toContain('/reopen')
    expect(warehouseInboundDoc).toContain("row.origin === 'WAREHOUSE'")
    expect(warehouseInboundDoc).toContain('`PageVisibilityContext` 由 false 变 true')
    expect(warehouseInboundDoc).toContain("且 `hubTab === '入库处理'` 时须调 `reloadInbound()` 重拉队列")
    expect(warehouseInboundDoc).toContain('已驳回该次抄送，商品保留在正式入库，可点击重新抄送')
    expect(warehouseInboundDoc).toContain('rejectedWarehouseIds')
    expect(warehouseInboundDoc).toContain('return-to-candidates')
    expect(warehouseInboundDoc).toContain('确认驳回该次抄送？商品仍保留在正式入库，可稍后重新抄送。')
    expect(warehouseInboundDoc).not.toContain('确认驳回该产品？驳回后不写入正式入库与货盘仓库。')

    const gigaDoc = read('docs/dev-rules/collect-platform-gigacloud.md')
    const { sections: gigaSections } = parseDevRuleSections(gigaDoc)
    const gigaSec7 = gigaSections.find(s => s.heading === '7. 共建共享商品池与正式入库合并展示（对 collect-review 正式仓单一 ACTIVE 口径的平台细化）')!
    expect(gigaSec7).toBeDefined()
    expect(gigaSec7.body).toContain('sourceUrl')
    expect(gigaSec7.body).not.toContain('待入库确认')
    expect(gigaSec7.body).not.toContain('已退回')
    expect(gigaSec7.body).not.toContain('重新送入确认')
    expect(gigaSec7.body).toContain('REJECTED')
    expect(gigaSec7.body).toContain('return-to-candidates')
    expect(gigaSec7.body).not.toMatch(/固定为\s*46|恒为\s*46/)

    const globalDoc = read('docs/dev-rules/app-global.md')
    expect(globalDoc.match(/^## /gm)).toHaveLength(7)
    expect(globalDoc).toContain('共建共享')
    expect(globalDoc).toContain('同一平台')
    expect(globalDoc).toContain('重新抄送')
    expect(globalDoc).not.toContain('真打回采集候选')
    expect(globalDoc).toContain('upsertSupplyWarehouseProduct')
    expect(globalDoc).not.toContain('inbound.reopen')
  })
})
