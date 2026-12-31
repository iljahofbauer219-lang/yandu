import { randomUUID } from 'node:crypto'

type Row = Record<string, unknown>
type DelegateArgs = {
  where?: Row
  data?: Row
  create?: Row
  update?: Row
  select?: Record<string, boolean>
  orderBy?: Row | Row[]
  take?: number
  skip?: number
  by?: string[]
  _count?: unknown
} | undefined

const FILTER_OPS = new Set(['equals', 'in', 'notIn', 'not', 'contains', 'startsWith', 'endsWith', 'lt', 'lte', 'gt', 'gte'])

const MODEL_CONFIG: Record<string, { defaults: () => Row; uniqueKeys: string[][]; compoundKeys: Record<string, string[]> }> = {
  organization: { defaults: () => ({}), uniqueKeys: [['id']], compoundKeys: {} },
  ebayStore: {
    defaults: () => ({ sellerId: '', marketplaceId: 'EBAY_US', status: 'PENDING', publicStoreUrl: '', externalStoreKey: null, mergedIntoStoreId: null, createdAt: new Date(), updatedAt: new Date() }),
    uniqueKeys: [['id'], ['orgId', 'externalStoreKey']],
    compoundKeys: {}
  },
  marketplaceAccountCredential: {
    defaults: () => ({ username: '', encryptedPassword: '', automationMode: 'AUTO_FILL' }),
    uniqueKeys: [['accountId']],
    compoundKeys: {}
  },
  userStoreGrant: {
    defaults: () => ({}),
    uniqueKeys: [['userId', 'storeId']],
    compoundKeys: { userId_storeId: ['userId', 'storeId'] }
  },
  ebayListing: {
    defaults: () => ({ sku: '', title: '', price: '', currency: '', quantity: 0, imageUrl: '', categoryId: '', categoryName: '', status: 'ACTIVE', viewUrl: '' }),
    uniqueKeys: [['id'], ['storeId', 'marketplaceId', 'listingId']],
    compoundKeys: { storeId_marketplaceId_listingId: ['storeId', 'marketplaceId', 'listingId'] }
  },
  ebayStoreCategory: { defaults: () => ({ status: 'ACTIVE' }), uniqueKeys: [['id']], compoundKeys: {} },
  ebayLocalProduct: {
    defaults: () => ({ categoryId: '', categoryName: '', title: '', status: 'INCOMPLETE', versionCount: 0, latestSnapshotId: '', stageRemovedAt: '', extras: null }),
    uniqueKeys: [['id'], ['storeId', 'marketplaceId', 'listingId']],
    compoundKeys: { storeId_marketplaceId_listingId: ['storeId', 'marketplaceId', 'listingId'] }
  },
  ebayLocalProductSnapshot: {
    defaults: () => ({ version: 1 }),
    uniqueKeys: [['id'], ['localProductId', 'version']],
    compoundKeys: { localProductId_version: ['localProductId', 'version'] }
  },
  ebayLocalProductMedia: { defaults: () => ({ mediaKey: '' }), uniqueKeys: [['id']], compoundKeys: {} },
  ebayOptimizationDraft: {
    defaults: () => ({ status: 'PREMIUM' }),
    uniqueKeys: [['id'], ['storeId', 'listingId']],
    compoundKeys: { storeId_listingId: ['storeId', 'listingId'] }
  },
  ebayTitleStageDraft: {
    defaults: () => ({ fingerprint: '', selectedTitle: '' }),
    uniqueKeys: [['id'], ['storeId', 'listingId', 'source']],
    compoundKeys: { storeId_listingId_source: ['storeId', 'listingId', 'source'] }
  },
  ebayListingSyncState: {
    defaults: () => ({}),
    uniqueKeys: [['id'], ['storeId', 'listingId']],
    compoundKeys: { storeId_listingId: ['storeId', 'listingId'] }
  },
  ebayTitleDecision: {
    defaults: () => ({}),
    uniqueKeys: [['id'], ['storeId', 'listingId']],
    compoundKeys: { storeId_listingId: ['storeId', 'listingId'] }
  },
  ebayContentOptimizationRecord: { defaults: () => ({}), uniqueKeys: [['id']], compoundKeys: {} },
  ebayUploadLedger: {
    defaults: () => ({ sku: '', localProductId: '', draftId: '', loginUsername: '', sourceUserId: '' }),
    uniqueKeys: [['id'], ['storeId', 'itemId']],
    compoundKeys: { storeId_itemId: ['storeId', 'itemId'] }
  },
  ebayTitleHandoff: {
    defaults: () => ({ titleDecisionId: '', status: 'PREPARING', payload: {} }),
    uniqueKeys: [['id'], ['storeId', 'listingId']],
    compoundKeys: { storeId_listingId: ['storeId', 'listingId'] }
  },
  ebayListingAbsenceEvidence: {
    defaults: () => ({ consecutiveCount: 0 }),
    uniqueKeys: [['storeId', 'listingId']],
    compoundKeys: { storeId_listingId: ['storeId', 'listingId'] }
  },
  ebayProductSyncRun: { defaults: () => ({}), uniqueKeys: [['id']], compoundKeys: {} },
  auditLog: { defaults: () => ({}), uniqueKeys: [['id']], compoundKeys: {} }
}

function isPlainObject(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)
}

function clone<T>(value: T): T {
  return structuredClone(value)
}

function expandWhere(config: (typeof MODEL_CONFIG)[string], where: Row): Array<[string, unknown]> {
  const entries: Array<[string, unknown]> = []
  for (const [key, value] of Object.entries(where)) {
    const mapped = config.compoundKeys[key]
    if (mapped && isPlainObject(value)) {
      for (const subKey of mapped) entries.push([subKey, value[subKey]])
    } else {
      entries.push([key, value])
    }
  }
  return entries
}

function matchOperator(actual: unknown, condition: Row): boolean {
  for (const [op, expected] of Object.entries(condition)) {
    if (op === 'equals') { if (!scalarEq(actual, expected)) return false; continue }
    if (op === 'in') { if (!(expected as unknown[]).some(item => scalarEq(actual, item))) return false; continue }
    if (op === 'notIn') { if ((expected as unknown[]).some(item => scalarEq(actual, item))) return false; continue }
    if (op === 'not') { if (scalarEq(actual, expected)) return false; continue }
    if (op === 'contains') { if (!String(actual ?? '').includes(String(expected))) return false; continue }
    if (op === 'startsWith') { if (!String(actual ?? '').startsWith(String(expected))) return false; continue }
    if (op === 'endsWith') { if (!String(actual ?? '').endsWith(String(expected))) return false; continue }
    if (op === 'lt') { if (!(String(actual) < String(expected))) return false; continue }
    if (op === 'lte') { if (!(String(actual) <= String(expected))) return false; continue }
    if (op === 'gt') { if (!(String(actual) > String(expected))) return false; continue }
    if (op === 'gte') { if (!(String(actual) >= String(expected))) return false; continue }
  }
  return true
}

function scalarEq(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime()
  return a === b || (a == null && b == null)
}

export interface MemoryTables {
  organization: Row[]
  ebayStore: Row[]
  marketplaceAccountCredential: Row[]
  userStoreGrant: Row[]
  ebayListing: Row[]
  ebayStoreCategory: Row[]
  ebayLocalProduct: Row[]
  ebayLocalProductSnapshot: Row[]
  ebayLocalProductMedia: Row[]
  ebayOptimizationDraft: Row[]
  ebayTitleStageDraft: Row[]
  ebayListingSyncState: Row[]
  ebayTitleDecision: Row[]
  ebayContentOptimizationRecord: Row[]
  ebayUploadLedger: Row[]
  ebayTitleHandoff: Row[]
  ebayListingAbsenceEvidence: Row[]
  ebayProductSyncRun: Row[]
  auditLog: Row[]
  [modelName: string]: Row[] | undefined
}

export interface MemoryPrismaHandle {
  db: Record<string, any> & { $transaction: (fn: unknown, opts?: unknown) => Promise<unknown> }
  tables: MemoryTables
  clearAll: () => void
}

export function createMemoryPrisma(): MemoryPrismaHandle {
  const tables = {} as MemoryTables
  for (const name of Object.keys(MODEL_CONFIG)) tables[name] = []

  function assertUnique(modelName: string, row: Row, excludeId?: unknown) {
    const config = MODEL_CONFIG[modelName]
    if (!config) return
    for (const key of config.uniqueKeys) {
      const values = key.map(k => row[k])
      if (values.some(v => v === null || v === undefined)) continue
      const clash = tables[modelName]!.find(existing => {
        if (excludeId !== undefined && existing.id === excludeId) return false
        return key.every(k => scalarEq(existing[k], row[k]))
      })
      if (clash) {
        throw Object.assign(new Error(`Unique constraint failed on the fields: (${key.join(', ')})`), { code: 'P2002' })
      }
    }
  }

  function applyData(modelName: string, data: Row): Row {
    const result: Row = {}
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue
      if (isPlainObject(value) && Object.keys(value).length === 1 && typeof value.increment === 'number') {
        result[key] = { __increment: value.increment }
      } else {
        result[key] = clone(value)
      }
    }
    return result
  }

  function project(row: Row | undefined, select?: Record<string, boolean>): Row | null {
    if (!row) return null
    if (!select) return clone(row)
    const out: Row = {}
    for (const [key, flag] of Object.entries(select)) if (flag) out[key] = clone(row[key])
    return out
  }

  function makeDelegate(modelName: string) {
    const config = MODEL_CONFIG[modelName]!
    const rows = () => tables[modelName]!

    function findMatching(where?: Row): Row[] {
      if (!where || !Object.keys(where).length) return rows().slice()
      const conditions = expandWhere(config, where)
      return rows().filter(row => conditions.every(([field, cond]) => {
        if (isPlainObject(cond)) {
          if (Object.keys(cond).some(k => FILTER_OPS.has(k))) return matchOperator(row[field], cond)
          const actual = row[field]
          if (!isPlainObject(actual)) return false
          return Object.entries(cond).every(([k, v]) => scalarEq(actual[k], v))
        }
        return scalarEq(row[field], cond)
      }))
    }

    function sortRows(list: Row[], orderBy?: Row | Row[]): Row[] {
      if (!orderBy) return list
      const specs = Array.isArray(orderBy) ? orderBy : [orderBy]
      const sorted = list.slice()
      sorted.sort((a, b) => {
        for (const spec of specs) {
          for (const [key, dirRaw] of Object.entries(spec)) {
            const dir = dirRaw === 'desc' ? -1 : 1
            const av = a[key] instanceof Date ? (a[key] as Date).getTime() : a[key]
            const bv = b[key] instanceof Date ? (b[key] as Date).getTime() : b[key]
            if (scalarEq(av, bv)) continue
            if (av === null || av === undefined) return -1 * dir
            if (bv === null || bv === undefined) return 1 * dir
            if (av < bv) return -1 * dir
            if (av > bv) return 1 * dir
          }
        }
        return 0
      })
      return sorted
    }

    return {
      findMany: async (args: DelegateArgs = {}) => {
        let list = sortRows(findMatching(args?.where), args?.orderBy)
        if (args?.skip) list = list.slice(args.skip)
        if (args?.take !== undefined) list = list.slice(0, args.take)
        return list.map(row => project(row, args?.select) as Row)
      },
      findFirst: async (args: DelegateArgs = {}) => {
        const list = sortRows(findMatching(args?.where), args?.orderBy)
        return project(list[0], args?.select)
      },
      findUnique: async (args: DelegateArgs = {}) => {
        const list = findMatching(args?.where)
        return project(list[0], args?.select)
      },
      count: async (args: DelegateArgs = {}) => findMatching(args?.where).length,
      groupBy: async (args: DelegateArgs = {}) => {
        const groups = new Map<string, { key: Row; rows: Row[] }>()
        for (const row of findMatching(args?.where)) {
          const key: Row = {}
          for (const field of args?.by || []) key[field] = row[field]
          const hash = JSON.stringify(key)
          const entry = groups.get(hash) || { key, rows: [] }
          entry.rows.push(row)
          groups.set(hash, entry)
        }
        return Array.from(groups.values()).map(entry => ({ ...entry.key, _count: { _all: entry.rows.length } }))
      },
      create: async (args: DelegateArgs) => {
        const data = applyData(modelName, args?.data || {})
        const row: Row = { ...config.defaults(), ...data }
        if (!row.id) row.id = randomUUID()
        assertUnique(modelName, row)
        rows().push(row)
        return project(row, args?.select) as Row
      },
      createMany: async (args: DelegateArgs & { data?: Row[] | Row }) => {
        const items = Array.isArray(args?.data) ? args.data : args?.data ? [args.data] : []
        for (const item of items) {
          const data = applyData(modelName, item)
          const row: Row = { ...config.defaults(), ...data }
          if (!row.id) row.id = randomUUID()
          assertUnique(modelName, row)
          rows().push(row)
        }
        return { count: items.length }
      },
      update: async (args: DelegateArgs) => {
        const target = findMatching(args?.where)[0]
        if (!target) throw Object.assign(new Error('Record to update not found.'), { code: 'P2025' })
        const patch = applyData(modelName, args?.data || {})
        const next: Row = { ...target }
        for (const [key, value] of Object.entries(patch)) {
          if (isPlainObject(value) && typeof value.__increment === 'number') next[key] = Number(target[key] || 0) + value.__increment
          else next[key] = value
        }
        if (modelName === 'ebayStore') next.updatedAt = new Date()
        assertUnique(modelName, next, target.id)
        Object.assign(target, next)
        return project(target, args?.select) as Row
      },
      updateMany: async (args: DelegateArgs) => {
        const targets = findMatching(args?.where)
        for (const target of targets) {
          Object.assign(target, applyData(modelName, args?.data || {}))
          if (modelName === 'ebayStore') target.updatedAt = new Date()
        }
        return { count: targets.length }
      },
      upsert: async (args: DelegateArgs) => {
        const target = findMatching(args?.where)[0]
        if (target) return (await makeDelegate(modelName).update({ where: { id: target.id }, data: args?.update, select: args?.select }))
        return makeDelegate(modelName).create({ data: { ...Object.fromEntries(expandWhere(config, args?.where || {})), ...(args?.create || {}) }, select: args?.select })
      },
      delete: async (args: DelegateArgs) => {
        const list = rows()
        const target = findMatching(args?.where)[0]
        if (!target) throw Object.assign(new Error('Record to delete not found.'), { code: 'P2025' })
        list.splice(list.indexOf(target), 1)
        return clone(target)
      },
      deleteMany: async (args: DelegateArgs = {}) => {
        const targets = findMatching(args?.where)
        for (const target of targets) rows().splice(rows().indexOf(target), 1)
        return { count: targets.length }
      }
    }
  }

  const handle = {} as MemoryPrismaHandle['db']
  for (const name of Object.keys(MODEL_CONFIG)) {
    ;(handle as Record<string, unknown>)[name] = makeDelegate(name)
  }
  handle.$transaction = async (fn: unknown) => {
    if (typeof fn === 'function') return (fn as (tx: unknown) => Promise<unknown>)(handle)
    return Promise.all(fn as Array<Promise<unknown>>)
  }
  return {
    db: handle,
    tables,
    clearAll: () => { for (const name of Object.keys(tables)) tables[name] = [] }
  }
}
