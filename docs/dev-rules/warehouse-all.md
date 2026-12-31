# 开发规则：货盘仓库 → 全部产品

> pageKey：`warehouse-all`　对应文件：`docs/dev-rules/warehouse-all.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：「货盘仓库」（`page='ai-hub-warehouse'`，`scope='warehouse'`）9 个 tab 中的第 2 个「全部产品」，展示总货盘已存放商品全集，并支持按「是否已加入我的货盘」筛选与加入/移出个人货盘。它是组件初始挂载时的默认 `hubTab`（`useState<HubTab>('全部产品')`），`subTab` 为 `'全部产品'`。
- 代码锚点：`src/renderer/erp/PalletWarehousePage.tsx` 中 `isAllWarehouse = scope === 'warehouse' && hubTab === '全部产品'`；过滤逻辑在 `visible` 的 `scope === 'warehouse' && hubTab === '全部产品'` 分支；工具栏会员筛选按钮组在 `{isAllWarehouse && ... membership-status-filter}`；卡片共用 `renderStoredCard(item)` 非 `delisted` 分支。
- 规则接线：`hubTab` 经 `onDevRuleTabChange(hubTab)` 上报 `App.tsx` 的 `warehouseRuleTab`（由 `ai-hub-warehouse` 实例的 `setWarehouseRuleTab` 写入），`WAREHOUSE_TAB_RULE_PAGES['全部产品'] = 'warehouse-all'`。注意与「我的货盘 → 全部产品」（`page='ai-hub-my-pallet'`、`myPalletRuleTab`、`my-pallet-all`）严格区分：两者虽同为 `subTab='全部产品'`，但 `page` 不同、规则 key 与业务动作完全不同。
- 通用结构锚点：顶部 `.selection-module-nav.warehouse-flow-nav`（9 个 tab 按 `HUB_TABS` 顺序渲染，另有「栏目首页」按钮 `section-home-entry`），左侧产品目录库 `.catalog-panel`（可折叠，`usePanelCollapse('pallet-catalog')`），右侧 `.candidate-catalog-main` 工具栏、摘要、横幅区与 `.product-grid`。

## 2. 流程框架与上下游衔接

- 数据源与入选关系：总货盘商品来自 `reloadItems()` 的 `window.desktop.pallet.list()`（同时写入 `items` 与 `masterItems`）；个人货盘入选 ID 集 `myPalletIds` 来自 `window.desktop.myPallet.ids()`（挂载时拉取，加入/移出后由 `syncMyPallet` 用返回 list 的 `warehouseProductId` 重建 `Set`）。在 `warehouse` 作用域 `syncMyPallet` **不会**覆盖 `items`（总货盘全集不因加入个人货盘而减少）。
- `visible` 过滤链（按序叠加）：`hubTab` 只认 `全部产品`/`新品速递`（本 tab 走 `items` 原序）→ 左侧目录树 `selected` 匹配 `item.category` / `item.subcategory` / `item.tertiaryCategory`（`selected !== 'ALL'` 时三者任一相等即保留）→ 搜索词 `query.trim().toLocaleLowerCase()` 匹配 `${item.title} ${item.itemCode}` → `membershipFilter`（`ADDED` 要求 `myPalletIds.has(warehouseProductId)`，`NOT_ADDED` 要求不在其中，`ALL` 不过滤）。
- 会员筛选器交互：`membership-status-filter` 三项为 `ALL`「全部货源」、`ADDED`「已加入货盘」、`NOT_ADDED`「未加入货盘」（按钮带 `aria-pressed`）；点击时 `setMembershipFilter(filter.key)` 并清空 `checkedKeys`。切换其它 tab 再回来 `membershipFilter` 内存值保留（未随 tab 重置），但只对 `全部产品` 生效。搜索框 placeholder 为 `'搜索商品、ID'`，采用紧凑工具栏类 `pallet-toolbar inbound-toolbar-compact warehouse-toolbar-compact`，不渲染 `batchId`/`status` 下拉，也不渲染 `toolbarSummary`（`isAllWarehouse` 守卫排除）。
- 卡片动作链（仓库非下架卡）：①「加入我的货盘」调 `addToMyPallet([warehouseProductId])` → `window.desktop.myPallet.add` → `syncMyPallet`；已加入时显示 `已加入`（类 `my-pallet-added`，title `点击移出我的货盘`），点击调 `removeFromMyPallet` 并弹成功横幅 `已打回货盘仓库待选：${warehouseProductIds.length} 个产品已移出我的货盘，可在货盘仓库·全部产品重新加入`（**只是移出个人我的货盘**，商品仍留在总货盘仓库，文案里的「打回」不等于从总货盘删除）。②`canEdit`（App 的 `erpCanEdit`）为真时额外显示「退回入库处理」→ `returnPalletItem` → App `onReturn`（`window.desktop.inbound.return(sharedOrgId, item.warehouseProductId, token)`）→ `reloadItems()`，**无 confirm 弹窗**，且只刷新存放 `items` 不立即重拉 `inboundItems`（下次进入入库处理同步后可见）。
- 图文档案、下载页与核心词补跑：`warehouses.downloads()` 与核心词补跑 effect 生效的 tab 列表均含 `'全部产品'`。只有 `status === 'DOWNLOADED'` 的档案才生成 `downloadId` 让主图和「查看页面」可点（`window.desktop.warehouses.openDownload`），否则主图按钮 `onClick` 为 `undefined`。核心词补跑对缺 `coreTermZh` 且缺 `coreTermEn` 的 `warehouseProductId` 每次最多补 10 个（`coreTermsAttempted` ref 去重防死循环），调 `window.desktop.pallet.coreTerms` 回填并合并进各列表。

## 3. 硬门禁与禁止事项

- 作用域与 state 隔离门禁：仓库实例绝不能误传 `scope='mine'` 的动作（如「送eBay」「移除」或 `sentFilter` 抄送筛选），仓库卡片保持「加入我的货盘/已加入」+「退回入库处理」（仅 `canEdit`）；`App.tsx` 中仓库与我的货盘两个 `PalletWarehousePage` 实例的 `onDevRuleTabChange` 必须分别接 `setWarehouseRuleTab` 与 `setMyPalletRuleTab`，严禁合并共用同一个 state 导致切页规则串台。
- 切 tab 与栏目首页重置契约：点击 9 个 tab 按钮或「栏目首页」按钮时，统一执行 `setBatchMode(false)`、`setCheckedKeys(new Set())`、`setActiveInboundId('')`、`setManualPick(null)`；「栏目首页」在 warehouse 作用域取 `hubTabsForScope('warehouse')[0]` 即 **`'入库处理'`**（不是初始的 `'全部产品'`），改动此跳转目标属于交互变更须先确认。
- 批量操作语义与参数类型（易错）：批量条仓库分支有「加入我的货盘」（`addToMyPallet(checkedWarehouseIds())`，内部把 `item.id` 映射成 `warehouseProductId`）与 `canEdit` 才显示的 danger「删除已选」（`removeItems([...checkedKeys])`，传的是卡片 `item.id` 集给 `window.desktop.pallet.remove(ids, token)`）。两者均 `disabled={!checkedKeys.size}`，且当前 `removeItems` 与 `returnPalletItem` **无 window.confirm**。不得把 `checkedWarehouseIds()`（warehouseProductId 集）误传给 `pallet.remove`，也不得混淆两套 ID；若要加确认弹窗或改批量语义须先经用户确认并同步规则。
- 个人入选与总货盘写权限区分：`加入我的货盘` / 点 `已加入` 移出个人货盘只改个人入选关系（`window.desktop.myPallet.*`），**不要求** `canEdit`，因此按钮不加 `disabled={!canEdit}`；而 `退回入库处理`、`删除已选`（移出总货盘）属于总货盘变更，必须继续受 `canEdit`（及主进程侧权限）约束。
- 左侧目录树计数与数据一致性：`catalogTree = buildCatalogTree(masterItems)`，`countCategory`/`countSubcategory` 按 `items` 过滤计数；`removeItems` 目前只 `setItems(list)` 和清空勾选、未同步 `setMasterItems(list)`（`masterItems` 在下次 `reloadItems` 时刷新）——修改删除/退回逻辑时若要优化应同步两处列表，避免目录树节点还在但卡片已消失的半截状态。
- 目录树点击行为：非手动分类态下点一级类目切换 `selected` 并展开/收起，点二级设 `selected` 与 `selectedSubcategory`（可能弹出三级浮层 `tertiaryOptions`），点三级设 `selected` 并收起浮层；「全部产品」按钮（`catalog-all`）重置 `selected='ALL'` 与 `selectedSubcategory=''`。手动分类 `manualPick` 期间树点击只写草稿不得改筛选。

## 4. 错误文案与持久化边界

- 错误文案与重试链路：加载失败 `reloadItems().catch(reason => failNotice(reason, '货盘仓库加载', retryLoad))`，下架无关但核心词失败另设 `notice`。`failNotice(reason, context, retry?)` 统一用 `describeDesktopError` 生成中文全文写入 `notice` 并清空 `inboundOk`；带 `retry`（如 `retryLoad`）时错误横幅右侧渲染「重试」按钮，点击执行 `noticeRetry()`（重拉 `pallet.list` 与 `myPallet.ids()`）。`removeItems`/`addToMyPallet`/`returnPalletItem` 失败分别以 `'删除'`、`'加入我的货盘'`、`'退回入库处理'` 为 context 调 `failNotice`（无重试按钮时 `noticeRetry` 为 null）。
- 空态文案（仓库口径）：`visible.length === 0` 时显示 `<h2>暂无货盘商品</h2>` 与 `<p>当前栏目或筛选条件下没有商品。产品经“入库处理”审核确认后转入这里。</p>`，**严禁**错用 mine 作用域的 `暂无我的货盘产品` / 「到「货盘仓库」在产品卡点击「加入我的货盘」…」说明（本页本身就是货盘仓库）。
- 成功与状态文案：移出个人货盘成功 `okNotice` 为 ``已打回货盘仓库待选：${n} 个产品已移出我的货盘，可在货盘仓库·全部产品重新加入``，并同时 `setNotice(''); setNoticeRetry(null)`；`加入我的货盘` 当前**没有**成功横幅（只更新 `myPalletIds` 使按钮变成 `已加入`），不要谎报不存在的成功 toast。评分徽标按 `gigaIndex ?? score` 四舍五入显示 `${Math.round(scoreValue)}分 · ${grade}级`（≥80 `A`、≥65 `B`、其余 `C`），无分显示 `'待评分'`；价格空显示 `'价格待核验'`，库存/物流/预估总额缺值显示 `'待补采'`，中文/英文产品缺值显示 `'—'`。
- 持久化真值源：总货盘存放数据持久化于货盘总表（`pallet.list` / `pallet.remove` / `inbound.return`），个人入选关系持久化于 `myPallet` 存储（`myPallet.add`/`remove`/`ids`），核心商品词经 `pallet.coreTerms` 由主进程落库。渲染层 `items`、`myPalletIds`、`membershipFilter`、`query`、`checkedKeys` 均为内存态，刷新/重启后以重新拉取结果为准，禁止用 `localStorage` 伪造已加入或已删除状态。
- 页面停留刷新边界：`App.tsx` 在 `page` 为 `'ai-hub-warehouse'` 或 `'ai-hub-my-pallet'` 时另有 30 秒定时器刷新 `ebaySentPalletIds`（送 eBay 标记），但那只用于 mine 卡片的 `已送eBay` 展示，仓库卡不读它；总货盘 `items` 只在挂载（`scope` 变化）、确认入库、退回、重试时重新拉取，不要误以为有定时全量刷新。

## 5. 跨机正式仓回源与本机存放缓存（对第 2、4 节旧条的例外与补充）

- 适用场景：货盘仓库「全部产品」及 mine 作用域 `reloadItems` 拉取总货盘、主进程 `pallet:list` 收到 `orgId` 与 `accessToken` 时；无 token 的旧调用仍只读本机 SQLite。
- 服务端回源物化：第 2 节「总货盘商品来自 `window.desktop.pallet.list()`」补充为渲染层经 `runWithSessionRetry` 调 `pallet.list(orgId, token)`。主进程在有 `orgId` 与 `accessToken` 时先拉服务端组织共享正式仓 `GET /api/collection/warehouse/products`（服务端只返回 `status='ACTIVE'` 行，退回入库处理的 `ARCHIVED` 与已下架 `DELISTED` 均不在其中）与入库队列 `GET /inbound`，物化本机 `supply_warehouse_products`、 `pallet_warehouse_items` 并刷新 `inbound_processing_items` 缓存后再返回 `listPalletItems()`。断网或服务端不可达时回落本机缓存，不得清空已展示卡片；回源过程只写本机 SQLite 缓存，不写服务端库。
- 本机删除防复活墓碑：`removePalletItems` 改为置本机软删标记 `local_removed=1`（不硬删行），`listPalletItems` 过滤 `local_removed=0`，防止服务端仍为 ACTIVE 的商品在本机「删除已选」后被回源复活；`inbound:confirm` 重新确认入库必须复位 `local_removed=0` 恢复展示。
- 个人入选隔离与读取顺序：`my_pallet_items` 仍为本机个人入选关系，不得改成云端同步；mine 作用域 `reloadItems` 必须先等 `pallet.list` 回源完成再调 `myPallet.list()`，避免新库总货盘主数据未物化前把入选行关联滤空。

## 6. 大健云仓地区货盘自动带出与防覆盖（对第 4 节缺省口径的补充）

- 适用场景：大健云仓（`warehouseCode === 'GIGACLOUD'`）商品经优选 APPROVED 直落正式仓（`upsertSupplyWarehouseProduct`）、确认入库队列（`confirmInboundQueue`）或退回后再次确认进入正式仓，以及总货盘卡片展示 `item.region`。
- 必须按真实平台仓归属自动带出：大健云仓为单一美国仓货源，上述入库/回写链路在商品尚无 `region` 时必须自动写入 `'美国货盘'`（服务端 `defaultWarehouseRegion` / `resolveWarehouseRegion`），不得再因直落正式仓绕过队列而留下空 `region`；非大健云仓平台（如 1688）仍不默认写 `'美国货盘'`。
- 手动标记优先且防重审覆盖：商品已有非空 `region`（含正式入库页 `setRegion` 手动标记写入 `payload.region` 的值）必须优先保留，重审 APPROVED 或确认入库时 `upsertSupplyWarehouseProduct` 须以既有 payload 打底（不得从零构造抹掉 `region`、`coreTermZh`、`coreTermEn` 等共享事实），`confirmInboundQueue` 也不得让空 `snapshot.region` 覆盖已有地区。
- 存量补标与展示口径：历史存量大健云仓 `ACTIVE` 且 `region` 为空的正式仓行经一次性服务端补标后，本机经 `pallet.list` 回源物化到 `pallet_warehouse_items.region` 即显示「美国货盘」；卡片 `item.region || '—'` 的缺省展示兜底仍保留，仅针对非大健云仓或未补标的异常空值，不再把大健云仓空地区视为正常业务状态。

## 7. 目录基线收敛与待分目录虚拟桶（对第 2 节目录筛选与点击旧条的例外与补充）

- 适用场景：货盘仓库与我的货盘共用的 `PalletWarehousePage` 左侧产品目录库（`catalogTree`）、一级/二级计数与存放卡归类展示。
- 基线与虚拟桶（必须）：一级目录固定为 `MOCK_CATEGORIES` 5 项（`汽车用品`、`汽摩及配件`、`五金工具`、`办公文化`、`居家日用品`）+ 末位 `待分目录`（`PENDING_CATEGORY`，`children: []`）；`buildCatalogTree` 只追加基线类目下的二/三级，禁止再把商品数据里的非基线 `category` 生成一级节点，「待分目录」恒在最后一项。
- 读取态收敛（必须/不得）：`五金、工具`→`五金工具`、`办公、文化`→`办公文化` 经 `canonicalCatalogCategory` 别名归一；被删 8 类（汽车配件与运输、花园与户外、家具、宠物用品、家居用品与装饰、卫浴与水龙头、照明、旅行用品）及未知/空 `category` 经 `resolveCatalogCategory` 归入 `待分目录`；不得为改目录名或删目录改写商品库 `category` 原字符串或写 SQLite/服务端。
- 筛选与计数例外（对第 2 节 `selected` 直接匹配旧条）：`visible`/`delistedVisible` 目录过滤统一走 `matchCatalogFilter(item, selected)`（一级比较先过 `canonicalCatalogCategory`，`待分目录` 命中所有 `resolveCatalogCategory` 为兜底桶的商品），计数统一走 `countCatalogCategory`/`countCatalogSubcategory`。
- 交互与原类目展示例外（对第 2 节通用点击行为）：点「待分目录」只切换筛选、不展开二级，手动分类 `manualPick` 期间点「待分目录」忽略（不得把虚拟桶名写库）；凡 `resolveCatalogCategory(item.category) === PENDING_CATEGORY` 的商品卡，在存放卡「货盘类目」行下方以 `.pending-origin-fact` 琥珀色行显示「原类目」（原始 `category / subcategory`，空则 `未填写`），不限于选中「待分目录」时才显示。

## 8. 目录基线扩至 10 个一级并对齐 1688 公开类目树（对第 7 节「固定 5 项」的例外与补充）

- 适用场景：货盘仓库与我的货盘共用 `PalletWarehousePage` 左侧产品目录库的一级登记序、二三级名称与三级 flyout 图标。
- 基线扩容（对第 7 节「一级目录固定为 `MOCK_CATEGORIES` 5 项」的替换性例外）：一级登记为 10 项＝原 5 项（汽车用品、汽摩及配件、五金工具、办公文化、居家日用品）保持原序在前，其后按用户截图序追加 `服饰配件、饰品`、`运动户外`、`日用餐厨饮具`、`收纳清洁用具`、`家装建材`；「待分目录」仍恒为末位虚拟桶，第 7 节其余收敛、筛选、计数与原类目展示条款逐字继续生效。
- 二三级真源（必须）：新增 5 个一级的二级（37/52/10/6/35 项）与三级（合计 1746 项）名称、顺序、层级 100% 取自 1688 公开类目树快照（匿名 mtop `mtop.cbu.national.multilang.pcindex.catelist` 返回 `treeData`，无需登录），不得遗漏、改名、合并或意译；快照抓取脚本与中间清单不入库，落库真值即 `warehouseCatalogData.ts` 静态登记。
- 三级图标口径：新增三级图标为 1688 类目缩略图经 `querycategories` 取 `imgUrl` 下载后本地转 96×96 白底 PNG，资产名 `cate-<cateId>.png`（与原 948 张同目录同渲染样式）；接口无图或下载失败者以 `📦` emoji 兜底，不得留空 icon 或引远程 URL。
- 同名二级唯一真源：`客厅家具`、`卧室家具` 原为已删「家具」一级遗留的 mock 三级表，现被 1688「家装建材」下同名二级的三级清单整体替换（对象键全局唯一，禁止同键双表）；`电竞家具` 等其余遗留键不动。
- 禁止事项：不得因扩目录改写存量商品 `category`/`subcategory`/`tertiaryCategory` 存储值或写 SQLite/服务端；不得改目录面板、绿色高亮、三级浮层的样式与交互；数据派生追加、别名归一与待分目录兜底逻辑保持第 7 节口径。

## 9. 三级 flyout 图标渲染分支兼容 Vite 内联 data URL（对第 8 节「三级图标口径」的补充）

- 适用场景：三级类目 flyout 图标网格（`.tertiary-icon-grid`）读取 `MOCK_TERTIARY_CATALOG` 渲染每条 `{ name, icon }` 的分支判断。
- 渲染兼容（必须）：`icon` 既可能是随包 PNG 经打包器解析出的资源 URL、也可能是小图被 Vite 内联成的 `data:image/...;base64` 串，还可能是 `📦` 等 emoji 文本；`PalletWarehousePage` 判定分支为 `option.icon.endsWith('.png') || option.icon.startsWith('data:image/')`——命中者按 `<img>` 渲染，其余按 emoji 文本节点渲染，不得回退成只认 `.png` 单一前缀而把内联图当纯文本吐出。
- 边界：本节仅约束读取态渲染兼容判定，不改样式、圆形裁切、flyout 交互与第 7、8 节其余口径；`data:image/` 前缀判定须与源码字面串一致，由 `warehouseCatalogTree.test` 源码守卫用例锁定，改动渲染表达式时同步该守卫。

## 10. 基线一级扩至 22 个并对齐 1688 批2 类目树（对第 8 节「基线 10 项」的例外与补充）

- 适用场景：货盘仓库与我的货盘共用 `PalletWarehousePage` 左侧产品目录库的一级登记序、二三级名称与三级 flyout 图标。
- 基线扩容（对第 8 节「一级登记为 10 项」的替换性例外）：一级登记为 22 项＝第 8 节 10 项保持原序在前，其后按用户截图序追加 `家用电器`、`数码、电脑`、`家纺家饰`、`箱包皮具`、`个护/家清`、`美容护肤/彩妆`、`玩具`、`宠物及园艺`、`灯饰照明`、`电工电气`、`安全、防护`、`新能源` 共 12 项；`数码、电脑`、`安全、防护` 各为 1688 单个合并一级（非两项），「待分目录」仍恒为末位虚拟桶，第 7、8 节其余收敛、筛选、计数与原类目展示条款逐字继续生效。
- 二三级真源（必须）：新增 12 个一级的二级（12/18/30/25/16/20/21/19/30/31/44/11，合计 277 项）与三级（合计 2729 项）名称、顺序、层级 100% 取自 1688 公开类目树权威快照（匿名 mtop `mtop.cbu.national.multilang.pcindex.catelist` 返回 `treeData`，落盘为 `target-tree-batch2.json`），不得遗漏、改名、合并或意译；快照抓取脚本与中间清单不入库，落库真值即 `warehouseCatalogData.ts` 静态登记。
- 三级图标口径：新增三级图标同第 8 节口径——1688 类目缩略图经 `cate.querycategories` 取 `imgUrl` 下载后本地转 96×96 白底 PNG，资产名 `cate-<cateId>.png`（与批1 同目录同渲染样式）；接口无图（85 项）或下载失败（2 项 http 404）者合计 87 项以 `📦` emoji 兜底，不得留空 icon、引远程 URL 或在数据模块落 base64 文本串。
- 禁止事项：不得因本批扩目录改写存量商品 `category`/`subcategory`/`tertiaryCategory` 存储值或写 SQLite/服务端；旧名（照明、宠物用品、家居用品与装饰等）不映射到新一级，相关商品仍落「待分目录」；不得改目录面板、绿色高亮、三级浮层的样式与读取态收敛、筛选、计数逻辑；别名归一与待分目录兜底保持第 7、8 节口径。

## 11. 商品列表分页栏与每页条数本机记忆
- 适用场景：货盘仓库·全部产品卡片网格底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 勾选与全选（并存更新旧全选口径）：有商品勾选的列表「全选」只勾当前页切片、翻页保留已选、批量条显示已选总数并提供清空，全选按钮文案改为「全选当前页」（或保留原入口文案并配 `aria-label`/提示明确当前页口径）；切 tab、跨筛选、跨类目切换仍按各页既有清理逻辑收敛勾选，不得把其它筛选范围的不可见项误提交批量操作。各列表存储键：`warehouse-all`。
- 全选当前页只把当前切片卡片的 `item.id` 集写入 `checkedKeys`；批量「加入我的货盘」仍经 `addToMyPallet(checkedWarehouseIds())` 传 `warehouseProductId` 集，「删除已选」仍经 `removeItems([...checkedKeys])` 传 `item.id` 集给 `pallet.remove`（第 3 节 L25 两套 ID 严格区分与无 confirm 现状均不改）。切目录、切 `membershipFilter` 或切 tab 按既有逻辑清空 `checkedKeys`；分页键与搜索/会员筛选重置第 1 页。
