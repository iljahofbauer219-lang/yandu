import fs from 'node:fs'
import path from 'node:path'
import type { PalletWarehouseItem } from '../../shared/contracts'
import { planMyPalletUpload } from '../../shared/myPalletMerge'

export interface MyPalletRemoteItem { warehouseProductId: string; addedAt: string }

export interface MyPalletSyncStore {
  listMyPalletAddedAtMap(): Record<string, string>
  syncMyPalletFromServer(entries: MyPalletRemoteItem[]): void
  listMyPalletItems(): PalletWarehouseItem[]
  listMyPalletWarehouseIds(): string[]
  addMyPalletItems(ids: string[]): PalletWarehouseItem[]
  removeMyPalletItems(ids: string[]): PalletWarehouseItem[]
}

type FetchLike = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

function parseRemoteItems(payload: unknown): MyPalletRemoteItem[] {
  const items = (payload && typeof payload === 'object' ? (payload as { items?: unknown }).items : undefined)
  if (!Array.isArray(items)) return []
  return items
    .filter((entry): entry is { warehouseProductId: string; addedAt?: unknown } => Boolean(entry) && typeof entry === 'object' && typeof (entry as { warehouseProductId?: unknown }).warehouseProductId === 'string' && Boolean((entry as { warehouseProductId: string }).warehouseProductId))
    .map(entry => ({ warehouseProductId: entry.warehouseProductId, addedAt: typeof entry.addedAt === 'string' ? entry.addedAt : '' }))
}

export function myPalletAccountKeyFromToken(accessToken: string): string {
  try {
    const part = accessToken.split('.')[1]
    if (!part) return 'unknown'
    const json = JSON.parse(Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) as { org?: unknown; sub?: unknown }
    return `${typeof json.org === 'string' ? json.org : 'unknown'}:${typeof json.sub === 'string' ? json.sub : 'unknown'}`
  } catch {
    return 'unknown'
  }
}

export class MyPalletSyncService {
  constructor(private readonly deps: { baseUrl: string; fetchImpl: FetchLike; stateFilePath: string }) {}

  private readKnownSynced(): Record<string, string[]> {
    try {
      if (!fs.existsSync(this.deps.stateFilePath)) return {}
      const parsed = JSON.parse(fs.readFileSync(this.deps.stateFilePath, 'utf8')) as { knownSyncedByAccount?: unknown }
      const raw = parsed.knownSyncedByAccount
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
      const result: Record<string, string[]> = {}
      for (const [key, value] of Object.entries(raw)) if (Array.isArray(value)) result[key] = value.filter((id): id is string => typeof id === 'string')
      return result
    } catch { return {} }
  }

  private writeKnownSynced(map: Record<string, string[]>): void {
    try {
      fs.mkdirSync(path.dirname(this.deps.stateFilePath), { recursive: true })
      fs.writeFileSync(this.deps.stateFilePath, JSON.stringify({ knownSyncedByAccount: map }), 'utf8')
    } catch { /* 快照落盘失败不阻断本次已完成同步 */ }
  }

  private async request(pathname: string, accessToken: string, method: 'GET' | 'POST', body?: unknown): Promise<unknown> {
    const res = await this.deps.fetchImpl(`${this.deps.baseUrl.replace(/\/+$/, '')}/api/collection${pathname}`, {
      method,
      headers: { Authorization: `Bearer ${accessToken}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    })
    if (res.status === 401) throw new Error('我的货盘云端同步失败：登录会话已过期 SERVER_SESSION_EXPIRED')
    if (!res.ok) throw new Error(`我的货盘云端同步失败（HTTP ${res.status}）`)
    return res.json()
  }

  private applySnapshot(db: MyPalletSyncStore, accessToken: string, items: MyPalletRemoteItem[]): void {
    db.syncMyPalletFromServer(items)
    const key = myPalletAccountKeyFromToken(accessToken)
    const map = this.readKnownSynced()
    map[key] = items.map(item => item.warehouseProductId)
    this.writeKnownSynced(map)
  }

  async syncFromServer(db: MyPalletSyncStore, accessToken: string): Promise<PalletWarehouseItem[]> {
    const remote = parseRemoteItems(await this.request('/my-pallet', accessToken, 'GET'))
    const local = db.listMyPalletAddedAtMap()
    const prev = this.readKnownSynced()[myPalletAccountKeyFromToken(accessToken)] || []
    const uploadIds = planMyPalletUpload(local, remote.map(item => item.warehouseProductId), prev)
    let finalItems = remote
    if (uploadIds.length) {
      const now = new Date().toISOString()
      const merged = await this.request('/my-pallet/merge', accessToken, 'POST', { items: uploadIds.map(id => ({ warehouseProductId: id, addedAt: local[id] || now })) })
      finalItems = parseRemoteItems(merged)
    }
    this.applySnapshot(db, accessToken, finalItems)
    return db.listMyPalletItems()
  }

  async listOrSync(db: MyPalletSyncStore, accessToken?: string): Promise<PalletWarehouseItem[]> {
    if (!accessToken) return db.listMyPalletItems()
    try { return await this.syncFromServer(db, accessToken) }
    catch (reason) {
      if (reason instanceof Error && /\bSERVER_SESSION_EXPIRED$/.test(reason.message.trim())) throw reason
      return db.listMyPalletItems()
    }
  }

  async idsOrSync(db: MyPalletSyncStore, accessToken?: string): Promise<string[]> {
    if (!accessToken) return db.listMyPalletWarehouseIds()
    try {
      await this.syncFromServer(db, accessToken)
      return db.listMyPalletWarehouseIds()
    } catch (reason) {
      if (reason instanceof Error && /\bSERVER_SESSION_EXPIRED$/.test(reason.message.trim())) throw reason
      return db.listMyPalletWarehouseIds()
    }
  }

  async add(db: MyPalletSyncStore, ids: string[], accessToken?: string): Promise<PalletWarehouseItem[]> {
    const clean = Array.isArray(ids) ? ids.filter(id => typeof id === 'string' && id) : []
    if (!accessToken || !clean.length) return db.addMyPalletItems(clean)
    await this.request('/my-pallet/merge', accessToken, 'POST', { items: clean.map(id => ({ warehouseProductId: id, addedAt: new Date().toISOString() })) })
    return this.syncFromServer(db, accessToken)
  }

  async remove(db: MyPalletSyncStore, ids: string[], accessToken?: string): Promise<PalletWarehouseItem[]> {
    const clean = Array.isArray(ids) ? ids.filter(id => typeof id === 'string' && id) : []
    if (!accessToken) return db.removeMyPalletItems(clean)
    if (clean.length) await this.request('/my-pallet/remove', accessToken, 'POST', { warehouseProductIds: clean })
    return this.syncFromServer(db, accessToken)
  }
}
