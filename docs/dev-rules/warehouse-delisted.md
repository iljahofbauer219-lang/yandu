# 开发规则：货盘仓库 → 下架产品

> pageKey：`warehouse-delisted`　对应文件：`docs/dev-rules/warehouse-delisted.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：「货盘仓库」（`page='ai-hub-warehouse'`，`scope='warehouse'`）9 个 tab 中的最后一个「下架产品」（`hubTab = '下架产品'`，`subTab = '下架产品'`），展示正式入库中下架的商品及其下架原因/时间，支持图文更新、重新上架恢复与永久删除产品。属于 `DATA_READY_TABS` 已接入数据源成员。
- 代码锚点：`src/renderer/erp/PalletWarehousePage.tsx` 中 `delistedItems` state、按 `hubTab` 拉取的 `useEffect`、`delistedVisible` 过滤、JSX 的 `hubTab === '下架产品'` 分支（位于 `地区货盘` 与 `!DATA_READY_TABS` 之间），以及卡片渲染 `renderStoredCard(item, { reason: item.delistedReason, at: item.delistedAt })`（第二参 `delisted` 触发下架专属样式类与操作组）。
- 规则接线：`onDevRuleTabChange('下架产品')` 上报 App 的 `warehouseRuleTab`，`WAREHOUSE_TAB_RULE_PAGES['下架产品'] = 'warehouse-delisted'`。与「我的货盘 → 下架产品」（`my-pallet-delisted`，`subTab='下架产品'` 但 `page='ai-hub-my-pallet'`）共享同一组件分支与标题 `'下架产品 · 可恢复'`，区别在外层卡片/批量/部分工具栏条件与所属路由，修改共享 JSX 时必须同时评估两处规则。
- 数据源 IPC 锚点：下架列表 `window.desktop.warehouses.delistedPallet()`；更新 `window.desktop.warehouses.download(orgId, warehouseProductId, token)`；恢复 `window.desktop.warehouses.restore(orgId, warehouseProductId, token)`；永久删除 `window.desktop.warehouses.deleteProduct(item.warehouseProductId, token)`（注意：只传 `warehouseProductId` 不传 `orgId`）。

## 2. 流程框架与上下游衔接

- 列表加载时机：`useEffect` 监听 `[hubTab]`，仅当 `hubTab === '下架产品'` 时发起 `delistedPallet()` 请求（带 `let alive = true` 取消保护，卸载/切走后置 `if (alive)` 防写入）；失败走 `failNotice(reason, '下架产品加载', retryLoad)`。切换进本 tab 还会触发 `warehouses.downloads()`（白名单含 `'下架产品'`）与核心商品词补跑。
- 过滤口径（`delistedVisible`）：基于 `delistedItems`（非 `items`），依次过滤左侧目录树 `selected`（`category`/`subcategory`/`tertiaryCategory` 匹配）与 `query`（`${item.title} ${item.itemCode}` 小写包含）。**不读** `batchId`、`status` 下拉 state——工具栏虽然渲染 `batchId`（全部采集批次）和 `status`（全部状态/AI已入选/待人工复核/已删除）两个下拉，但它们不改变 `delistedVisible`。
- 标题、工具栏与摘要：`pallet-heading-title-row` 标题固定 `'下架产品 · 可恢复'`，`<em>` 计数 `delistedVisible.length`；工具栏类为 `'pallet-toolbar'`（仓库下 `isSecondaryMine` 为 false，非紧凑），搜索框 placeholder `'搜索商品标题、商品ID或供应商'`；`toolbarSummary` 走 `hubTab === '下架产品'` 专属三格：`已下架 delistedItems.length`、`可恢复 delistedItems.length`（当前口径与已下架数相同）、`当前显示 delistedVisible.length`。
- 下架卡字段与按钮流：`renderStoredCard` 在 `delisted` 存在时给 `<article>` 加 `delisted-product-card` 类，在公共 `<dl>` 末尾追加「下架原因」（`delisted.reason || '—'`）与「下架时间」（`delisted.at ? new Date(delisted.at).toLocaleString('zh-CN') : '—'`）两行。操作按钮区只渲染：`查看页面`（仅 `DOWNLOADED` 档案）+ 三个受 `canEdit` 控制的按钮：
  - `更新产品`（`disabled={!canEdit}`）→ `updateDelisted` 调 `warehouses.download` → 成功后 `setNotice('')` 并 `setInboundOk('「' + item.title + '」图文已更新')`（**不重新拉取列表**，只更新图文档案/提示）。
  - `重新上架`（`primary`，`disabled={!canEdit}`）→ `restoreDelisted` 调 `warehouses.restore` → `Promise.all([reloadDelisted(), reloadItems()])` 同时刷新下架列表与总货盘存放列表 → 成功 `inboundOk = '已恢复到正式入库'`。恢复后商品回到正式入库并重新进入 `pallet.list()`（「全部产品」可见）。
  - `删除产品`（`candidate-delete`，`disabled={!canEdit}`）→ `deleteDelisted` 先 `window.confirm` → 确认后 `warehouses.deleteProduct` → `reloadDelisted()` → 成功 `inboundOk = '产品已永久删除'`。注意它**没有**调用 `reloadItems()`，因为它针对的是已下架记录。

## 3. 硬门禁与禁止事项

- 删除确认铁律：`deleteDelisted` 必须保留 `if (!window.confirm('确认永久删除「...」？删除后不可恢复。')) return` 确认门禁，用户点取消时绝不调用 `warehouses.deleteProduct`；永久删除与「重新上架」「更新产品」都不可去掉 `disabled={!canEdit}` 门禁（`canEdit` 来自 App 的 `erpCanEdit`，源自 `fetchErpCapabilities().canEdit`，拉取失败回落 false）。
- 通用批量条与下架卡按钮严格区分（防误删）：本组件顶部通用 `batchMode` 批量条是按 `visible` 计算的（`visible` 对 `下架产品` 返回 `[]`），仓库分支按钮是「加入我的货盘」（`myPallet.add`）和 `canEdit` 时的「删除已选」（`removeItems` → `pallet.remove`，移出总货盘存放且当前无 confirm）；而下架卡底部三个按钮（`warehouses.download`/`restore`/`deleteProduct`）才是操作下架记录的正路。修改本 tab 时不得把批量条的 `删除已选` 接到 `warehouses.deleteProduct` 或反过来把卡片「删除产品」改成软移出货盘。
- 个人动作不误入下架卡：`renderStoredCard` 中 `delisted ? ... : <>...</>` 是互斥分支——下架卡**不渲染**「加入我的货盘/已加入」「送eBay」「退回入库处理」按钮。不得为了对齐普通卡把非下架卡按钮组塞进下架卡。
- 分支顺序与数据源门禁：`下架产品` 分支必须保留在 `!DATA_READY_TABS.includes(hubTab)` 之前；本 tab 商品列表只读 `delistedItems`（`warehouses.delistedPallet()`），禁止改成过滤 `items` 伪造下架列表；`selected` 目录树筛选只影响 `delistedVisible` 不影响顶部「已下架」总数 `delistedItems.length`。
- 切换与异步竞态保护：拉取下架列表的 effect 中 `alive` 标志与 `if (alive) setDelistedItems(list)` 不可删除，避免快速切 tab 时慢响应覆盖新 tab 数据；切 tab 时 `batchMode`、`checkedKeys`、`activeInboundId`、`manualPick` 按通用逻辑重置。
- 状态与持久化真实性：`warehouses.restore` 成功后必须等接口 resolve 并刷新列表再展示 `'已恢复到正式入库'`，失败时行数据保持原样并走 `failNotice`；禁止在点击时先乐观删除行后失败不回滚。

## 4. 错误文案与持久化边界

- 错误文案上下文（`failNotice` + `describeDesktopError`）：下架列表拉取 `'下架产品加载'`、恢复 `'恢复'`、图文更新 `'更新产品'`、永久删除 `'删除产品'`、打开图文页 `'打开下载图文页'`（走 `failInbound` 写 `inboundNotice`）。所有错误写入 `notice`（`inboundOk` 清空）并以 `${context}失败：...` 中文句式呈现；加载失败带 `noticeRetry` 时横幅右侧显示「重试」按钮。
- 成功与确认文案（逐字口径）：更新成功 ``「${item.title}」图文已更新``；恢复成功 `'已恢复到正式入库'`；永久删除成功 `'产品已永久删除'`；永久删除确认框 ``确认永久删除「${item.title}」？删除后不可恢复。``。成功动作同时执行 `setNotice('')` 清旧错误（恢复/更新/删除均如此），横幅展示位置在共享横幅区 `inboundOk`（`erp-banner-ok`）。
- 空态文案：本 tab 空列表走专属分支 `delistedVisible.length === 0` → 标题 `'暂无下架产品'`，说明 `'正式入库中下架的商品会保留原因和时间，可在此恢复为有效商品。'`，**不要**落入通用 `'暂无货盘商品'` 文案。
- 卡片缺省文案：与 `renderStoredCard` 一致（`'价格待核验'`、`'待评分'`/`分 · 级`、`'待补采'`、`'类目待核实'`、`'—'`），下架原因空值兜底 `'—'`，下架时间空值兜底 `'—'`；原货盘 `GIGACLOUD` 显示为 `'大健云仓'`。
- 持久化真值源：下架原因、下架时间与下架状态持久化在货盘/仓储存储（主进程 `warehouses.*` 背后的存储），`delistedItems` 只是服务端/主进程快照在 React 内存中的镜像；`query`、`selected`、`checkedKeys`、`batchMode` 为纯界面内存态，重启应用后以重新拉取的 `delistedPallet()` 为准。

## 5. 目录基线收敛与待分目录筛选例外（对第 2 节 `selected` 过滤旧条的例外与补充）

- 适用场景：下架产品页签 `delistedVisible` 的目录树筛选与左侧目录库渲染。
- 必须统一口径：目录过滤由直接比对 `item.category` 改为 `matchCatalogFilter(item, selected)`——一级匹配先经 `canonicalCatalogCategory` 归一（`五金、工具` 归入 `五金工具`），选「待分目录」命中 `resolveCatalogCategory(item.category) === PENDING_CATEGORY` 的下架商品；其余过滤链（`query`、不读 `batchId`/`status`）保持原口径不变。
- 禁止事项：不得因删除类目或新增「待分目录」改写商品 `category` 存储值；「待分目录」不展开二级，目录树基线与计数口径同 `warehouse-all` 第 7 节。

## 6. 商品列表分页栏与每页条数本机记忆
- 适用场景：货盘仓库·下架产品卡片网格底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 勾选与全选（并存更新旧全选口径）：有商品勾选的列表「全选」只勾当前页切片、翻页保留已选、批量条显示已选总数并提供清空，全选按钮文案改为「全选当前页」（或保留原入口文案并配 `aria-label`/提示明确当前页口径）；切 tab、跨筛选、跨类目切换仍按各页既有清理逻辑收敛勾选，不得把其它筛选范围的不可见项误提交批量操作。各列表存储键：`warehouse-delisted`。
- 修复通用批量条绑空 `visible`（并存更新第 3 节 L26 对应描述）：下架 tab 全选当前页与批量条勾选统计改为基于 `delistedVisible` 的分页切片，卡片渲染同样使用 `delistedVisible` 切片；「删除已选」按钮严格保持 `removeItems([...checkedKeys])` → `window.desktop.pallet.remove`（软移出货盘存放）且受 `canEdit` 约束，严禁改接 `warehouses.deleteProduct` 或反向混用卡片底部三个下架记录按钮。
