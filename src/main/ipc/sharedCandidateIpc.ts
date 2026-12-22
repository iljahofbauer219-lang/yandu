import type { CandidateUpdateRequest, CollectedSupplyProduct, EliminateRequest, SelectionTask } from '../../shared/contracts'
import type { SharedCandidateView } from '@sourcing/candidate-domain/workspace'
import { candidateFactsPatchFromRead } from '@sourcing/candidate-domain'
import type { SharedCandidateCoordinator, ServerWriteOperation } from '../services/SharedCandidateCoordinator'

export interface SharedCandidateIpcDatabase {
  setCandidatesDeleted(request: CandidateUpdateRequest, deleted: boolean): unknown
  purgeCandidates(request: CandidateUpdateRequest): unknown
  updateSupplyWarehouseFacts(platformCode: string, url: string, patch: Record<string, unknown>): unknown
  getEliminationSetting(key: string): string
  setEliminationSetting(key: string, value: string): string
}

export interface SharedCandidateIpcWorkspace {
  rereadSupplyCandidate(url: string): Promise<Record<string, unknown>>
}

export interface SharedCandidateIpcDeps {
  handle(channel: string, listener: (event: unknown, ...args: any[]) => unknown): void
  getDatabase(): SharedCandidateIpcDatabase | null
  getWorkspace(): SharedCandidateIpcWorkspace | null
  getCoordinator(): SharedCandidateCoordinator | null
  requireEditPermission(accessToken: string): Promise<void>
}

type Scoped<T> = T & { orgId: string }

function signedOutView(orgId: string): SharedCandidateView {
  return {
    orgId,
    sync: { status: 'SIGNED_OUT', pendingCount: 0, lastSyncedAt: null, message: '登录后查看共享候选' },
    products: [], supplyProducts: [], runs: [], records: []
  }
}

export function registerSharedCandidateIpc(deps: SharedCandidateIpcDeps): void {
  const { handle, getDatabase, getWorkspace, getCoordinator, requireEditPermission } = deps
  const coordinatorOf = (): SharedCandidateCoordinator => {
    const coordinator = getCoordinator()
    if (!coordinator) throw new Error('共享候选协调器尚未初始化')
    return coordinator
  }

  handle('candidate:list', (_event: unknown, orgId: string, accessToken: string) => {
    if (!orgId || !accessToken) return signedOutView(orgId ?? '')
    return coordinatorOf().list(orgId, accessToken)
  })

  handle('candidate:sync', (_event: unknown, orgId: string, accessToken: string) => {
    if (!orgId || !accessToken) return signedOutView(orgId ?? '')
    return coordinatorOf().sync(orgId, accessToken)
  })

  handle('candidate:retry', (_event: unknown, orgId: string, accessToken: string) => {
    if (!orgId || !accessToken) return signedOutView(orgId ?? '')
    return coordinatorOf().retry(orgId, accessToken)
  })

  handle('candidate:enqueue', (_event: unknown, request: { orgId: string; task: SelectionTask; products: CollectedSupplyProduct[] }, accessToken: string) => {
    if (!request.orgId || !accessToken) return signedOutView(request.orgId ?? '')
    return coordinatorOf().enqueue(request.orgId, request.task, request.products, accessToken)
  })

  const candidateWrite = (channel: string, action: 'delete' | 'restore' | 'purge', deleted?: boolean) => {
    handle(channel, (_event: unknown, request: Scoped<CandidateUpdateRequest>, accessToken: string) => {
      const { orgId, ...local } = request
      if (local.candidateArea === 'MARKET') {
        const database = getDatabase()
        if (!database) throw new Error('候选商品数据库尚未初始化')
        return action === 'purge' ? database.purgeCandidates(local) : database.setCandidatesDeleted(local, deleted ?? false)
      }
      if (!orgId || !accessToken) return signedOutView(orgId ?? '')
      const operation: ServerWriteOperation = { path: `/api/collection/candidates/${action}`, method: 'POST', body: local }
      return coordinatorOf().writeServerFirst(orgId, accessToken, operation)
    })
  }
  candidateWrite('candidate:delete', 'delete', true)
  candidateWrite('candidate:restore', 'restore', false)
  candidateWrite('candidate:purge', 'purge')

  handle('candidate:reread', async (_event: unknown, request: { orgId: string; platformCode: string; url: string }, accessToken: string) => {
    const database = getDatabase()
    if (!database) throw new Error('候选商品数据库尚未初始化')
    await requireEditPermission(accessToken)
    const workspace = getWorkspace()
    if (!workspace) throw new Error('浏览器工作区未就绪')
    const facts = await workspace.rereadSupplyCandidate(request.url)
    const patch = candidateFactsPatchFromRead(facts as unknown as Record<string, unknown>)
    const { view, facts: serverFacts } = await coordinatorOf().applyRereadFacts(request.orgId, { platformCode: request.platformCode, url: request.url }, patch, accessToken)
    database.updateSupplyWarehouseFacts(request.platformCode, request.url, serverFacts as unknown as Record<string, unknown>)
    return view
  })

  handle('elimination:list', (_event: unknown, orgId: string, accessToken: string) => coordinatorOf().serverRequest(orgId, accessToken, { path: '/api/collection/eliminations', method: 'GET' }))
  handle('elimination:eliminate', (_event: unknown, orgId: string, input: EliminateRequest, accessToken: string) => coordinatorOf().serverRequest(orgId, accessToken, { path: '/api/collection/eliminations', method: 'POST', body: input }))
  handle('elimination:reenable', (_event: unknown, orgId: string, id: string, accessToken: string) => coordinatorOf().serverRequest(orgId, accessToken, { path: `/api/collection/eliminations/${encodeURIComponent(id)}/reenable`, method: 'POST' }))
  handle('elimination:delete', (_event: unknown, orgId: string, ids: string[], accessToken: string) => coordinatorOf().serverRequest(orgId, accessToken, { path: '/api/collection/eliminations/batch-delete', method: 'POST', body: { ids: ids ?? [] } }))
  handle('elimination:settings:get', (_event: unknown, key: string) => getDatabase()?.getEliminationSetting(key) ?? '')
  handle('elimination:settings:set', (_event: unknown, key: string, value: string) => getDatabase()?.setEliminationSetting(key, value) ?? '')
}
