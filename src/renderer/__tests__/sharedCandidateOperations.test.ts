import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const root = path.resolve(__dirname, '../../..')
const app = readFileSync(path.join(root, 'src/renderer/App.tsx'), 'utf8')
const ipc = readFileSync(path.join(root, 'src/main/ipc/sharedCandidateIpc.ts'), 'utf8')

describe('共享候选操作：服务端先写、失败保留视图', () => {
  it('删除/恢复/清除经会话重试调用服务端，成功后才应用视图，失败仅提示不改候选', () => {
    const seg = app.split('const updateCandidates =')[1]?.split('\n  const ')[0] ?? ''
    expect(seg).toContain('runWithSessionRetry(token => window.desktop.candidates[action]({ orgId: sharedOrgId, candidateArea, candidateKeys }, token))')
    const awaitIndex = seg.indexOf('await runWithSessionRetry')
    const applyIndex = seg.indexOf('applyCandidateWorkspace(workspace)')
    expect(awaitIndex).toBeGreaterThan(-1)
    expect(applyIndex).toBeGreaterThan(awaitIndex)
    expect(seg).toContain("catch (reason) { setError(reason instanceof Error ? reason.message : '候选商品操作失败') }")
  })

  it('SUPPLY 删除/恢复/清除走服务端先写，MARKET 保留本地', () => {
    expect(ipc).toContain("if (local.candidateArea === 'MARKET')")
    expect(ipc).toContain('coordinatorOf().writeServerFirst(orgId, accessToken, operation)')
    expect(ipc).toContain('`/api/collection/candidates/${action}`')
  })

  it('淘汰候选与淘汰优选均经服务端，操作人随请求上送', () => {
    expect(app).toContain('runWithSessionRetry(token => window.desktop.eliminations.eliminate(sharedOrgId, { origin: \'CANDIDATE\'')
    const selectionSeg = app.split('const confirmEliminate =')[1]?.split('\n  const ')[0] ?? ''
    expect(selectionSeg).toContain("window.desktop.eliminations.eliminate(orgId, { origin: 'SELECTION', recordId: target.id, reason, operator }, token)")
  })

  it('重读服务端失败不刷新本地仓库、不显示已更新；成功后才刷新入库与下架', () => {
    const seg = app.split('const rereadSource = async')[1]?.split('const rereadCandidate')[0] ?? ''
    const rereadIndex = seg.indexOf('window.desktop.candidates.reread(')
    const warehouseIndex = seg.indexOf('window.desktop.warehouses.list()')
    expect(rereadIndex).toBeGreaterThan(-1)
    expect(warehouseIndex).toBeGreaterThan(rereadIndex)
    expect(seg).toContain('catch (reason)')
    expect(seg).not.toContain('已更新')
  })

  it('淘汰产品页重新启用/删除经会话重试与服务端', () => {
    const page = readFileSync(path.join(root, 'src/renderer/EliminatedProductsPage.tsx'), 'utf8')
    expect(page).toContain('runWithSessionRetry(token => window.desktop.eliminations.reenable(orgId, record.id, token))')
    expect(page).toContain('runWithSessionRetry(token => window.desktop.eliminations.delete(orgId, [record.id], token))')
  })
})
