# 开发规则：我的货盘 → 地区货盘

> pageKey：`my-pallet-region`　对应文件：`docs/dev-rules/my-pallet-region.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：「我的货盘」二级子页签「地区货盘」，把成员个人入选货盘中带地区属性（`item.region`）的商品按地区分组展示，支持切换目标地区查看并执行与全部产品一致的卡片操作。路由 `page='ai-hub-my-pallet'`，组件内 `hubTab = '地区货盘'`（`subTab` 上报值为中文 `'地区货盘'`）。
- 代码锚点：组件 `src/renderer/erp/PalletWarehousePage.tsx`（`scope="mine"` 实例）；`visible` 计算中明确分支 `(scope === 'mine' && hubTab === '地区货盘')` 返回按 `activeRegion` 过滤后的 `regionGroups` 数据；地区分组来自 `regionGroups` 与当前选中地区 `activeRegion`。
- 规则接线：`hubTab` 经 `onDevRuleTabChange(hubTab)` 上报 App 的 `setMyPalletRuleTab`，`App.tsx` 在 `page === 'ai-hub-my-pallet'` 时把 `myPalletRuleTab` 作为 `subTab` 传入 `resolveDevRuleKey`，经 `MY_PALLET_TAB_RULE_PAGES['地区货盘']` 解析为 `'my-pallet-region'`。

## 2. 流程框架与上下游衔接

- 上游数据链路与「全部产品」相同：`items` 来自个人入选记录（`myPallet.list`）与货盘主数据合并；`item.region` 字段的上游来源是正式入库/仓库产品上的地区货盘标记（正式入库页 `handleSetRegion` 调 `warehouses.setRegion` 写入，或产品本身携带的地区货盘属性）。本页只消费地区字段做分组，不自行改写商品的 region。
- 分组与选中地区逻辑：`regionGroups` 按 `item.region` 聚合可展示地区；`activeRegion` 决定当前展示哪个地区的商品，`visible` 用 `item.region !== activeRegion` 排除非当前地区项。地区切换器/地区分组入口切换 `activeRegion` 时只影响当前视图筛选。
- 卡片操作复用：非下架卡（mine）复用统一卡片渲染——「送eBay / 发送中 / 已送eBay」（`pallet-ebay-sent` 样式与 title 不变）走 `sendToEbay` → App `myPallet.sendToEbay` → 成功跳 eBay `local`；「移除」走 `removeFromMyPallet` → `myPallet.remove`（移出个人入选关系并提示可在货盘仓库重新加入）；`canEdit` 及发送锁 `sendingIdsRef` 与全部产品一致。
- 与正式入库及地区空态衔接：若入选商品未标记 region，则不会出现在任何地区分组下（仍保留在「全部产品」中），这是数据口径而非数据丢失；无可用地区分组时页面展示空态标题「暂无地区货盘」。
- 相邻 tab 边界：切到「全部产品」对应规则 `my-pallet-all`；切到「即将到货」「下架产品」分别对应 `my-pallet-arriving` 与 `my-pallet-delisted`。切 tab 时组件统一清 `batchMode`、`checkedKeys`、`activeInboundId`、`manualPick`。

## 3. 硬门禁与禁止事项

- 分组字段严格用 `item.region`：不得改用 `warehouseCode`、平台名或国家名称猜测拼接 region（上游写的是中文地区名/地区标识时，保持与 `regionGroups` 聚合键同一字符串精确相等判断 `item.region !== activeRegion` 的口径），避免同一地区因大小写/别名拆成两组。
- 空 region 不入组、不强塞进当前地区：无 `region` 的入选商品只归「全部产品」，不得为了「看起来有数据」给它们补默认地区或混入当前 `activeRegion` 列表。
- 地区切换不重置个人入选数据：切换 `activeRegion` 只是视图筛选，禁止在切换时调用 `myPallet.remove` 或修改商品 region；批量勾选在跨地区切换或切 tab 时不得残留把其它地区的不可见项误批量移除。
- 移除与送 eBay 语义与全部产品完全一致：移除只调 `myPallet.remove` 移出个人入选，不删货盘仓库商品；送 eBay 的幂等、店铺前置校验与优品草稿 `block` 门禁全部复用主进程 `sendMyPalletToEbay`，前端不得另写绕过逻辑。
- 组件回调兼容：`onDevRuleTabChange` 保持可选带默认值（`= () => undefined`）；上报放在 `useEffect`（依赖 `[hubTab, onDevRuleTabChange]`）中，不要在 render 期间直接调用 setState 造成 React 重渲染警告或死循环。
- 不得在本 tab 伪造「添加地区标签」按钮直接写本地 region 而不走正式入库 `setRegion` 服务端接口（个人入选项本身没有独立的改地区服务端接口）。

## 4. 错误文案与持久化边界

- 空态与提示文案：无地区分组空态标题「暂无地区货盘」（保持该精确文案）；移除成功沿用 `已打回货盘仓库待选：${n} 个产品已移出我的货盘，可在货盘仓库·全部产品重新加入`；送 eBay 失败上下文「送入eBay工作台失败」及主进程原始中文门禁文案（无店铺/不在我的货盘/优品草稿未打回拦截）原样透传。
- 持久化边界：个人入选集合持久化在本机 SQLite `my-pallet` 表；`region` 字段来源于货盘主数据/服务端仓库产品的地区属性，本地只随合并查询读出。`activeRegion` 与 `sentFilter` 等筛选状态属于组件/内存视图状态，重启后不强制记忆上次选中的地区（回退到分组中的首个/默认地区属正常行为）。
- 数据刷新边界：上游正式入库页执行 `setRegion` 或打回/移除操作后回到本页时，需依赖现有重新加载/重算逻辑拿到最新 `item.region` 与入选集合；若 `activeRegion` 因商品移除而不再存在于 `regionGroups` 中，界面须回落到有效地区或「暂无地区货盘」空态，不能停留在空白无提示区域。
- 地区货盘标记失败的上游错误（「地区货盘标记失败」）发生在正式入库页，不在本页弹窗内重试；本页只做分组展示与既有卡片动作的错误呈现，不越权承担地区标记写入职责。

## 5. 同账号跨机服务端同步（并存追加，对旧条的例外）

- 例外声明（并存口径）：本节生效后，第 4 节「个人入选集合持久化在本机 SQLite `my-pallet` 表」放宽为「本机 SQLite 为缓存真源、服务端 `member_pallet_items`（按 `orgId + userId` 隔离）为同账号跨机同步真源」，旧节其余正文不动；地区筛选 `activeRegion` 仍只是本机视图状态，不随账号同步。
- 同步与隔离规则：与 `my-pallet-all.md` 第 5 节完全一致——同账号跨机合并上传、他机移除不复活、不同成员账号隔离、不新增 RBAC 权限码、无 token/离线回落本机缓存、写失败不改本地缓存；本页 `region` 分组与移除只删个人入选的语义保持不变。

## 6. 商品列表分页栏与每页条数本机记忆
- 适用场景：我的货盘·地区货盘卡片网格底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 勾选与全选（并存更新旧全选口径）：有商品勾选的列表「全选」只勾当前页切片、翻页保留已选、批量条显示已选总数并提供清空，全选按钮文案改为「全选当前页」（或保留原入口文案并配 `aria-label`/提示明确当前页口径）；切 tab、跨筛选、跨类目切换仍按各页既有清理逻辑收敛勾选，不得把其它筛选范围的不可见项误提交批量操作。各列表存储键：统一键 `my-pallet-region`；同一 `activeRegion` 内翻页保留已选。
- 与第 3 节 L24 并存约束：切换 `activeRegion`（跨地区）或切 `hubTab` 时必须清空 `checkedKeys`，杜绝把其它地区的不可见已选项一并批量移除；同一地区内翻页保留已选不属于跨地区残留。
