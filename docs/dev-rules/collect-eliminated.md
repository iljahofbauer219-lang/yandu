# 开发规则：货盘采集 → 淘汰产品

> pageKey：`collect-eliminated`　对应文件：`docs/dev-rules/collect-eliminated.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：货盘采集链路的「淘汰产品」收录追踪页，集中管理来自优选产品与采集候选两个来源被淘汰的商品，支持检索、平台/来源/状态筛选、重新启用、删除记录与采集预检查过滤开关。路由为顶层 `page='eliminated'`，无内部二级 tab。
- 代码锚点：`src/renderer/EliminatedProductsPage.tsx` 默认导出 `EliminatedProductsPage`（样式 `./eliminated-products.css`）；`src/renderer/App.tsx` 中以 `alive('eliminated')` + `<PageFrame show={page==='eliminated'}>` 保活挂载，传 `onBack={()=>setPage('comparison')}` 与 `onDataChange={refreshSelectionAndCandidates}`。
- 入口与导航锚点：①「采集候选」（`page='ozon'`）标题行右侧 `.eliminated-entry-link` 按钮「淘汰产品 →」点击 `setPage('eliminated')`；②进入本页后顶部流程条 `.selection-module-nav.warehouse-flow-nav`（`eliminated` 属于 `inSelectionModule` 的 `selectionModulePages`）额外显示 `{page==='eliminated'&&<button className="active"...>淘汰产品</button>}`，位于「AI比价」与「正式入库」之间，离开本页即隐藏。
- 数据与契约锚点：记录类型 `EliminatedProductRecord`（`src/shared/contracts.ts`），渲染层通过 `window.desktop.eliminations.*` IPC（均配合 `runWithSessionRetry` 传 `orgId`/`token` 或直调设置接口）访问主进程 `AppDatabase` 的本机 SQLite 表 `eliminated_products` 与 `elimination_settings`。规则键固定为 `collect-eliminated`（`COLLECT_PAGE_RULE_PAGES.eliminated`），不受 `subTab` 影响。

## 2. 流程框架与上下游衔接

- 上游归集：用户在优选产品（`comparison`）或采集候选（`ozon`）执行「淘汰」后写入 `eliminated_products`（同一 `identity_key` 再次淘汰走更新而非堆叠重复行）；初始状态为 `ACTIVE`（淘汰生效中），并记录 `origin`（`SELECTION` / `CANDIDATE`）、`originRecordId`、`reason`、`operator`、`eliminatedAt` 等快照事实。
- 预检查下游消费：主进程 `AppDatabase.duplicateForProduct` 在采集预检查去重时，仅当 `getEliminationSetting('filter_on_precheck') === '1'`（未设置时默认 `'1'`）才查询 `status='ACTIVE' AND (identity_key = ? OR source_url = ?)`，命中即返回 `stage: 'ELIMINATED'`、message「该商品已淘汰，采集预检查已自动过滤」。开关关闭时不再按淘汰表过滤，但后续正式入库/优选重复检查仍照常执行。
- 重新启用回滚链（`AppDatabase.reenableEliminated`）：仅对 `ACTIVE` 记录执行原记录回滚——`CANDIDATE` 来源带 `originRecordId` 时先 `setCandidatesDeleted(..., false)` 并 `restoreCandidateRow(...)`（若候选行已被覆盖式采集删除则按淘汰快照重建）；`SELECTION` 来源带 `originRecordId` 时若 `selection_records` 对应行仍存在则 `deleteSelectionRecord` 撤销优选记录；随后事务内把状态改为 `REENABLED` 并写 `reenabled_at`。
- 删除记录边界：`eliminations.delete`（主进程 `deleteEliminated`）在事务中只删除 `eliminated_products` 行，**不会**把商品恢复回候选或优选，其业务效果是解除淘汰预检查保护（可能被再次采集）。
- 返回与跨页同步：页头第 4 张统计卡「本月新增 · 返回优选」（`eliminatedAt.startsWith(new Date().toISOString().slice(0,7))` 计数）与 `onBack` 均回 `comparison`（优选产品），不是回候选页。每次重新启用/删除成功后 `run` 依次执行 `reload()`（重拉列表与开关）、`await onDataChange?.()`（App 重拉共享优选 `loadSharedSelections` 与共享候选 `readSharedCandidates` 刷新内存态，避免返回旧页看到陈旧数据）、清空勾选并展示成功文案。

## 3. 硬门禁与禁止事项

- 筛选与统计口径：`status` 默认 `'ACTIVE'`，三张状态按钮为「淘汰生效中」(`ACTIVE`)、「已重新启用」(`REENABLED`)、「全部记录」(`ALL`)，`countBy` 始终基于全量 `records` 而非当前筛选结果；`visible` 同时叠加 `status`、`platform`、`origin`（`'SELECTION'` / `'CANDIDATE'`）与 `query`（匹配 `title`、`sourceUrl`、`platformCode`、`operator` 小写包含）。
- 保留既有界面文案字面：来源下拉与行内标签中的 `'采集侯选'`、`'采集侯选淘汰'` 以及空态文案中的“采集侯选”是当前代码原文；若修正错别字需同步检索测试与本文件，不要在局部只改一半造成同一页两种写法。
- 删除确认门禁（不得绕过）：单条 `removeOne` 必须先 `window.confirm`（多行文案含「确定删除这条淘汰记录吗？」与「删除后该商品不再受淘汰预检查保护，可能被再次采集。」），取消时不发请求；批量 `batchRemove` 必须先确认 `确定删除选中的 ${checked.size} 条淘汰记录吗？删除后对应商品不再受淘汰预检查保护。`，用户取消直接返回。重新启用（单条/批量）当前无 confirm 弹窗，不得误加删除确认或删掉删除确认。
- 批量非原子结果如实报告：`batchReenable` 是逐条 IPC（非整体事务），必须用 `Promise.allSettled` 统计 fulfilled 数 `succeeded`；只有 `succeeded === ids.length` 才能报 `已重新启用 ${succeeded} 个商品`，部分失败必须报 `已重新启用 ${succeeded}/${ids.length} 个商品，${...} 个失败：${首个失败原因}`，禁止把部分成功谎报为全部成功。
- 并发与状态门禁：行内「重新启用」按钮仅 `record.status === 'ACTIVE'` 时渲染；批量条两个按钮均受 `disabled={!checked.size || Boolean(busy)}`、行内按钮受 `disabled={Boolean(busy)}` 保护。切进/退出批量（`batchMode`）必须清空 `checked`；「全选当前结果」只勾当前 `visible` 的记录。只有 `ACTIVE` 行展示「重新启用」，`REENABLED` 行加 `reenabled` 样式类并展示 `重新启用` 时间。
- 规则映射边界：`eliminated` 是顶层 page，映射写死在 `COLLECT_PAGE_RULE_PAGES.eliminated = 'collect-eliminated'`，不要为它引入子 tab state，也不要与 `ai-hub-warehouse` 或 `warehouse-inbound` 混淆（本页数据在本机 SQLite `eliminated_products`，货盘仓库「入库处理」数据在入库队列/服务端采集池，二者完全不同）。

## 4. 错误文案与持久化边界

- 错误与提示文案：列表加载失败 `setNotice(error instanceof Error ? error.message : '淘汰记录加载失败')`；操作统一走 `run(label, action, success)`，`catch` 展示 `error.message`（或 `${label}失败`）并清空 `busy`，失败时不伪造成功、不清空勾选外的服务端数据。成功文案固定为：`已重新启用：${record.title || record.sourceUrl}`、`淘汰记录已删除`、``已删除 ${checked.size} 条淘汰记录``（闭包保存删除前条数）。
- 通知条展示：所有提示集中在 `<div className="eliminated-notice">{notice}</div>`（`notice` 为空不渲染）；`run` 开始时先 `setBusy(label); setNotice('')`，结束后 `finally { setBusy('') }`。操作按钮 loading 文案：批量重新启用中显示 `处理中…`（原按钮 `重新启用已选`），批量删除中显示 `处理中…`（原按钮 `删除已选记录`），单条重新启用中显示 `处理中…`。
- 空态文案区分：无任何记录时显示 `暂无淘汰记录：在优选产品或采集侯选点击“淘汰”后，商品会自动归集到这里。`；有记录但被筛选为空时显示 `当前筛选条件下暂无淘汰记录`，二者不得混用或删除。
- 持久化真值源与乐观开关边界：淘汰记录与 `filter_on_precheck` 持久化在主进程本机 SQLite（`eliminated_products` / `elimination_settings`），刷新或重启应用后由 `reload()` 重新读取，**严禁**改用 `localStorage` 存淘汰名单（换设备或清缓存即失效且预检查在主进程读库）。注意当前 `toggleFilter` 是先 `setFilterOn(next)` 再 `await setSetting(...)` 的乐观更新且未包 try/catch——若修改此处应补失败回滚或错误提示，不得在未持久化成功时声称开关已永久生效。
- 组织与时间边界：IPC 均按当前会话 `orgId`（`profile?.org?.id ?? ''`）传参；时间展示 `formatTime` 用 `toLocaleString('zh-CN', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' })`，本月计数前缀基于 ISO 日期前 7 位，改动时保持口径一致。

## 5. 服务端共享真值与历史淘汰补迁（并存追加，对旧 SQLite 条款的例外）

- 适用场景：本页淘汰记录与预检查设置的持久化读取、跨页可见性刷新、本机历史淘汰迁移上云。
- 事实源现状：淘汰记录与 `filter_on_precheck` 现经 `window.desktop.eliminations.*`（配合 `runWithSessionRetry`）读写服务端组织共享淘汰表（服务端 `eliminated_products` 与设置接口），而非直接读写主进程本机 SQLite；本条为对 §1「数据与契约锚点」末句、§2 各本机 AppDatabase 链路段及 §4「持久化真值源与乐观开关边界」的并存例外，§3 删除二次确认等其余硬门禁继续逐字有效。
- 跨页同步：本页在保活 `PageFrame` 内切走再切回（`PageVisibilityContext` 由 `false` 转 `true`）时必须自动重拉列表与开关；单条/批量重新启用仍按原回滚语义并调 `onDataChange`。
- 历史淘汰补迁：本机遗留的 `eliminated_products`（含 `ACTIVE` 与 `REENABLED`）纳入 `exportWorkflowHistory` 导出并走 `POST /api/collection/workflow/migrate-history` 合并上云：必须先 dryRun 预览并在「合并本地历史数据」弹窗展示待新增/跳过淘汰条数，经用户点「确认合并」后才提交；按 `identityKey`（非空）或 `sourceUrl` 幂等跳过，只新增不改既有行，原样保留 `status`/`operator`/`eliminatedAt`/`reenabledAt` 快照与原始 `id` 之外分配新行 id，不得调用会覆盖 status/operator 或连带改优选/候选状态的淘汰接口；服务端写一次审计并带 `elimCreated`/`elimSkipped`。
- 迁移标记与门禁：迁移完成或零新增预览后的本地完成标记键为 `yd.workflowHistoryMigrated:v2:${orgId}`（不复用 v1 键以免漏迁淘汰）；本机历史迁移导入仅做幂等新增，不重做批量删除，删除记录仍走本页原有二次确认流程。
- 禁止事项：禁止绕过弹窗确认自动写淘汰上云；禁止把 `REENABLED` 强行改为 `ACTIVE` 或把历史操作人改写为当前登录人；禁止复用 `POST /eliminations` 做历史批量迁移。
