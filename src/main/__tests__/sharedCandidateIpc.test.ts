import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CandidateUpdateRequest, SelectionTask, CollectedSupplyProduct } from '../../shared/contracts'
import { registerSharedCandidateIpc, type SharedCandidateIpcDeps } from '../ipc/sharedCandidateIpc'

type Handler = (event: unknown, ...args: unknown[]) => unknown
let handlers: Map<string, Handler>
let database: {
  setCandidatesDeleted: ReturnType<typeof vi.fn>
  purgeCandidates: ReturnType<typeof vi.fn>
  updateSupplyWarehouseFacts: ReturnType<typeof vi.fn>
  listEliminatedProducts: ReturnType<typeof vi.fn>
  getEliminationSetting: ReturnType<typeof vi.fn>
  setEliminationSetting: ReturnType<typeof vi.fn>
}
let workspace: { rereadSupplyCandidate: ReturnType<typeof vi.fn> }
let coordinator: {
  list: ReturnType<typeof vi.fn>
  sync: ReturnType<typeof vi.fn>
  retry: ReturnType<typeof vi.fn>
  enqueue: ReturnType<typeof vi.fn>
  writeServerFirst: ReturnType<typeof vi.fn>
  applyRereadFacts: ReturnType<typeof vi.fn>
  serverRequest: ReturnType<typeof vi.fn>
}
let requireEditPermission: ReturnType<typeof vi.fn<(accessToken: string) => Promise<void>>>
const events: string[] = []
const view = { orgId: 'org-a', sync: { status: 'SYNCED', pendingCount: 0, lastSyncedAt: null, message: '共享候选 · 已同步' }, products: [], supplyProducts: [], runs: [], records: [] }
const facts = { title: '重读标题', imageUrl: 'https://img/a.jpg' }

beforeEach(() => {
  handlers = new Map()
  events.length = 0
  database = {
    setCandidatesDeleted: vi.fn(() => { events.push('db'); return view }),
    purgeCandidates: vi.fn(() => { events.push('db'); return view }),
    updateSupplyWarehouseFacts: vi.fn(() => { events.push('warehouse'); return facts }),
    listEliminatedProducts: vi.fn(() => []),
    getEliminationSetting: vi.fn(() => '1'),
    setEliminationSetting: vi.fn(() => '0')
  }
  workspace = { rereadSupplyCandidate: vi.fn(async () => { events.push('browser'); return facts }) }
  coordinator = {
    list: vi.fn(async () => view),
    sync: vi.fn(async () => view),
    retry: vi.fn(async () => view),
    enqueue: vi.fn(async () => view),
    writeServerFirst: vi.fn(async () => { events.push('server'); return view }),
    applyRereadFacts: vi.fn(async () => { events.push('server'); return { view, facts } }),
    serverRequest: vi.fn(async () => [])
  }
  requireEditPermission = vi.fn(async (_accessToken: string) => { events.push('permission') })
  const deps: SharedCandidateIpcDeps = {
    handle: (channel, listener) => handlers.set(channel, listener),
    getDatabase: () => database as never,
    getWorkspace: () => workspace as never,
    getCoordinator: () => coordinator as never,
    requireEditPermission
  }
  registerSharedCandidateIpc(deps)
})

describe('共享候选 IPC 注册', () => {
  it('注册共享候选与淘汰通道', () => {
    for (const channel of ['candidate:list', 'candidate:sync', 'candidate:retry', 'candidate:enqueue', 'candidate:delete', 'candidate:restore', 'candidate:purge', 'candidate:reread', 'elimination:list', 'elimination:eliminate', 'elimination:reenable', 'elimination:delete', 'elimination:settings:get', 'elimination:settings:set']) {
      expect(handlers.get(channel), channel).toBeTypeOf('function')
    }
  })

  it('SUPPLY 删除走服务端先写，MARKET 删除保留本地', async () => {
    const request = { orgId: 'org-a', candidateArea: 'SUPPLY', candidateKeys: ['GIGACLOUD:https://a'] }
    await handlers.get('candidate:delete')!({}, request, 'token-a')
    expect(coordinator.writeServerFirst).toHaveBeenCalledWith('org-a', 'token-a', expect.objectContaining({ path: '/api/collection/candidates/delete', method: 'POST', body: { candidateArea: 'SUPPLY', candidateKeys: ['GIGACLOUD:https://a'] } }))
    expect(database.setCandidatesDeleted).not.toHaveBeenCalled()

    const market: CandidateUpdateRequest & { orgId: string } = { orgId: 'org-a', candidateArea: 'MARKET', candidateKeys: ['OZON:https://m'] }
    await handlers.get('candidate:delete')!({}, market, 'token-a')
    expect(database.setCandidatesDeleted).toHaveBeenCalledWith({ candidateArea: 'MARKET', candidateKeys: ['OZON:https://m'] }, true)
    expect(coordinator.writeServerFirst).toHaveBeenCalledTimes(1)
  })

  it('恢复与清除的 SUPPLY 分支同样服务端先写', async () => {
    await handlers.get('candidate:restore')!({}, { orgId: 'org-a', candidateArea: 'SUPPLY', candidateKeys: ['GIGACLOUD:https://a'] }, 'token-a')
    expect(coordinator.writeServerFirst).toHaveBeenLastCalledWith('org-a', 'token-a', expect.objectContaining({ path: '/api/collection/candidates/restore' }))
    await handlers.get('candidate:purge')!({}, { orgId: 'org-a', candidateArea: 'SUPPLY', candidateKeys: ['GIGACLOUD:https://a'] }, 'token-a')
    expect(coordinator.writeServerFirst).toHaveBeenLastCalledWith('org-a', 'token-a', expect.objectContaining({ path: '/api/collection/candidates/purge' }))
  })

  it('未登录或空 orgId 直接返回 SIGNED_OUT，不读缓存也不含上一组织 SUPPLY', async () => {
    const signedOut = await handlers.get('candidate:list')!({}, '', '') as { sync: { status: string }; supplyProducts: unknown[] }
    expect(signedOut.sync.status).toBe('SIGNED_OUT')
    expect(signedOut.supplyProducts).toEqual([])
    expect(coordinator.list).not.toHaveBeenCalled()
    expect(database.setCandidatesDeleted).not.toHaveBeenCalled()
    const noOrg = await handlers.get('candidate:list')!({}, '', 'token-a') as { sync: { status: string } }
    expect(noOrg.sync.status).toBe('SIGNED_OUT')
  })

  it('list/sync/retry/enqueue 透传 orgId 与 token', async () => {
    await handlers.get('candidate:list')!({}, 'org-a', 'token-a')
    expect(coordinator.list).toHaveBeenCalledWith('org-a', 'token-a')
    await handlers.get('candidate:sync')!({}, 'org-a', 'token-a')
    expect(coordinator.sync).toHaveBeenCalledWith('org-a', 'token-a')
    await handlers.get('candidate:retry')!({}, 'org-a', 'token-a')
    expect(coordinator.retry).toHaveBeenCalledWith('org-a', 'token-a')
    const task = { id: 'task-a' } as SelectionTask
    const products = [{ url: 'https://a' }] as CollectedSupplyProduct[]
    await handlers.get('candidate:enqueue')!({}, { orgId: 'org-a', task, products }, 'token-a')
    expect(coordinator.enqueue).toHaveBeenCalledWith('org-a', task, products, 'token-a')
  })

  it('重读顺序：权限先于浏览器读取，服务端成功后才写本地仓库', async () => {
    const result = await handlers.get('candidate:reread')!({}, { orgId: 'org-a', platformCode: 'GIGACLOUD', url: 'https://gigab2b.com/a' }, 'token-a')
    expect(events).toEqual(['permission', 'browser', 'server', 'warehouse'])
    expect(requireEditPermission).toHaveBeenCalledWith('token-a')
    expect(coordinator.applyRereadFacts).toHaveBeenCalledWith('org-a', { platformCode: 'GIGACLOUD', url: 'https://gigab2b.com/a' }, facts, 'token-a')
    expect(database.updateSupplyWarehouseFacts).toHaveBeenCalledWith('GIGACLOUD', 'https://gigab2b.com/a', facts)
    expect(result).toEqual(view)
  })

  it('重读服务端失败不写本地仓库', async () => {
    coordinator.applyRereadFacts.mockRejectedValueOnce(new Error('重读回写未完成'))
    await expect(handlers.get('candidate:reread')!({}, { orgId: 'org-a', platformCode: 'GIGACLOUD', url: 'https://gigab2b.com/a' }, 'token-a')).rejects.toThrow('重读回写未完成')
    expect(database.updateSupplyWarehouseFacts).not.toHaveBeenCalled()
  })

  it('淘汰读写走服务端，ID 编码，设置仍本地', async () => {
    await handlers.get('elimination:list')!({}, 'org-a', 'token-a')
    expect(coordinator.serverRequest).toHaveBeenCalledWith('org-a', 'token-a', expect.objectContaining({ path: '/api/collection/eliminations', method: 'GET' }))
    const input = { origin: 'CANDIDATE', url: 'https://a', operator: '测试员' }
    await handlers.get('elimination:eliminate')!({}, 'org-a', input, 'token-a')
    expect(coordinator.serverRequest).toHaveBeenLastCalledWith('org-a', 'token-a', expect.objectContaining({ path: '/api/collection/eliminations', method: 'POST', body: input }))
    await handlers.get('elimination:reenable')!({}, 'org-a', 'elim/1', 'token-a')
    expect(coordinator.serverRequest).toHaveBeenLastCalledWith('org-a', 'token-a', expect.objectContaining({ path: '/api/collection/eliminations/elim%2F1/reenable', method: 'POST' }))
    await handlers.get('elimination:delete')!({}, 'org-a', ['elim-1', 'elim-2'], 'token-a')
    expect(coordinator.serverRequest).toHaveBeenLastCalledWith('org-a', 'token-a', expect.objectContaining({ path: '/api/collection/eliminations/batch-delete', method: 'POST', body: { ids: ['elim-1', 'elim-2'] } }))
    await handlers.get('elimination:settings:get')!({}, 'filter_on_precheck')
    expect(database.getEliminationSetting).toHaveBeenCalledWith('filter_on_precheck')
    await handlers.get('elimination:settings:set')!({}, 'filter_on_precheck', '0')
    expect(database.setEliminationSetting).toHaveBeenCalledWith('filter_on_precheck', '0')
  })
})
