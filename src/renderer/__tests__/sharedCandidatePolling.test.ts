import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { candidateSyncText, needsSharedCandidateRetry, sharedCandidateRetryLabel, startSharedCandidatePolling } from '../sharedCandidatePolling'
import type { SharedCandidateSyncState } from '@sourcing/candidate-domain/workspace'

const sync = (status: SharedCandidateSyncState['status'], overrides: Partial<SharedCandidateSyncState> = {}): SharedCandidateSyncState => ({
  status, pendingCount: 0, lastSyncedAt: null, message: '', ...overrides
})

describe('共享候选轮询工具', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('采集器关闭也在登录后轮询，卸载后停止', () => {
    const read = vi.fn().mockResolvedValue(undefined)
    const stop = startSharedCandidatePolling(read, { intervalMs: 60_000, enabled: true })
    expect(read).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(120_000)
    expect(read).toHaveBeenCalledTimes(3)
    stop()
    vi.advanceTimersByTime(60_000)
    expect(read).toHaveBeenCalledTimes(3)
  })

  it('未登录不启动轮询', () => {
    const read = vi.fn().mockResolvedValue(undefined)
    const stop = startSharedCandidatePolling(read, { intervalMs: 60_000, enabled: false })
    vi.advanceTimersByTime(120_000)
    expect(read).not.toHaveBeenCalled()
    stop()
  })

  it('读取失败不中断后续轮询', () => {
    const read = vi.fn().mockRejectedValue(new Error('network'))
    const stop = startSharedCandidatePolling(read, { intervalMs: 60_000, enabled: true })
    vi.advanceTimersByTime(120_000)
    expect(read).toHaveBeenCalledTimes(3)
    stop()
  })
})

describe('共享候选同步状态文案', () => {
  it('各状态给出完整中文文案', () => {
    expect(candidateSyncText(sync('SYNCED'))).toBe('共享候选 · 已同步')
    expect(candidateSyncText(sync('PENDING', { pendingCount: 3 }))).toBe('3 条待同步')
    expect(candidateSyncText(sync('OFFLINE_CACHE', { lastSyncedAt: '2026-12-20T00:00:00Z' }))).toContain('离线缓存')
    expect(candidateSyncText(sync('UNAVAILABLE'))).toBe('共享候选暂不可用')
    expect(candidateSyncText(sync('RETRY', { message: '网络连接失败，本地结果已保存，但尚未同步' }))).toContain('本地结果已保存')
    expect(candidateSyncText(sync('SIGNED_OUT'))).toBe('登录后查看共享候选')
  })

  it('待同步/重试/受阻/不可用提供动作按钮，已同步与离线缓存不提供', () => {
    expect(needsSharedCandidateRetry(sync('PENDING'))).toBe(true)
    expect(needsSharedCandidateRetry(sync('RETRY'))).toBe(true)
    expect(needsSharedCandidateRetry(sync('BLOCKED'))).toBe(true)
    expect(needsSharedCandidateRetry(sync('UNAVAILABLE'))).toBe(true)
    expect(needsSharedCandidateRetry(sync('SYNCED'))).toBe(false)
    expect(needsSharedCandidateRetry(sync('OFFLINE_CACHE'))).toBe(false)
    expect(sharedCandidateRetryLabel(sync('PENDING'))).toBe('立即同步')
    expect(sharedCandidateRetryLabel(sync('BLOCKED'))).toBe('重试')
  })
})
