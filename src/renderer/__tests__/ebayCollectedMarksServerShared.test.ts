/**
 * 已采集红勾服务端全员统一守卫：
 * 红勾原仅来自本地 SQLite，每用户各自一份；现注入器 collected 集合并服务端推送集
 * （syncServerSupplyCollectedUrls → __crossBorderCollector.syncCollected）。
 * 第二阶段渲染层统一经共享候选视图（candidates.sync → sharedCollectedUrls）回推红勾，
 * 登录后固定 60s 轮询、组织切换先清空；确认采集经主进程 outbox 幂等共享；读取失败保留现有标记不误报未采集。
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(__dirname, '../../..')
const ws = readFileSync(path.join(root, 'src/main/browser/BrowserWorkspace.ts'), 'utf8')
const main = readFileSync(path.join(root, 'src/main/main.ts'), 'utf8')
const preload = readFileSync(path.join(root, 'src/preload/preload.ts'), 'utf8')
const app = readFileSync(path.join(root, 'src/renderer/App.tsx'), 'utf8')

describe('注入器服务端标记通道', () => {
  it('collected 种子合并本地与服务端推送集', () => {
    expect(ws).toContain('const collected = new Set([...${JSON.stringify(this.supplyCollectedUrls)}, ...${JSON.stringify(this.serverSupplyCollectedUrls)}]);')
  })

  it('window API 暴露 syncCollected 增量合并并重画', () => {
    expect(ws).toContain('syncCollected: urls => { (urls||[]).forEach(u=>collected.add(u)); entries.forEach(update); },')
  })

  it('主进程推送方法写缓存并下发所有 GIGA 视图', () => {
    expect(ws).toContain('syncServerSupplyCollectedUrls(urls: string[])')
    expect(ws).toContain('window.__crossBorderCollector?.syncCollected?.(')
  })

  it('IPC 与 preload 契约齐备', () => {
    expect(main).toContain("ipcMain.handle('browser:collector:sync-server-collected'")
    expect(preload).toContain('syncServerCollected:')
  })
})

describe('渲染层组织级拉取与回推', () => {
  it('统一经共享候选视图回推红勾（sharedCollectedUrls）', () => {
    expect(app).toContain('const readSharedCandidateView = async () =>')
    expect(app).toContain('window.desktop.candidates.sync(sharedOrgId, token)')
    expect(app).toContain("window.desktop.browser.syncServerCollected(sharedCollectedUrls(workspace, 'GIGACLOUD'))")
    expect(app).toContain('setSupplySync(workspace.sync)')
  })

  it('登录后按固定 60s 轮询，不依赖采集器开关', () => {
    expect(app).toContain('startSharedCandidatePolling(readSharedCandidateView, { intervalMs: 60_000, enabled: true })')
  })

  it('确认采集经主进程 outbox 共享后刷新统一视图', () => {
    const seg = app.split('const confirmBuiltInCollector =')[1]?.split('\n  const ')[0] ?? ''
    expect(seg).toContain('window.desktop.browser.confirmCollector(sharedOrgId, token)')
    expect(seg).toContain('applyCandidateWorkspace(await readSharedCandidates())')
    expect(seg).not.toContain("apiFetch('/api/collection/tasks/import-plugin-candidates'")
  })

  it('主进程 confirm 返回 mapped 供服务端回写', () => {
    expect(main).toContain('return { imported, updated, total, blocked, duplicates, mapped: stampedMapped }')
  })

  it('主进程 confirm 先入 outbox 再同步共享候选', () => {
    const seg = main.split("ipcMain.handle('browser:collector:confirm'")[1]?.split('\nipcMain.handle(')[0] ?? ''
    expect(seg).toContain('sharedCandidates.enqueue(orgId, createCollectorTask(platformCode as SupplyPlatformCode), products, accessToken)')
  })

  it('轮询读取失败保留现有视图（轮询工具吞错不中断）', () => {
    const polling = readFileSync(path.join(root, 'src/renderer/sharedCandidatePolling.ts'), 'utf8')
    expect(polling).toContain('void read().catch(() => undefined)')
    expect(app).toContain("window.desktop.browser.syncServerCollected(sharedCollectedUrls(workspace, 'GIGACLOUD')).catch(() => undefined)")
  })
})