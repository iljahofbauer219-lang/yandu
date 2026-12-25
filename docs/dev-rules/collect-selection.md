# 开发规则：货盘采集 → 优选产品

> pageKey：`collect-selection`　对应文件：`docs/dev-rules/collect-selection.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：货盘采集流程「优选产品」环节（在流程子导航中位于「采集候选」之后、「AI比价/正式入库」之前），对从候选导入的优选记录做审核决策（如通过优选 `APPROVED`、待定 `PENDING` 或打回候选），是进入正式入库前的审核闸门。顶层路由 `page='comparison'`（历史命名，组件为优选工作区而非比价工作区，注意不要与 `sourcing` 混淆）。
- 代码锚点：渲染分支在 `src/renderer/App.tsx` 的 `comparison` 分支，核心组件 `SelectionWorkspace`（定义于 `App.tsx` 内）；数据源 props `items={warehouseSelectionItems}`（按当前激活货盘 `activeWarehouse` 过滤）；变更回写 `onItemsChange={mergeWarehouseSelections}`（按当前平台替换合并，保留其它货盘项）。
- 关键回调锚点：`onDecision`（决策后刷新 `workflow.counts()` 与 `warehouses.list`）、`onReturnCandidate={returnSelectionToCandidates}`（打回/返回候选）、`onOpen`（在采集浏览器打开商品 `sourceUrl`）、`joinSupply`、`sourceTextFor`、`operator`（操作人标识）。
- 规则键：`COLLECT_PAGE_RULE_PAGES.comparison = 'collect-selection'`；与 `sourcing`（`collect-comparison`）严格区分，两个页面名相近但职责不同。

## 2. 流程框架与上下游衔接

- 上游入口：采集候选（`ozon`）导入优选（`importCandidate` → `selections.import`）、AI比价页（`sourcing`）加入优选或优选晋升（`comparisons.promote`），写入后跳转或汇聚到 `page='comparison'`。优选记录带来源区域（`sourceArea: 'SUPPLY'` 或 `'MARKET'`）与类目信息（`inferCatalog` 推断类目）。
- 优选决策链路：工作区对单条或批量优选记录提交决策（IPC `selection:decide`），主进程经 `SharedWorkflowCoordinator` 服务端先写：请求 `POST /api/collection/selections/:id/decision`（带 `accessToken` 与组织上下文），成功后刷新共享缓存与本地状态，并触发 `onDecision` 回调重拉流程计数（`workflow.counts`）和仓库列表（`warehouses.list`）。
- 决策与正式入库的关系：`decision === 'APPROVED'` 的记录是后续正式入库页（非供应链类型仓 `MarketOpportunityWarehouse` 等按 `decision === 'APPROVED'` 过滤 `warehouseSelectionItems`）的数据来源；供应链正式入库（`SupplyWarehouseWorkspace`）则读取正式仓库产品 `warehouseProducts`。不得让未通过决策的记录流入下游已批准集合。
- 返回候选链路：优选记录可退回采集候选——`returnSelectionToCandidates` 调 `window.desktop.selections.returnToCandidates`（IPC `selection:return-to-candidates`）→ `SharedWorkflowCoordinator.returnSelection` → 服务端 `DELETE /api/collection/selections/:id`；成功后从 `selectionItems` 移除该项并刷新流程计数，失败时提示「返回AI候选失败」（保留具体原因）。
- 跨页跳转与错误引导：打开原商品 `onOpen` 跳 `page='tasks'` 并用采集浏览器打开 `sourceUrl`（`platformCode === '1688'` 打开 1688 平台上下文，`'OZON'` 打开 `ozon` 平台上下文，其余走 `'web'`）；顶部错误提示 `error` 中包含「货盘仓库」字样时，额外渲染「去正式入库处理 →」按钮，点击 `setError(''); setPage('review')` 跳正式入库处理。
- 与下游规则页边界：正式入库对应 `review`（规则 `collect-review`）；打回/返回候选后记录重新出现在候选侧口径（候选排除键随优选删除解除）；`selection:import` 与 `selection:decide` 均要求记录可在服务端按组织定位。

## 3. 硬门禁与禁止事项

- 服务端先写铁律：优选导入、决策与返回候选都必须经 `window.desktop.selections.*` → `SharedWorkflowCoordinator` 写服务端 REST 端点（`/api/collection/selections/import`、`/api/collection/selections/:id/decision`、`DELETE /api/collection/selections/:id`），携带有效 `accessToken`；禁止改为先写本地 SQLite 再异步补同步（会造成成员间状态漂移与重启后假丢失）。写成功后的 `refresh` 若失败不得把已成功的写反向回滚或报成写失败。
- 读回退边界：读取优选列表（`/api/collection/selections`）在失败且非 401 时可回退 `readWorkflowCache` 本地缓存；401（未认证/会话失效）不得静默用旧缓存冒充登录有效状态，须走会话失效处理。UI 不得把缓存快照当作已获服务端确认的最新决策结果。
- `mergeWarehouseSelections` 合并边界：`onItemsChange` 只能按当前 `activeWarehouse`/平台维度替换本平台条目并保留其它平台条目，不得用单平台子集直接覆盖整个 `selectionItems` 数组（会误删其它货盘的优选记录）。
- 打回候选失败保护：`returnSelectionToCandidates` 必须在服务端 DELETE 成功后才从 `selectionItems` 移除；捕获异常时保留该条优选记录并抛出/提示可读错误（兜底文案「返回AI候选失败」，同时剥离 Electron `Error invoking remote method ...` 包装前缀）。
- 决策状态口径：代码内决策枚举为 `PENDING`、`APPROVED` 等既定字面量，新增或改名决策状态必须同步服务端契约、`SharedWorkflowCoordinator`、类型定义与正式入库过滤条件，禁止渲染层自造字符串状态（如 `'approved'` 小写混用）。
- 「去正式入库处理 →」引导条件依赖 `error.includes('货盘仓库')`：修改相关错误文案时须同步评估该判断，避免文案改写后引导按钮永远不出现或普通网络错误误触发跳页。

## 4. 错误文案与持久化边界

- 固定/兜底错误文案：「返回AI候选失败」（`onReturnCandidate` 抛错兜底）；错误展示前统一清理 `Error invoking remote method '<channel>': Error:` 前缀，保证弹窗/横幅只显示业务原因；包含「货盘仓库」的错误附带「去正式入库处理 →」跳转按钮。
- 优选数据持久化在服务端组织级库表（经 `/api/collection/selections` 系列接口读写），本地工作流缓存（`readWorkflowCache`）与本地 `selectionItems` state 只是镜像；应用重启或切换成员后须重新向服务端拉取当前组织优选数据，不得依赖渲染层内存保留审核结论。
- 类目兜底约定：导入优选时若三级类目未确定，沿用 `'待细分'` 占位（与 AI比价晋升 `tertiaryCategory: '待细分'` 一致），不得在优选页强行把 `'待细分'` 清空导致类目树过滤丢项；类目修正应在有明确类目映射来源时进行。
- 操作人信息 `operator` 与来源文案 `sourceTextFor` 用于审核追溯，展示时取自真实记录字段与当前登录态，禁止硬编码为某个固定成员姓名。
