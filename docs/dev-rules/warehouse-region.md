# 开发规则：货盘仓库 → 地区货盘

> pageKey：`warehouse-region`　对应文件：`docs/dev-rules/warehouse-region.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：「货盘仓库」（`page='ai-hub-warehouse'`，`scope='warehouse'`）9 个 tab 中的第 3 个「地区货盘」（`hubTab = '地区货盘'`，`subTab = '地区货盘'`），按商品携带的地区字段（`item.region`，如美国货盘）分组展示总货盘已存放商品。
- 关键分支锚点（极易误判）：虽然 `'地区货盘'` **不在** `DATA_READY_TABS`（该数组仅 `['入库处理', '全部产品', '新品速递', '下架产品']`）中，但 JSX 条件链顺序为：`入库处理` → `下架产品` → **`hubTab === '地区货盘'` 专属分支** → `!DATA_READY_TABS.includes(hubTab)` 兜底占位。因为专属分支排在前面，仓库「地区货盘」渲染的是真实分组商品列表，**不是**「即将上线」占位页；修改条件链时严禁把 `!DATA_READY_TABS` 提到它前面把它变成占位。
- 代码锚点：`src/renderer/erp/PalletWarehousePage.tsx` 中 `regionGroups` / `activeRegion`（约 433–434 行）、`regionGroups.length === 0` 空态与 `{!isRegionMine && ...}` 地区切换按钮组 + `items.filter(entry => entry.region === activeRegion).map(item => renderStoredCard(item))` 网格分支。注意 `isRegionMine = scope === 'mine' && hubTab === '地区货盘'`，在货盘仓库恒为 `false`。
- 规则接线：`onDevRuleTabChange(hubTab)` 上报 `warehouseRuleTab`，`WAREHOUSE_TAB_RULE_PAGES['地区货盘'] = 'warehouse-region'`。与我的货盘同名 tab（`my-pallet-region`，`scope='mine'`）区分：我的货盘用 `isRegionMine` 走工具栏内嵌 `region-toolbar-switch` 并用 `visible`（`visible` 对 mine 地区货盘有 `item.region !== activeRegion` 过滤），货盘仓库走内容区顶部的 `inbound-status-filter` 按钮组并直接 filter `items`。

## 2. 流程框架与上下游衔接

- 数据源与分组派生：`items` 来自 `reloadItems()` 的 `window.desktop.pallet.list()`（总货盘全集，与「全部产品」同源）；`regionGroups = [...new Set(items.map(entry => entry.region).filter((region): region is string => Boolean(region)))]`（按出现顺序去重，空字符串/null/undefined 不入组）；`activeRegion = selectedRegion && regionGroups.includes(selectedRegion) ? selectedRegion : regionGroups[0] || ''`。
- 地区按钮与回退逻辑：仓库作用域只渲染一处地区按钮组（内容区内的 `{!isRegionMine && <div className="candidate-view-switch inbound-status-filter">...}`，每个按钮文案为 ``{region} `` 加 `<em>{items.filter(entry => entry.region === region).length}</em>` 计数），点击 `setSelectedRegion(region)`（注意：这里不像 mine 工具栏按钮那样清空 `checkedKeys`）。若当前 `selectedRegion` 已不在最新 `regionGroups` 中（如数据刷新后该组消失），自动回落到第一个分组 `regionGroups[0]` 展示而不报错。
- 网格过滤真实现状（重要既有口径）：`!isRegionMine` 时 `.product-grid` 直接渲染 `items.filter(entry => entry.region === activeRegion)`，**不经过 `visible`**，因此左侧目录树 `selected` 与顶部搜索词 `query` 当前都不会缩小这个网格；同时 `visible` 对 warehouse 的 `地区货盘` 返回空数组（`visible` 首行只放行 `全部产品`/`新品速递` 和 mine 的 `地区货盘`）。
- 工具栏与摘要现状：`isAllWarehouse`/`isRegionMine` 均为 false，所以工具栏类为 `pallet-toolbar`（非紧凑），渲染搜索框（placeholder `'搜索商品标题、商品ID或供应商'`）、`batchId` 下拉（只有 `ALL` 全部采集批次选项）、`status` 下拉（`ALL` 全部状态 / `SELECTED` AI已入选 / `REVIEW` 待人工复核 / `DELETED` 已删除）和「批量管理」按钮；标题行 `pallet-heading-title-row` 因非入库/非下架/非 mine 各态，标题显示为 `'全部货源 · 已存放'`（计数 `<em>` 取 `visible.length` 即为 0）。`toolbarSummary` 渲染非下架分支（`货盘商品 items.length`、`采集批次 —`、`采集方式 items.length ? 1 : 0`、`当前显示 visible.length`）。上述计数/下拉显示现状属于当前代码事实，不得写成「已完整过滤生效」。
- 卡片与上下游：卡片复用 `renderStoredCard(item)` 仓库非下架分支（无 `delisted` 参数，故不显示下架原因/时间行），按钮为「加入我的货盘/已加入」与 `canEdit` 时的「退回入库处理」，以及 `DOWNLOADED` 档案的「查看页面」。`warehouses.downloads()` 与核心商品词补跑 effect 的白名单均包含 `'地区货盘'`，进入本 tab 会正常拉取图文档案状态并补跑缺失的核心商品词（每次最多 10 个）。下游「加入我的货盘」把 `warehouseProductId` 写入个人货盘（`myPallet.add`），用户随后可在「我的货盘」查看/送 eBay。

## 3. 硬门禁与禁止事项

- 分支顺序门禁：保留 `地区货盘` 分支在 `!DATA_READY_TABS.includes(hubTab)` 之前；严禁因为 `'地区货盘'` 不在 `DATA_READY_TABS` 就把它删进兜底占位或删掉 `WAREHOUSE_TAB_RULE_PAGES['地区货盘']` 映射。
- 空态与数据真实性门禁：当 `regionGroups.length === 0` 时只展示 `'暂无地区货盘'` 空态，禁止用 `items` 第一页商品硬塞进某个默认国家分组；也不得为没有 `region` 的商品伪造 `'美国货盘'` 等默认地区标签（卡片内 `地区货盘` 字段缺值按 `'—'` 显示）。
- 地区范围与写入边界：本 tab 只做总货盘的地区分组查看、加入/移出个人货盘与退回入库处理，**不提供**修改商品 `region` 的入口（地区赋值发生在正式入库链路，如正式入库页 `onSetRegion`）；不得在本页新增只改本地内存 `item.region` 的假地区编辑按钮。若业务要求在本页改地区，必须接真实持久化接口并经用户确认后同步本规则。
- 过滤与批量已知边界（修改前必读）：当前仓库 `地区货盘` 网格不受 `query`/`selected`/`batchId`/`status` 过滤，且 `visible` 为空使批量条「全选当前结果」勾不中卡片、`已选` 计数依赖手动单卡勾选（卡片复选框在 `batchMode` 下仍渲染并写入 `checkedKeys`，点「加入我的货盘」走 `checkedWarehouseIds()` 因 `visible` 为空会得到 `[]` 而提前返回）。若用户未明确要求改造这套批量/筛选行为，保持现状如实记录；若要修，必须同时修正 `visible` 对本 tab 的计算、摘要「当前显示」与批量 ID 映射，不能只改一处造成数据错乱。
- `canEdit` 与个人动作门禁：与仓库其它存放 tab 一致，`加入我的货盘`/`已加入` 不受 `canEdit` 限制，「退回入库处理」必须 `scope === 'warehouse' && canEdit` 才渲染；切走本 tab 时沿用统一清理 `batchMode=false`、`checkedKeys` 清空、`activeInboundId=''`、`manualPick=null`。
- 作用域隔离：`PalletWarehousePage` 的 `warehouse` 与 `mine` 实例同时被 `App.tsx` 保活挂载，共享组件代码但 state 各自独立；不要把本 tab 的地区按钮组改成读取 `myPalletRuleTab` 或改动 mine 的 `region-toolbar-switch` 条件（mine 的 `isRegionMine` 分支保持原样）。

## 4. 错误文案与持久化边界

- 空态文案：无地区分组时固定渲染 `<h2>暂无地区货盘</h2>` 与 `<p>产品确认入库时携带地区货盘（如美国货盘）后，会在此按国家货盘分组展示。</p>`；不要用 `暂无货盘商品` 通用空态替换本 tab 的专属说明。
- 错误文案与横幅：初始/重试加载总货盘失败走 `failNotice(reason, '货盘仓库加载', retryLoad)`（`notice` 横幅附「重试」按钮）；核心商品词补跑部分失败只设 `notice = 核心商品词提取未完成：${reason}`（不阻断列表渲染）；加入/移出个人货盘与退回失败分别走 `failNotice` 的 `'加入我的货盘'`、`'移出我的货盘'`、`'退回入库处理'` 上下文，全部经 `describeDesktopError` 中文化，横幅统一显示在 `.candidate-catalog-main` 顶部横幅区（`erp-banner erp-banner-ok` / `erp-banner erp-banner-error`）。
- 卡片字段与缺省文案：与 `renderStoredCard` 一致——原货盘 `warehouseCode === 'GIGACLOUD' ? '大健云仓' : warehouseCode` + ` · Item Code ...`（缺 ID `'—'`）、地区货盘 `item.region || '—'`、预估总额有值时 ``${estimatedTotalText} (含物流费)``（含 `title` 提示）否则 `'待补采'`、物流费缺 `'待补采'`、可售库存取 `sellableInventory` 千分位或剥离 `salesText` 前缀后的文本（否则 `'待补采'`）、原始类目缺省 `'类目待核实'`、货盘类目缺省 `'—'`、中文/英文产品缺省 `'—'`。
- 持久化边界：分组依据 `region` 字段持久化在总货盘商品记录中（服务端/货盘存储），`selectedRegion`、搜索词 `query`、`selected` 目录筛选、`batchMode`/`checkedKeys` 均为组件内存 state，切换路由保活期间保留、应用重启后重置。`myPalletIds` 由 `myPallet.ids()` 与加入/移出接口返回值维护，不能用本地数组臆造持久化。
- 打开图文页失败提示：点击主图或「查看页面」调 `window.desktop.warehouses.openDownload(downloadId)` 失败时走 `failInbound(reason, '打开下载图文页')`，写入 `inboundNotice` 错误横幅而非静默吞掉；`downloadId` 为空（非 `DOWNLOADED`）时点击主图不发起任何调用。

## 5. 大健云仓地区自动带出对本篇「不伪造默认地区」条款的例外（对第 3、4 节的补充）

- 例外范围与依据：仅针对大健云仓（`warehouseCode === 'GIGACLOUD'`）。货盘采集采集大健云仓即归属其唯一美国仓货源，「地区货盘」字段对应平台真实仓归属，故在服务端入正式仓（优选 APPROVED 直落、`confirmInboundQueue`）自动写入 `'美国货盘'`，以及对存量大健云仓 `ACTIVE` 空 `region` 行一次性补标为 `'美国货盘'`，属于按真实平台归属带出，**不视为**第 3 节所禁止的「为没有 `region` 的商品伪造默认地区标签」。
- 其它平台与空值兜底不变：非大健云仓平台仍不得默认写入 `'美国货盘'`；所有平台 `region` 确实为空时卡片仍按 `item.region || '—'` 展示、空分组仍显示「暂无地区货盘」，本页仍不在前端本地伪造内存分组或新增本地改地区按钮。
- 手动标记优先与写入边界：第 3 节「地区赋值发生在正式入库链路，如正式入库页 `onSetRegion`」补充为「正式入库链路含自动默认带出与手动 `setRegion` 两条来源」；用户手动 `setRegion` 的标记值优先于默认值，重审 APPROVED 与确认入库不得把已有非空 `region` 覆盖回默认或空值。本页自身依然只读展示 `item.region` 分组，不直接调用 `setRegion`。

## 6. 商品列表分页栏与每页条数本机记忆
- 适用场景：货盘仓库·地区货盘卡片网格底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 勾选与全选（并存更新旧全选口径）：有商品勾选的列表「全选」只勾当前页切片、翻页保留已选、批量条显示已选总数并提供清空，全选按钮文案改为「全选当前页」（或保留原入口文案并配 `aria-label`/提示明确当前页口径）；切 tab、跨筛选、跨类目切换仍按各页既有清理逻辑收敛勾选，不得把其它筛选范围的不可见项误提交批量操作。各列表存储键：统一键 `warehouse-region`；切 `activeRegion` 清空 `checkedKeys`。
- 按第 3 节 L26 修复前提同源治理 `visible`（并存更新该已知边界段）：将仓库 `地区货盘` 分支的 `visible` 计算明确为 `items.filter(entry=>entry.region===activeRegion)`，使地区货盘卡片网格渲染、分页切片、`toolbarSummary` 摘要「当前显示」以及全选当前页与批量 `checkedWarehouseIds()` 全部基于同一个 `visible` 全集/切片，杜绝全选勾空或计数与卡片不一致；保持该分支原本不受 `query` 过滤的口径不变（如需叠加 `query` 过滤另经确认）。
