import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(__dirname, '../../..')
const bridgeSource = readFileSync(path.join(ROOT, 'src/preload/preload.ts'), 'utf8')
const globalSource = readFileSync(path.join(ROOT, 'src/renderer/global.d.ts'), 'utf8')

describe('共享候选 preload 桥接守卫', () => {
  it('共享候选通道全部携带 orgId 与 accessToken', () => {
    expect(bridgeSource).toContain("ipcRenderer.invoke('candidate:list', orgId, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('candidate:sync', orgId, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('candidate:retry', orgId, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('candidate:enqueue', request, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('candidate:delete', request, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('candidate:restore', request, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('candidate:purge', request, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('candidate:reread', request, accessToken)")
  })

  it('淘汰读写携带 orgId 与 token，设置保持本地', () => {
    expect(bridgeSource).toContain("ipcRenderer.invoke('elimination:list', orgId, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('elimination:eliminate', orgId, input, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('elimination:reenable', orgId, id, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('elimination:delete', orgId, ids, accessToken)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('elimination:settings:get', key)")
    expect(bridgeSource).toContain("ipcRenderer.invoke('elimination:settings:set', key, value)")
  })

  it('global 类型与桥接同名同参，返回 SharedCandidateView', () => {
    expect(globalSource).toContain('list(orgId: string, accessToken: string): Promise<SharedCandidateView>')
    expect(globalSource).toContain('sync(orgId: string, accessToken: string): Promise<SharedCandidateView>')
    expect(globalSource).toContain('retry(orgId: string, accessToken: string): Promise<SharedCandidateView>')
    expect(globalSource).toContain('enqueue(request: { orgId: string; task: SelectionTask; products: CollectedSupplyProduct[] }, accessToken: string): Promise<SharedCandidateView>')
    expect(globalSource).toContain('reread(request: { orgId: string; platformCode: string; url: string }, accessToken: string): Promise<SharedCandidateView>')
    expect(globalSource).toContain('eliminate(orgId: string, input: EliminateRequest, accessToken: string): Promise<EliminatedProductRecord>')
  })

  it('不提供无 token 的共享写入口', () => {
    const candidatesSeg = bridgeSource.split('candidates: {')[1]?.split('selections: {')[0] ?? ''
    expect(candidatesSeg).not.toMatch(/invoke\('candidate:(delete|restore|purge|enqueue|reread)', request\)/)
  })
})
