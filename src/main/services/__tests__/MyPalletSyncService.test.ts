import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { PalletWarehouseItem } from '../../../shared/contracts'
import { MyPalletSyncService, type MyPalletSyncStore } from '../MyPalletSyncService'

const dirs: string[] = []
afterEach(() => { for (const dir of dirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true }) })

function tokenFor(userId: string, orgId = 'org-1'): string {
  const b64 = (s: string) => Buffer.from(s).toString('base64url')
  return `${b64('{"alg":"none"}')}.${b64(JSON.stringify({ sub: userId, org: orgId }))}.sig`
}

function makeStore(initial: Record<string, string> = {}) {
  const rows = new Map<string, string>(Object.entries(initial))
  const toItems = (): PalletWarehouseItem[] => [...rows.keys()].map(id => ({ id, warehouseProductId: id } as unknown as PalletWarehouseItem))
  const store: MyPalletSyncStore = {
    listMyPalletAddedAtMap: () => Object.fromEntries(rows),
    syncMyPalletFromServer: entries => {
      const next = new Set(entries.map(e => e.warehouseProductId))
      for (const k of [...rows.keys()]) if (!next.has(k)) rows.delete(k)
      for (const e of entries) if (!rows.has(e.warehouseProductId)) rows.set(e.warehouseProductId, e.addedAt)
    },
    listMyPalletItems: toItems,
    listMyPalletWarehouseIds: () => [...rows.keys()],
    addMyPalletItems: ids => { for (const id of ids) if (!rows.has(id)) rows.set(id, new Date().toISOString()); return toItems() },
    removeMyPalletItems: ids => { for (const id of ids) rows.delete(id); return toItems() }
  }
  return { store, rows }
}

function makeServer() {
  const tables = new Map<string, Map<string, string>>()
  let failStatus = 0
  let offline = false
  const accountOf = (auth?: string) => {
    const payload = (auth || '').replace(/^Bearer /, '').split('.')[1] || ''
    return String(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')).sub || '')
  }
  const fetchImpl: ConstructorParameters<typeof MyPalletSyncService>[0]['fetchImpl'] = async (url, init) => {
    if (offline) throw new Error('network down')
    const userKey = accountOf(init?.headers?.Authorization)
    let table = tables.get(userKey)
    if (!table) { table = new Map(); tables.set(userKey, table) }
    const respond = (items: Array<{ warehouseProductId: string; addedAt: string }>) => ({ ok: true, status: 200, async json() { return { items } } })
    const listItems = () => [...table.entries()].map(([warehouseProductId, addedAt]) => ({ warehouseProductId, addedAt }))
    if (failStatus) return { ok: false, status: failStatus, async json() { return {} } }
    if (url.endsWith('/my-pallet') && init?.method === 'GET') return respond(listItems())
    if (url.endsWith('/my-pallet/merge') && init?.method === 'POST') {
      const body = JSON.parse(init.body || '{}') as { items: Array<{ warehouseProductId: string; addedAt: string }> }
      for (const item of body.items || []) if (!table.has(item.warehouseProductId)) table.set(item.warehouseProductId, item.addedAt)
      return respond(listItems())
    }
    if (url.endsWith('/my-pallet/remove') && init?.method === 'POST') {
      const body = JSON.parse(init.body || '{}') as { warehouseProductIds: string[] }
      for (const id of body.warehouseProductIds || []) table.delete(id)
      return respond(listItems())
    }
    return { ok: false, status: 404, async json() { return {} } }
  }
  return {
    fetchImpl,
    table: (userKey: string) => tables.get(userKey) || new Map<string, string>(),
    setFailStatus: (code: number) => { failStatus = code },
    setOffline: (value: boolean) => { offline = value }
  }
}

const setup = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'my-pallet-sync-'))
  dirs.push(dir)
  const server = makeServer()
  const machine = (name: string) => new MyPalletSyncService({ baseUrl: 'http://server.test', fetchImpl: server.fetchImpl, stateFilePath: path.join(dir, `${name}.json`) })
  const svc = machine('default')
  return { svc, machine, server, dir }
}

describe('MyPalletSyncService 个人入选跨机对账', () => {
  it('同一账号 Mac 存量上传后与 Win 存量合并，两台机列表一致且原数据不丢', async () => {
    const { machine, server } = setup()
    const mac = makeStore({ p1: '2026-12-20T01:00:00.000Z', p2: '2026-12-20T02:00:00.000Z' })
    const win = makeStore({ p3: '2026-12-25T03:00:00.000Z' })
    const t = tokenFor('user-1')

    await machine('mac').listOrSync(mac.store, t)
    expect(mac.rows.size).toBe(2)
    await machine('win').listOrSync(win.store, t)

    expect(new Set(win.rows.keys())).toEqual(new Set(['p1', 'p2', 'p3']))
    expect(new Set(server.table('user-1').keys())).toEqual(new Set(['p1', 'p2', 'p3']))
    expect(server.table('user-1').get('p1')).toBe('2026-12-20T01:00:00.000Z')
  })

  it('一台机移除后另一台机下次同步一并移除且不复活；他账号缓存互不干扰', async () => {
    const { machine } = setup()
    const t = tokenFor('user-1')
    const mac = makeStore({ p1: 'a', p2: 'b' })
    const win = makeStore()
    const macSvc = machine('mac')
    const winSvc = machine('win')
    await macSvc.listOrSync(mac.store, t)
    await winSvc.listOrSync(win.store, t)

    await winSvc.remove(win.store, ['p1'], t)
    expect([...win.rows.keys()]).toEqual(['p2'])
    await macSvc.listOrSync(mac.store, t)
    expect([...mac.rows.keys()]).toEqual(['p2'])

    // 同一台电脑（复用 macSvc 同一快照文件）换另一个成员账号登录：不共享 user-1 的快照
    const user2Local = makeStore({ p9: 'z' })
    await macSvc.listOrSync(user2Local.store, tokenFor('user-2'))
    expect([...user2Local.rows.keys()]).toEqual(['p9'])
  })

  it('add/remove 服务端写失败时不改本机缓存；list/ids 网络失败时回落本机缓存', async () => {
    const { svc, server } = setup()
    const t = tokenFor('user-1')
    const win = makeStore({ p1: 'a' })
    await svc.listOrSync(win.store, t)
    server.setFailStatus(500)

    await expect(svc.add(win.store, ['p2'], t)).rejects.toThrow('HTTP 500')
    await expect(svc.remove(win.store, ['p1'], t)).rejects.toThrow('HTTP 500')
    expect([...win.rows.keys()]).toEqual(['p1'])

    server.setFailStatus(0)
    server.setOffline(true)
    expect(await svc.listOrSync(win.store, t)).toHaveLength(1)
    expect(await svc.idsOrSync(win.store, t)).toEqual(['p1'])
  })

  it('无 token 走纯本地不发起网络请求；401 抛 SERVER_SESSION_EXPIRED 供刷新重试', async () => {
    const { svc, server } = setup()
    server.setOffline(true)
    const local = makeStore()
    await svc.add(local.store, ['x'], undefined)
    expect([...local.rows.keys()]).toEqual(['x'])
    expect(await svc.listOrSync(local.store, '')).toHaveLength(1)
    await svc.remove(local.store, ['x'], undefined)
    expect(local.rows.size).toBe(0)

    server.setOffline(false)
    server.setFailStatus(401)
    await expect(svc.listOrSync(local.store, tokenFor('user-1'))).rejects.toThrow(/SERVER_SESSION_EXPIRED$/)
  })
})
