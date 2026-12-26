/**
 * 选品采集域 API 端到端验收脚本：
 * 1. 启动内存版 PGlite → 2. prisma migrate deploy → 3. 启动应用
 * 4. 断言：采集任务与候选工作区、候选删除/恢复/清除与 intake 四级去重、比价（导入/更新/晋级）、
 *    选品与供应仓联动、平台选品/媒体/发布草稿、平台账号凭据、权限与跨组织隔离
 * 运行：pnpm verify:collection
 */
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { execFile } from 'node:child_process'
import { isDeepStrictEqual, promisify } from 'node:util'
import { randomUUID } from 'node:crypto'

// 注意：必须用异步 execFile——同步 exec 会冻结事件循环，导致同进程的 PGlite socket 无法响应
const execFileAsync = promisify(execFile)
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dbPort = 5437

// connection_limit 封顶 Prisma 连接池，避免 Promise.all 突发查询超出 PGlite socket 上限被销毁（P1001）
process.env.DATABASE_URL = `postgresql://postgres:postgres@127.0.0.1:${dbPort}/postgres?sslmode=disable&connection_limit=20`
process.env.JWT_SECRET = 'verify-secret'
process.env.ACCESS_TOKEN_TTL = '1h'
process.env.REFRESH_TOKEN_TTL_DAYS = '7'
process.env.LOG_LEVEL = 'warn'

// ---------- 基础设施 ----------
console.log('[verify] 启动嵌入式 PostgreSQL…')
const db = new PGlite()
const socket = new PGLiteSocketServer({ db, port: dbPort, host: '127.0.0.1', maxConnections: 50 })
await socket.start()

async function waitForPgReady(port: number, attempts = 30): Promise<void> {
  const net = await import('node:net')
  for (let i = 0; i < attempts; i += 1) {
    const ok = await new Promise<boolean>(resolve => {
      const sock = net.connect(port, '127.0.0.1')
      const done = (result: boolean) => { sock.destroy(); resolve(result) }
      sock.on('connect', () => {
        const params = Buffer.from('user\0postgres\0database\0postgres\0\0')
        const msg = Buffer.alloc(8 + params.length)
        msg.writeInt32BE(8 + params.length, 0)
        msg.writeInt32BE(196608, 4)
        params.copy(msg, 8)
        sock.write(msg)
      })
      sock.on('data', () => done(true))
      sock.on('error', () => done(false))
      setTimeout(() => done(false), 1000)
    })
    if (ok) return
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  throw new Error('PGlite 就绪等待超时')
}
await waitForPgReady(dbPort)

console.log('[verify] 执行数据库迁移…')
const prismaBin = path.join(serverDir, 'node_modules', '.bin', 'prisma')
const { stdout, stderr } = await execFileAsync(prismaBin, ['migrate', 'deploy'], { cwd: serverDir, env: { ...process.env } })
if (stdout.trim()) console.log(stdout.trim())
if (stderr.trim()) console.error(stderr.trim())

console.log('[verify] 启动应用…')
const { buildApp } = await import('../src/app.js')
const { createSecondOrg } = await import('./lib/verify-org.js')
const { prisma } = await import('../src/lib/prisma.js')
const app = await buildApp()

async function importSideEffectCounts(orgId: string) {
  return {
    candidates: await prisma.supplyCandidate.count({ where: { orgId } }),
    runs: await prisma.candidateCollectionRun.count({ where: { orgId, sourceEntry: '内置选择采集' } }),
    records: await prisma.candidateCollectionRecord.count({ where: { orgId, sourceEntry: '内置选择采集' } }),
    audits: await prisma.auditLog.count({ where: { orgId, action: 'collection.candidates.import-plugin' } })
  }
}

await app.listen({ port: 0, host: '127.0.0.1' })
const address = app.server.address()
const base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`

// ---------- 测试工具 ----------
let passed = 0
let failed = 0
function check(name: string, condition: boolean, extra?: unknown) {
  if (condition) {
    passed += 1
    console.log(`  ✔ ${name}`)
  } else {
    failed += 1
    console.error(`  ✘ ${name}`, extra === undefined ? '' : JSON.stringify(extra))
  }
}

interface ApiResult { status: number; data: any }

async function api(method: string, pathName: string, body?: unknown, token?: string): Promise<ApiResult> {
  const response = await fetch(base + pathName, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(token ? { authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  })
  let data: any = null
  try { data = await response.json() } catch { /* 无响应体 */ }
  return { status: response.status, data }
}

const nowIso = () => new Date().toISOString()

// ---------- 测试数据工厂 ----------
function makeTaskDraft(overrides: Record<string, unknown> = {}) {
  return {
    selectionMode: 'FORWARD_SUPPLY', marketplacePlatform: 'OZON', marketplaceAccountId: 'ozon-default',
    networkStrategy: 'LOCAL_DIRECT', selectionRulePreset: 'BALANCED', minimumSelectionScore: 65,
    selectionDimensions: ['supplier', 'quality'], requiredSupplierBadges: ['实力商家'],
    maxCategoryTopRank: 100, minimumReturnRate: 0.2, minimumNetworkSales: 100, minimumServiceRating: 4.5,
    collectionMethod: 'KEYWORD', sourceUrl: '', maxPages: 1, supplyPlatforms: ['1688'],
    maxMoq: 10, minSupplierYears: 1, onlyVerifiedSupplier: false,
    gigaSellerIndexFilter: 'ANY', gigaReturnRateFilter: 'ANY',
    name: '测试采集任务', ozonUrl: '', keyword: '耳机', targetQuantity: 50,
    minPrice: 0, maxPrice: 1000, minRating: 4, minReviews: 10, maxProducts: 50,
    collectionProtectionEnabled: false, collectionProtectionMode: 'STANDARD', collectionBatchSize: 10,
    collectionRestMinSeconds: 1, collectionRestMaxSeconds: 2, collectionMaxRunMinutes: 30, collectionAutoPause: false,
    exchangeRate: 0.09, targetMargin: 0.3,
    ...overrides
  }
}

function makeOzonProduct(suffix: string, overrides: Record<string, unknown> = {}) {
  return {
    productId: `oz-${suffix}`, url: `https://www.ozon.ru/product/${suffix}/`, title: `Ozon 商品 ${suffix}`,
    priceText: '1 299 ₽', originalPriceText: '1 599 ₽', imageUrl: `https://ozon.img/${suffix}.jpg`,
    brand: 'BrandX', attributeCount: 5,
    ...overrides
  }
}

function makeSupplyProduct(suffix: string, overrides: Record<string, unknown> = {}) {
  return {
    platformCode: '1688', productId: `pid-${suffix}`, url: `https://detail.1688.com/offer/${suffix}.html`,
    title: `供应商品 ${suffix}`, imageUrl: `https://img.1688.com/${suffix}.jpg`, priceText: '¥12.50',
    salesText: '月销1000', supplierName: '深圳供应商', supplierBadges: ['实力商家'],
    categoryTopRank: 50, returnRate: 0.1, networkSalesCount: 500, serviceRating: 4.8,
    serviceDetails: { delivery: 4.8 }, dataCompleteness: 90, score: 85, grade: 'A',
    dimensionScores: { quality: 85, price: 80 }, recommendation: '推荐', riskFlags: ['低风险提示'],
    selected: true,
    ...overrides
  }
}

// ---------- 验收场景 ----------
try {
  console.log('\n[1] 采集任务与候选工作区')
  const register = await api('POST', '/api/auth/register', { orgName: '砚都跨境', name: '老板', email: '13900000006', password: 'pass1234' })
  check('注册组织A → 200', register.status === 200, register.data)
  const ownerToken: string = register.data?.tokens?.accessToken ?? ''
  const orgAId: string = register.data?.user?.org?.id ?? ''
  check('组织ID 已从注册响应提取', Boolean(orgAId), register.data?.user)

  // 市场采集任务（OZON 列表）：run id=taskId，与供应任务分开避免单行 run 互相覆盖
  const createMarketTask = await api('POST', '/api/collection/tasks', makeTaskDraft({ name: 'OZON 市场任务' }), ownerToken)
  const marketTaskId: string = createMarketTask.data?.id ?? ''
  check('创建市场采集任务 → 200', createMarketTask.status === 200 && Boolean(marketTaskId), createMarketTask.data)

  const saveMarket = await api('POST', `/api/collection/tasks/${marketTaskId}/products/market`, {
    products: [makeOzonProduct('a'), makeOzonProduct('b')]
  }, ownerToken)
  check('保存 OZON 市场候选 → 200', saveMarket.status === 200 && saveMarket.data?.count === 2, saveMarket.data)
  let candidates = await api('GET', '/api/collection/candidates', undefined, ownerToken)
  const marketRun = (candidates.data?.runs ?? []).find((run: any) => run.candidateArea === 'MARKET' && run.taskId === marketTaskId)
  check('候选工作区：市场候选 2 条 + MARKET run newCount=2',
    candidates.data?.products?.length === 2 && marketRun?.newCount === 2 && marketRun?.platformCode === 'OZON',
    { products: candidates.data?.products?.length, run: marketRun })
  const saveMarketAgain = await api('POST', `/api/collection/tasks/${marketTaskId}/products/market`, {
    products: [makeOzonProduct('a', { title: 'Ozon 商品 a 更新' })]
  }, ownerToken)
  candidates = await api('GET', '/api/collection/candidates', undefined, ownerToken)
  const marketRun2 = (candidates.data?.runs ?? []).find((run: any) => run.candidateArea === 'MARKET' && run.taskId === marketTaskId)
  check('重复保存市场候选 → updatedCount=1/newCount=0 且标题已更新',
    saveMarketAgain.status === 200 && marketRun2?.updatedCount === 1 && marketRun2?.newCount === 0
    && candidates.data?.products?.find((item: any) => item.url.includes('/a/'))?.title === 'Ozon 商品 a 更新',
    marketRun2)
  await api('POST', `/api/collection/tasks/${marketTaskId}/products/market`, { products: [makeOzonProduct('a'), makeOzonProduct('b')] }, ownerToken)

  const createTask = await api('POST', '/api/collection/tasks', makeTaskDraft(), ownerToken)
  check('创建采集任务 → 200/stage=OZON_LIST_PENDING',
    createTask.status === 200 && Boolean(createTask.data?.id) && createTask.data?.stage === 'OZON_LIST_PENDING' && createTask.data?.name === '测试采集任务',
    createTask.data)
  const taskId: string = createTask.data?.id ?? ''
  const ruleRow = await prisma.taskSelectionRule.findFirst({ where: { taskId, orgId: orgAId } })
  check('任务规则已落库（criteria 含 requiredSupplierBadges）',
    ruleRow?.platformCode === '1688' && JSON.stringify(ruleRow?.criteria).includes('实力商家'), ruleRow?.criteria)
  const taskPlatform = await prisma.collectionTaskPlatform.findFirst({ where: { taskId, orgId: orgAId } })
  check('任务平台 PENDING 一行', taskPlatform?.platformCode === '1688' && taskPlatform?.status === 'PENDING', taskPlatform)

  const saveSupply = await api('POST', `/api/collection/tasks/${taskId}/products/supply`, {
    products: [makeSupplyProduct('s1'), makeSupplyProduct('s2', { selected: false })]
  }, ownerToken)
  check('保存供应链候选 → 200', saveSupply.status === 200 && saveSupply.data?.count === 2, saveSupply.data)
  const evalCount = await prisma.productEvaluation.count({ where: { taskId, orgId: orgAId } })
  const evidenceCount = await prisma.evaluationEvidence.count({ where: { orgId: orgAId } })
  const riskCount = await prisma.productRiskFlag.count({ where: { orgId: orgAId } })
  const rejectionCount = await prisma.productRejectionRecord.count({ where: { taskId, orgId: orgAId } })
  check('评估/证据/风险/拒绝记录齐全（2/4/2/1）',
    evalCount === 2 && evidenceCount === 4 && riskCount === 2 && rejectionCount === 1,
    { evalCount, evidenceCount, riskCount, rejectionCount })

  const latest = await api('GET', '/api/collection/tasks/latest', undefined, ownerToken)
  check('最新工作区返回任务与供应候选（selected 优先排序）',
    latest.status === 200 && latest.data?.task?.id === taskId && latest.data?.supplyProducts?.length === 2
    && latest.data?.supplyProducts?.[0]?.selected === true,
    { taskId: latest.data?.task?.id, count: latest.data?.supplyProducts?.length })

  candidates = await api('GET', '/api/collection/candidates', undefined, ownerToken)
  const supplyRun = (candidates.data?.runs ?? []).find((run: any) => run.candidateArea === 'SUPPLY' && run.taskId === taskId)
  check('候选工作区：供应候选 2 条 + SUPPLY run selectedCount=1 + records 2 条',
    candidates.status === 200 && candidates.data?.supplyProducts?.length === 2
    && supplyRun?.selectedCount === 1 && supplyRun?.collectedCount === 2
    && (candidates.data?.records ?? []).filter((record: any) => record.candidateArea === 'SUPPLY').length === 2,
    { supply: candidates.data?.supplyProducts?.length, run: supplyRun })

  const saveSupplyNoTask = await api('POST', '/api/collection/tasks/nonexistent/products/supply', { products: [makeSupplyProduct('x')] }, ownerToken)
  check('保存候选到不存在任务 → 404 TASK_NOT_FOUND',
    saveSupplyNoTask.status === 404 && saveSupplyNoTask.data?.error === 'TASK_NOT_FOUND', saveSupplyNoTask.data)

  console.log('\n[2] 候选删除/恢复/清除与 intake 去重')
  const urlS2 = 'https://detail.1688.com/offer/s2.html'
  const delSupply = await api('POST', '/api/collection/candidates/delete', { candidateArea: 'SUPPLY', candidateKeys: [`1688:${urlS2}`] }, ownerToken)
  check('删除供应候选 → candidateDeletedAt 已标记',
    delSupply.status === 200 && delSupply.data?.supplyProducts?.find((item: any) => item.url === urlS2)?.candidateDeletedAt,
    delSupply.data?.supplyProducts?.map((item: any) => ({ url: item.url, deleted: item.candidateDeletedAt })))
  const restoreSupply = await api('POST', '/api/collection/candidates/restore', { candidateArea: 'SUPPLY', candidateKeys: [`1688:${urlS2}`] }, ownerToken)
  check('恢复供应候选 → candidateDeletedAt 消失',
    restoreSupply.status === 200 && !restoreSupply.data?.supplyProducts?.find((item: any) => item.url === urlS2)?.candidateDeletedAt,
    restoreSupply.data?.supplyProducts?.map((item: any) => ({ url: item.url, deleted: item.candidateDeletedAt })))
  const purgeSupply = await api('POST', '/api/collection/candidates/purge', { candidateArea: 'SUPPLY', candidateKeys: [`1688:${urlS2}`] }, ownerToken)
  const intakeS2 = await prisma.productIntakeRegistry.findFirst({ where: { orgId: orgAId, identityKey: '1688:pid-s2' } })
  check('清除供应候选 → 候选消失且 intake 登记 HISTORY',
    purgeSupply.status === 200 && !(purgeSupply.data?.supplyProducts ?? []).some((item: any) => item.url === urlS2)
    && intakeS2?.lastStage === 'HISTORY' && Boolean(intakeS2?.candidateDeletedAt),
    { left: purgeSupply.data?.supplyProducts?.length, intake: intakeS2 })

  const pluginTask = { ...makeTaskDraft(), id: taskId, stage: 'OZON_LIST_COMPLETED', createdAt: createTask.data?.createdAt ?? nowIso() }
  const importHistory = await api('POST', '/api/collection/tasks/import-plugin-candidates', {
    task: pluginTask, products: [makeSupplyProduct('s2')]
  }, ownerToken)
  check('插件导入已清除商品 → HISTORY 去重（该商品曾收录，已从候选删除）',
    importHistory.status === 200 && importHistory.data?.imported === 0 && importHistory.data?.blocked === 1
    && importHistory.data?.duplicates?.[0]?.stage === 'HISTORY' && importHistory.data?.duplicates?.[0]?.message === '该商品曾收录，已从候选删除',
    importHistory.data)

  const importNew = await api('POST', '/api/collection/tasks/import-plugin-candidates', {
    task: pluginTask, products: [makeSupplyProduct('c'), makeSupplyProduct('d'), makeSupplyProduct('e')]
  }, ownerToken)
  check('插件导入 3 个新商品 → imported=3',
    importNew.status === 200 && importNew.data?.imported === 3 && importNew.data?.blocked === 0 && importNew.data?.total >= 4,
    importNew.data)
  const wsAfterImport = await api('GET', '/api/collection/candidates', undefined, ownerToken)
  const importedC = (wsAfterImport.data?.supplyProducts ?? []).find((p: any) => p.productId === 'pid-c')
  check('共享候选视图携带采集时间（服务端导入补采集时间戳）',
    wsAfterImport.status === 200 && Boolean(importedC?.collectedAt), importedC)
  await api('POST', '/api/collection/tasks/import-plugin-candidates', {
    task: pluginTask, products: [makeSupplyProduct('stamp-test', { collectedBy: '梁宇皓', collectedAt: '2026-12-22T00:00:00.000Z' })]
  }, ownerToken)
  const wsStamp = await api('GET', '/api/collection/candidates', undefined, ownerToken)
  const stampedP = (wsStamp.data?.supplyProducts ?? []).find((p: any) => p.productId === 'pid-stamp-test')
  check('采集人/采集时间随 payload 共享保留', stampedP?.collectedBy === '梁宇皓' && stampedP?.collectedAt === '2026-12-22T00:00:00.000Z', stampedP)
  const importAgain = await api('POST', '/api/collection/tasks/import-plugin-candidates', {
    task: pluginTask, products: [makeSupplyProduct('c')]
  }, ownerToken)
  check('重复导入同商品 → CANDIDATE 去重（该商品已在采集候选）',
    importAgain.status === 200 && importAgain.data?.imported === 0
    && importAgain.data?.duplicates?.[0]?.stage === 'CANDIDATE' && importAgain.data?.duplicates?.[0]?.message === '该商品已在采集候选',
    importAgain.data)
  const importBatchDup = await api('POST', '/api/collection/tasks/import-plugin-candidates', {
    task: pluginTask, products: [makeSupplyProduct('f'), makeSupplyProduct('f2', { productId: 'pid-f' })]
  }, ownerToken)
  check('同批次内重复 → 一个导入一个拦截（本次选择中存在重复商品）',
    importBatchDup.status === 200 && importBatchDup.data?.imported === 1 && importBatchDup.data?.blocked === 1
    && importBatchDup.data?.duplicates?.[0]?.message === '本次选择中存在重复商品',
    importBatchDup.data)
  check('共享导入返回逐项终局与完整工作区',
    Array.isArray(importNew.data?.decisions) && importNew.data?.decisions?.length === 3
    && importNew.data?.decisions?.every((item: any) => item.disposition === 'INSERTED')
    && Array.isArray(importNew.data?.workspace?.supplyProducts), importNew.data)

  const operationId = randomUUID()
  const sharedTask = { ...pluginTask, id: randomUUID(), createdAt: nowIso() }
  const idempotentBody = { operationId, task: sharedTask, products: [makeSupplyProduct('idem')] }
  const first = await api('POST', '/api/collection/tasks/import-plugin-candidates', idempotentBody, ownerToken)
  const countsAfterFirst = await importSideEffectCounts(orgAId)
  const replay = await api('POST', '/api/collection/tasks/import-plugin-candidates', idempotentBody, ownerToken)
  const countsAfterReplay = await importSideEffectCounts(orgAId)
  check('相同操作重放返回相同最终响应且无副作用', replay.status === 200
    && isDeepStrictEqual(replay.data, first.data)
    && isDeepStrictEqual(countsAfterReplay, countsAfterFirst), replay.data)
  const conflict = await api('POST', '/api/collection/tasks/import-plugin-candidates', { ...idempotentBody, products: [makeSupplyProduct('other')] }, ownerToken)
  check('同操作不同指纹返回 409', conflict.status === 409 && conflict.data?.error === 'SHARED_IMPORT_OPERATION_CONFLICT', conflict.data)
  const concurrent = await Promise.all(Array.from({ length: 4 }, () => api('POST', '/api/collection/tasks/import-plugin-candidates', { operationId: randomUUID(), task: sharedTask, products: [makeSupplyProduct('race')] }, ownerToken)))
  check('不同并发操作同身份只新增一个候选', concurrent.filter(item => item.data?.imported === 1).length === 1, concurrent.map(item => item.data))

  const softProduct = makeSupplyProduct('soft-delete')
  const softUrl = softProduct.url
  const importSoft = await api('POST', '/api/collection/tasks/import-plugin-candidates', { operationId: randomUUID(), task: sharedTask, products: [softProduct] }, ownerToken)
  const deleteSoft = await api('POST', '/api/collection/candidates/delete', { candidateArea: 'SUPPLY', candidateKeys: [`1688:${softUrl}`] }, ownerToken)
  const deletedAt = deleteSoft.data?.supplyProducts?.find((item: any) => item.url === softUrl)?.candidateDeletedAt
  const importSoftAgain = await api('POST', '/api/collection/tasks/import-plugin-candidates', { operationId: randomUUID(), task: sharedTask, products: [softProduct] }, ownerToken)
  check('软删候选不会被普通导入复活', importSoft.status === 200 && importSoftAgain.status === 200
    && importSoftAgain.data?.imported === 0 && importSoftAgain.data?.blocked === 1
    && importSoftAgain.data?.workspace?.supplyProducts?.find((item: any) => item.url === softUrl)?.candidateDeletedAt === deletedAt,
  importSoftAgain.data)
  const restoreSoft = await api('POST', '/api/collection/candidates/restore', { candidateArea: 'SUPPLY', candidateKeys: [`1688:${softUrl}`] }, ownerToken)
  check('软删候选只能由显式恢复还原', restoreSoft.status === 200
    && !restoreSoft.data?.supplyProducts?.find((item: any) => item.url === softUrl)?.candidateDeletedAt, restoreSoft.data)

  const eliminatedProduct = makeSupplyProduct('eliminated')
  await api('PUT', '/api/collection/eliminations/settings', { key: 'filter_on_precheck', value: '1' }, ownerToken)
  await api('POST', '/api/collection/eliminations', {
    origin: 'CANDIDATE', url: eliminatedProduct.url, platformCode: eliminatedProduct.platformCode,
    productId: eliminatedProduct.productId, title: eliminatedProduct.title
  }, ownerToken)
  const importEliminated = await api('POST', '/api/collection/tasks/import-plugin-candidates', { operationId: randomUUID(), task: sharedTask, products: [eliminatedProduct] }, ownerToken)
  check('生效淘汰不会被普通导入复活', importEliminated.status === 200 && importEliminated.data?.imported === 0
    && importEliminated.data?.duplicates?.[0]?.stage === 'ELIMINATED'
    && !(importEliminated.data?.workspace?.supplyProducts ?? []).some((item: any) => item.url === eliminatedProduct.url), importEliminated.data)

  console.log('\n[3] 比价（导入/更新/晋级）')
  const importComparison = await api('POST', '/api/collection/comparisons/import', { product: makeOzonProduct('a') }, ownerToken)
  check('导入比价 → 供应商按 matchScore 排序且首位 PRIMARY',
    importComparison.status === 200 && importComparison.data?.suppliers?.length > 0 && importComparison.data?.suppliers?.length <= 6
    && importComparison.data?.suppliers?.[0]?.binding === 'PRIMARY'
    && (importComparison.data?.suppliers ?? []).every((item: any, index: number, arr: any[]) => index === 0 || arr[index - 1].matchScore >= item.matchScore),
    importComparison.data?.suppliers?.map((item: any) => ({ url: item.url, matchScore: item.matchScore, binding: item.binding })))
  const comparisonAId: string = importComparison.data?.id ?? ''
  check('比价计算正确（sellingPriceRub=1299/exchangeRate=0.09/landedCostCny>0）',
    importComparison.data?.sellingPriceRub === 1299 && importComparison.data?.settings?.exchangeRate === 0.09
    && importComparison.data?.landedCostCny > 0 && importComparison.data?.decision === 'PENDING',
    { rub: importComparison.data?.sellingPriceRub, landed: importComparison.data?.landedCostCny })
  const importComparisonAgain = await api('POST', '/api/collection/comparisons/import', { product: makeOzonProduct('a') }, ownerToken)
  check('重复导入比价 → 幂等返回同 id', importComparisonAgain.status === 200 && importComparisonAgain.data?.id === comparisonAId, importComparisonAgain.data?.id)
  const importComparison404 = await api('POST', '/api/collection/comparisons/import', { product: makeOzonProduct('nonexistent') }, ownerToken)
  check('无采集任务商品导入比价 → 404', importComparison404.status === 404 && importComparison404.data?.error === 'TASK_NOT_FOUND', importComparison404.data)

  const landedBefore: number = importComparison.data?.landedCostCny ?? 0
  const updateSettings = await api('POST', '/api/collection/comparisons/update', {
    id: comparisonAId, settings: { ...importComparison.data?.settings, exchangeRate: 0.1 }
  }, ownerToken)
  check('更新比价参数 → 成本重算',
    updateSettings.status === 200 && updateSettings.data?.settings?.exchangeRate === 0.1 && updateSettings.data?.landedCostCny !== landedBefore,
    { before: landedBefore, after: updateSettings.data?.landedCostCny })
  const secondSupplierUrl: string = importComparison.data?.suppliers?.[1]?.url ?? ''
  const secondSupplierPrice: number = importComparison.data?.suppliers?.[1]?.price ?? 0
  const updateBinding = await api('POST', '/api/collection/comparisons/update', { id: comparisonAId, supplierUrl: secondSupplierUrl, binding: 'PRIMARY' }, ownerToken)
  check('改绑主货源 → 原 PRIMARY 降级且采购价联动',
    updateBinding.status === 200
    && updateBinding.data?.suppliers?.find((item: any) => item.url === secondSupplierUrl)?.binding === 'PRIMARY'
    && updateBinding.data?.suppliers?.filter((item: any) => item.binding === 'PRIMARY')?.length === 1
    && updateBinding.data?.purchasePriceCny === secondSupplierPrice,
    updateBinding.data?.suppliers?.map((item: any) => ({ url: item.url, binding: item.binding })))

  const comparisonARow = await prisma.comparisonRecord.findFirst({ where: { id: comparisonAId, orgId: orgAId } })
  const comparisonAPayload = comparisonARow?.payload as any
  comparisonAPayload.suppliers = comparisonAPayload.suppliers.map((item: any) => ({ ...item, binding: 'NONE' }))
  await prisma.comparisonRecord.update({ where: { id: comparisonAId }, data: { payload: comparisonAPayload } })
  const promoteNoPrimary = await api('POST', '/api/collection/comparisons/promote', { id: comparisonAId, category: '耳机', subcategory: '蓝牙', tertiaryCategory: '头戴' }, ownerToken)
  check('未绑定主货源晋级 → 400 PRIMARY_SUPPLIER_REQUIRED',
    promoteNoPrimary.status === 400 && promoteNoPrimary.data?.error === 'PRIMARY_SUPPLIER_REQUIRED', promoteNoPrimary.data)
  const promote404 = await api('POST', '/api/collection/comparisons/promote', { id: 'nonexistent', category: '', subcategory: '', tertiaryCategory: '' }, ownerToken)
  check('不存在比价晋级 → 404', promote404.status === 404 && promote404.data?.error === 'COMPARISON_NOT_FOUND', promote404.data)

  const importComparisonB = await api('POST', '/api/collection/comparisons/import', { product: makeOzonProduct('b') }, ownerToken)
  const comparisonBId: string = importComparisonB.data?.id ?? ''
  const promote = await api('POST', '/api/collection/comparisons/promote', { id: comparisonBId, category: '耳机', subcategory: '蓝牙', tertiaryCategory: '头戴' }, ownerToken)
  check('晋级比价 → 选品 APPROVED + 供应仓生成 + decision=RECOMMENDED',
    promote.status === 200 && promote.data?.selection?.decision === 'APPROVED'
    && promote.data?.warehouseProduct?.warehouseCode === '1688' && promote.data?.warehouseProduct?.status === 'ACTIVE'
    && promote.data?.comparison?.decision === 'RECOMMENDED',
    promote.data)
  const workflowEvent = await prisma.workflowEvent.findFirst({ where: { orgId: orgAId, action: 'PROMOTE_TO_SUPPLY_WAREHOUSE' } })
  check('晋级留痕 workflow_events', Boolean(workflowEvent), workflowEvent)
  const comparisonsAfterPromote = await api('GET', '/api/collection/comparisons', undefined, ownerToken)
  const comparisonBView = (comparisonsAfterPromote.data ?? []).find((item: any) => item.id === comparisonBId)
  check('比价列表联动 selectionDecision/warehouseProductId',
    comparisonBView?.selectionDecision === 'APPROVED' && comparisonBView?.warehouseProductId === promote.data?.warehouseProduct?.id,
    comparisonBView)

  console.log('\n[4] 选品与供应仓联动')
  const importSelectionC = await api('POST', '/api/collection/selections/import', {
    sourceArea: 'SUPPLY', product: makeSupplyProduct('c'), category: '耳机', subcategory: '蓝牙', tertiaryCategory: '头戴'
  }, ownerToken)
  check('导入选品（SUPPLY）→ PENDING/score=供应分',
    importSelectionC.status === 200 && importSelectionC.data?.decision === 'PENDING'
    && importSelectionC.data?.score === 85 && importSelectionC.data?.platformCode === '1688',
    importSelectionC.data)
  const selectionCId: string = importSelectionC.data?.id ?? ''
  const importSelection404 = await api('POST', '/api/collection/selections/import', {
    sourceArea: 'SUPPLY', product: makeSupplyProduct('ghost'), category: '', subcategory: ''
  }, ownerToken)
  check('无候选商品导入选品 → 404', importSelection404.status === 404 && importSelection404.data?.error === 'TASK_NOT_FOUND', importSelection404.data)

  const importSelectionD = await api('POST', '/api/collection/selections/import', {
    sourceArea: 'SUPPLY', product: makeSupplyProduct('d'), category: '耳机', subcategory: '有线'
  }, ownerToken)
  check('导入第二条选品（保持 PENDING 供去重测试）', importSelectionD.status === 200 && importSelectionD.data?.decision === 'PENDING', importSelectionD.data)
  const selectionDId: string = importSelectionD.data?.id ?? ''

  const importDupSelection = await api('POST', '/api/collection/tasks/import-plugin-candidates', {
    task: pluginTask, products: [makeSupplyProduct('d-new', { productId: 'pid-d' })]
  }, ownerToken)
  check('插件导入已入选商品 → SELECTION 去重（该商品已进入优选产品）',
    importDupSelection.status === 200 && importDupSelection.data?.imported === 0
    && importDupSelection.data?.duplicates?.[0]?.stage === 'SELECTION' && importDupSelection.data?.duplicates?.[0]?.message === '该商品已进入优选产品',
    importDupSelection.data)

  const approveC = await api('POST', `/api/collection/selections/${selectionCId}/decision`, { decision: 'APPROVED' }, ownerToken)
  check('选品 APPROVED → 供应仓自动生成',
    approveC.status === 200 && approveC.data?.decision === 'APPROVED', approveC.data)
  let warehouse = await api('GET', '/api/collection/warehouse/products', undefined, ownerToken)
  const warehouseC = (warehouse.data ?? []).find((item: any) => item.sourceUrl === 'https://detail.1688.com/offer/c.html')
  check('供应仓含 url-c 商品（ACTIVE/1688）', warehouseC?.warehouseCode === '1688' && warehouseC?.status === 'ACTIVE', warehouseC)

  const importDupWarehouse = await api('POST', '/api/collection/tasks/import-plugin-candidates', {
    task: pluginTask, products: [makeSupplyProduct('c-new', { productId: 'pid-c' })]
  }, ownerToken)
  check('插件导入已入库商品 → WAREHOUSE 去重（该商品已正式入库）',
    importDupWarehouse.status === 200 && importDupWarehouse.data?.imported === 0
    && importDupWarehouse.data?.duplicates?.[0]?.stage === 'WAREHOUSE' && importDupWarehouse.data?.duplicates?.[0]?.message === '该商品已正式入库',
    importDupWarehouse.data)

  await api('POST', `/api/collection/selections/${selectionCId}/decision`, { decision: 'REJECTED' }, ownerToken)
  warehouse = await api('GET', '/api/collection/warehouse/products', undefined, ownerToken)
  check('选品 REJECTED → 供应仓商品归档',
    !(warehouse.data ?? []).some((item: any) => item.sourceUrl === 'https://detail.1688.com/offer/c.html'),
    warehouse.data?.map((item: any) => item.sourceUrl))
  const approveCAgain = await api('POST', `/api/collection/selections/${selectionCId}/decision`, { decision: 'APPROVED' }, ownerToken)
  warehouse = await api('GET', '/api/collection/warehouse/products', undefined, ownerToken)
  check('再次 APPROVED → 供应仓商品复活',
    approveCAgain.status === 200 && (warehouse.data ?? []).some((item: any) => item.sourceUrl === 'https://detail.1688.com/offer/c.html' && item.status === 'ACTIVE'),
    warehouse.data?.map((item: any) => ({ url: item.sourceUrl, status: item.status })))

  const reimportC = await api('POST', '/api/collection/selections/import', {
    sourceArea: 'SUPPLY', product: makeSupplyProduct('c'), category: '新类目', subcategory: '新子类'
  }, ownerToken)
  check('重复导入选品 → 保留已有 decision', reimportC.status === 200 && reimportC.data?.decision === 'APPROVED' && reimportC.data?.id === selectionCId, reimportC.data)

  const categorize = await api('POST', `/api/collection/selections/${selectionCId}/category`, { category: '数码', subcategory: '音频', tertiaryCategory: '耳机' }, ownerToken)
  check('选品改类目 → 200', categorize.status === 200 && categorize.data?.category === '数码' && categorize.data?.tertiaryCategory === '耳机', categorize.data)

  const returnC = await api('DELETE', `/api/collection/selections/${selectionCId}`, undefined, ownerToken)
  check('选品退回候选 → 200', returnC.status === 200, returnC.data)
  const returnCAgain = await api('DELETE', `/api/collection/selections/${selectionCId}`, undefined, ownerToken)
  check('重复退回 → 404', returnCAgain.status === 404 && returnCAgain.data?.error === 'SELECTION_NOT_FOUND', returnCAgain.data)
  const selectionsAfterReturn = await api('GET', '/api/collection/selections', undefined, ownerToken)
  check('退回后选品目录不再含该记录', !(selectionsAfterReturn.data ?? []).some((item: any) => item.id === selectionCId), selectionsAfterReturn.data?.length)

  console.log('\n[5] 平台选品 / 媒体 / 发布草稿')
  warehouse = await api('GET', '/api/collection/warehouse/products', undefined, ownerToken)
  const warehouseForMarketplace = (warehouse.data ?? []).find((item: any) => item.sourceUrl === 'https://detail.1688.com/offer/c.html')
  const importMarketplace = await api('POST', '/api/collection/marketplace/selections/import', {
    marketplaceCode: 'OZON', supplyProductId: warehouseForMarketplace?.id ?? ''
  }, ownerToken)
  check('导入平台选品 → SELECTED/PENDING',
    importMarketplace.status === 200 && importMarketplace.data?.status === 'SELECTED' && importMarketplace.data?.mediaStatus === 'PENDING'
    && importMarketplace.data?.marketplaceCode === 'OZON',
    importMarketplace.data)
  const marketplaceSelectionId: string = importMarketplace.data?.id ?? ''
  const importMarketplaceAgain = await api('POST', '/api/collection/marketplace/selections/import', {
    marketplaceCode: 'OZON', supplyProductId: warehouseForMarketplace?.id ?? ''
  }, ownerToken)
  check('重复导入平台选品 → 幂等同 id', importMarketplaceAgain.status === 200 && importMarketplaceAgain.data?.id === marketplaceSelectionId, importMarketplaceAgain.data)
  const importMarketplace404 = await api('POST', '/api/collection/marketplace/selections/import', { marketplaceCode: 'OZON', supplyProductId: 'nonexistent' }, ownerToken)
  check('不存在供应仓商品导入 → 404', importMarketplace404.status === 404 && importMarketplace404.data?.error === 'WAREHOUSE_PRODUCT_NOT_FOUND', importMarketplace404.data)

  const media1 = await api('POST', '/api/collection/marketplace/media/save', {
    marketplaceSelectionId, assetType: 'ORIGINAL', imageUrl: 'https://img.1688.com/c.jpg', localPath: '', selected: false
  }, ownerToken)
  check('保存媒体素材（未选中）→ selection.mediaStatus=PROCESSING',
    media1.status === 200 && media1.data?.selected === false, media1.data)
  const media2 = await api('POST', '/api/collection/marketplace/media/save', {
    marketplaceSelectionId, assetType: 'AI_GENERATED', imageUrl: 'https://ai.img/c-v2.jpg', localPath: '', selected: true
  }, ownerToken)
  check('保存选中媒体 → 其他素材取消选中',
    media2.status === 200 && media2.data?.selected === true, media2.data)
  let mediaList = await api('GET', `/api/collection/marketplace/media?selectionId=${marketplaceSelectionId}`, undefined, ownerToken)
  check('媒体列表：selected 唯一且排序优先',
    mediaList.status === 200 && mediaList.data?.length === 2
    && mediaList.data?.[0]?.selected === true && mediaList.data?.filter((item: any) => item.selected)?.length === 1,
    mediaList.data?.map((item: any) => ({ id: item.id, selected: item.selected })))
  const selectMedia1 = await api('POST', `/api/collection/marketplace/media/${media1.data?.id}/select`, undefined, ownerToken)
  check('改选第一条媒体 → 200', selectMedia1.status === 200 && selectMedia1.data?.selected === true && selectMedia1.data?.id === media1.data?.id, selectMedia1.data)
  mediaList = await api('GET', `/api/collection/marketplace/media?selectionId=${marketplaceSelectionId}`, undefined, ownerToken)
  const marketplaceSelections = await api('GET', '/api/collection/marketplace/selections?marketplace=OZON', undefined, ownerToken)
  const marketplaceSelectionView = (marketplaceSelections.data ?? []).find((item: any) => item.id === marketplaceSelectionId)
  check('改选后 selected 切换且 mediaStatus=READY',
    mediaList.data?.find((item: any) => item.id === media1.data?.id)?.selected === true
    && mediaList.data?.find((item: any) => item.id === media2.data?.id)?.selected === false
    && marketplaceSelectionView?.mediaStatus === 'READY',
    mediaList.data?.map((item: any) => ({ id: item.id, selected: item.selected })))
  const media404 = await api('POST', '/api/collection/marketplace/media/nonexistent/select', undefined, ownerToken)
  check('不存在素材改选 → 404', media404.status === 404 && media404.data?.error === 'MEDIA_ASSET_NOT_FOUND', media404.data)

  const draftCreate = await api('POST', '/api/collection/marketplace/publish-drafts/create', { marketplaceSelectionId, storeId: 'store-x' }, ownerToken)
  check('生成发布草稿 → platformSku/选中图/DRAFT',
    draftCreate.status === 200 && draftCreate.data?.platformSku?.startsWith('OZON-1688-')
    && draftCreate.data?.imageUrl === 'https://img.1688.com/c.jpg' && draftCreate.data?.status === 'DRAFT'
    && draftCreate.data?.storeId === 'store-x',
    draftCreate.data)
  const draftId: string = draftCreate.data?.id ?? ''
  const draftRecreate = await api('POST', '/api/collection/marketplace/publish-drafts/create', { marketplaceSelectionId, storeId: '' }, ownerToken)
  check('重新生成草稿（空 storeId）→ 保留原 storeId',
    draftRecreate.status === 200 && draftRecreate.data?.id === draftId && draftRecreate.data?.storeId === 'store-x', draftRecreate.data)
  const draftUpdateError = await api('POST', '/api/collection/marketplace/publish-drafts/update', { id: draftId, error: '图片校验失败', action: '校验失败' }, ownerToken)
  check('更新草稿写入 error', draftUpdateError.status === 200 && draftUpdateError.data?.error === '图片校验失败', draftUpdateError.data)
  const draftUpdateNoError = await api('POST', '/api/collection/marketplace/publish-drafts/update', { id: draftId, status: 'VALIDATED', action: '校验通过' }, ownerToken)
  check('更新草稿不带 error → 原 error 保留',
    draftUpdateNoError.status === 200 && draftUpdateNoError.data?.status === 'VALIDATED' && draftUpdateNoError.data?.error === '图片校验失败',
    draftUpdateNoError.data)
  const draftAudits = await api('GET', '/api/collection/marketplace/publish-audits?marketplace=OZON', undefined, ownerToken)
  const auditActions: string[] = (draftAudits.data ?? []).map((item: any) => item.action)
  check('发布审计含 生成发布草稿/校验失败/校验通过',
    draftAudits.status === 200 && auditActions.includes('生成发布草稿') && auditActions.includes('校验失败') && auditActions.includes('校验通过'),
    auditActions)
  const draft404 = await api('POST', '/api/collection/marketplace/publish-drafts/update', { id: 'nonexistent', status: 'VALIDATED' }, ownerToken)
  check('不存在草稿更新 → 404', draft404.status === 404 && draft404.data?.error === 'PUBLISH_DRAFT_NOT_FOUND', draft404.data)

  console.log('\n[6] 平台账号凭据与工作流计数')
  const profiles = await api('GET', '/api/collection/marketplace/profiles', undefined, ownerToken)
  check('平台画像：5 平台 OZON 首位且采集就绪',
    profiles.status === 200 && profiles.data?.platforms?.length === 5
    && profiles.data?.platforms?.[0]?.code === 'OZON' && profiles.data?.platforms?.[0]?.collectorReady === true
    && profiles.data?.accounts?.length === 0,
    profiles.data?.platforms?.map((item: any) => item.code))
  const addAccount = await api('POST', '/api/collection/marketplace/accounts', { platformCode: 'OZON', name: '主账号' }, ownerToken)
  check('添加平台账号 → 200', addAccount.status === 200 && addAccount.data?.networkStrategy === 'LOCAL_DIRECT' && addAccount.data?.status === 'ACTIVE', addAccount.data)
  const accountId: string = addAccount.data?.id ?? ''
  const addAccountEmpty = await api('POST', '/api/collection/marketplace/accounts', { platformCode: 'OZON', name: '  ' }, ownerToken)
  check('空账号名 → 400 VALIDATION', addAccountEmpty.status === 400 && addAccountEmpty.data?.error === 'VALIDATION', addAccountEmpty.data)

  const saveCredential = await api('PUT', `/api/collection/marketplace/credentials/${accountId}`, {
    platformCode: 'OZON', username: 'ozon-user', encryptedPassword: 'enc-pw-1', mode: 'AUTO_FILL'
  }, ownerToken)
  check('保存凭据 → passwordSaved=true',
    saveCredential.status === 200 && saveCredential.data?.passwordSaved === true && saveCredential.data?.username === 'ozon-user'
    && saveCredential.data?.mode === 'AUTO_FILL',
    saveCredential.data)
  const saveCredentialKeep = await api('PUT', `/api/collection/marketplace/credentials/${accountId}`, {
    platformCode: 'OZON', username: 'ozon-user-2', encryptedPassword: '', mode: 'SESSION_ONLY'
  }, ownerToken)
  check('空密码保存 → 保留原密码',
    saveCredentialKeep.status === 200 && saveCredentialKeep.data?.passwordSaved === true && saveCredentialKeep.data?.username === 'ozon-user-2',
    saveCredentialKeep.data)
  const credentialStatus = await api('GET', `/api/collection/marketplace/credentials/${accountId}`, undefined, ownerToken)
  check('凭据状态读取 → 不含密码字段',
    credentialStatus.status === 200 && credentialStatus.data?.passwordSaved === true && credentialStatus.data?.username === 'ozon-user-2'
    && !('encryptedPassword' in (credentialStatus.data ?? {})) && !('password' in (credentialStatus.data ?? {})),
    credentialStatus.data)
  const deleteCredential = await api('DELETE', `/api/collection/marketplace/credentials/${accountId}`, undefined, ownerToken)
  check('删除凭据 → passwordSaved=false',
    deleteCredential.status === 200 && deleteCredential.data?.passwordSaved === false, deleteCredential.data)
  const credentialAfterDelete = await api('GET', `/api/collection/marketplace/credentials/${accountId}`, undefined, ownerToken)
  check('删除后凭据状态 → username 清空', credentialAfterDelete.status === 200 && credentialAfterDelete.data?.username === '' && credentialAfterDelete.data?.passwordSaved === false, credentialAfterDelete.data)

  const counts = await api('GET', '/api/collection/workflow/counts', undefined, ownerToken)
  check('工作流计数（collected≥6/compared=2/selected=1：选品C退回后仅剩晋级选品）',
    counts.status === 200 && counts.data?.collected >= 6 && counts.data?.compared === 2 && counts.data?.selected === 1,
    counts.data)

  console.log('\n[7] 共享候选重读事实回写')
  const rereadProduct = makeSupplyProduct('reread-facts', {
    platformCode: 'GIGACLOUD',
    sourceCategory: { platformCode: 'GIGACLOUD', catalogVersion: 'v1', status: 'EXACT', pathIds: ['exact'] }
  })
  await api('POST', '/api/collection/tasks/import-plugin-candidates', {
    operationId: randomUUID(), task: sharedTask, products: [rereadProduct]
  }, ownerToken)
  const rereadFacts = await api('POST', '/api/collection/candidates/reread-facts', {
    platformCode: 'GIGACLOUD', url: rereadProduct.url,
    facts: {
      title: '', imageUrl: 'https://img.giga.test/reread.jpg', priceText: '$23.50', shippingFeeText: '$2.00',
      sellableInventory: 0, gigaIndex: 88, gigaIndexText: '88', supplierName: '重读供应商',
      sourceCategory: { platformCode: 'GIGACLOUD', catalogVersion: 'v1', status: 'NEEDS_REVIEW', pathIds: ['review'] }
    }
  }, ownerToken)
  check('重读保留非空标题、合法零库存与 EXACT 类目，并按 GIGA 88 派生 A 级', rereadFacts.status === 200
    && rereadFacts.data?.facts?.title === rereadProduct.title
    && rereadFacts.data?.facts?.sellableInventory === 0
    && rereadFacts.data?.facts?.sourceCategory?.status === 'EXACT'
    && rereadFacts.data?.facts?.score === 88 && rereadFacts.data?.facts?.grade === 'A'
    && rereadFacts.data?.workspace?.supplyProducts?.find((item: any) => item.url === rereadProduct.url)?.imageUrl === 'https://img.giga.test/reread.jpg',
  rereadFacts.data)

  const warehouseOnlyProduct = makeSupplyProduct('warehouse-only-reread')
  const warehouseOnly = await prisma.supplyWarehouseProduct.create({
    data: {
      id: randomUUID(), orgId: orgAId, warehouseCode: '1688', sourceUrl: warehouseOnlyProduct.url,
      productId: warehouseOnlyProduct.productId, title: warehouseOnlyProduct.title, imageUrl: warehouseOnlyProduct.imageUrl,
      priceText: warehouseOnlyProduct.priceText, supplierName: warehouseOnlyProduct.supplierName,
      payload: warehouseOnlyProduct, createdAt: nowIso(), updatedAt: nowIso()
    }
  })
  const warehouseOnlyReread = await api('POST', '/api/collection/candidates/reread-facts', {
    platformCode: '1688', url: warehouseOnlyProduct.url,
    facts: { title: '仓库独立重读标题', imageUrl: 'https://img.1688.com/warehouse-reread.jpg', priceText: '¥18.00', supplierName: '仓库重读供应商' }
  }, ownerToken)
  const warehouseOnlyAfter = await prisma.supplyWarehouseProduct.findUniqueOrThrow({ where: { id: warehouseOnly.id } })
  check('候选不存在但正式入库存在仍同步 payload 与顶层事实', warehouseOnlyReread.status === 200
    && warehouseOnlyAfter.title === '仓库独立重读标题'
    && warehouseOnlyAfter.imageUrl === 'https://img.1688.com/warehouse-reread.jpg'
    && warehouseOnlyAfter.priceText === '¥18.00' && warehouseOnlyAfter.supplierName === '仓库重读供应商'
    && (warehouseOnlyAfter.payload as any)?.title === '仓库独立重读标题',
  { response: warehouseOnlyReread.data, row: warehouseOnlyAfter })

  const archivedProduct = makeSupplyProduct('archived-reread')
  const archivedWarehouse = await prisma.supplyWarehouseProduct.create({
    data: {
      id: randomUUID(), orgId: orgAId, warehouseCode: '1688', sourceUrl: archivedProduct.url,
      productId: archivedProduct.productId, title: archivedProduct.title, status: 'ARCHIVED',
      payload: archivedProduct, createdAt: nowIso(), updatedAt: nowIso()
    }
  })
  const archivedReread = await api('POST', '/api/collection/candidates/reread-facts', {
    platformCode: '1688', url: archivedProduct.url, facts: { title: '下架商品重读标题' }
  }, ownerToken)
  const archivedAfter = await prisma.supplyWarehouseProduct.findUniqueOrThrow({ where: { id: archivedWarehouse.id } })
  check('下架仓库商品按 URL 回写但不改变下架状态', archivedReread.status === 200
    && archivedAfter.title === '下架商品重读标题' && archivedAfter.status === 'ARCHIVED', archivedAfter)

  const missingReread = await api('POST', '/api/collection/candidates/reread-facts', {
    platformCode: '1688', url: 'https://detail.1688.com/offer/not-found-reread.html', facts: { title: '不应写入' }
  }, ownerToken)
  check('共享候选和正式入库均不存在返回中文 404', missingReread.status === 404
    && missingReread.data?.message === '共享候选和正式入库均未找到该商品，未执行重读回写', missingReread.data)

  console.log('\n[8] 权限与跨组织隔离')
  const roles = await api('GET', '/api/roles', undefined, ownerToken)
  const operatorRoleId = roles.data?.find((role: any) => role.name === '运营')?.id
  const publisherRoleId = roles.data?.find((role: any) => role.name === '发布员')?.id
  const collectorRole = await api('POST', '/api/roles', { name: '仅采集重读验收', permissions: ['collection.run'] }, ownerToken)
  await api('POST', '/api/members', { email: '13900000007', name: '运营小A', password: 'pass1234', roleIds: [operatorRoleId], storeIds: [] }, ownerToken)
  await api('POST', '/api/members', { email: '13900000008', name: '发布小B', password: 'pass1234', roleIds: [publisherRoleId], storeIds: [] }, ownerToken)
  await api('POST', '/api/members', { email: '13900000016', name: '仅采集', password: 'pass1234', roleIds: [collectorRole.data?.id], storeIds: [] }, ownerToken)
  const opToken: string = (await api('POST', '/api/auth/login', { email: '13900000007', password: 'pass1234' })).data?.tokens?.accessToken ?? ''
  const pubToken: string = (await api('POST', '/api/auth/login', { email: '13900000008', password: 'pass1234' })).data?.tokens?.accessToken ?? ''
  const collectorToken: string = (await api('POST', '/api/auth/login', { email: '13900000016', password: 'pass1234' })).data?.tokens?.accessToken ?? ''
  const collectorReread = await api('POST', '/api/collection/candidates/reread-facts', {
    platformCode: 'GIGACLOUD', url: rereadProduct.url, facts: { title: '无权限不得回写' }
  }, collectorToken)
  check('仅 collection.run 无权执行重读事实回写', collectorReread.status === 403, collectorReread.data)

  const opCreateTask = await api('POST', '/api/collection/tasks', makeTaskDraft({ name: '运营任务' }), opToken)
  check('运营创建采集任务 → 200（collection.run）', opCreateTask.status === 200, opCreateTask.data)
  const opImportSelection = await api('POST', '/api/collection/selections/import', {
    sourceArea: 'SUPPLY', product: makeSupplyProduct('e'), category: '耳机', subcategory: '骨传导'
  }, opToken)
  check('运营导入选品 → 200', opImportSelection.status === 200, opImportSelection.data)
  const ownerSeesOpSelection = await api('GET', '/api/collection/selections', undefined, ownerToken)
  check('优选组织共享：运营导入的选品主账号同组织可见',
    ownerSeesOpSelection.status === 200 && (ownerSeesOpSelection.data ?? []).some((item: any) => item.id === opImportSelection.data?.id),
    { opSelectionId: opImportSelection.data?.id, ownerCount: ownerSeesOpSelection.data?.length })
  const opSeesOwnerWarehouse = await api('GET', '/api/collection/warehouse/products', undefined, opToken)
  check('入库组织共享：运营可见主账号正式入库商品',
    opSeesOwnerWarehouse.status === 200 && (opSeesOwnerWarehouse.data ?? []).length > 0, opSeesOwnerWarehouse.data?.length)
  const opDraftCreate = await api('POST', '/api/collection/marketplace/publish-drafts/create', { marketplaceSelectionId, storeId: '' }, opToken)
  check('运营生成发布草稿 → 403（publish.run）', opDraftCreate.status === 403, opDraftCreate.data)
  const opAddAccount = await api('POST', '/api/collection/marketplace/accounts', { platformCode: 'EBAY', name: '越权账号' }, opToken)
  check('运营添加平台账号 → 403（store.manage）', opAddAccount.status === 403, opAddAccount.data)
  const opCredential = await api('PUT', `/api/collection/marketplace/credentials/${accountId}`, { platformCode: 'OZON', username: 'x', encryptedPassword: 'y', mode: 'SESSION_ONLY' }, opToken)
  check('运营改平台凭据 → 403（store.manage）', opCredential.status === 403, opCredential.data)

  const pubDraftCreate = await api('POST', '/api/collection/marketplace/publish-drafts/create', { marketplaceSelectionId, storeId: '' }, pubToken)
  check('发布员生成发布草稿 → 200（publish.run）', pubDraftCreate.status === 200, pubDraftCreate.data)
  const pubCreateTask = await api('POST', '/api/collection/tasks', makeTaskDraft(), pubToken)
  check('发布员创建采集任务 → 403（collection.run）', pubCreateTask.status === 403, pubCreateTask.data)
  const pubImportMarketplace = await api('POST', '/api/collection/marketplace/selections/import', { marketplaceCode: 'OZON', supplyProductId: warehouseForMarketplace?.id ?? '' }, pubToken)
  check('发布员导入平台选品 → 403（product.edit）', pubImportMarketplace.status === 403, pubImportMarketplace.data)
  const pubCandidates = await api('GET', '/api/collection/candidates', undefined, pubToken)
  check('发布员读候选工作区 → 200（读=已认证）', pubCandidates.status === 200 && pubCandidates.data?.supplyProducts?.length > 0, pubCandidates.status)
  const pubSelections = await api('GET', '/api/collection/selections', undefined, pubToken)
  check('发布员读选品目录 → 200', pubSelections.status === 200 && pubSelections.data?.length > 0, pubSelections.status)

  // register 端点在库中已有组织时只建 PENDING 用户且不返回 tokens，造不出独立组织 → 直接建库
  const orgB = await createSecondOrg(app, { orgName: '竞争对手', phone: '13900000009' })
  const ownerBToken: string = orgB.token
  const crossRereadProduct = makeSupplyProduct('cross-org-reread')
  await prisma.supplyWarehouseProduct.createMany({
    data: [orgAId, orgB.orgId].map(orgId => ({
      id: randomUUID(), orgId, warehouseCode: '1688', sourceUrl: crossRereadProduct.url,
      productId: crossRereadProduct.productId, title: crossRereadProduct.title,
      payload: crossRereadProduct, createdAt: nowIso(), updatedAt: nowIso()
    }))
  })
  const crossReread = await api('POST', '/api/collection/candidates/reread-facts', {
    platformCode: '1688', url: crossRereadProduct.url, facts: { title: '只更新组织A' }
  }, ownerToken)
  const crossRereadB = await prisma.supplyWarehouseProduct.findFirstOrThrow({
    where: { orgId: orgB.orgId, sourceUrl: crossRereadProduct.url }
  })
  check('同 URL 重读不修改其他组织候选或正式入库', crossReread.status === 200
    && crossRereadB.title === crossRereadProduct.title
    && (crossRereadB.payload as any)?.title === crossRereadProduct.title, crossRereadB)
  const candidatesB = await api('GET', '/api/collection/candidates', undefined, ownerBToken)
  check('组织B 候选工作区全空',
    candidatesB.status === 200 && candidatesB.data?.products?.length === 0 && candidatesB.data?.supplyProducts?.length === 0 && candidatesB.data?.runs?.length === 0,
    candidatesB.data)
  const selectionsB = await api('GET', '/api/collection/selections', undefined, ownerBToken)
  check('组织B 选品目录为空', selectionsB.status === 200 && selectionsB.data?.length === 0, selectionsB.data)
  const crossDecision = await api('POST', `/api/collection/selections/${selectionDId}/decision`, { decision: 'APPROVED' }, ownerBToken)
  check('组织B 改组织A 选品 → 404', crossDecision.status === 404 && crossDecision.data?.error === 'SELECTION_NOT_FOUND', crossDecision.data)
  const crossDraft = await api('POST', '/api/collection/marketplace/publish-drafts/update', { id: draftId, status: 'FAILED' }, ownerBToken)
  check('组织B 改组织A 发布草稿 → 404', crossDraft.status === 404 && crossDraft.data?.error === 'PUBLISH_DRAFT_NOT_FOUND', crossDraft.data)
  const profilesB = await api('GET', '/api/collection/marketplace/profiles', undefined, ownerBToken)
  check('组织B 平台画像：种子独立（5 平台 0 账号）',
    profilesB.status === 200 && profilesB.data?.platforms?.length === 5 && profilesB.data?.accounts?.length === 0,
    { platforms: profilesB.data?.platforms?.length, accounts: profilesB.data?.accounts?.length })
  console.log('\n[12] 历史工作流合并迁移（登录自动迁移端点）')
  const migSelA = {
    id: 'mig-sel-a', taskId: 'mig-task-1', sourceArea: 'SUPPLY', sourceUrl: 'https://detail.1688.com/offer/mig-9001.html',
    productId: 'mig-9001', platformCode: '1688', title: '迁移优选甲', imageUrl: '', priceText: '¥10', score: 80,
    category: '数码', subcategory: '音频', tertiaryCategory: '耳机', decision: 'APPROVED', reason: '历史优选', recommendation: '',
    riskFlags: [], collectedAt: '2026-09-01T00:00:00.000Z', collectedBy: '梁宇皓', updatedAt: '2026-09-01T00:00:00.000Z'
  }
  const migSelB = {
    id: 'mig-sel-b', taskId: 'mig-task-1', sourceArea: 'SUPPLY', sourceUrl: 'https://detail.1688.com/offer/mig-9002.html',
    productId: 'mig-9002', platformCode: '1688', title: '迁移优选乙', imageUrl: '', priceText: '¥20', score: 70,
    category: '未分类', subcategory: '待人工分类', tertiaryCategory: '待细分', decision: 'PENDING', reason: '', recommendation: '',
    riskFlags: [], collectedAt: '2026-09-02T00:00:00.000Z', collectedBy: '梁宇皓', updatedAt: '2026-09-02T00:00:00.000Z'
  }
  const migWhA = {
    id: 'mig-wh-a', warehouseCode: '1688', selectionId: 'mig-sel-a', sourceUrl: 'https://detail.1688.com/offer/mig-9001.html',
    productId: 'mig-9001', title: '迁移入库甲', imageUrl: '', priceText: '¥10', supplierName: '深圳供应商',
    category: '数码', subcategory: '音频', tertiaryCategory: '耳机', status: 'ACTIVE', region: '美国货盘',
    delistedReason: '', delistedAt: null, collectedAt: '2026-09-01T00:00:00.000Z', collectedBy: '梁宇皓', updatedAt: '2026-09-01T00:00:00.000Z'
  }
  const migWhB = {
    id: 'mig-wh-b', warehouseCode: '1688', selectionId: 'mig-sel-b', sourceUrl: 'https://detail.1688.com/offer/mig-9003.html',
    productId: 'mig-9003', title: '迁移归档入库', imageUrl: '', priceText: '¥30', supplierName: '',
    category: '未分类', subcategory: '待人工分类', tertiaryCategory: '待细分', status: 'ARCHIVED', region: '',
    delistedReason: '', delistedAt: null, collectedAt: '2026-09-03T00:00:00.000Z', collectedBy: '梁宇皓', updatedAt: '2026-09-03T00:00:00.000Z'
  }
  const migHistory = { selections: [migSelA, migSelB], warehouse: [migWhA, migWhB] }
  const selCountBefore = await prisma.selectionRecord.count({ where: { orgId: orgAId } })
  const whCountBefore = await prisma.supplyWarehouseProduct.count({ where: { orgId: orgAId } })
  const migDry = await api('POST', '/api/collection/workflow/migrate-history', { ...migHistory, dryRun: true }, ownerToken)
  check('迁移 dryRun → 200 且预算新增 2 优选/2 入库', migDry.status === 200 && migDry.data?.selToCreate === 2 && migDry.data?.whToCreate === 2, migDry.data)
  check('迁移 dryRun 不写库', (await prisma.selectionRecord.count({ where: { orgId: orgAId } })) === selCountBefore
    && (await prisma.supplyWarehouseProduct.count({ where: { orgId: orgAId } })) === whCountBefore)
  const migCommit = await api('POST', '/api/collection/workflow/migrate-history', { ...migHistory, dryRun: false }, ownerToken)
  check('迁移 commit → 新增 2 优选/2 入库', migCommit.status === 200 && migCommit.data?.selCreated === 2 && migCommit.data?.whCreated === 2, migCommit.data)
  const migSelRead = await prisma.selectionRecord.findFirstOrThrow({ where: { orgId: orgAId, id: 'mig-sel-a' } })
  check('迁移保真：优选决策/采集人/任务保留', migSelRead.decision === 'APPROVED' && migSelRead.taskId === 'mig-task-1'
    && (migSelRead.payload as any)?.collectedBy === '梁宇皓', migSelRead)
  const migTaskCreated = await prisma.selectionTask.findFirst({ where: { orgId: orgAId, id: 'mig-task-1' } })
  check('迁移自动补齐缺失采集任务（保 FK）', Boolean(migTaskCreated), migTaskCreated)
  const migWhRead = await prisma.supplyWarehouseProduct.findFirstOrThrow({ where: { orgId: orgAId, id: 'mig-wh-b' } })
  check('迁移保真：归档入库状态保留', migWhRead.status === 'ARCHIVED', migWhRead.status)
  const migWhLinked = await prisma.supplyWarehouseProduct.findFirstOrThrow({ where: { orgId: orgAId, id: 'mig-wh-a' } })
  check('迁移入库 selectionId 链接解析到已存在优选', migWhLinked.selectionId === 'mig-sel-a', migWhLinked.selectionId)
  const migAgain = await api('POST', '/api/collection/workflow/migrate-history', { ...migHistory, dryRun: false }, ownerToken)
  check('迁移幂等重跑 → 零新增全跳过', migAgain.status === 200 && migAgain.data?.selCreated === 0 && migAgain.data?.whCreated === 0
    && migAgain.data?.selSkipped === 2 && migAgain.data?.whSkipped === 2, migAgain.data)
  const migNoPerm = await api('POST', '/api/collection/workflow/migrate-history', { ...migHistory, dryRun: true }, pubToken)
  check('迁移需 collection.run：发布员 → 403', migNoPerm.status === 403, migNoPerm.status)
  const migOrgB = await api('POST', '/api/collection/workflow/migrate-history', { ...migHistory, dryRun: true }, ownerBToken)
  check('迁移组织隔离：组织B 视同全新（2 优选/2 入库待创建）', migOrgB.status === 200 && migOrgB.data?.selToCreate === 2 && migOrgB.data?.whToCreate === 2, migOrgB.data)
  const migAudit = await api('GET', '/api/audit-logs?limit=200', undefined, ownerToken)
  check('迁移写审计 collection.workflow.migrate-history', (migAudit.data?.items ?? []).some((item: any) => item.action === 'collection.workflow.migrate-history'))

  console.log('\n[13] 入库变更服务端先写（读共享/写本地一致）')
  const whRegion = await api('POST', '/api/collection/warehouse/products/mig-wh-a/region', { region: '美国货盘' }, ownerToken)
  check('set-region → 200 且地区经 payload 保真', whRegion.status === 200 && whRegion.data?.region === '美国货盘', whRegion.data)
  const whReadback = await api('GET', '/api/collection/warehouse/products/mig-wh-a', undefined, ownerToken)
  check('set-region 回读地区持久化', whReadback.status === 200 && whReadback.data?.region === '美国货盘', whReadback.data)
  const whRegion404 = await api('POST', '/api/collection/warehouse/products/nonexistent-wh/region', { region: '美国货盘' }, ownerToken)
  check('set-region 不存在 → 404', whRegion404.status === 404, whRegion404.status)
  const whRegion403 = await api('POST', '/api/collection/warehouse/products/mig-wh-a/region', { region: '美国货盘' }, pubToken)
  check('set-region 需 warehouse.edit：发布员 → 403', whRegion403.status === 403, whRegion403.status)
  const whDelist = await api('POST', '/api/collection/warehouse/products/mig-wh-a/delist', { reason: '测试下架' }, ownerToken)
  check('delist ACTIVE → DELISTED 带原因', whDelist.status === 200 && whDelist.data?.status === 'DELISTED' && whDelist.data?.delistedReason === '测试下架', whDelist.data)
  const whDelistedList = await api('GET', '/api/collection/warehouse/products/delisted', undefined, ownerToken)
  check('delisted 列表含下架商品', whDelistedList.status === 200 && (whDelistedList.data ?? []).some((item: any) => item.id === 'mig-wh-a'), whDelistedList.data?.length)
  const whDelistAgain = await api('POST', '/api/collection/warehouse/products/mig-wh-a/delist', { reason: '再下架' }, ownerToken)
  check('delist 非 ACTIVE → 400', whDelistAgain.status === 400, whDelistAgain.status)
  const whRestore = await api('POST', '/api/collection/warehouse/products/mig-wh-a/restore', {}, ownerToken)
  check('restore DELISTED → ACTIVE', whRestore.status === 200 && whRestore.data?.status === 'ACTIVE', whRestore.data)
  const whReturn = await api('POST', '/api/collection/warehouse/products/mig-wh-a/return-preferred', {}, ownerToken)
  check('return-preferred → ARCHIVED', whReturn.status === 200 && whReturn.data?.status === 'ARCHIVED', whReturn.data)
  const selAfterReturn = await api('GET', '/api/collection/selections', undefined, ownerToken)
  const returnedSel = (selAfterReturn.data ?? []).find((item: any) => item.id === 'mig-sel-a')
  check('打回优选回联选品 revert PENDING（优选待复核可见）', returnedSel?.decision === 'PENDING', returnedSel)
  await prisma.supplyWarehouseProduct.create({ data: { id: 'mig-wh-nolink', orgId: orgAId, warehouseCode: '1688', selectionId: null, sourceUrl: 'https://detail.1688.com/offer/mig-9005.html', productId: 'mig-9005', title: '无回联入库', status: 'ACTIVE', payload: {}, createdAt: nowIso(), updatedAt: nowIso() } })
  const retNoLink = await api('POST', '/api/collection/warehouse/products/mig-wh-nolink/return-preferred', {}, ownerToken)
  const selNoLink = await api('GET', '/api/collection/selections', undefined, ownerToken)
  const synthSel = (selNoLink.data ?? []).find((item: any) => item.sourceUrl === 'https://detail.1688.com/offer/mig-9005.html')
  check('打回优选无回联合成 PENDING 选品（不双视图消失）', retNoLink.status === 200 && synthSel?.decision === 'PENDING', synthSel)
  const ctGet = await api('GET', '/api/collection/warehouse/products/mig-wh-a/core-terms', undefined, ownerToken)
  check('core-terms GET 200 初始空', ctGet.status === 200 && ctGet.data?.coreTermZh === '', ctGet.data)
  const ctPut = await api('PUT', '/api/collection/warehouse/products/mig-wh-a/core-terms', { coreTermZh: '车顶行李架', coreTermEn: 'Roof Rack' }, ownerToken)
  check('core-terms PUT 写入共享', ctPut.status === 200 && ctPut.data?.coreTermZh === '车顶行李架', ctPut.data)
  const ctGet2 = await api('GET', '/api/collection/warehouse/products/mig-wh-a/core-terms', undefined, ownerToken)
  check('core-terms 回读共享一致', ctGet2.data?.coreTermZh === '车顶行李架' && ctGet2.data?.coreTermEn === 'Roof Rack', ctGet2.data)
  const ct403 = await api('PUT', '/api/collection/warehouse/products/mig-wh-a/core-terms', { coreTermZh: 'x', coreTermEn: 'y' }, pubToken)
  check('core-terms PUT 需 warehouse.edit：发布员 403', ct403.status === 403, ct403.status)
  const orgPut = await api('PUT', '/api/org/settings/ai', { BAILIAN_API_KEY: 'sk-test-org-key', BAILIAN_BASE_URL: 'https://dashscope.aliyuncs.com/compatible-mode/v1' }, ownerToken)
  check('org settings PUT owner 写入', orgPut.status === 200 && orgPut.data?.ok === true, orgPut.data)
  const orgGetMember = await api('GET', '/api/org/settings/ai', undefined, collectorToken)
  check('org settings 成员读继承解密值', orgGetMember.status === 200 && orgGetMember.data?.BAILIAN_API_KEY === 'sk-test-org-key', orgGetMember.data)
  const orgPut403 = await api('PUT', '/api/org/settings/ai', { BAILIAN_API_KEY: 'x' }, collectorToken)
  check('org settings 写需 role.manage：采集员 403', orgPut403.status === 403, orgPut403.status)
  const orgRow = await prisma.orgSetting.findUnique({ where: { orgId_key: { orgId: orgAId, key: 'ai' } } })
  check('org settings 密文存储不含明文', Boolean(orgRow?.value) && !(orgRow?.value || '').includes('sk-test-org-key'), orgRow?.value?.slice(0, 20))
  const orgPatch = await api('PUT', '/api/org/settings/ai', { DEEPSEEK_API_KEY: 'sk-ds-org', OMKAR_API_KEY: 'omkar-org-key' }, ownerToken)
  const orgMerged = await api('GET', '/api/org/settings/ai', undefined, ownerToken)
  check('org settings 单键补丁合并保留既有键（不整行覆盖）', orgPatch.status === 200
    && orgMerged.data?.BAILIAN_API_KEY === 'sk-test-org-key' && orgMerged.data?.DEEPSEEK_API_KEY === 'sk-ds-org' && orgMerged.data?.OMKAR_API_KEY === 'omkar-org-key', orgMerged.data)
  const orgClear = await api('PUT', '/api/org/settings/ai', { BAILIAN_API_KEY: '' }, ownerToken)
  const orgAfterClear = await api('GET', '/api/org/settings/ai', undefined, ownerToken)
  check('org settings 显式空串清除该键、其余保留', orgClear.status === 200
    && !orgAfterClear.data?.BAILIAN_API_KEY && orgAfterClear.data?.DEEPSEEK_API_KEY === 'sk-ds-org', orgAfterClear.data)
  await prisma.supplyWarehouseProduct.create({ data: { id: 'mig-wh-nocollect', orgId: orgAId, warehouseCode: '1688', selectionId: 'mig-sel-a', sourceUrl: 'https://detail.1688.com/offer/mig-9004.html', productId: 'mig-9004', title: '无采集人老品', status: 'ACTIVE', payload: {}, createdAt: nowIso(), updatedAt: nowIso() } })
  const whFallback = await api('GET', '/api/collection/warehouse/products/mig-wh-nocollect', undefined, ownerToken)
  check('老品缺采集人读时回退 linked selection 采集人', whFallback.status === 200 && whFallback.data?.collectedBy === '梁宇皓', whFallback.data)

  console.log('\n[14] 入库队列组织共享＋确认/退回服务端先写')
  const inqSnapshot = (code: string, url: string, title: string) => ({
    platformCode: '1688', warehouseCode: '1688', itemCode: code, title, imageUrl: '', priceText: '¥10',
    category: '数码', subcategory: '音频', tertiaryCategory: '耳机', sourceUrl: url, tags: [], collectedAt: nowIso()
  })
  await prisma.supplyWarehouseProduct.create({ data: { id: 'inq-wh-a', orgId: orgAId, warehouseCode: '1688', selectionId: null, sourceUrl: 'https://detail.1688.com/offer/inq-9001.html', productId: 'inq-9001', title: '队列入库甲', status: 'ACTIVE', payload: {}, createdAt: nowIso(), updatedAt: nowIso() } })
  const inqIntake = await api('POST', '/api/collection/inbound/intake', { rows: [{ id: 'inq-row-a', origin: 'WAREHOUSE', sourceId: 'warehouse:inq-wh-a', warehouseProductId: 'inq-wh-a', region: '美国货盘', snapshot: inqSnapshot('inq-9001', 'https://detail.1688.com/offer/inq-9001.html', '队列入库甲'), resetConfirmed: true }] }, ownerToken)
  check('intake → 200 队列行 PENDING', inqIntake.status === 200 && inqIntake.data?.some((item: any) => item.id === 'inq-row-a' && item.status === 'PENDING'), inqIntake.data)
  const inqEmpty = await api('POST', '/api/collection/inbound/intake', { rows: [] }, ownerToken)
  check('空 rows intake 幂等 no-op → 200 且队列不变（采集池清空同步不报参数不合法）', inqEmpty.status === 200 && Array.isArray(inqEmpty.data) && inqEmpty.data.some((item: any) => item.id === 'inq-row-a'), inqEmpty.status)
  const inqMember = await api('GET', '/api/collection/inbound', undefined, collectorToken)
  check('队列成员读继承（跨机一致）', inqMember.status === 200 && inqMember.data?.some((item: any) => item.id === 'inq-row-a'), inqMember.data?.length)
  const inq403 = await api('POST', '/api/collection/inbound/inq-row-a/confirm', {}, pubToken)
  check('confirm 需 warehouse.edit：发布员 403', inq403.status === 403, inq403.status)
  const inqConfirm = await api('POST', '/api/collection/inbound/inq-row-a/confirm', {}, ownerToken)
  check('confirm 共享行服务端落定 ACTIVE＋队列 CONFIRMED（根治本地查无抛错）', inqConfirm.status === 200
    && inqConfirm.data?.warehouseProduct?.id === 'inq-wh-a' && inqConfirm.data?.warehouseProduct?.status === 'ACTIVE'
    && inqConfirm.data?.items?.find((item: any) => item.id === 'inq-row-a')?.status === 'CONFIRMED', inqConfirm.data)
  const inqAgain = await api('POST', '/api/collection/inbound/inq-row-a/confirm', {}, ownerToken)
  check('confirm 非 PENDING → 400', inqAgain.status === 400, inqAgain.status)
  const inqReeditConfirmed = await api('POST', '/api/collection/inbound/inq-row-a/reedit', { snapshot: inqSnapshot('inq-9001', 'https://detail.1688.com/offer/inq-9001.html', '改') }, ownerToken)
  check('reedit CONFIRMED → 400（须先退回）', inqReeditConfirmed.status === 400, inqReeditConfirmed.status)
  const inqReturn = await api('POST', '/api/collection/inbound/return', { warehouseProductId: 'inq-wh-a' }, ownerToken)
  check('return → 仓行 ARCHIVED＋队列回 PENDING', inqReturn.status === 200
    && inqReturn.data?.warehouseProduct?.status === 'ARCHIVED'
    && inqReturn.data?.items?.find((item: any) => item.id === 'inq-row-a')?.status === 'PENDING', inqReturn.data)
  const inqReedit = await api('POST', '/api/collection/inbound/inq-row-a/reedit', { snapshot: inqSnapshot('inq-9001', 'https://detail.1688.com/offer/inq-9001.html', '重编辑') }, ownerToken)
  check('reedit PENDING → 快照覆盖', inqReedit.status === 200 && inqReedit.data?.find((item: any) => item.id === 'inq-row-a')?.snapshot?.title === '重编辑', inqReedit.data)
  const inqReject = await api('POST', '/api/collection/inbound/inq-row-a/reject', {}, ownerToken)
  check('reject → REJECTED', inqReject.status === 200 && inqReject.data?.find((item: any) => item.id === 'inq-row-a')?.status === 'REJECTED', inqReject.data)
  await prisma.supplyWarehouseProduct.create({ data: { id: 'inq-wh-delisted', orgId: orgAId, warehouseCode: '1688', selectionId: null, sourceUrl: 'https://detail.1688.com/offer/inq-9002.html', productId: 'inq-9002', title: '下架队列品', status: 'DELISTED', payload: {}, createdAt: nowIso(), updatedAt: nowIso() } })
  await api('POST', '/api/collection/inbound/intake', { rows: [{ id: 'inq-row-delisted', origin: 'WAREHOUSE', sourceId: 'warehouse:inq-wh-delisted', warehouseProductId: 'inq-wh-delisted', snapshot: inqSnapshot('inq-9002', 'https://detail.1688.com/offer/inq-9002.html', '下架队列品') }] }, ownerToken)
  const inqDelisted = await api('POST', '/api/collection/inbound/inq-row-delisted/confirm', {}, ownerToken)
  check('confirm DELISTED 闸门 → 400 中文', inqDelisted.status === 400 && inqDelisted.data?.error === 'INBOUND_GATE' && String(inqDelisted.data?.message).includes('已下架'), inqDelisted.data)
  await api('POST', '/api/collection/inbound/intake', { rows: [{ id: 'inq-row-orphan', origin: 'WAREHOUSE', sourceId: 'warehouse:nonexistent', warehouseProductId: 'nonexistent', snapshot: inqSnapshot('x', 'https://detail.1688.com/offer/x.html', '孤儿') }] }, ownerToken)
  const inqOrphan = await api('POST', '/api/collection/inbound/inq-row-orphan/confirm', {}, ownerToken)
  check('confirm 关联仓行查无 → 400 人工处理', inqOrphan.status === 400 && String(inqOrphan.data?.message).includes('关联的正式仓商品不存在'), inqOrphan.data)
  const inqMigRow = { id: 'inq-mig-row', origin: 'ERP', sourceId: 'erp-mig-1', status: 'CONFIRMED', snapshot: inqSnapshot('mig-erp', 'https://detail.1688.com/offer/mig-erp.html', '迁移队列'), createdAt: nowIso(), updatedAt: nowIso(), confirmedAt: nowIso() }
  const inqMigDry = await api('POST', '/api/collection/workflow/migrate-history', { selections: [], warehouse: [], inbound: [inqMigRow], dryRun: true }, ownerToken)
  check('队列迁移 dryRun 预算 1 新增', inqMigDry.status === 200 && inqMigDry.data?.inboundToCreate === 1, inqMigDry.data)
  const inqMigCommit = await api('POST', '/api/collection/workflow/migrate-history', { selections: [], warehouse: [], inbound: [inqMigRow], dryRun: false }, ownerToken)
  const inqMigRead = await api('GET', '/api/collection/inbound', undefined, ownerToken)
  check('队列迁移保真 CONFIRMED 状态', inqMigCommit.status === 200 && inqMigCommit.data?.inboundCreated === 1
    && inqMigRead.data?.find((item: any) => item.id === 'inq-mig-row')?.status === 'CONFIRMED', inqMigCommit.data)
  const inqMigAgain = await api('POST', '/api/collection/workflow/migrate-history', { selections: [], warehouse: [], inbound: [inqMigRow], dryRun: false }, ownerToken)
  check('队列迁移幂等重跑全跳过', inqMigAgain.status === 200 && inqMigAgain.data?.inboundCreated === 0 && inqMigAgain.data?.inboundSkipped === 1, inqMigAgain.data)
  await api('POST', '/api/collection/inbound/intake', { rows: [{ id: 'inq-row-badsel', origin: 'SELECTION', sourceId: 'sel-bad-1', selectionId: 'nonexistent-sel', snapshot: inqSnapshot('bad', 'https://detail.1688.com/offer/bad.html', '无效回联') }] }, ownerToken)
  const inqBadSel = await api('POST', '/api/collection/inbound/inq-row-badsel/confirm', {}, ownerToken)
  check('confirm 无效 selectionId 净化不撞服务端 FK', inqBadSel.status === 200 && inqBadSel.data?.warehouseProduct?.selectionId === '', inqBadSel.data)
  const inqAudit = await api('GET', '/api/audit-logs?action=collection.inbound.confirm&limit=10', undefined, ownerToken)
  check('队列确认写审计 collection.inbound.confirm', (inqAudit.data?.items ?? []).some((item: any) => item.action === 'collection.inbound.confirm'))

  const noToken = await api('GET', '/api/collection/candidates')
  check('无令牌访问 → 401', noToken.status === 401)

  const audit = await api('GET', '/api/audit-logs?limit=200', undefined, ownerToken)
  const actions: string[] = audit.data?.items?.map((item: any) => item.action) ?? []
  for (const expected of ['collection.task.create', 'collection.candidates.save-supply', 'collection.comparison.promote', 'collection.publish-draft.create']) {
    check(`审计包含 ${expected}`, actions.includes(expected), actions)
  }
} finally {
  await app.close()
  await socket.stop()
  await db.close()
}

console.log(`\n========== 验收结果：${passed} 通过 / ${failed} 失败 ==========`)
process.exit(failed > 0 ? 1 : 0)
