# 开发规则：货盘采集 → AI比价

> pageKey：`collect-comparison`　对应文件：`docs/dev-rules/collect-comparison.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：货盘采集流程「AI比价」环节，按当前激活货盘类型提供两种不同工作区：供应链类型仓展示平台内比价/对比工作区，跨境市场仓展示市场商品与 1688 货源的比价与搜款工作区。顶层路由 `page='sourcing'`，对应规则键 `collect-comparison`（注意 page 名是 `sourcing`，规则 key 才是 `collect-comparison`）。
- 代码锚点：渲染分支在 `src/renderer/App.tsx` 的 `sourcing` 分支；内部组件 `ComparisonWorkspace`（定义于 `App.tsx` 内，非供应链仓使用）与 `SupplyPlatformComparisonWorkspace`（供应链仓 `activeWarehouseProfile.kind === 'SUPPLY'` 使用）。
- 显隐关键条件：顶部流程导航（`warehouse-flow-nav`）与页面内容块都受 `activeWarehouse !== 'GIGACLOUD'` 条件约束——`GIGACLOUD`（大健云仓）下不渲染 AI比价入口按钮，也不渲染 `sourcing` 内容区。
- 数据与回调锚点：比价记录 `comparisons`（读 `comparison:list`）、市场仓优选导入 `window.desktop.selections.import`（IPC `selection:import`）、优选晋升 `window.desktop.comparisons.promote`（IPC `comparison:promote`）、比价更新 `window.desktop.comparisons.update`（IPC `comparison:update`）。

## 2. 流程框架与上下游衔接

- 上游与定位：承接市场/供应链候选的货源对比需求。`warehouse-flow-nav` 顺序为「栏目首页 → AI采集 → 采集候选 → 优选产品 → AI比价（非 GIGACLOUD）→ 正式入库」；用户可从比价结果直接「加入优选」或「晋升优选」跳到优选产品页（`comparison`）。
- 供应链仓分支（`activeWarehouseProfile.kind === 'SUPPLY'`）：渲染 `SupplyPlatformComparisonWorkspace`，传入的 `products` 过滤条件为 `item.platformCode === activeWarehouse && !item.candidateDeletedAt && !isExcludedSupply(item)`（当前仓、未软删、未被排除）。其 `onSelection` 调 `importCandidate('SUPPLY', product)` → `window.desktop.selections.import`（服务端 `POST /api/collection/selections/import`）→ 成功后 `setPage('comparison')` 进入优选产品；失败兜底提示「加入AI选品失败」；`onCandidates` 回采集候选（`ozon`）。
- 非供应链（市场）仓分支：渲染 `ComparisonWorkspace`，主要回调与数据流：
  - `onUpdate`：更新比价记录，调 `comparisons.update`（IPC `comparison:update` → 服务端 `/api/collection/comparisons/update`）。
  - `onSearch`：1688 搜款——调用 `browser.create1688SearchUrl` 根据商品标题生成 1688 搜索 URL，跳 `page='tasks'` 并在采集浏览器打开 1688 页签（标题形如 `${title} · 1688搜款`）。
  - `onSelection`：将比价中的货源加入优选——`selections.import`（`sourceArea: 'MARKET'`，类目经 `inferCatalog` 推断，附带比价 `comparison` 信息）→ 成功后 `setPage('comparison')`。
  - `onPromote`：比价晋升优选——`comparisons.promote`（IPC `comparison:promote` → 服务端 `/api/collection/comparisons/promote`），参数含记录 `id`、推断类目与 `tertiaryCategory: '待细分'`；成功后用返回结果同步更新本地 `comparisons` 与 `selectionItems` 并刷新 `workflow.counts()`（注意此路径按既有实现就地更新，不强制 `setPage`）。
  - `onOpenMarket` / `onOpenSupply`：分别在采集浏览器打开市场原商品与 1688 供应商品详情页签。
- 数据共享架构：比价与优选列表读取经 `SharedWorkflowCoordinator`（`/api/collection/comparisons` 与 `/api/collection/selections`），写操作服务端先写并 `refresh` 本地缓存；非 401 读取失败回退本地 `readWorkflowCache`。因此本页改动须同时考虑服务端接口与本地缓存镜像一致性。

## 3. 硬门禁与禁止事项

- GIGACLOUD 排除门禁不可移除：不得为了「入口统一」给 `GIGACLOUD` 显示 AI比价按钮或在 `activeWarehouse === 'GIGACLOUD'` 时渲染 `sourcing` 内容。导航按钮与内容区两处 `activeWarehouse !== 'GIGACLOUD'` 判断必须成对保留；若其它逻辑程序化跳 `sourcing`，也需保证 GIGACLOUD 下不会渲染出错误工作区。
- 软删与已排除候选不得进入供应链比价：`SupplyPlatformComparisonWorkspace` 的 `products` 过滤（`platformCode === activeWarehouse`、`!candidateDeletedAt`、`!isExcludedSupply`）不得放宽，否则已删除或已流转出库的商品会被重复比价、重复导入优选。
- 写操作服务端先写：比价更新（`comparison:update`）、晋升（`comparison:promote`）与导入优选（`selection:import`）必须走对应 IPC → `SharedWorkflowCoordinator` 服务端 REST（带 `accessToken`）；禁止在渲染层直接改 `comparisons` state 而不调接口，或本地改完不刷新导致重进页面回退。
- `onSelection` 与 `onPromote` 路径差异不得混并：`onSelection` 走 `selections.import`（`sourceArea: 'MARKET'`）并跳 `comparison`；`onPromote` 走 `comparisons.promote` 且携带 `tertiaryCategory: '待细分'`，返回后同时更新 `comparisons` 与 `selectionItems` 并刷 `workflow.counts`。不得让两条路径共用只更新其中一个数组的逻辑（会出现比价记录消失但优选未增，或优选增了计数未刷）。
- 搜款必须走内置 1688 搜索 URL 生成器与采集浏览器：保持 `create1688SearchUrl` + `setPage('tasks')` + 采集浏览器开页签的链路，不得改为 `window.open` 系统外部浏览器而脱离采集浏览器会话与 Cookie 分区。

## 4. 错误文案与持久化边界

- 已知兜底错误文案：「加入AI选品失败」（`importCandidate` / `onSelection` 导入优选失败兜底）。所有捕获 Electron IPC 错误的展示处应剥离 `Error invoking remote method '...': Error:` 前缀，优先透传服务端返回的中文业务错误（如重复导入、会话过期、参数不合法），不裸露原始堆栈。
- 晋升（`comparisons.promote`）与导入失败时，不得提前清空比价列表或跳离 `sourcing` 让用户误以为已进优选；只有收到成功返回后才能更新 `selectionItems`、移除对应比价项（若实现移除）或执行 `setPage('comparison')`。
- 持久化边界：比价记录持久化在服务端 `/api/collection/comparisons`（本地缓存镜像供非 401 读失败兜底），优选记录持久化在 `/api/collection/selections`；本地 `comparisons` / `selectionItems` state 与缓存文件均非组织级最终事实源，成员重新登录或换机后以服务端返回为准。
- 流程计数同步：凡新增或移除优选记录（导入或晋升），必须同步刷新 `workflow.counts()`（或依赖 `SharedWorkflowCoordinator` 的统一失效刷新），保证顶部流程子导航的数量角标与优选页列表一致；刷新计数失败不阻断已成功的写操作，但需避免把计数错误显示为业务写入失败。

## 5. 商品列表分页栏与每页条数本机记忆
- 适用场景：AI比价 商品主列表底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 无商品勾选列表：不新增勾选列或批量勾选框，仅做卡片/表格行分页切片。存储键：`ComparisonWorkspace` 用 `collect-comparison:crossborder`，`SupplyPlatformComparisonWorkspace` 用 `collect-comparison:supply`。未接数据占位页、栏目首页平台入口卡与未挂载组件不接入分页。
- 只对商品主列表 `visible` 分页切片；展开行内的货源子列表（如 `record.suppliers`）跟随所属商品行一起出现/隐藏，不单独分页；空态仍按全集 `visible.length` 判断。
