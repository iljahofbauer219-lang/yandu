import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import SharedCandidateSyncBar from '../SharedCandidateSyncBar'
import type { SharedCandidateSyncState } from '@sourcing/candidate-domain/workspace'

const sync = (status: SharedCandidateSyncState['status'], overrides: Partial<SharedCandidateSyncState> = {}): SharedCandidateSyncState => ({
  status, pendingCount: 0, lastSyncedAt: null, message: '', ...overrides
})

describe('共享候选同步状态条', () => {
  it('PENDING 显示待同步条数与立即同步按钮', () => {
    const html = renderToStaticMarkup(<SharedCandidateSyncBar sync={sync('PENDING', { pendingCount: 4 })} onSync={() => undefined} />)
    expect(html).toContain('4 条待同步')
    expect(html).toContain('立即同步')
    expect(html).toContain('role="status"')
  })

  it('UNAVAILABLE 显示暂不可用与重试按钮', () => {
    const html = renderToStaticMarkup(<SharedCandidateSyncBar sync={sync('UNAVAILABLE')} onSync={() => undefined} />)
    expect(html).toContain('共享候选暂不可用')
    expect(html).toContain('重试')
  })

  it('SYNCED 显示已同步且无动作按钮', () => {
    const html = renderToStaticMarkup(<SharedCandidateSyncBar sync={sync('SYNCED')} onSync={() => undefined} />)
    expect(html).toContain('共享候选 · 已同步')
    expect(html).not.toContain('<button')
  })

  it('RETRY 保留本地结果文案并提供重试', () => {
    const html = renderToStaticMarkup(<SharedCandidateSyncBar sync={sync('RETRY', { message: '网络连接失败，本地结果已保存，但尚未同步' })} onSync={() => undefined} />)
    expect(html).toContain('本地结果已保存')
    expect(html).toContain('重试')
  })
})

describe('App 共享候选统一接线守卫', () => {
  const app = readFileSync(path.resolve(__dirname, '../App.tsx'), 'utf8')

  it('applyCandidateWorkspace 统一设置 SUPPLY、同步状态与红勾', () => {
    const start = app.indexOf('const applyCandidateWorkspace')
    const seg = app.slice(start, app.indexOf('const updateCandidates', start))
    expect(seg).toContain('setSupplySync(workspace.sync)')
    expect(seg).toContain('sharedCollectedUrls(workspace')
    expect(seg).toContain('setSupplyProducts(workspace.supplyProducts)')
  })

  it('组织切换先清空旧 SUPPLY 与红勾再读新组织', () => {
    expect(app).toContain('setSupplyProducts([])')
    expect(app).toMatch(/sharedOrgId[\s\S]*?setSupplyProducts\(\[\]\)[\s\S]*?syncServerCollected\(\[\]\)/)
  })

  it('登录后按固定 60 秒轮询共享候选，不依赖采集器开关', () => {
    expect(app).toContain('startSharedCandidatePolling')
    expect(app).toContain('intervalMs: 60_000')
    expect(app).toContain('window.desktop.candidates.sync(sharedOrgId, token)')
  })

  it('删除渲染层直接 apiFetch 导入候选与独立红勾轮询', () => {
    expect(app).not.toContain("apiFetch('/api/collection/tasks/import-plugin-candidates'")
    expect(app).not.toContain('const refreshServerCollectedMarks')
  })

  it('轮询同步刷新优选/入库/比价，同权限实时一致', () => {
    const start = app.indexOf('const refreshSharedWorkflow')
    const seg = app.slice(start, app.indexOf('const syncSharedCandidates', start))
    expect(seg).toContain('loadSharedSelections()')
    expect(seg).toContain('loadSharedWarehouse()')
    expect(seg).toContain('loadSharedComparisons()')
    const readStart = app.indexOf('const readSharedCandidateView')
    const readSeg = app.slice(readStart, app.indexOf('// 组织切换', readStart))
    expect(readSeg).toContain('await refreshSharedWorkflow()')
  })

  it('候选排除读服务端优选/入库（组织化），非本机独有', () => {
    expect(app).toContain('const loadSharedSelections = () => runWithSessionRetry(token => window.desktop.selections.list(sharedOrgId, token))')
    expect(app).toContain('const loadSharedWarehouse = () => runWithSessionRetry(token => window.desktop.warehouses.list(sharedOrgId, token))')
  })
})
