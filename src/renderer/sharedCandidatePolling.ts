import type { SharedCandidateSyncState } from '@sourcing/candidate-domain/workspace'

export function startSharedCandidatePolling(read: () => Promise<void>, options: { intervalMs: number; enabled: boolean }): () => void {
  if (!options.enabled) return () => undefined
  let active = true
  const run = () => { if (active) void read().catch(() => undefined) }
  run()
  const timer = setInterval(run, options.intervalMs)
  return () => { active = false; clearInterval(timer) }
}

export function candidateSyncText(sync: SharedCandidateSyncState): string {
  switch (sync.status) {
    case 'SYNCED': return '共享候选 · 已同步'
    case 'PENDING': return `${sync.pendingCount} 条待同步`
    case 'OFFLINE_CACHE': return `离线缓存 · 最后成功 ${sync.lastSyncedAt || '时间未知'}`
    case 'UNAVAILABLE': return '共享候选暂不可用'
    case 'SIGNED_OUT': return '登录后查看共享候选'
    default: return sync.message || '共享候选同步失败 · 保留本地结果'
  }
}

export function needsSharedCandidateRetry(sync: SharedCandidateSyncState): boolean {
  return sync.status === 'PENDING' || sync.status === 'RETRY' || sync.status === 'BLOCKED' || sync.status === 'UNAVAILABLE'
}

export function sharedCandidateRetryLabel(sync: SharedCandidateSyncState): string {
  return sync.status === 'PENDING' ? '立即同步' : '重试'
}
