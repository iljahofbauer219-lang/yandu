# 开发规则：货盘采集 → 优选产品

> pageKey：`collect-selection`　对应文件：`docs/dev-rules/collect-selection.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

1. **页面定位**：货盘采集流程「优选产品」环节（在流程子导航中位于「采集候选」之后、「AI比价/正式入库」之前），对从候选导入的优选记录做审核决策（如通过优选 `APPROVED`、待定 `PENDING` 或打回候选），是进入正式入库前的审核闸门。顶层路由 `page='comparison'`（历史命名，组件为优选工作区而非比价工作区，注意不要与 `sourcing` 混淆）。
2. **代码锚点**：渲染分支在 `src/renderer/App.tsx` 的 `comparison` 分支，核心组件 `SelectionWorkspace`（定义于 `App.tsx` 内）；数据源 props `items={warehouseSelectionItems}`（按当前激活货盘 `activeWarehouse` 过滤）；变更回写 `onItemsChange={mergeWarehouseSelections}`（按当前平台替换合并，保留其它货盘项）。
3. **关键回调锚点**：`onDecision`（决策后刷新 `workflow.counts()` 与 `warehouses.list`）、`onReturnCandidate={returnSelectionToCandidates}`（打回/返回候选）、`onOpen`（在采集浏览器打开商品 `sourceUrl`）、`joinSupply`、`sourceTextFor`、`operator`（操作人标识）。
4. **规则键**：`COLLECT_PAGE_RULE_PAGES.comparison = 'collect-selection'`；与 `sourcing`（`collect-comparison`）严格区分，两个页面名相近但职责不同。

## 2. 流程框架与上下游衔接

```mermaid
flowchart LR
  A["候选导入或比价加入优选"] --> B["优选产品审核工作区"]
  B --> C{"提交审核决策"}
  C -->|通过优选 APPROVED| D["服务端直写正式仓 ACTIVE"]
  C -->|候选| E["删除优选记录并返回采集候选"]
  C -->|淘汰| F["置 REJECTED 并写入淘汰产品"]
  D --> G["正式入库页完整 6 键卡（不经入库处理）"]
```

1. **上游入口**：采集候选（`ozon`）导入优选（`importCandidate` → `selections.import`）、AI比价页（`sourcing`）加入优选或优选晋升（`comparisons.promote`），写入后跳转或汇聚到 `page='comparison'`。优选记录带来源区域（`sourceArea: 'SUPPLY'` 或 `'MARKET'`）与类目信息（`inferCatalog` 推断类目）。
2. **优选决策链路**：工作区对单条或批量优选记录提交决策（IPC `selection:decide`），主进程经 `SharedWorkflowCoordinator` 服务端先写：请求 `POST /api/collection/selections/:id/decision`（带 `accessToken` 与组织上下文），成功后刷新共享缓存与本地状态，并触发 `onDecision` 回调重拉流程计数（`workflow.counts`）和仓库列表（`warehouses.list`）。
3. **APPROVED 直写正式仓 ACTIVE（不经入库处理）**：供应链来源（`payload.sourceArea === 'SUPPLY' || payload.supplierUrl`）在服务端 `updateSelectionDecision` 收到 `decision === 'APPROVED'` 时，直接调 `upsertSupplyWarehouseProduct` 写入/更新正式仓 `ACTIVE`（保留既有 `region`、`coreTermZh`、`coreTermEn` 等 payload，GIGACLOUD 无既有地区默认 '美国货盘'），商品立即从优选页消失并出现在「正式入库」页，以完整 6 个功能键正式卡呈现，**禁止**再写入 `origin='SELECTION'` 的入库队列或要求到「入库处理」人工确认。非供应链市场仓 `MarketOpportunityWarehouse` 仍按 `decision === 'APPROVED'` 过滤 `warehouseSelectionItems` 展示。优选页列表本身按现有口径排除 `APPROVED` 与淘汰项，避免重复审核。
4. **非 APPROVED 决策与「淘汰」链路**：供应链商品决策改为非 `APPROVED`（如 `PENDING` 或淘汰调 `eliminateProduct` 触发的 `REJECTED`）时，服务端把对应 `supplyWarehouseProduct`（`selectionId` 匹配）置为 `ARCHIVED`（不硬删仓库行），并 `deleteMany` 物理清理该优选关联残留的 `PENDING` `SELECTION` 队列行（不再置 `REJECTED` 滞留队列）。点击「淘汰」走 `eliminations.eliminate` 写入服务端淘汰产品库（`eliminated_products`）并把优选置 `REJECTED`，商品从优选页消失并进入「淘汰产品」页（细则见淘汰链路规则）。
5. **「候选」返回候选链路**：点击「候选」调 `returnSelectionToCandidates` → `window.desktop.selections.returnToCandidates`（IPC `selection:return-to-candidates`）→ `SharedWorkflowCoordinator.returnSelection` → 服务端 `DELETE /api/collection/selections/:id`，服务端 `returnSelectionToCandidates` 删除优选记录（`selectionRecord.deleteMany`）并顺带 `deleteMany` 清理该 `sourceId` 的 `PENDING` `SELECTION` 残留队列行，商品从优选页消失并回到「采集候选」；成功后前端从 `selectionItems` 移除该项并刷新流程计数，失败时提示「返回AI候选失败」（保留具体原因）。
6. **跨页跳转与引导**：打开原商品 `onOpen` 跳 `page='tasks'` 并用采集浏览器打开 `sourceUrl`（`platformCode === '1688'` 打开 1688 平台上下文，`'OZON'` 打开 `ozon` 平台上下文，其余走 `'web'`；平台会话与入口差异遵循对应 `collect-platform-*` 独立规则）；顶部错误提示 `error` 中包含「货盘仓库」字样时，额外渲染「去正式入库处理 →」按钮，点击 `setError(''); setPage('review')` 跳正式入库视图（优选通过已直写正式仓 `ACTIVE` 并出现在本视图，无需到货盘仓库「入库处理」确认）。

## 3. 硬门禁与禁止事项

1. **服务端先写铁律**：优选导入、决策与返回候选都必须经 `window.desktop.selections.*` → `SharedWorkflowCoordinator` 写服务端 REST 端点（`/api/collection/selections/import`、`/api/collection/selections/:id/decision`、`DELETE /api/collection/selections/:id`），携带有效 `accessToken`；禁止改为先写本地 SQLite 再异步补同步（会造成成员间状态漂移与重启后假丢失）。写成功后的 `refresh` 若失败不得把已成功的写反向回滚或报成写失败。
2. **读回退边界**：读取优选列表（`/api/collection/selections`）在失败且非 401 时可回退 `readWorkflowCache` 本地缓存；401（未认证/会话失效）不得静默用旧缓存冒充登录有效状态，须走会话失效处理。UI 不得把缓存快照当作已获服务端确认的最新决策结果。
3. **合并边界**：`mergeWarehouseSelections` 的 `onItemsChange` 只能按当前 `activeWarehouse`/平台维度替换本平台条目并保留其它平台条目，不得用单平台子集直接覆盖整个 `selectionItems` 数组（会误删其它货盘的优选记录）。
4. **打回失败保护**：`returnSelectionToCandidates` 必须在服务端 DELETE 成功后才从 `selectionItems` 移除；捕获异常时保留该条优选记录并抛出/提示可读错误（兜底文案「返回AI候选失败」，同时剥离 Electron `Error invoking remote method ...` 包装前缀）。
5. **决策状态口径**：代码内决策枚举为 `PENDING`、`APPROVED` 等既定字面量，新增或改名决策状态必须同步服务端契约、`SharedWorkflowCoordinator`、类型定义与正式入库过滤条件，禁止渲染层自造字符串状态（如 `'approved'` 小写混用）。
6. **引导判断耦合**：「去正式入库处理 →」引导条件依赖 `error.includes('货盘仓库')`：修改相关错误文案时须同步评估该判断，避免文案改写后引导按钮永远不出现或普通网络错误误触发跳页。

## 4. 错误文案与持久化边界

1. **固定与兜底文案**：「返回AI候选失败」（`onReturnCandidate` 抛错兜底）；错误展示前统一清理 `Error invoking remote method '<channel>': Error:` 前缀，保证弹窗/横幅只显示业务原因；包含「货盘仓库」的错误附带「去正式入库处理 →」跳转按钮。
2. **持久化真值**：优选数据持久化在服务端组织级库表（经 `/api/collection/selections` 系列接口读写），本地工作流缓存（`readWorkflowCache`）与本地 `selectionItems` state 只是镜像；应用重启或切换成员后须重新向服务端拉取当前组织优选数据，不得依赖渲染层内存保留审核结论。
3. **类目兜底约定**：导入优选时若三级类目未确定，沿用 `'待细分'` 占位（与 AI比价晋升 `tertiaryCategory: '待细分'` 一致），不得在优选页强行把 `'待细分'` 清空导致类目树过滤丢项；类目修正应在有明确类目映射来源时进行。
4. **追溯字段真实**：操作人信息 `operator` 与来源文案 `sourceTextFor` 用于审核追溯，展示时取自真实记录字段与当前登录态，禁止硬编码为某个固定成员姓名。

## 5. 商品列表分页栏与每页条数本机记忆

1. **适用组件与样式**：优选产品工作区主商品列表底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
2. **分页栏组成与条数口径**：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
3. **独立本机记忆**：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
4. **全集与切片边界**：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
5. **无商品勾选列表**：不新增勾选列或批量勾选框，仅做卡片/表格行分页切片。存储键：`collect-selection`。未接数据占位页、栏目首页平台入口卡与未挂载组件不接入分页。
6. **决策链路不变**：分页只切优选卡片渲染切片，`selection:decide` 单条/批量优选决策与 `onDecision` 计数/仓库刷新链路不变。

## 6. 优选产品右侧面板滚动与分页呈现口径

1. **适用场景**：优选产品工作区（`page='comparison'`，`SelectionWorkspace`）右侧商品主面板的滚动容器、滚动条形态与分页栏呈现位置。
2. **整面板滚动**：`.selection-main` 为唯一纵向滚动容器（`overflow-y:auto; overflow-x:hidden`），使用贴面板右缘的原生滚动条；工具栏（标题/搜索/补齐按钮）、商品网格、分页栏同处一个滚动流，工具栏随内容一起滚出视野；`.selection-grid` 设 `flex:none; overflow:visible` 按内容撑高；翻页/跳页回顶沿用 `ListPaginationBar` 的 `scrollIntoView({block:'start'})` 自动滚外层容器。
3. **分页呈现**：分页栏排在商品网格之后的文档流末尾（`margin-top:12px`），滚到商品底部才可见，不得首屏常驻。
4. **不得事项**：不得让 `.selection-grid` 单独内滚（`flex:1 1 0` + `overflow:auto`）或为其定制细滚动条/隐藏上下箭头；不得把分页栏固定吸底；不得把工具栏做吸顶固定。
5. **禁止事项**：不得改动 `image-studio.css` 基础 `.list-pagination` 行与 `.selection-heading-compact` 三列 grid 字面串；布局改动须同步更新 `selectionCardActions.test.ts` 的整面板滚动守卫断言。
