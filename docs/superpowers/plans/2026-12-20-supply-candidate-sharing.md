# SUPPLY 货盘候选组织共享 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让同组织账号共享 SUPPLY 候选、软删和采集标记，以服务端为权威、SQLite 为组织缓存，并用持久 outbox 可靠恢复尚未终局的新采集。

**Architecture:** 新增无第三方运行时依赖的 `@sourcing/candidate-domain` workspace 包承载身份、指纹、事实合并、派生和视图组合规则；服务端在事务内完成幂等导入和事实回写；桌面主进程串行执行“推送 outbox → 拉快照 → 原子换缓存”，渲染层只消费协调器返回的组合视图。

**Tech Stack:** TypeScript 5.7、Electron、React、Fastify、Prisma/PostgreSQL、node:sqlite、PGlite、Vitest、happy-dom、pnpm workspace。

**Spec:** `docs/superpowers/specs/2026-12-20-supply-candidate-sharing-design.md`

## Global Constraints

- 当前隔离树为 `/Users/zyc/.yandu-worktrees/win-differential-release-20261219`；不得裹入主工作区或其他会话 WIP。
- 未经用户另行明确授权，不 commit、不 push、不 `hot:sync`、不重启、不部署、不启用生产、不写生产数据；每个任务以测试和 diff 审查结束，不自动提交。
- 不得把密钥/凭据写进提交、日志、outbox、快照、错误文本或回显；不改 eBay OAuth、凭据存储与登录判定口径。
- 不切换 MARKET/Ozon 候选数据源，不删除或覆盖既有本地 `supply_candidates`，不做本地与服务端全量 union。
- 读取、导入、删除、恢复、purge、淘汰使用服务端当前会话组织；缓存与 outbox 每次读写必须显式携带非空 `orgId`。
- 共享导入、删除、恢复、purge、淘汰继续要求 `collection.run`；浏览器重读前和服务端事实回写均要求 `erp.warehouse.edit`，不得给梁宇皓扩权。
- 服务端必须先于新客户端启用；旧客户端不传 `operationId` 的导入请求继续可用。
- outbox 只排队新增采集；删除、恢复、purge、淘汰、淘汰恢复/删除和重读均为服务端先写，失败不改共享缓存、不显示成功。
- 只信任完整终局导入响应或快照中同身份活动候选来结束待同步；快照暂时缺失不等于删除。
- 相同平台与 URL 的服务端行优先；outbox 不覆盖服务端 payload、软删或选择状态。
- 网络错误复用 `friendlyError` 分类并中文化；禁止 `net::`、`ERR_` 直出；错误必须说明本地是否保存、共享是否完成以及下一步动作。
- 不伪造成功；无缓存时返回 `UNAVAILABLE` 状态而不是成功的空共享工作区。
- 大健云仓重读继续使用 `pickGigaMainImage(choices, true)` 和既有画廊等待；不重写浏览器提取规则。
- 页面只增加轻量同步状态和文字徽标，不改卡片布局；第三阶段无权限按钮隐藏保持不变。
- 生产操作必须先备份、只读 diff、明确授权、写后回读对账；未经对账不得称可上线。
- 未经用户明确允许不调用 Agent；内联执行时逐项自审并明确未做独立子代理审查。

## File Map

- `packages/candidate-domain/`：共享契约、身份/指纹、事实派生、组合视图的单一实现。
- `server/prisma/schema.prisma` 与新 migration：共享导入操作持久化。
- `server/src/modules/collection/{routes,repository,types}.ts`：幂等导入、事务内判重、事实回写。
- `server/scripts/verify-collection.ts`：真实 PGlite 路由和数据库验收。
- `src/main/database/AppDatabase.ts`：组织缓存与 outbox；保留旧表。
- `src/main/services/SharedCandidateCoordinator.ts`：串行同步、错误分类、缓存事务与服务端调用。
- `src/main/main.ts`、`src/preload/preload.ts`、`src/renderer/global.d.ts`：带 token/orgId 的 IPC 契约。
- `src/renderer/App.tsx` 与 `sharedCandidatePolling.ts`：统一列表/红勾、60 秒轮询、状态展示和服务端先写操作。
- `vitest.config.ts`：纳入共享包测试；根与服务端脚本保证构建顺序。

---

### Task 1: 建立共享 domain 包、身份、指纹与重读派生规则

**Files:**
- Create: `packages/candidate-domain/package.json`
- Create: `packages/candidate-domain/tsconfig.json`
- Create: `packages/candidate-domain/src/index.ts`
- Create: `packages/candidate-domain/src/workspace.ts`（浏览器安全入口，不导出 node:crypto）
- Create: `packages/candidate-domain/src/types.ts`
- Create: `packages/candidate-domain/src/candidateIdentity.ts`
- Create: `packages/candidate-domain/src/candidateFacts.ts`
- Test: `packages/candidate-domain/src/__tests__/candidateIdentity.test.ts`
- Test: `packages/candidate-domain/src/__tests__/candidateFacts.test.ts`
- Modify: `pnpm-workspace.yaml`
- Modify: `package.json`
- Modify: `server/package.json`
- Modify: `vitest.config.ts`
- Modify: `src/shared/contracts.ts`（候选类型改为从 domain  re-export）
- Modify: `server/src/modules/collection/types.ts`（同名候选类型改为从 domain re-export）
- Delete after tests/imports migrate: `src/shared/candidateFactsMerge.ts`
- Delete after cases move: `src/shared/__tests__/candidateFactsMerge.test.ts`

**Interfaces:**
- Produces: `supplyCandidateIdentity(product): string`、`candidateUrlKey(product): string`、`fingerprintSharedCandidateImport(request): string`。
- Produces: `mergeCandidateFacts(oldFacts, next): Record<string, unknown>`、`deriveSupplyCandidateFacts(product): CollectedSupplyProduct`。
- Produces shared types `SharedCandidateImportRequest`、`SharedCandidateDecision`、`SharedCandidateDisposition`、`SharedCandidateImportResult`、`SharedCandidateOutboxItem`、`SharedCandidateView`、`SharedCandidateSyncStatus`。
- `types.ts` 同时成为 `SelectionTask`、`CollectedSupplyProduct`、`CandidateWorkspace`、run/record/update 与 `CollectorDuplicateStage/CollectorDuplicateProduct/CollectorPluginImportResult` 的唯一定义：把现有字段原样移入，不改字段；`src/shared/contracts.ts` 与 `server/src/modules/collection/types.ts` 用下列具名转发，禁止保留第二份接口定义：

```ts
export type { SupplyPlatformCode, SelectionMode, CollectionMethod, MarketplacePlatformCode, NetworkStrategy, SelectionRulePreset, CollectionProtectionMode, GigaSellerIndexFilter, GigaReturnRateFilter, CandidateArea, TaskStage, SelectionTaskDraft, SelectionTask, SupplySourceCategory, CollectedOzonProduct, CollectedSupplyProduct, CandidateWorkspace, CandidateCollectionRun, CandidateCollectionRecord, CandidateUpdateRequest, CollectorDuplicateStage, CollectorDuplicateProduct, CollectorPluginImportResult } from '@sourcing/candidate-domain'
```

- [ ] **Step 1: 先写身份与指纹失败测试**

```ts
import { describe, expect, it } from 'vitest'
import { candidateUrlKey, fingerprintSharedCandidateImport, supplyCandidateIdentity } from '../candidateIdentity'

describe('共享候选身份', () => {
  it('优先平台商品 ID，无 ID 时使用完整 URL', () => {
    expect(supplyCandidateIdentity({ platformCode: 'GIGACLOUD', productId: ' 1272235 ', url: 'https://a/1' })).toBe('GIGACLOUD:1272235')
    expect(supplyCandidateIdentity({ platformCode: 'GIGACLOUD', productId: '', url: 'https://a/1' })).toBe('GIGACLOUD:URL:https://a/1')
    expect(candidateUrlKey({ platformCode: 'GIGACLOUD', url: 'https://a/1' })).toBe('GIGACLOUD:https://a/1')
  })

  it('指纹忽略对象键顺序，但包含 operationId 与完整商品内容', () => {
    const task = { id: 'task-1', supplyPlatforms: ['GIGACLOUD'] }
    const product = { platformCode: 'GIGACLOUD', productId: '1', url: 'https://a/1', title: '甲' }
    const left = fingerprintSharedCandidateImport({ operationId: 'op-1', task, products: [product] })
    const right = fingerprintSharedCandidateImport({ products: [{ url: 'https://a/1', title: '甲', productId: '1', platformCode: 'GIGACLOUD' }], task: { supplyPlatforms: ['GIGACLOUD'], id: 'task-1' }, operationId: 'op-1' })
    expect(left).toBe(right)
    expect(left).toMatch(/^[a-f0-9]{64}$/)
    expect(fingerprintSharedCandidateImport({ operationId: 'op-2', task, products: [product] })).not.toBe(left)
  })
})
```

- [ ] **Step 2: 先写事实合并与派生失败测试**

```ts
import { describe, expect, it } from 'vitest'
import { deriveSupplyCandidateFacts, mergeCandidateFacts } from '../candidateFacts'

describe('重读事实', () => {
  it('空值不覆盖、类目不降级、合法零库存可覆盖', () => {
    const oldFacts = { title: '旧标题', sourceCategory: { status: 'EXACT', pathIds: ['1'] }, sellableInventory: 8 }
    expect(mergeCandidateFacts(oldFacts, { title: '', sourceCategory: { status: 'NEEDS_REVIEW', pathIds: [] }, sellableInventory: 0 })).toEqual(oldFacts)
  })

  it('派生规则与现有主进程一致', () => {
    expect(deriveSupplyCandidateFacts({ gigaIndex: 82, imageUrl: 'a.jpg', priceText: '10', shippingFeeText: '0', sellableInventory: 0, supplierName: '供应商', sourceCategory: { status: 'EXACT', pathIds: ['1'] } })).toMatchObject({ score: 82, grade: 'A', supplierBadges: ['GIGA_INDEX'], dataCompleteness: 100, riskFlags: [] })
    expect(deriveSupplyCandidateFacts({ gigaIndex: null, gigaIndexText: '待补', priceText: '', supplierName: '' })).toMatchObject({ score: 0, grade: 'REJECTED', recommendation: 'GIGA Index 待补 · 非数值不评分' })
  })
})
```

- [ ] **Step 3: 运行 RED**

Run: `npx vitest run packages/candidate-domain/src/__tests__/candidateIdentity.test.ts packages/candidate-domain/src/__tests__/candidateFacts.test.ts`
Expected: FAIL，原因是 workspace 包与实现尚不存在；先修测试路径或配置错误，直到失败原因确为导出缺失。

- [ ] **Step 4: 创建零依赖 workspace 包并接入构建**

`packages/candidate-domain/package.json`：

```json
{
  "name": "@sourcing/candidate-domain",
  "version": "0.0.0",
  "private": true,
  "type": "commonjs",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" },
    "./workspace": { "types": "./dist/workspace.d.ts", "default": "./dist/workspace.js" }
  },
  "scripts": { "build": "tsc -p tsconfig.json", "typecheck": "tsc -p tsconfig.json --noEmit" },
  "devDependencies": { "typescript": "~5.7.2", "@types/node": "^22.10.5" }
}
```

`packages/candidate-domain/tsconfig.json` 使用 `target: ES2022`、`module: CommonJS`、`declaration: true`、`outDir: dist`、`rootDir: src`、`strict: true`。在 `pnpm-workspace.yaml` 加 `packages/*`，根和 `server/package.json` 增加 `"@sourcing/candidate-domain": "workspace:*"`；根 `build` 和 `typecheck` 先执行 `npm --prefix packages/candidate-domain run build`，`dev` 增加该包 `tsc --watch`，`vitest.config.ts` 加 `packages/**/__tests__/**/*.test.ts`。执行 `pnpm install --offline --lockfile-only` 只更新 workspace 链接和锁文件，不安装新外部依赖。

- [ ] **Step 5: 写最小身份、契约与事实实现**

```ts
import { createHash } from 'node:crypto'

export function supplyCandidateIdentity(product: { platformCode: string; productId: string; url: string }): string {
  const id = product.productId.trim()
  return id ? `${product.platformCode}:${id}` : `${product.platformCode}:URL:${product.url}`
}
export function candidateUrlKey(product: { platformCode: string; url: string }): string {
  return `${product.platformCode}:${product.url}`
}
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, canonical(item)]))
  return value
}
export function fingerprintSharedCandidateImport(request: SharedCandidateImportRequest): string {
  return createHash('sha256').update(JSON.stringify(canonical(request))).digest('hex')
}
```

`candidateFacts.ts` 原样移入 `mergeCandidateFacts`，并返回完整新对象：

```ts
export function deriveSupplyCandidateFacts<T extends Record<string, any>>(product: T): T {
  const hasGigaIndex = product.gigaIndex !== null && product.gigaIndex !== undefined
  const score = hasGigaIndex ? Math.max(0, Math.min(100, Math.round(product.gigaIndex))) : 0
  return { ...product,
    supplierBadges: hasGigaIndex ? ['GIGA_INDEX'] : [], score,
    grade: hasGigaIndex ? (score >= 80 ? 'A' : score >= 65 ? 'B' : 'C') : 'REJECTED',
    dataCompleteness: Math.round([product.imageUrl, product.priceText, product.shippingFeeText, product.sellableInventory !== null && product.sellableInventory !== undefined, hasGigaIndex, product.sourceCategory?.pathIds?.length].filter(Boolean).length / 6 * 100),
    recommendation: hasGigaIndex ? `GIGA Index ${product.gigaIndex} · 候选重读` : product.gigaIndexText ? 'GIGA Index 待补 · 非数值不评分' : 'GIGA Index待补采，暂不评分',
    riskFlags: [!product.priceText ? '价格待补采' : '', !product.supplierName ? '供应商待补采' : '', product.sourceCategory?.status !== 'EXACT' ? '类目待核实' : ''].filter(Boolean)
  }
}
```

在 `types.ts` 定义并导出设计中的全部契约；`SharedCandidateImportResult` 必须含 `imported/updated/total/blocked/duplicates/decisions/workspace`。以下字段是所有后续任务的唯一口径：

```ts
export interface SharedCandidateOutboxItem {
  id: string; orgId: string; task: SelectionTask; products: CollectedSupplyProduct[]
  requestFingerprint: string; status: 'PENDING' | 'RETRY' | 'BLOCKED'
  attemptCount: number; lastError: string; createdAt: string; updatedAt: string
}
export type SharedCandidateSyncStatus = 'SYNCED' | 'PENDING' | 'RETRY' | 'BLOCKED' | 'OFFLINE_CACHE' | 'UNAVAILABLE' | 'SIGNED_OUT'
export interface SharedCandidateSyncState {
  status: SharedCandidateSyncStatus; pendingCount: number; lastSyncedAt: string | null; message: string
}
export interface SharedCandidateView extends CandidateWorkspace { orgId: string; sync: SharedCandidateSyncState }
```

`index.ts` 导出 identity/facts 与 types；`workspace.ts` 只导出 types 和组合函数，渲染层必须从 `@sourcing/candidate-domain/workspace` 引入，避免把 `node:crypto` 打进浏览器 bundle。

- [ ] **Step 6: 运行 GREEN 与类型门禁**

Run: `npm --prefix packages/candidate-domain run build && npx vitest run packages/candidate-domain/src/__tests__/candidateIdentity.test.ts packages/candidate-domain/src/__tests__/candidateFacts.test.ts && npm run typecheck && npm --prefix server run typecheck`
Expected: 共享测试 PASS，三套 TypeScript 均为 0 error。

- [ ] **Step 7: 审查任务 diff**

Run: `git status --short && git diff -- package.json pnpm-workspace.yaml pnpm-lock.yaml vitest.config.ts server/package.json packages/candidate-domain`
Expected: 只有本任务文件；无凭据、无其他会话文件、无 commit。

---

### Task 2: 实现服务端快照与 outbox 的纯组合视图

**Files:**
- Create: `packages/candidate-domain/src/candidateWorkspace.ts`
- Test: `packages/candidate-domain/src/__tests__/candidateWorkspace.test.ts`
- Modify: `packages/candidate-domain/src/index.ts`
- Modify: `packages/candidate-domain/src/workspace.ts`

**Interfaces:**
- Consumes: Task 1 的身份键和 `SharedCandidateOutboxItem`、`SharedCandidateView`。
- Produces: `mergeSharedCandidateWorkspace(local: CandidateWorkspace, shared: CandidateWorkspace | null, outbox: SharedCandidateOutboxItem[], orgId: string, sync): SharedCandidateView`。
- Produces: `sharedCollectedUrls(view: SharedCandidateView, platformCode?: string): string[]`。

- [ ] **Step 1: 写合并与防复活失败测试**

```ts
import { expect, it } from 'vitest'
import type { CandidateWorkspace, CollectedSupplyProduct, SharedCandidateOutboxItem, SharedCandidateSyncStatus } from '../types'
import { mergeSharedCandidateWorkspace, sharedCollectedUrls } from '../candidateWorkspace'
const product = (url: string, extra: Partial<CollectedSupplyProduct> = {}) => ({ platformCode: 'GIGACLOUD', productId: url, url, title: url, selected: false, ...extra } as CollectedSupplyProduct)
const emptyWorkspace: CandidateWorkspace = { products: [], supplyProducts: [], runs: [], records: [] }
const local: CandidateWorkspace = { ...emptyWorkspace }
const localWithMarket: CandidateWorkspace = { ...emptyWorkspace, products: [{ productId: 'm', url: 'https://market' } as CandidateWorkspace['products'][number]] }
const sharedWithSupply: CandidateWorkspace = { ...emptyWorkspace, supplyProducts: [product('https://server')] }
const pendingSupply = product('https://pending')
const outbox = (products: CollectedSupplyProduct[]): SharedCandidateOutboxItem[] => [{ id: 'op', orgId: 'org-a', task: {} as SharedCandidateOutboxItem['task'], products, requestFingerprint: 'f', status: 'PENDING', attemptCount: 0, lastError: '', createdAt: 'now', updatedAt: 'now' }]
const sync = (status: SharedCandidateSyncStatus) => ({ status, pendingCount: status === 'PENDING' ? 1 : 0, lastSyncedAt: null, message: '' })

it('服务端同 URL 行优先，软删不会被 outbox 覆盖', () => {
  const server = { platformCode: 'GIGACLOUD', productId: '1', url: 'https://a/1', title: '服务端', candidateDeletedAt: '2026-12-20T00:00:00Z' }
  const pending = { platformCode: 'GIGACLOUD', productId: '1', url: 'https://a/1', title: '本地待同步' }
  const view = mergeSharedCandidateWorkspace(local, { ...emptyWorkspace, supplyProducts: [server] }, [outbox([pending])], 'org-a', sync('PENDING'))
  expect(view.supplyProducts).toHaveLength(1)
  expect(view.supplyProducts[0]).toMatchObject({ title: '服务端', candidateDeletedAt: '2026-12-20T00:00:00Z' })
})

it('保留本地 MARKET，叠加真正待同步 SUPPLY，并统一派生红勾', () => {
  const view = mergeSharedCandidateWorkspace(localWithMarket, sharedWithSupply, [outbox([pendingSupply])], 'org-a', sync('PENDING'))
  expect(view.products).toEqual(localWithMarket.products)
  expect(view.supplyProducts.map(item => item.url)).toEqual(['https://server', 'https://pending'])
  expect(view.runs.filter(item => item.candidateArea === 'MARKET')).toEqual(localWithMarket.runs.filter(item => item.candidateArea === 'MARKET'))
  expect(sharedCollectedUrls(view, 'GIGACLOUD')).toEqual(expect.arrayContaining(['https://server', 'https://pending']))
})

it('无快照且不伪造同步成功', () => {
  const view = mergeSharedCandidateWorkspace(localWithMarket, null, [], 'org-b', sync('UNAVAILABLE'))
  expect(view.supplyProducts).toEqual([])
  expect(view.sync.status).toBe('UNAVAILABLE')
})
```

- [ ] **Step 2: 运行 RED**

Run: `npx vitest run packages/candidate-domain/src/__tests__/candidateWorkspace.test.ts`
Expected: FAIL，提示 `mergeSharedCandidateWorkspace` 尚未导出。

- [ ] **Step 3: 写最小组合实现**

```ts
export function mergeSharedCandidateWorkspace(local: CandidateWorkspace, shared: CandidateWorkspace | null, outbox: SharedCandidateOutboxItem[], orgId: string, sync: SharedCandidateSyncState): SharedCandidateView {
  const byUrl = new Map<string, CollectedSupplyProduct>()
  for (const product of shared?.supplyProducts ?? []) byUrl.set(candidateUrlKey(product), product)
  for (const item of outbox) {
    if (item.orgId !== orgId) continue
    for (const product of item.products) {
      const key = candidateUrlKey(product)
      if (!byUrl.has(key)) byUrl.set(key, { ...product, selected: false, candidateDeletedAt: undefined })
    }
  }
  const localMarketRuns = local.runs.filter(item => item.candidateArea === 'MARKET')
  const localMarketRecords = local.records.filter(item => item.candidateArea === 'MARKET')
  return { orgId, sync,
    products: local.products,
    supplyProducts: [...byUrl.values()],
    runs: [...(shared?.runs ?? []).filter(item => item.candidateArea === 'SUPPLY'), ...localMarketRuns],
    records: [...(shared?.records ?? []).filter(item => item.candidateArea === 'SUPPLY'), ...localMarketRecords]
  }
}
export function sharedCollectedUrls(view: SharedCandidateView, platformCode?: string): string[] {
  return [...new Set(view.supplyProducts.filter(item => item.url && (!platformCode || item.platformCode === platformCode)).map(item => item.url))]
}
```

- [ ] **Step 4: 运行 GREEN 和共享包全测**

Run: `npm --prefix packages/candidate-domain run build && npx vitest run packages/candidate-domain/src/__tests__`
Expected: 所有 domain 测试 PASS；服务端行优先、无重复卡片、MARKET 保留均有断言。

---

### Task 3: 服务端持久化幂等导入并在事务内判重

**Files:**
- Modify: `server/prisma/schema.prisma`
- Create: `server/prisma/migrations/20261220150000_add_shared_candidate_import_operations/migration.sql`
- Modify: `server/src/modules/collection/routes.ts`
- Modify: `server/src/modules/collection/repository.ts:78-134,394-460`
- Modify: `server/src/modules/collection/types.ts`
- Modify: `server/scripts/verify-collection.ts:238-266`

**Interfaces:**
- Consumes: `SharedCandidateImportRequest`、`SharedCandidateImportResult`、`fingerprintSharedCandidateImport`、`supplyCandidateIdentity`。
- Produces: `POST /api/collection/tasks/import-plugin-candidates` 接收可选 `operationId`，返回原字段加 `decisions/workspace`。
- Produces: Prisma `SharedCandidateImportOperation`，唯一键 `(orgId, operationId)`，字段 `requestFingerprint`、`response Json?`、`createdAt`、`completedAt`。

- [ ] **Step 1: 在 PGlite 验收脚本先加入失败场景**

在现有插件导入段后添加真实 API 断言：

```ts
const operationId = randomUUID()
const idempotentBody = { operationId, task: pluginTask, products: [makeSupplyProduct('idem')] }
const first = await api('POST', '/api/collection/tasks/import-plugin-candidates', idempotentBody, ownerToken)
const countsAfterFirst = await importSideEffectCounts(orgAId)
const replay = await api('POST', '/api/collection/tasks/import-plugin-candidates', idempotentBody, ownerToken)
check('相同操作重放返回相同最终响应且无副作用', replay.status === 200
  && JSON.stringify(replay.data) === JSON.stringify(first.data)
  && JSON.stringify(await importSideEffectCounts(orgAId)) === JSON.stringify(countsAfterFirst), replay.data)
const conflict = await api('POST', '/api/collection/tasks/import-plugin-candidates', { ...idempotentBody, products: [makeSupplyProduct('other')] }, ownerToken)
check('同操作不同指纹返回 409', conflict.status === 409 && conflict.data?.error === 'SHARED_IMPORT_OPERATION_CONFLICT', conflict.data)
const concurrent = await Promise.all(Array.from({ length: 4 }, () => api('POST', '/api/collection/tasks/import-plugin-candidates', { operationId: randomUUID(), task: pluginTask, products: [makeSupplyProduct('race')] }, ownerToken)))
check('不同并发操作同身份只新增一个候选', concurrent.filter(item => item.data?.imported === 1).length === 1, concurrent.map(item => item.data))
```

`importSideEffectCounts` 不能只比较响应，使用脚本已导入的 `prisma`：

```ts
async function importSideEffectCounts(orgId: string) {
  return {
    candidates: await prisma.supplyCandidate.count({ where: { orgId } }),
    runs: await prisma.candidateCollectionRun.count({ where: { orgId, sourceEntry: '内置选择采集' } }),
    records: await prisma.candidateCollectionRecord.count({ where: { orgId, sourceEntry: '内置选择采集' } }),
    audits: await prisma.auditLog.count({ where: { orgId, action: 'COLLECTION_IMPORT_PLUGIN_CANDIDATES' } })
  }
}
```

另加软删、purge HISTORY、生效淘汰、SELECTION、WAREHOUSE 五种导入均不清空 `deletedAt`、不新增活动候选的断言；显式 `restore` 后仍恢复。

- [ ] **Step 2: 运行 RED**

Run: `npm --prefix server run verify:collection`
Expected: FAIL；当前响应无 `decisions/workspace`，且没有幂等操作持久化。

- [ ] **Step 3: 添加 Prisma model 与 migration**

```prisma
model SharedCandidateImportOperation {
  orgId             String    @map("org_id")
  operationId       String    @map("operation_id")
  requestFingerprint String   @map("request_fingerprint")
  response          Json?
  createdAt         DateTime  @default(now()) @map("created_at")
  completedAt       DateTime? @map("completed_at")
  org               Organization @relation(fields: [orgId], references: [id], onDelete: Cascade)
  @@id([orgId, operationId])
  @@map("shared_candidate_import_operations")
}
```

同时在 `Organization` 增加反向字段 `sharedCandidateImportOperations SharedCandidateImportOperation[]`，确保 Prisma 关系校验通过。

migration 使用：

```sql
CREATE TABLE "shared_candidate_import_operations" (
  "org_id" TEXT NOT NULL,
  "operation_id" TEXT NOT NULL,
  "request_fingerprint" TEXT NOT NULL,
  "response" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMP(3),
  CONSTRAINT "shared_candidate_import_operations_pkey" PRIMARY KEY ("org_id", "operation_id")
);
ALTER TABLE "shared_candidate_import_operations"
  ADD CONSTRAINT "shared_candidate_import_operations_org_id_fkey"
  FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

运行 `npm --prefix server run prisma:generate`，禁止对生产执行 migrate。

- [ ] **Step 4: 把导入改为单个事务并处理重放/冲突**

路由 schema 加 `operationId: z.string().uuid().optional()`，路由调用：

```ts
const { result, replayed } = await repoOf(request.currentUser.orgId).importSharedCandidates({
  operationId: body.operationId,
  task: body.task as SelectionTask,
  products: body.products as CollectedSupplyProduct[]
})
if (!replayed) await writeAudit({ orgId: request.currentUser.orgId, userId: request.currentUser.id, action: 'COLLECTION_IMPORT_PLUGIN_CANDIDATES', targetType: 'SELECTION_TASK', targetId: body.task.id, detail: { imported: result.imported, blocked: result.blocked } })
return result
```

repository 在一个 `$transaction` 内先执行 `SELECT pg_advisory_xact_lock(hashtext(${orgId + ':' + operationId}))`，已有记录指纹不同抛 `httpError(409, 'SHARED_IMPORT_OPERATION_CONFLICT', '共享导入操作编号已用于其他内容，请保留记录并联系管理员核对')`，相同且有 `response` 直接 `{ result: response, replayed: true }`。没有 `operationId` 时跳过操作锁与响应持久化，但保留事务内判重。

对全部商品身份排序后逐一再取事务级 advisory lock，随后运行原 `duplicateForProduct`；只有 `duplicate === null` 且本批未见的商品才 `create` 候选、登记 registry 和 record。删除原事务外判重及会写入 `deletedAt: null` 的候选 `upsert`，避免隐式恢复。每个输入生成：

```ts
const decision = (product: CollectedSupplyProduct, disposition: SharedCandidateDisposition, message: string): SharedCandidateDecision => ({
  operationId: request.operationId ?? '', candidateKey: candidateUrlKey(product),
  identityKey: supplyCandidateIdentity(product), disposition, message
})
```

`CANDIDATE` 映射 `ACTIVE_CANDIDATE`，本批重复映射 `BATCH_DUPLICATE`，新行映射 `INSERTED`；其余沿用同名阶段。只有至少一个 `INSERTED` 才创建 run/records。事务末尾读取 workspace，构造完整结果并保存操作响应；失败不保存终局，允许同指纹重试。

- [ ] **Step 5: 运行 GREEN、服务端类型与既有测试**

Run: `npm --prefix server run verify:collection && npx vitest run server/src/modules/collection && npm --prefix server run typecheck`
Expected: 新旧导入、重放、409、并发和防复活均 PASS；旧客户端无 `operationId` 的既有断言继续 PASS。

---

### Task 4: 新增受 `erp.warehouse.edit` 保护的服务端事实回写

**Files:**
- Modify: `packages/candidate-domain/src/types.ts`
- Modify: `server/src/modules/collection/routes.ts`
- Modify: `server/src/modules/collection/repository.ts`
- Modify: `server/src/modules/collection/types.ts`
- Test: `server/scripts/verify-collection.ts`（真实 Fastify + PGlite）

**Interfaces:**
- Produces: `POST /api/collection/candidates/reread-facts`。
- Request: `{ platformCode: string; url: string; facts: CandidateFactsPatch }`；在 domain `types.ts` 增加 `CandidateFactsPatch = Partial<Pick<CollectedSupplyProduct, 'title' | 'imageUrl' | 'priceText' | 'shippingFeeText' | 'sellableInventory' | 'gigaIndex' | 'gigaIndexText' | 'supplierName' | 'sourceCategory'>>`；patch 不含 `score/grade/dataCompleteness/supplierBadges/recommendation/riskFlags/orgId`。
- Response: `{ workspace: CandidateWorkspace; facts: CollectedSupplyProduct }`。

- [ ] **Step 1: 写权限、合并和独立更新失败测试**

在脚本现有组织夹具中创建仅有 `collection.run` 的 `collectorToken`，再创建 `warehouseOnlyUrl` 对应仓库行（`sourceCategory=exactCategory`、库存 8），然后先加入以下断言：

```ts
const deniedFacts = await api('POST', '/api/collection/candidates/reread-facts', { platformCode: 'GIGACLOUD', url: warehouseOnlyUrl, facts: { title: '越权', sellableInventory: 0 } }, collectorToken)
check('无加工权限返回 403', deniedFacts.status === 403, deniedFacts.data)
const warehouseOnlyFacts = await api('POST', '/api/collection/candidates/reread-facts', { platformCode: 'GIGACLOUD', url: warehouseOnlyUrl, facts: { title: '', sellableInventory: 0, gigaIndex: 88, sourceCategory: { platformCode: 'GIGACLOUD', catalogVersion: '', status: 'NEEDS_REVIEW', pathIds: [] } } }, ownerToken)
check('候选不存在但仓库存在仍更新，空值和降级类目不覆盖', warehouseOnlyFacts.status === 200
  && warehouseOnlyFacts.data?.facts?.sellableInventory === 0
  && warehouseOnlyFacts.data?.facts?.score === 88
  && warehouseOnlyFacts.data?.facts?.grade === 'A'
  && warehouseOnlyFacts.data?.facts?.sourceCategory?.status === 'EXACT', warehouseOnlyFacts.data)
const missingFacts = await api('POST', '/api/collection/candidates/reread-facts', { platformCode: 'GIGACLOUD', url: 'https://missing', facts: { title: '不存在' } }, ownerToken)
check('候选和仓库均不存在返回中文 404', missingFacts.status === 404
  && missingFacts.data?.message === '共享候选和正式入库均未找到该商品，未执行重读回写', missingFacts.data)
```

PGlite 验收再断言有权限请求后另一组织相同 URL 不变，且下架仓库行也按 URL 更新。

- [ ] **Step 2: 运行 RED**

Run: `npm --prefix server run verify:collection`
Expected: FAIL，新增路由尚未实现，权限和成功更新断言失败；脚本必须以非零码退出。

- [ ] **Step 3: 写窄 schema、权限路由和事务更新**

```ts
const factsPatchSchema = z.object({
  title: z.string().optional(), imageUrl: z.string().optional(), priceText: z.string().optional(),
  shippingFeeText: z.string().optional(), sellableInventory: z.number().int().nullable().optional(),
  gigaIndex: z.number().nullable().optional(), gigaIndexText: z.string().optional(),
  supplierName: z.string().optional(), sourceCategory: supplySourceCategorySchema.optional()
}).strict()
app.post('/candidates/reread-facts', { preHandler: [app.requirePermission('erp.warehouse.edit')] }, async request => {
  const body = z.object({ platformCode: supplyPlatformCodeSchema, url: z.string().min(1), facts: factsPatchSchema }).parse(request.body)
  return repoOf(request.currentUser.orgId).applySupplyCandidateFacts(body.platformCode, body.url, body.facts)
})
```

repository 在 `inTx` 中读取本组织、同平台、同 URL 的所有候选及仓库行；对每行以完整旧 payload 调 `mergeCandidateFacts(old, facts)`，再调 `deriveSupplyCandidateFacts`。候选用 `updateMany` 写 payload/score，仓库同时写 payload 和顶层 `title/imageUrl/priceText/supplierName/updatedAt`，不清状态、不复活。两者计数均零时抛上述 404；成功后返回 `getCandidateWorkspace()` 和实际更新事实。

- [ ] **Step 4: 运行 GREEN 与权限回归**

Run: `npx vitest run server/src/modules/collection && npm --prefix server run verify:collection && npm --prefix server run typecheck`
Expected: 403、404、0 库存、类目保护、仓库独立更新、跨组织隔离全部 PASS。

---

### Task 5: SQLite 增加组织缓存和持久 outbox

**Files:**
- Modify: `src/main/database/AppDatabase.ts`（constructor schema 区及候选工作区方法附近）
- Test: `src/main/database/__tests__/AppDatabase.sharedCandidates.test.ts`

**Interfaces:**
- Produces: `readSharedCandidateSnapshot(orgId): { workspace; fetchedAt } | null`、`replaceSharedCandidateSnapshot(orgId, workspace, fetchedAt): void`。
- Produces: `completeSharedCandidateImport(orgId, id, workspace, fetchedAt): void`，在同一事务替换快照并删除对应 outbox。
- Produces: `enqueueSharedCandidate(item): void`、`listSharedCandidateOutbox(orgId): SharedCandidateOutboxItem[]`、`markSharedCandidateOutbox(id, orgId, status, message): void`、`deleteSharedCandidateOutbox(id, orgId): void`。
- Preserves: 既有 `getCandidateWorkspace(): CandidateWorkspace` 不改名，继续供 MARKET 和迁移核对使用；不删除旧表。

- [ ] **Step 1: 用真实 SQLite 写失败测试**

复用 `AppDatabase.removeFromStage.test.ts` 的临时 userData 和 electron mock：

```ts
it('缓存和 outbox 按组织隔离并跨实例保留', async () => {
  const first = await createDatabase()
  first.replaceSharedCandidateSnapshot('org-a', sharedWorkspace, '2026-12-20T00:00:00Z')
  first.enqueueSharedCandidate(outboxItem('org-a', 'op-a'))
  first.enqueueSharedCandidate(outboxItem('org-b', 'op-b'))
  first.close()
  const reopened = await reopenDatabase()
  expect(reopened.readSharedCandidateSnapshot('org-a')?.workspace).toEqual(sharedWorkspace)
  expect(reopened.readSharedCandidateSnapshot('org-a')?.workspace).not.toEqual(sharedWorkspaceForB)
  expect(reopened.listSharedCandidateOutbox('org-a').map(item => item.id)).toEqual(['op-a'])
})
it('outbox 不含凭据且错误状态可恢复', async () => {
  const db = await createDatabase()
  db.enqueueSharedCandidate(outboxItem('org-a', 'op-a'))
  db.markSharedCandidateOutbox('op-a', 'org-a', 'RETRY', '网络连接失败，本地结果已保存，可重试同步')
  const raw = db.inspectSharedCandidateStorageForTest()
  expect(raw).not.toMatch(/accessToken|refreshToken|cookie|authorization/i)
  expect(raw).toContain('RETRY')
})
it('替换快照失败时保留旧快照且不改旧候选表', async () => {
  const db = await createDatabase()
  const before = db.getCandidateWorkspace()
  db.replaceSharedCandidateSnapshot('org-a', sharedWorkspace, fetchedAt)
  expect(() => db.replaceSharedCandidateSnapshot('org-a', invalidWorkspace, fetchedAt)).toThrow()
  expect(db.readSharedCandidateSnapshot('org-a')?.workspace).toEqual(sharedWorkspace)
  expect(db.getCandidateWorkspace()).toEqual(before)
})
it('终局快照替换和 outbox 删除是一个原子事务', async () => {
  const db = await createDatabase()
  db.enqueueSharedCandidate(outboxItem('org-a', 'op-a'))
  db.completeSharedCandidateImport('org-a', 'op-a', sharedWorkspace, fetchedAt)
  expect(db.readSharedCandidateSnapshot('org-a')?.workspace).toEqual(sharedWorkspace)
  expect(db.listSharedCandidateOutbox('org-a')).toEqual([])
})

测试辅助读取仅限测试数据库；不为测试在生产类增加公开任意 SQL 接口，可用独立 `DatabaseSync` 打开临时数据库检查列和原始 JSON。

- [ ] **Step 2: 运行 RED**

Run: `npx vitest run src/main/database/__tests__/AppDatabase.sharedCandidates.test.ts`
Expected: FAIL，方法不存在。

- [ ] **Step 3: 建表和实现显式 orgId 方法**

```sql
CREATE TABLE IF NOT EXISTS shared_candidate_snapshots (
  org_id TEXT PRIMARY KEY, workspace_json TEXT NOT NULL,
  fetched_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shared_candidate_outbox (
  id TEXT NOT NULL, org_id TEXT NOT NULL, task_json TEXT NOT NULL,
  products_json TEXT NOT NULL, request_fingerprint TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('PENDING','RETRY','BLOCKED')),
  attempt_count INTEGER NOT NULL DEFAULT 0, last_error TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  PRIMARY KEY (org_id, id)
);
CREATE INDEX IF NOT EXISTS shared_candidate_outbox_org_status_idx
  ON shared_candidate_outbox(org_id, status, created_at);
```

所有方法开头使用 `if (!orgId.trim()) throw new Error('共享候选组织标识不能为空')`。`enqueueSharedCandidate` 在单事务 `INSERT` 且 fingerprint 由 domain 函数重算比对；同 `(orgId,id)` 已存在且 fingerprint 相同为无操作，不同则抛中文冲突。快照用 `BEGIN IMMEDIATE`、校验 workspace 数组形状、`INSERT ... ON CONFLICT DO UPDATE`、`COMMIT`，异常 `ROLLBACK`。`completeSharedCandidateImport` 复用同一事务辅助函数，依次写快照并按 `(orgId,id)` 删除 outbox，任一步失败全部回滚。读取 outbox 时反序列化 task/products，不加入 token 字段；状态更新同时 `attempt_count = attempt_count + 1` 和 `updated_at`。

- [ ] **Step 4: 运行 GREEN 和数据库回归**

Run: `npx vitest run src/main/database/__tests__/AppDatabase.sharedCandidates.test.ts src/main/database/__tests__/AppDatabase.removeFromStage.test.ts && npm run typecheck`
Expected: PASS；重启持久化、组织隔离、无凭据和旧表不变均有真实 SQLite 证据。

---

### Task 6: 主进程共享候选协调器、串行化与错误分类

**Files:**
- Create: `src/main/services/SharedCandidateCoordinator.ts`
- Create: `src/main/services/SharedCandidateApi.ts`
- Test: `src/main/services/__tests__/SharedCandidateCoordinator.test.ts`
- Modify: `src/renderer/friendlyError.ts`（仅在现有分类缺少网络判定时补充）

**Interfaces:**
- Consumes: Task 2 合并函数、Task 3/4 API、Task 5 SQLite 方法、`readServerUrl()`。
- Produces: `list(orgId, accessToken): Promise<SharedCandidateView>`、`sync(orgId, accessToken): Promise<SharedCandidateView>`、`retry(orgId, accessToken): Promise<SharedCandidateView>`。
- Produces: `enqueue(orgId, task, products, accessToken): Promise<SharedCandidateView>`。
- Produces: `writeServerFirst(orgId, accessToken, operation): Promise<SharedCandidateView>` 和 `applyRereadFacts(orgId, request, facts, accessToken)`。
- Internal: 每组织单一 Promise 链；不保存 token，token 只作为单次调用参数；测试通过构造参数注入 `fetch`、`createId: () => string`、`now: () => string`，生产默认分别为全局 fetch、`randomUUID` 和 ISO 当前时间。

- [ ] **Step 1: 写同步、失败和串行失败测试**

使用内存 fake 实现与 AppDatabase 相同的窄接口，并注入 `fetch`；测试顶部声明 `let importCalls = 0`，`beforeEach` 归零，fake 导入 fetch 每次递增：

```ts
it('先持久化 outbox，再调用带 operationId 的幂等导入', async () => {
  const events: string[] = []
  const coordinator = new SharedCandidateCoordinator({ store, createId: () => 'op-stable', fetch: async (_url, init) => { events.push(JSON.parse(String(init?.body)).operationId); return ok(importResponse) } })
  const view = await coordinator.enqueue('org-a', task, [product], 'token-a')
  expect(store.outbox('org-a')).toHaveLength(0)
  expect(events).toEqual(['op-stable'])
  expect(view.sync.status).toBe('SYNCED')
})
it('断网保留 RETRY，403 为 BLOCKED，409 不换 payload 重用操作', async () => {
  const offline = await coordinatorWith(networkFailure).enqueue('org-a', task, [product], 'token-a')
  expect(offline.sync.message).toContain('本地结果已保存，但尚未同步')
  expect(store.outbox('org-a')[0].status).toBe('RETRY')
  const denied = await coordinatorWith(forbidden).sync('org-a', 'token-a')
  expect(denied.sync.message).toContain('缺少 collection.run')
  expect(store.outbox('org-a')[0].status).toBe('BLOCKED')
  const conflicted = await coordinatorWith(conflict).sync('org-a', 'token-a')
  expect(conflicted.sync.message).toContain('同步冲突')
  expect(store.outbox('org-a')[0].status).toBe('BLOCKED')
})
it('BLOCKED 不被轮询自动重试，手动 retry 才恢复同步', async () => {
  await coordinatorWith(forbidden).sync('org-a', 'token-a')
  const automatic = await coordinatorWith(ok(importResponse)).sync('org-a', 'token-a')
  expect(automatic.sync.status).toBe('BLOCKED')
  expect(importCalls).toBe(0)
  await coordinatorWith(ok(importResponse)).retry('org-a', 'token-a')
  expect(importCalls).toBe(1)
})
it('401 标记会话过期但不删除 outbox，无缓存返回 UNAVAILABLE', async () => {
  await expect(coordinatorWith(unauthorized).list('org-a', 'expired')).rejects.toThrow('SERVER_SESSION_EXPIRED')
  expect(store.outbox('org-a')).toHaveLength(1)
  const view = await coordinatorWith(networkFailure).list('org-b', 'token-b')
  expect(view.sync.status).toBe('UNAVAILABLE')
})
it('同组织并发刷新共享同一执行，不同组织互不阻塞', async () => {
  const [a, b] = await Promise.all([coordinator.sync('org-a', 'token-a'), coordinator.sync('org-a', 'token-a')])
  expect(fetchSnapshotCount('org-a')).toBe(1)
  expect(a).toEqual(b)
})
```

另有测试断言：不完整旧响应（缺 `decisions/workspace`）不清 outbox；完整终局响应才删；快照明确活动身份可结束对应批次；软删/历史缺失不会清 outbox；last_error 不含 Authorization 或技术串。

- [ ] **Step 2: 运行 RED**

Run: `npx vitest run src/main/services/__tests__/SharedCandidateCoordinator.test.ts`
Expected: FAIL，协调器尚不存在。

- [ ] **Step 3: 实现 API 边界和中文错误**

`SharedCandidateApi` 只接受 `readServerUrl() + 固定路径`，`Authorization: Bearer ${accessToken}`，响应非 2xx 时抛含 `status/code/message` 的内部错误；401 对外只抛 `SERVER_SESSION_EXPIRED` 供现有刷新一次机制处理。`friendlyNetworkMessage` 复用 `friendlyError` 的 `Failed to fetch`、超时、DNS、断网分类，最终文案分别包含“本地结果已保存/尚未同步/请立即同步或修复权限后重试”。

- [ ] **Step 4: 实现单组织 Promise 链和同步状态**

```ts
private readonly chains = new Map<string, Promise<void>>()
private serialize<T>(orgId: string, work: () => Promise<T>): Promise<T> {
  const previous = this.chains.get(orgId) ?? Promise.resolve()
  const result = previous.catch(() => undefined).then(work)
  const tail = result.then(() => undefined, () => undefined)
  this.chains.set(orgId, tail)
  void tail.finally(() => { if (this.chains.get(orgId) === tail) this.chains.delete(orgId) })
  return result
}
```

`enqueue` 使用 `randomUUID()`、domain 指纹，先 `store.enqueueSharedCandidate` 并立即构造 PENDING 视图；同步发生在同一串行链。网络/5xx 写 RETRY，403/409 写 BLOCKED；自动 `sync` 只推送 PENDING/RETRY，`retry` 在同组织串行链内把 BLOCKED 改为 RETRY 后执行同步；`pendingCount` 是未终局商品数而非批次数。完整导入结果调用 Task 5 的 `completeSharedCandidateImport(orgId,id,workspace,fetchedAt)` 原子替换快照并删除 outbox，随后获取最终快照。读失败时有缓存返回 `OFFLINE_CACHE`，无缓存返回 `UNAVAILABLE`，绝不把异常变成 `SYNCED`。

- [ ] **Step 5: 运行 GREEN 和主进程回归**

Run: `npx vitest run src/main/services/__tests__/SharedCandidateCoordinator.test.ts src/main/services/__tests__/InboundPermissionGuard.test.ts && npm run typecheck`
Expected: PASS；所有 outbox 状态、组织串行、缓存回退和中文错误有行为断言。

---

### Task 7: IPC、preload 与类型切换到共享协调器

**Files:**
- Modify: `src/main/main.ts:3421-3457`
- Modify: `src/preload/preload.ts:336-357`
- Modify: `src/renderer/global.d.ts:276-297`
- Test: `src/main/__tests__/sharedCandidateIpc.test.ts`
- Test: `src/preload/__tests__/sharedCandidateBridge.test.ts`

**Interfaces:**
- `candidates.list(orgId, token)`、`candidates.sync(orgId, token)`、`candidates.retry(orgId, token)`、`candidates.enqueue({ orgId, task, products }, token)` 均返回 `Promise<SharedCandidateView>`。
- SUPPLY `delete/restore/purge` 和 `reread` 接收 `{ orgId, ...request }, token`；MARKET delete/restore/purge 保留原本地 IPC 分支。
- 淘汰 list/eliminate/reenable/delete 增加 `orgId, token`；settings 继续本地。

- [ ] **Step 1: 先写 IPC 与桥接失败测试**

断言真实 handler 注册和 preload 参数顺序，而非只检查类型：

```ts
expect(handlers.get('candidate:sync')).toBeTypeOf('function')
await handlers.get('candidate:delete')!({}, { orgId: 'org-a', candidateArea: 'SUPPLY', candidateKeys: ['GIGACLOUD:https://a'] }, 'token-a')
expect(coordinator.writeServerFirst).toHaveBeenCalledWith('org-a', 'token-a', expect.objectContaining({ path: '/api/collection/candidates/delete', method: 'POST' }))
await handlers.get('candidate:delete')!({}, { orgId: 'org-a', candidateArea: 'MARKET', candidateKeys: ['OZON:https://m'] }, 'token-a')
expect(database.setCandidatesDeleted).toHaveBeenCalled()
expect(bridgeSource).toContain("ipcRenderer.invoke('candidate:enqueue', request, accessToken)")
```

测试还断言未登录/空 orgId 不读取任何缓存，直接返回 `SIGNED_OUT` 且不包含上一组织 SUPPLY。

- [ ] **Step 2: 运行 RED**

Run: `npx vitest run src/main/__tests__/sharedCandidateIpc.test.ts src/preload/__tests__/sharedCandidateBridge.test.ts`
Expected: FAIL，新通道和参数尚不存在。

- [ ] **Step 3: 接线 handler 并保留第三阶段重读顺序**

实例化一个 coordinator；启动无 session 时只返回 `SIGNED_OUT`。重读 handler 顺序固定为：数据库检查 → `requireInboundEditPermission(token)` → 浏览器严格画廊重读 → `coordinator.applyRereadFacts` 服务端成功 → 用响应 facts 更新本地仓库缓存 → 返回共享视图。服务端失败不得执行本地仓库更新。删除原 main 内派生硬编码，改由 domain 结果负责。

preload/global 使用同一组命名和返回类型，不提供无 token 的兼容共享写入口。

- [ ] **Step 4: 运行 GREEN 与双 TypeScript**

Run: `npx vitest run src/main/__tests__/sharedCandidateIpc.test.ts src/preload/__tests__/sharedCandidateBridge.test.ts src/main/browser/__tests__/gigaRereadImage.test.ts && npm run typecheck && npm --prefix server run typecheck`
Expected: PASS；权限先于浏览器读取，服务端先于本地仓库缓存，MARKET 原路径未改。

---

### Task 8: 渲染层统一完整列表、红勾、轮询与待同步状态

**Files:**
- Create: `src/renderer/sharedCandidatePolling.ts`
- Test: `src/renderer/__tests__/sharedCandidatePolling.test.ts`
- Test: `src/renderer/__tests__/sharedCandidateWorkspace.test.tsx`
- Modify: `src/renderer/App.tsx:1629,2217-2288,2423-2463` 及候选工具栏渲染区

**Interfaces:**
- Produces: `startSharedCandidatePolling(read: () => Promise<void>, options): () => void`，固定 60 秒，返回清理函数。
- App 只通过 `applyCandidateWorkspace(SharedCandidateView)` 设置 SUPPLY 与红勾；不在别处独立拼装共享列表。

- [ ] **Step 1: 写轮询和组织切换失败测试**

```ts
it('采集器关闭也在登录后轮询，卸载后停止', () => {
  vi.useFakeTimers()
  const read = vi.fn().mockResolvedValue(undefined)
  const stop = startSharedCandidatePolling(read, { intervalMs: 60_000, enabled: true })
  expect(read).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(120_000)
  expect(read).toHaveBeenCalledTimes(3)
  stop()
  vi.advanceTimersByTime(60_000)
  expect(read).toHaveBeenCalledTimes(3)
})
```

React 测试覆盖：`profile.orgId` 改变时先清空旧 SUPPLY/红勾再读新组织；读取失败保留当前视图并显示“共享候选同步失败 · 保留本地结果”；无缓存显示“共享候选暂不可用”和“重试”；PENDING 显示 `N 条待同步` 与“立即同步”；正常显示“共享候选 · 已同步”。既有无 `erp.warehouse.edit` 按钮测试继续运行。

- [ ] **Step 2: 运行 RED**

Run: `npx vitest run src/renderer/__tests__/sharedCandidatePolling.test.ts src/renderer/__tests__/sharedCandidateWorkspace.test.tsx`
Expected: FAIL，轮询工具和状态 UI 尚不存在。

- [ ] **Step 3: 实现统一启动、轮询和红勾刷新**

```ts
export function startSharedCandidatePolling(read: () => Promise<void>, options: { intervalMs: number; enabled: boolean }): () => void {
  if (!options.enabled) return () => undefined
  let active = true
  const run = () => { if (active) void read().catch(() => undefined) }
  run()
  const timer = setInterval(run, options.intervalMs)
  return () => { active = false; clearInterval(timer) }
}
```

App 用 `profile?.orgId` 和登录 token 调 `candidates.sync`；effect cleanup 停止旧组织轮询，组织变化同步 `setSupplyProducts([])` 并 `syncServerCollected([])`。`applyCandidateWorkspace` 在同一函数中执行 `setSupplySync(workspace.sync)`，并从 `sharedCollectedUrls(workspace, 'GIGACLOUD')` 更新红勾；删除旧 `refreshServerCollectedMarks` 的独立 `apiFetch` 和 `builtInCollectorActive` 依赖。

- [ ] **Step 4: 把采集确认切到先 outbox 后共享**

保留现有本地采集结果，删除渲染层直接 `apiFetch('/import-plugin-candidates')`。改为：

```ts
if (result.mapped?.length && profile?.orgId) {
  const latest = await apiFetch<{ task?: SelectionTask } | SelectionTask>('/api/collection/tasks/latest')
  const serverTask = (latest as { task?: SelectionTask }).task ?? (latest as SelectionTask)
  if (!serverTask?.id) throw new Error('共享采集任务尚未就绪，本地结果已保存，请稍后立即同步')
  const shared = await runWithSessionRetry(token => window.desktop.candidates.enqueue({ orgId: profile.orgId, task: serverTask, products: result.mapped }, token))
  applyCandidateWorkspace(shared)
}
```

失败文案区分“本地已保存、共享未完成”，由协调器提供重试状态；不追加英文技术串。卡片仅对待同步身份增加现有文字徽标“待同步”，不改变布局。

- [ ] **Step 5: 增加轻量状态条并运行 GREEN**

```tsx
const syncSharedCandidates = () => {
  if (!profile?.orgId) return Promise.resolve()
  return runWithSessionRetry(token => supplySync.status === 'BLOCKED'
    ? window.desktop.candidates.retry(profile.orgId, token)
    : window.desktop.candidates.sync(profile.orgId, token)
  ).then(applyCandidateWorkspace).catch(reason => setError(friendlySupplyError(String(reason)).text))
}
const candidateSyncText = supplySync.status === 'SYNCED' ? '共享候选 · 已同步'
  : supplySync.status === 'PENDING' ? `${supplySync.pendingCount} 条待同步`
  : supplySync.status === 'OFFLINE_CACHE' ? `离线缓存 · 最后成功 ${supplySync.lastSyncedAt || '时间未知'}`
  : supplySync.status === 'UNAVAILABLE' ? '共享候选暂不可用'
  : supplySync.message || '共享候选同步失败 · 保留本地结果'
return <div className="candidate-sync-status" role="status">
  <span>{candidateSyncText}</span>
  {(supplySync.status === 'PENDING' || supplySync.status === 'RETRY' || supplySync.status === 'BLOCKED' || supplySync.status === 'UNAVAILABLE') && (
    <button type="button" onClick={() => void syncSharedCandidates()}>{supplySync.status === 'PENDING' ? '立即同步' : '重试'}</button>
  )}
</div>
```

Run: `npx vitest run src/renderer/__tests__/sharedCandidatePolling.test.ts src/renderer/__tests__/sharedCandidateWorkspace.test.tsx src/renderer/__tests__/inboundRereadPermission.test.ts && npm run typecheck`
Expected: PASS；状态文案、重试、组织清理和统一红勾均有测试。

---

### Task 9: 删除、恢复、purge、淘汰与重读全部服务端先写

**Files:**
- Modify: `src/main/services/SharedCandidateCoordinator.ts`
- Modify: `src/main/main.ts`
- Modify: `src/renderer/App.tsx:2226-2288` 及淘汰恢复/删除处理函数
- Test: `src/main/services/__tests__/SharedCandidateServerFirst.test.ts`
- Test: `src/renderer/__tests__/sharedCandidateOperations.test.ts`

**Interfaces:**
- Consumes: Task 6 `writeServerFirst` 与 Task 7 IPC。
- Produces: 成功响应 workspace 原子替换缓存后返回组合视图；失败保留操作前字节级缓存内容。

- [ ] **Step 1: 为每类操作写失败不改缓存测试**

```ts
const eliminateRequest = { origin: 'CANDIDATE', url: 'https://a', platformCode: 'GIGACLOUD', productId: '1', title: '甲', imageUrl: '', priceText: '', reason: '测试淘汰', operator: '测试员' }
const requestFor = (operation: string) => operation === 'reenable'
  ? { method: 'POST' as const, path: '/api/collection/eliminations/elim-1/reenable' }
  : operation === 'delete-elimination'
    ? { method: 'DELETE' as const, path: '/api/collection/eliminations/elim-1' }
    : operation === 'eliminate'
      ? { method: 'POST' as const, path: '/api/collection/eliminations', body: eliminateRequest }
      : { method: 'POST' as const, path: `/api/collection/candidates/${operation}`, body: { candidateArea: 'SUPPLY', candidateKeys: ['GIGACLOUD:https://a'] } }
for (const operation of ['delete', 'restore', 'purge', 'eliminate', 'reenable', 'delete-elimination'] as const) {
  it(`${operation} 服务端失败时缓存和 outbox 不变`, async () => {
    const before = store.snapshotBytes('org-a')
    const outboxBefore = store.outbox('org-a')
    await expect(coordinatorWith(server500).writeServerFirst('org-a', 'token-a', requestFor(operation))).rejects.toThrow('未完成')
    expect(store.snapshotBytes('org-a')).toBe(before)
    expect(store.outbox('org-a')).toEqual(outboxBefore)
  })
}
const rereadWith = (response: unknown) => {
  coordinator.applyRereadFacts.mockImplementation(() => response instanceof Response && !response.ok ? Promise.reject(new Error('重读回写未完成')) : Promise.resolve(factsView))
  return handlers.get('candidate:reread')!({}, { orgId: 'org-a', platformCode: 'GIGACLOUD', url }, 'owner-token')
}
it('重读服务端失败不写本地仓库，成功后才刷新本地仓库视图', async () => {
  await expect(rereadWith(server500)).rejects.toThrow('重读回写未完成')
  expect(database.updateSupplyWarehouseFacts).not.toHaveBeenCalled()
  await rereadWith(ok(factsResponse))
  expect(database.updateSupplyWarehouseFacts).toHaveBeenCalledWith('GIGACLOUD', url, factsResponse.facts)
})
```

渲染测试断言成功提示只在 IPC resolve 后出现；失败保留原候选；401 仍只刷新会话一次；无权限账号没有入口且直接 handler 403。

- [ ] **Step 2: 运行 RED**

Run: `npx vitest run src/main/services/__tests__/SharedCandidateServerFirst.test.ts src/renderer/__tests__/sharedCandidateOperations.test.ts`
Expected: FAIL，现有本地先写路径不满足断言。

- [ ] **Step 3: 切换 SUPPLY 与淘汰操作**

`writeServerFirst` 的 operation 明确为 `{ method: 'POST'|'DELETE'; path: string; body?: unknown }`，路径由 main 固定映射生成，ID 必须 `encodeURIComponent`，禁止渲染层传任意 URL。成功后 `replaceSharedCandidateSnapshot` 并重新 `sync`；失败只抛中文错误。App 所有 SUPPLY 操作带 `profile.orgId` 和 `runWithSessionRetry`；MARKET 删除/恢复/purge 保留本地。

淘汰列表、候选人淘汰、重新启用、删除淘汰记录改用服务端；设置仍本地。重读成功后继续并行刷新正式入库、下架，再刷新优选和共享候选；任何服务端失败不得显示“已更新”。

- [ ] **Step 4: 运行 GREEN 和第三阶段回归**

Run: `npx vitest run src/main/services/__tests__/SharedCandidateServerFirst.test.ts src/renderer/__tests__/sharedCandidateOperations.test.ts src/renderer/__tests__/inboundRereadPermission.test.ts src/main/__tests__/inboundRereadWarehouseOnly.test.ts && npm run typecheck`
Expected: PASS；服务端先写、失败视图不变、权限和仓库独立重读均保持。

---

### Task 10: 全量回归、只读迁移 diff 与分级验收门

**Files:**
- Create: `tools/export-supply-candidate-diff.ts`
- Test: `tools/__tests__/supplyCandidateDiff.test.ts`
- Modify: `package.json`（只增加本地只读 diff 脚本）
- No production migration script and no deployment script.

**Interfaces:**
- Produces: `buildSupplyCandidateDiff(local, server): { shared; localOnly; serverOnly; softDeletedConflicts }`，身份使用 domain 函数，不执行写操作。
- CLI 输入为两个明确路径的 JSON 导出，输出仅业务字段和计数，不读 token、不连接生产、不写数据库。

- [ ] **Step 1: 先写只读 diff 失败测试**

```ts
const makeProducts = (ids: string[], deletedIds: string[] = []) => ids.map(productId => ({ platformCode: 'GIGACLOUD', productId, url: `https://a/${productId}`, candidateDeletedAt: deletedIds.includes(productId) ? '2026-12-20T00:00:00Z' : undefined }) as CollectedSupplyProduct)
const local = makeProducts(['1', '2', '4'])
const server = [...makeProducts(['1', '3']), ...makeProducts(['4'], ['4'])]
const stage1Fourteen = makeProducts(Array.from({ length: 14 }, (_, index) => `stage1-${index}`))
const sameFourteenOnServer = makeProducts(Array.from({ length: 14 }, (_, index) => `stage1-${index}`))
it('区分本地独有、服务端软删冲突和双方共有，绝不 union 为导入计划', () => {
  expect(buildSupplyCandidateDiff(local, server)).toEqual({
    shared: ['GIGACLOUD:1'], localOnly: ['GIGACLOUD:2'], serverOnly: ['GIGACLOUD:3'],
    softDeletedConflicts: ['GIGACLOUD:4']
  })
})
it('第一阶段已有 14 条不会再次进入 localOnly', () => {
  const diff = buildSupplyCandidateDiff(stage1Fourteen, sameFourteenOnServer)
  expect(diff.localOnly).toEqual([])
})
```

- [ ] **Step 2: 运行 RED 后实现纯 diff**

Run: `npx vitest run tools/__tests__/supplyCandidateDiff.test.ts`
Expected: 首次 FAIL；实现后 PASS。实现代码：

```ts
export function buildSupplyCandidateDiff(local: CollectedSupplyProduct[], server: CollectedSupplyProduct[]) {
  const serverByIdentity = new Map(server.map(item => [supplyCandidateIdentity(item), item]))
  const localIdentities = new Set(local.map(supplyCandidateIdentity))
  return {
    shared: local.filter(item => serverByIdentity.has(supplyCandidateIdentity(item)) && !serverByIdentity.get(supplyCandidateIdentity(item))?.candidateDeletedAt).map(supplyCandidateIdentity),
    localOnly: local.filter(item => !serverByIdentity.has(supplyCandidateIdentity(item))).map(supplyCandidateIdentity),
    serverOnly: server.filter(item => !localIdentities.has(supplyCandidateIdentity(item))).map(supplyCandidateIdentity),
    softDeletedConflicts: local.filter(item => Boolean(serverByIdentity.get(supplyCandidateIdentity(item))?.candidateDeletedAt)).map(supplyCandidateIdentity)
  }
}
```

CLI 用 `readFileSync` 读取两个位置参数，分别解析为本地活动 SUPPLY 数组和服务端完整 SUPPLY 数组，`console.log(JSON.stringify(buildSupplyCandidateDiff(local, server), null, 2))`；无写库、无网络、无凭据参数。`softDeletedConflicts` 永不自动导入，`localOnly` 只能导出供用户确认，后续也必须走 Task 3 同一幂等导入。

- [ ] **Step 3: 运行完整自动化门禁**

Run:

```bash
npm --prefix packages/candidate-domain run build
npx vitest run
npm run typecheck
npm --prefix server run typecheck
npm --prefix server run verify:collection
npm run build
```

Expected: 全量 Vitest 0 failure；根双 TypeScript、domain、server TypeScript 均 0 error；PGlite 验收 0 failure；构建 exit 0。记录实际测试文件数/测试数，不沿用旧的 367/3128 数字。

- [ ] **Step 4: 审查最终范围与敏感信息**

Run:

```bash
git status --short
git diff --stat
git diff --check
git diff -- . ':(exclude)pnpm-lock.yaml'
```

Expected: 仅计划文件和本计划实施文件；无并行 WIP、无凭据、无生产备份、无 `.env`、无 outbox 真实用户数据。未获授权时到此停止，不 commit、不 push、不热同步、不重启。

- [ ] **Step 5: 代码完成门与生产启用门分开报告**

代码完成只能声明“自动化和本地构建通过”。以下事项必须另行授权并取得证据后才可声明第二阶段可上线：

1. 服务端先部署 migration 与兼容 API；备份并保留回滚路径。
2. 主账号和梁宇皓账号交叉验收新采集、红勾、删除/恢复/purge/淘汰一致性；用离线旧 outbox 验证不复活。
3. 主账号 14 条只读 diff 为 0 个 `localOnly`；梁宇皓 Windows 本地候选单独只读导出，未取得前不声称历史已全部共享。
4. 梁宇皓无下载图文、更新产品、地区货盘和重读入口，直接事实回写请求 403；角色仍为无 `erp.warehouse.edit`。
5. 有权限账号重读后另一账号看到相同事实与主图；正式入库、下架、候选、优选同步刷新。
6. Windows 真机完成断网采集、退出重开、恢复网络续传、组织/账号缓存隔离，以及既有差分与完整包回退验收。
7. 实机验收保留截图和日志双证据，清理临时夹具，披露并复原任何注入；生产写后回读对账。

任一证据缺失时结论为“代码已验证，生产/Windows 验收未完成”，不得写“可上线”。
