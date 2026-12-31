# 开发规则：货盘仓库 → 新品速递

> pageKey：`warehouse-new`　对应文件：`docs/dev-rules/warehouse-new.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：「货盘仓库」（`page='ai-hub-warehouse'`，`scope='warehouse'`）9 个 tab 中的第 4 个「新品速递」（`hubTab = '新品速递'`，`subTab = '新品速递'`），展示总货盘中最近 7 天内入库存放（`storedAt`）的商品，按存放时间倒序排列。它属于 `DATA_READY_TABS` 已接入数据源成员，不是占位页。
- 代码锚点：`src/renderer/erp/PalletWarehousePage.tsx` 中 `DATA_READY_TABS`（含 `'新品速递'`）与 `visible` 计算里的 `hubTab === '新品速递'` 分支；常量 `DAY_MS = 86400000`；渲染走通用存放网格 `{visible.map(item => renderStoredCard(item))}`（条件链末端 `!DATA_READY_TABS.includes(hubTab)` 之后的分支）。
- 规则接线：`onDevRuleTabChange('新品速递')` 经 `useEffect` 上报 `App.tsx` 的 `warehouseRuleTab`，`resolveDevRuleKey` 以 `page='ai-hub-warehouse'` + `subTab='新品速递'` 经 `WAREHOUSE_TAB_RULE_PAGES` 映射到 `warehouse-new`。注意与 mine 作用域区分：`新品速递` 在 `MINE_HIDDEN_TABS` 中，我的货盘根本不显示此 tab，因此它只属于货盘仓库。
- 页面骨架锚点：顶部 `.warehouse-flow-nav` 9 tab（当前项 `active`），左侧 `catalog-panel` 目录树（`catalogTree` 基于 `masterItems`），右侧 `pallet-toolbar` 工具栏、`toolbarSummary` 摘要、共享横幅区与 `product-grid`。

## 2. 流程框架与上下游衔接

- 数据加载与同源关系：本 tab 不单独发起「新品」专用 IPC，而是复用 `reloadItems()` 拉取的全量 `window.desktop.pallet.list()`（写入 `items` 与 `masterItems`）在前端按 `storedAt` 过滤；进入本 tab 时触发 `warehouses.downloads()`（白名单含 `'新品速递'`）加载图文下载档案与核心商品词补跑（缺中英文词的 `warehouseProductId` 每批最多 10 个调 `pallet.coreTerms` 并合并回 `items`/`masterItems`）。
- 新品窗口与排序口径（`visible` 精确逻辑）：`base = items.filter(item => Date.now() - Date.parse(item.storedAt) <= 7 * DAY_MS).sort((a, b) => Date.parse(b.storedAt) - Date.parse(a.storedAt))`——只要求 `storedAt` 距当前时间不超过 7 天（86400000ms × 7），再按 `storedAt` 解析时间戳降序排列。随后依次叠加左侧目录树 `selected`（匹配 `category`/`subcategory`/`tertiaryCategory`）与 `query`（匹配 `${item.title} ${item.itemCode}` 小写包含）过滤。注意：`membershipFilter`（全部货源/已加入/未加入筛选器）只在 `isAllWarehouse` 为真时渲染和生效，本 tab 不渲染也不按它过滤。
- 工具栏与标题真实现状（不要凭想象改文案）：标题行 `pallet-heading-title-row` 因本 tab 不满足 `入库处理`/`下架产品`/`isRegionMine`/`isAllMine`/`scope==='mine'`，标题显示 `'全部货源 · 已存放'`，右侧 `<em>` 计数为 `visible.length`（7 天新品数）。工具栏类名为普通 `'pallet-toolbar'`（非紧凑），搜索 placeholder 为 `'搜索商品标题、商品ID或供应商'`（因 `isAllWarehouse` 为 false）。
- 批次与状态下拉现状：工具栏渲染 `batchId` 下拉（仅 `<option value="ALL">全部采集批次</option>`）和 `status` 下拉（`ALL` 全部状态 / `SELECTED` AI已入选 / `REVIEW` 待人工复核 / `DELETED` 已删除），但 `visible` 计算**没有引用** `batchId` 或 `status` state——这两个下拉当前只改自身选中值，不筛商品列表。`toolbarSummary` 非下架分支显示 `货盘商品 items.length`、`采集批次 —`、`采集方式 items.length ? 1 : 0`、`当前显示 visible.length`。
- 卡片动作与下游：复用 `renderStoredCard` 非下架卡——`DOWNLOADED` 档案时主图与「查看页面」打开下载图文页；主按钮「加入我的货盘」（未加）/「已加入」（已加，点击移出个人货盘并显示打回待选成功横幅）；`canEdit` 时显示「退回入库处理」（调 `inbound.return` 退回入库队列）。点「加入我的货盘」把商品送入个人货盘（`my-pallet-all`），是本页到 eBay 营运链路的前置挑选步骤。

## 3. 硬门禁与禁止事项

- 时间窗口口径门禁：新品判定固定以 `storedAt`（入库存放时间）为准的 7 天窗口与倒序排序，禁止擅自改成 `collectedAt`（采集时间）或固定自然日零点而漏掉/混入商品；若业务明确要求调整天数或字段，需先确认再改并同步本规则与测试。
- 下拉未接过滤的诚实边界：不得在本文件中宣称 `batchId`/`status` 已过滤新品，也不得在未确认产品需求时私自给它们加过滤条件（`status` 选项值如 `SELECTED`/`REVIEW`/`DELETED` 对应的是候选审核语义，直接套到已存放货盘商品上会误清空列表）。若要实现筛选，先确认货盘商品对应的状态字段真值。
- 作用域与卡片动作门禁：保持仓库分支卡片动作（`加入我的货盘`/`已加入` 与 `canEdit` 控制的 `退回入库处理`），不得混入 mine 的「送eBay」「移除」按钮或 `sentFilter`；`退回入库处理` 和批量「删除已选」必须继续受 `canEdit` 约束，个人加入/移出不设 `canEdit` 门槛。
- 切 tab 清理与目录树：`batchMode`/`checkedKeys`/`activeInboundId`/`manualPick` 在切 tab 与点「栏目首页」（去 `HUB_TABS[0]` 即 `'入库处理'`）时必须重置；`query`、`selected`、`storedAt` 窗口以外的列表 state 沿用组件现有生命周期，不要在切换时意外清空 `items` 导致闪烁空态。
- 核心词补跑去重保护：`coreTermsAttempted` ref 用于记录已尝试过的 `warehouseProductId` 防止 effect 因依赖 `items` 变化而无限重复调用翻译/生成接口；每次渲染批次 `.slice(0, 10)` 上限与失败时 `reason` 横幅提示均须保留，失败不影响商品卡正常展示。
- 规则键稳定性：`warehouse-new` 注册项、`WAREHOUSE_TAB_RULE_PAGES['新品速递']` 与 App 的 `warehouseRuleTab` 上报链路必须保留；即使后续调整标题或筛选器，也须同步本规则文件（需用户确认修改规则）。

## 4. 错误文案与持久化边界

- 空态文案：7 天窗口内无商品或筛选后 `visible.length === 0` 时走通用存放空态（`scope === 'mine'` 为 false）：标题 `'暂无货盘商品'`，说明 `'当前栏目或筛选条件下没有商品。产品经“入库处理”审核确认后转入这里。'`。不要在未确认前擅自改成承诺「7 天内暂无新品」之类与通用分支不一致的新文案（若改需同步代码与规则）。
- 错误与横幅文案：总货盘加载失败 `failNotice(reason, '货盘仓库加载', retryLoad)` → `notice` 横幅显示 `describeDesktopError` 中文文案并带「重试」按钮；加入/移出个人货盘失败上下文分别为 `'加入我的货盘'`、`'移出我的货盘'`；退回失败上下文 `'退回入库处理'`；删除已选失败上下文 `'删除'`；核心词提取未完成的 `reason` 非空时显示 ``核心商品词提取未完成：${reason}``；打开下载图文页失败写 `inboundNotice`（context `'打开下载图文页'`）。
- 移出个人货盘成功文案：点 `已加入` 移出时 `okNotice` 显示 ``已打回货盘仓库待选：${n} 个产品已移出我的货盘，可在货盘仓库·全部产品重新加入``（横幅类 `erp-banner erp-banner-ok`）；注意新品 tab 移除后该商品仍在本页 `items` 中（`myPalletIds` 更新使按钮变回「加入我的货盘」），只是不再属于个人货盘。
- 卡片字段展示口径：与 `renderStoredCard` 一致（价格缺 `'价格待核验'`、评分缺 `'待评分'`、库存/预估总额/物流费缺 `'待补采'`、原始类目缺 `'类目待核实'`、核心商品词缺 `'—'`）；`storedAt` 不直接作为「采集时间」展示——卡片「采集时间」一行取的是 `(item.collectedAt || '').slice(0, 10) || '—'`，两者不要混淆。
- 持久化边界：新品归属完全由持久化的 `storedAt` 字段派生，不单独落库「新品表」；`warehouses.downloads()` 与 `coreTerms` 结果落主进程/服务端存储，`query`/`selected`/`batchId`/`status`/`batchMode` 等筛选与勾选 state 均为纯内存态，刷新或重启后重置。

## 5. 目录基线收敛与待分目录筛选例外（对第 2 节 `selected` 过滤旧条的例外与补充）

- 适用场景：新品速递页签 `visible` 在 7 天窗口后的目录树筛选与左侧目录库渲染。
- 必须统一口径：7 天窗口与 `storedAt` 降序逻辑不变，之后的目录过滤由直接比对 `item.category` 改为 `matchCatalogFilter(item, selected)`（旧名 `canonicalCatalogCategory` 归一、`待分目录` 命中所有非基线/空 `category` 商品），`query` 过滤不变。
- 禁止事项：不得为目录收敛改写 `category` 或 `storedAt` 存储值；目录树基线、「待分目录」钉末位且无二级、原类目提示行口径同 `warehouse-all` 第 7 节。

## 6. 商品列表分页栏与每页条数本机记忆
- 适用场景：货盘仓库·新品速递卡片网格底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 勾选与全选（并存更新旧全选口径）：有商品勾选的列表「全选」只勾当前页切片、翻页保留已选、批量条显示已选总数并提供清空，全选按钮文案改为「全选当前页」（或保留原入口文案并配 `aria-label`/提示明确当前页口径）；切 tab、跨筛选、跨类目切换仍按各页既有清理逻辑收敛勾选，不得把其它筛选范围的不可见项误提交批量操作。各列表存储键：`warehouse-new`。
- 7 天新品窗口、排序、`selected` 目录匹配与 `query` 过滤仍全部在 `visible` 计算内完成，`visible` 全集供标题 `<em>` 计数与 `toolbarSummary`「当前显示」，仅网格渲染 `visible` 的分页切片；空态与批次/状态下拉不筛选现状不变。
