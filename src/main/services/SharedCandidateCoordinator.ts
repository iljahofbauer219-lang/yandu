import { randomUUID } from 'node:crypto'
import { candidateUrlKey, fingerprintSharedCandidateImport } from '@sourcing/candidate-domain'
import { mergeSharedCandidateWorkspace } from '@sourcing/candidate-domain/workspace'
import type {
  CandidateFactsPatch,
  CandidateWorkspace,
  CollectedSupplyProduct,
  SelectionTask,
  SharedCandidateImportResult,
  SharedCandidateOutboxItem,
  SharedCandidateSyncState,
  SharedCandidateSyncStatus,
  SharedCandidateView
} from '@sourcing/candidate-domain/workspace'
import { SharedCandidateApi, SharedCandidateApiError, type SharedCandidateFetch } from './SharedCandidateApi'

export type { SharedCandidateFetch } from './SharedCandidateApi'

export interface SharedCandidateStore {
  getCandidateWorkspace(): CandidateWorkspace
  readSharedCandidateSnapshot(orgId: string): { workspace: CandidateWorkspace; fetchedAt: string } | null
  replaceSharedCandidateSnapshot(orgId: string, workspace: CandidateWorkspace, fetchedAt: string): void
  completeSharedCandidateImport(orgId: string, id: string, workspace: CandidateWorkspace, fetchedAt: string): void
  enqueueSharedCandidate(item: SharedCandidateOutboxItem): void
  listSharedCandidateOutbox(orgId: string): SharedCandidateOutboxItem[]
  markSharedCandidateOutbox(id: string, orgId: string, status: SharedCandidateOutboxItem['status'], message: string): void
  deleteSharedCandidateOutbox(id: string, orgId: string): void
}

interface CoordinatorOptions {
  store: SharedCandidateStore
  fetch?: SharedCandidateFetch
  createId?: () => string
  now?: () => string
}

export interface ServerWriteOperation {
  path: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
}

function isWorkspace(value: unknown): value is CandidateWorkspace {
  if (!value || typeof value !== 'object') return false
  const workspace = value as CandidateWorkspace
  return Array.isArray(workspace.products) && Array.isArray(workspace.supplyProducts) && Array.isArray(workspace.runs) && Array.isArray(workspace.records)
}

function isTerminalImport(value: unknown): value is SharedCandidateImportResult {
  if (!value || typeof value !== 'object') return false
  const result = value as SharedCandidateImportResult
  return Array.isArray(result.decisions) && isWorkspace(result.workspace)
}

export class SharedCandidateCoordinator {
  private readonly store: SharedCandidateStore
  private readonly api: SharedCandidateApi
  private readonly createId: () => string
  private readonly now: () => string
  private readonly chains = new Map<string, Promise<void>>()
  private readonly refreshes = new Map<string, Promise<SharedCandidateView>>()

  constructor(options: CoordinatorOptions) {
    this.store = options.store
    this.api = new SharedCandidateApi(options.fetch)
    this.createId = options.createId ?? randomUUID
    this.now = options.now ?? (() => new Date().toISOString())
  }

  private serialize<T>(orgId: string, work: () => Promise<T>): Promise<T> {
    const previous = this.chains.get(orgId) ?? Promise.resolve()
    const result = previous.catch(() => undefined).then(work)
    const tail = result.then(() => undefined, () => undefined)
    this.chains.set(orgId, tail)
    void tail.finally(() => { if (this.chains.get(orgId) === tail) this.chains.delete(orgId) })
    return result
  }

  private refresh(orgId: string, accessToken: string, push: boolean): Promise<SharedCandidateView> {
    const current = this.refreshes.get(orgId)
    if (current) return current
    const result = this.serialize(orgId, () => this.synchronize(orgId, accessToken, push))
    this.refreshes.set(orgId, result)
    void result.finally(() => { if (this.refreshes.get(orgId) === result) this.refreshes.delete(orgId) }).catch(() => undefined)
    return result
  }

  list(orgId: string, accessToken: string): Promise<SharedCandidateView> {
    return this.refresh(orgId, accessToken, false)
  }

  sync(orgId: string, accessToken: string): Promise<SharedCandidateView> {
    return this.refresh(orgId, accessToken, true)
  }

  retry(orgId: string, accessToken: string): Promise<SharedCandidateView> {
    return this.serialize(orgId, async () => {
      for (const item of this.store.listSharedCandidateOutbox(orgId)) {
        if (item.status === 'BLOCKED') this.store.markSharedCandidateOutbox(item.id, orgId, 'RETRY', '等待手动重试同步')
      }
      return this.synchronize(orgId, accessToken, true)
    })
  }

  enqueue(orgId: string, task: SelectionTask, products: CollectedSupplyProduct[], accessToken: string): Promise<SharedCandidateView> {
    return this.serialize(orgId, async () => {
      const id = this.createId()
      const timestamp = this.now()
      this.store.enqueueSharedCandidate({
        id, orgId, task, products,
        requestFingerprint: fingerprintSharedCandidateImport({ operationId: id, task, products }),
        status: 'PENDING', attemptCount: 0, lastError: '', createdAt: timestamp, updatedAt: timestamp
      })
      return this.synchronize(orgId, accessToken, true)
    })
  }

  private errorMessage(error: unknown): { status: number; message: string } {
    const apiError = error as { status?: unknown; message?: unknown }
    if (typeof apiError?.status === 'number') {
      const status = apiError.status
      if (status === 403) return { status: 403, message: '缺少 collection.run 或相应共享候选权限，本地结果已保存，请修复权限后重试' }
      if (status === 409) return { status: 409, message: '共享候选同步冲突，本地结果已保存，请保留记录并联系管理员核对' }
      if (status >= 500 || status === 0) return { status, message: '共享候选服务暂不可用，本地结果已保存，但尚未同步，请稍后重试' }
      return { status, message: `${typeof apiError.message === 'string' ? apiError.message : '共享候选服务请求失败'}；本地结果已保存` }
    }
    return { status: 0, message: '网络连接失败，本地结果已保存，但尚未同步，请检查网络后重试' }
  }

  private async synchronize(orgId: string, accessToken: string, push: boolean): Promise<SharedCandidateView> {
    if (push) {
      for (const item of this.store.listSharedCandidateOutbox(orgId)) {
        if (item.status === 'BLOCKED') continue
        try {
          const result = await this.api.request('/api/collection/tasks/import-plugin-candidates', accessToken, 'POST', {
            operationId: item.id, task: item.task, products: item.products
          })
          if (!isTerminalImport(result)) {
            this.store.markSharedCandidateOutbox(item.id, orgId, 'RETRY', '服务端尚未返回完整终局，本地结果已保存，但尚未确认同步')
            continue
          }
          this.store.completeSharedCandidateImport(orgId, item.id, result.workspace, this.now())
        } catch (error) {
          if ((error as { status?: unknown })?.status === 401) throw error
          const failure = this.errorMessage(error)
          this.store.markSharedCandidateOutbox(item.id, orgId, failure.status === 403 || failure.status === 409 ? 'BLOCKED' : 'RETRY', failure.message)
        }
      }
    }

    try {
      const remote = await this.api.request('/api/collection/candidates', accessToken)
      if (!isWorkspace(remote)) throw new SharedCandidateApiError(200, 'INVALID_WORKSPACE', '服务端候选快照格式不完整')
      this.store.replaceSharedCandidateSnapshot(orgId, remote, this.now())
      this.settleFromSnapshot(orgId, remote)
      return this.view(orgId)
    } catch (error) {
      if ((error as { status?: unknown })?.status === 401) throw error
      const items = this.store.listSharedCandidateOutbox(orgId)
      if (items.length) return this.view(orgId)
      const cached = this.store.readSharedCandidateSnapshot(orgId)
      return this.view(orgId, cached ? 'OFFLINE_CACHE' : 'UNAVAILABLE', cached
        ? '共享候选服务暂不可用，当前显示最近缓存'
        : '共享候选暂不可用，请检查网络后重试')
    }
  }

  private settleFromSnapshot(orgId: string, workspace: CandidateWorkspace): void {
    const active = new Set(workspace.supplyProducts.filter(item => !item.candidateDeletedAt).map(candidateUrlKey))
    for (const item of this.store.listSharedCandidateOutbox(orgId)) {
      if (item.status === 'BLOCKED') continue
      if (item.products.length > 0 && item.products.every(product => active.has(candidateUrlKey(product)))) {
        this.store.deleteSharedCandidateOutbox(item.id, orgId)
      }
    }
  }

  private view(orgId: string, forcedStatus?: SharedCandidateSyncStatus, forcedMessage?: string): SharedCandidateView {
    const snapshot = this.store.readSharedCandidateSnapshot(orgId)
    const outbox = this.store.listSharedCandidateOutbox(orgId)
    const blocked = outbox.length > 0 && outbox.every(item => item.status === 'BLOCKED')
    const status = forcedStatus ?? (outbox.length ? blocked ? 'BLOCKED' : outbox.some(item => item.status === 'RETRY') ? 'RETRY' : 'PENDING' : 'SYNCED')
    const lastError = outbox.find(item => item.lastError)?.lastError
    const sync: SharedCandidateSyncState = {
      status,
      pendingCount: outbox.reduce((total, item) => total + item.products.length, 0),
      lastSyncedAt: snapshot?.fetchedAt ?? null,
      message: forcedMessage ?? lastError ?? (status === 'SYNCED' ? '共享候选 · 已同步' : '本地结果已保存，但尚未同步')
    }
    return mergeSharedCandidateWorkspace(this.store.getCandidateWorkspace(), snapshot?.workspace ?? null, outbox, orgId, sync)
  }

  writeServerFirst(orgId: string, accessToken: string, operation: ServerWriteOperation): Promise<SharedCandidateView> {
    return this.serialize(orgId, async () => {
      const response = await this.api.request(operation.path, accessToken, operation.method, operation.body)
      const workspace = isWorkspace(response) ? response : isWorkspace((response as { workspace?: unknown })?.workspace) ? (response as { workspace: CandidateWorkspace }).workspace : null
      if (workspace) this.store.replaceSharedCandidateSnapshot(orgId, workspace, this.now())
      return this.synchronize(orgId, accessToken, true)
    })
  }

  serverRequest(orgId: string, accessToken: string, operation: ServerWriteOperation): Promise<unknown> {
    return this.serialize(orgId, () => this.api.request(operation.path, accessToken, operation.method, operation.body))
  }

  applyRereadFacts(orgId: string, request: { platformCode: string; url: string }, facts: CandidateFactsPatch, accessToken: string): Promise<{ view: SharedCandidateView; facts: CollectedSupplyProduct }> {
    return this.serialize(orgId, async () => {
      const response = await this.api.request('/api/collection/candidates/reread-facts', accessToken, 'POST', { ...request, facts }) as { workspace?: unknown; facts?: CollectedSupplyProduct }
      if (!isWorkspace(response.workspace) || !response.facts) throw new SharedCandidateApiError(200, 'INVALID_REREAD_RESPONSE', '服务端重读响应不完整，未更新本地仓库缓存')
      this.store.replaceSharedCandidateSnapshot(orgId, response.workspace, this.now())
      return { view: this.view(orgId), facts: response.facts }
    })
  }
}
