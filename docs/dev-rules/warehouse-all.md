# 开发规则：货盘仓库 → 全部产品

> pageKey：`warehouse-all`　对应文件：`docs/dev-rules/warehouse-all.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

1. **页签与默认态**：「货盘仓库」（`page='ai-hub-warehouse'`，`scope='warehouse'`）9 个 tab 中第 2 个「全部产品」，展示总货盘已存放商品全集，支持按「是否已加入我的货盘」筛选与加入/移出个人货盘。它是组件初始挂载默认 `hubTab`（`useState<HubTab>('全部产品')`），`subTab` 为 `'全部产品'`。
2. **渲染与过滤锚点**：`src/renderer/erp/PalletWarehousePage.tsx` 中 `isAllWarehouse = scope === 'warehouse' && hubTab === '全部产品'`；过滤逻辑在 `visible` 的 `scope === 'warehouse' && hubTab === '全部产品'` 分支；工具栏会员筛选按钮组在 `{isAllWarehouse && ... membership-status-filter}`；卡片共用 `renderStoredCard(item)` 非 `delisted` 分支。
3. **规则键接线**：`hubTab` 经 `onDevRuleTabChange(hubTab)` 上报 `App.tsx` 的 `warehouseRuleTab`（由 `ai-hub-warehouse` 实例的 `setWarehouseRuleTab` 写入），映射 `WAREHOUSE_TAB_RULE_PAGES['全部产品'] = 'warehouse-all'`。
4. **与我的货盘区分**：须与「我的货盘 → 全部产品」（`page='ai-hub-my-pallet'`、`myPalletRuleTab`、`my-pallet-all`）严格区分：虽同为 `subTab='全部产品'`，但 `page`、规则 key 与业务动作完全不同。
5. **通用布局锚点**：顶部 `.selection-module-nav.warehouse-flow-nav`（9 个 tab 按 `HUB_TABS` 顺序渲染，另有「栏目首页」按钮 `section-home-entry`），左侧产品目录库 `.catalog-panel`（可折叠，`usePanelCollapse('pallet-catalog')`），右侧 `.candidate-catalog-main` 工具栏、摘要、横幅区与 `.product-grid`。

## 2. 流程框架与上下游衔接

1. **数据源与入选集**：总货盘商品来自 `reloadItems()` 的 `window.desktop.pallet.list(orgId, token)`（经 `runWithSessionRetry` 调服务端正式仓 ACTIVE 回源物化本机缓存后返回，同时写入 `items` 与 `masterItems`；离线回落本机缓存）；个人货盘入选 ID 集 `myPalletIds` 来自 `window.desktop.myPallet.ids()`（挂载时拉取，加入/移出后由 `syncMyPallet` 用返回 list 的 `warehouseProductId` 重建 `Set`）。在 `warehouse` 作用域 `syncMyPallet` **不会**覆盖 `items`，总货盘全集不因加入个人货盘而减少（跨机回源补充见第 5 节）。
flowchart LR
  A["拉取总货盘与入选 ID"] --> B["目录与关键词过滤"]
  B --> C["叠加会员状态筛选"]
  C --> D["渲染仓库商品卡片"]
6. **退回入库处理**：② `canEdit`（App 的 `erpCanEdit`）为真时额外显示「退回入库处理」→ `returnPalletItem` → App `onReturn`（`window.desktop.inbound.return(sharedOrgId, item.warehouseProductId, token)`）由服务端把该正式仓商品退回共享入库处理队列并 `ARCHIVED` 正式仓行 → `reloadItems()`；**无 confirm 弹窗**。
  D --> F{"是否有编辑权限"}
  F -->|有| G["可退回入库处理"]
  F -->|无| H["隐藏总货盘变更按钮"]
```

1. **数据源与入选集**：总货盘商品来自 `reloadItems()` 的 `window.desktop.pallet.list()`（同时写入 `items` 与 `masterItems`）；个人货盘入选 ID 集 `myPalletIds` 来自 `window.desktop.myPallet.ids()`（挂载时拉取，加入/移出后由 `syncMyPallet` 用返回 list 的 `warehouseProductId` 重建 `Set`）。在 `warehouse` 作用域 `syncMyPallet` **不会**覆盖 `items`，总货盘全集不因加入个人货盘而减少（跨机回源补充见第 5 节）。
2. **过滤链顺序**：`visible` 按序叠加：① `hubTab` 只认 `全部产品`/`新品速递`（本 tab 走 `items` 原序）；② 左侧目录树 `selected` 匹配 `item.category` / `item.subcategory` / `item.tertiaryCategory`（`selected !== 'ALL'` 时三者任一相等即保留，目录归一例外见第 7 节）；③ 搜索词 `query.trim().toLocaleLowerCase()` 匹配 `${item.title} ${item.itemCode}`；④ `membershipFilter`（`ADDED` 要求 `myPalletIds.has(warehouseProductId)`，`NOT_ADDED` 要求不在其中，`ALL` 不过滤）。
3. **会员筛选交互**：`membership-status-filter` 三项为 `ALL`「全部货源」、`ADDED`「已加入货盘」、`NOT_ADDED`「未加入货盘」（按钮带 `aria-pressed`）；点击 `setMembershipFilter(filter.key)` 并清空 `checkedKeys`。切换其它 tab 再回来 `membershipFilter` 内存值保留（未随 tab 重置），但只对 `全部产品` 生效。
4. **工具栏精简口径**：搜索框 placeholder 为 `'搜索商品、ID'`，采用紧凑类 `pallet-toolbar inbound-toolbar-compact warehouse-toolbar-compact`，不渲染 `batchId`/`status` 下拉，也不渲染 `toolbarSummary`（`isAllWarehouse` 守卫排除）。
5. **加入与移出个人货盘**：①「加入我的货盘」调 `addToMyPallet([warehouseProductId])` → `window.desktop.myPallet.add` → `syncMyPallet`；已加入时显示 `已加入`（类 `my-pallet-added`，title `点击移出我的货盘`），点击调 `removeFromMyPallet` 并弹成功横幅 `已打回货盘仓库待选：${warehouseProductIds.length} 个产品已移出我的货盘，可在货盘仓库·全部产品重新加入`。**这只是移出个人我的货盘**，商品仍留总货盘，文案「打回」不等于从总货盘删除。
6. **退回入库处理**：② `canEdit`（App 的 `erpCanEdit`）为真时额外显示「退回入库处理」→ `returnPalletItem` → App `onReturn`（`window.desktop.inbound.return(sharedOrgId, item.warehouseProductId, token)`）→ `reloadItems()`；**无 confirm 弹窗**，且只刷新存放 `items` 不立即重拉 `inboundItems`（下次进入入库处理同步后可见）。
7. **图文档案与下载门禁**：`warehouses.downloads()` 生效 tab 列表含 `'全部产品'`。只有 `status === 'DOWNLOADED'` 的档案才生成 `downloadId` 让主图和「查看页面」可点（`window.desktop.warehouses.openDownload`），否则主图按钮 `onClick` 为 `undefined`。
8. **核心词补跑**：核心词补跑 effect 生效 tab 含 `'全部产品'`；对缺 `coreTermZh` 且缺 `coreTermEn` 的 `warehouseProductId` 每次最多补 10 个（`coreTermsAttempted` ref 去重防死循环），调 `window.desktop.pallet.coreTerms` 回填并合并进各列表。

## 3. 硬门禁与禁止事项

1. **作用域与 state 隔离**：仓库实例绝不能误传 `scope='mine'` 的动作（如「送eBay」「移除」或 `sentFilter` 抄送筛选），仓库卡保持「加入我的货盘/已加入」+「退回入库处理」（仅 `canEdit`）。`App.tsx` 仓库与我的货盘两个 `PalletWarehousePage` 实例的 `onDevRuleTabChange` 必须分别接 `setWarehouseRuleTab` 与 `setMyPalletRuleTab`，严禁合并共用 state 导致规则串台。
2. **切 tab 重置契约**：点 9 个 tab 按钮或「栏目首页」按钮统一执行 `setBatchMode(false)`、`setCheckedKeys(new Set())`、`setActiveInboundId('')`、`setManualPick(null)`。「栏目首页」在 warehouse 作用域取 `hubTabsForScope('warehouse')[0]` 即 **`'入库处理'`**（不是初始 `'全部产品'`），改跳转目标属交互变更须先确认。
3. **批量与两套 ID**：批量条仓库分支「加入我的货盘」调 `addToMyPallet(checkedWarehouseIds())`（内部把 `item.id` 映射成 `warehouseProductId`）；`canEdit` 才显示的 danger「删除已选」调 `removeItems([...checkedKeys])`（传卡片 `item.id` 集，内部映射出 `warehouseProductId` 后逐个调服务端 `inbound.return(orgId, wpId, token)` 退回入库处理，不再调 `pallet.remove` 做本机软删）。两者均 `disabled={!checkedKeys.size}`，且 `removeItems` 与 `returnPalletItem` **无 window.confirm**。不得把卡片 `item.id`（存放行主键）与 `warehouseProductId`（正式仓产品编号）混用；改确认弹窗或改语义须先经用户确认并同步规则。
4. **权限边界区分**：`加入我的货盘` / 点 `已加入` 移出只改个人入选关系（`window.desktop.myPallet.*`），**不要求** `canEdit`、按钮不加 `disabled={!canEdit}`；`退回入库处理`、`删除已选`（移出总货盘）属总货盘变更，必须继续受 `canEdit`（及主进程权限）约束。
5. **目录计数同步**：`catalogTree = buildCatalogTree(masterItems)`，`countCategory`/`countSubcategory` 按 `items` 过滤计数（目录口径更新见第 7 节）。`removeItems` 在退回循环完成后调 `reloadItems()` 统一刷新 `items`、`masterItems` 并清空 `checkedKeys`，避免目录节点还在但卡片消失的半截状态。
6. **目录树点击行为**：非手动分类态点一级类目切 `selected` 并展开/收起，点二级设 `selected` 与 `selectedSubcategory`（可能弹出三级浮层 `tertiaryOptions`），点三级设 `selected` 并收起浮层；「全部产品」按钮（`catalog-all`）重置 `selected='ALL'` 与 `selectedSubcategory=''`。手动分类 `manualPick` 期间树点击只写草稿不得改筛选（「待分目录」特例见第 7 节）。

## 4. 错误文案与持久化边界

1. **错误与重试链路**：加载失败走 `reloadItems().catch(reason => failNotice(reason, '货盘仓库加载', retryLoad))`；下架无关但核心词失败另设 `notice`。`failNotice(reason, context, retry?)` 统一用 `describeDesktopError` 生成中文全文写入 `notice` 并清空 `inboundOk`；带 `retry`（如 `retryLoad`）时横幅右侧渲染「重试」，点击执行 `noticeRetry()`（重拉 `pallet.list` 与 `myPallet.ids()`）。`removeItems`/`addToMyPallet`/`returnPalletItem` 失败分别以 `'删除'`、`'加入我的货盘'`、`'退回入库处理'` 为 context 调 `failNotice`（无重试按钮时 `noticeRetry` 为 null）。
2. **仓库空态文案**：`visible.length === 0` 显示 `<h2>暂无货盘商品</h2>` 与 `<p>当前栏目或筛选条件下没有商品。产品经优选通过或“入库处理”确认后转入这里。</p>`，**严禁**错用 mine 作用域 `暂无我的货盘产品` / 「到「货盘仓库」在产品卡点击「加入我的货盘」…」说明（本页本身就是货盘仓库）。
3. **成功与徽标文案**：移出个人货盘成功 `okNotice` 为 ``已打回货盘仓库待选：${n} 个产品已移出我的货盘，可在货盘仓库·全部产品重新加入``，并同时 `setNotice(''); setNoticeRetry(null)`；`加入我的货盘` 当前**没有**成功横幅（只更新 `myPalletIds` 使按钮变 `已加入`），不得谎报不存在的 toast。
4. **评分与缺省展示**：评分徽标按 `gigaIndex ?? score` 四舍五入显示 `${Math.round(scoreValue)}分 · ${grade}级`（≥80 `A`、≥65 `B`、其余 `C`），无分显示 `'待评分'`；价格空显示 `'价格待核验'`，库存/物流/预估总额缺值显示 `'待补采'`，中文/英文产品缺值显示 `'—'`（地区缺省展示受第 6 节补充约束）。
5. **持久化真值源**：总货盘存放以服务端正式仓 `ACTIVE` 产品为唯一真源（`pallet.list` 回源物化本机缓存、`inbound.return` 服务端退回），本机 `pallet_warehouse_items` 只是缓存镜像；个人入选关系按本机 `myPallet` 与服务端 `member_pallet_items` 同账号同步（异账号隔离），核心商品词经 `pallet.coreTerms` 落库。渲染层 `items`、`myPalletIds`、`membershipFilter`、`query`、`checkedKeys` 均为内存态，刷新/重启以重新拉取为准，禁止用 `localStorage` 伪造已加入或已删除状态（跨机回源对齐见第 5 节）。
6. **停留刷新边界**：`App.tsx` 在 `page` 为 `'ai-hub-warehouse'` 或 `'ai-hub-my-pallet'` 时另有 30 秒定时器刷新 `ebaySentPalletIds`，但只用于 mine 卡片 `已送eBay` 展示，仓库卡不读它；总货盘 `items` 只在挂载（`scope` 变化）、确认入库、退回、重试时重新拉取（回源触发仍走 `reloadItems`），不要误以为有定时全量刷新。

## 5. 跨机正式仓回源与本机存放缓存（对第 2、4 节旧条的例外与补充）

1. **适用场景**：货盘仓库「全部产品」及 mine 作用域 `reloadItems` 拉取总货盘、主进程 `pallet:list` 收到 `orgId` 与 `accessToken` 时；无 token 的旧调用仍只读本机 SQLite 缓存。
2. **服务端回源物化**：渲染层经 `runWithSessionRetry` 调 `pallet.list(orgId, token)`。主进程有 `orgId` 与 `accessToken` 时先并行拉服务端组织共享正式仓 `listWarehouse`（对应 `GET /api/collection/warehouse/products`，只返回 `status='ACTIVE'` 行）与入库队列 `listInbound`，经 `syncWarehousePalletFromServer` 与 `syncInboundCache` 物化本机 `pallet_warehouse_items` 与 `inbound_processing_items` 缓存后再返回 `listPalletItems()`。
3. **回源读写边界**：断网或服务端不可达时静默回落本机缓存，不得清空已展示卡片；回源过程只写本机 SQLite 缓存，不写服务端库。
4. **组织共享 ACTIVE 全集对齐（替换旧本机软删墓碑保留口径）**：正式仓是组织共享真源，`syncWarehousePalletFromServer` 对服务端返回的 ACTIVE 商品执行 upsert 并复位 `local_removed=0`（本机历史软删标记不再遮挡共享 ACTIVE 商品），同时把不在本次 ACTIVE `warehouseProductId` 全集内的本机存放行标记 `local_removed=1` 移出列表（服务端清空 ACTIVE 时本机存放列表同步清空）。这样甲机或乙机的本机旧软删状态都不会造成成员间正式仓列表不一致；上述对齐只作用于存放缓存表，不物理删除 `my_pallet_items` 个人入选关联行（已不在正式仓的行因关联不到主数据而不在卡片显示）。
5. **「删除已选」改走服务端退回**：`removeItems` 不再用 `pallet.remove` 做本机私有软删，而是把勾选行 `item.id` 映射为 `warehouseProductId` 后逐个调 `inbound.return(orgId, wpId, token)`（服务端写 `ARCHIVED` 退回共享入库队列，主进程 `requireInboundEditPermission` 与服务端 `erp.warehouse.edit` 双重校验，本机删除对应存放缓存行），随后 `reloadItems()` 与服务端真源对齐。个人入选关系 `my_pallet_items`（及服务端 `member_pallet_items`）为成员独享、同账号跨机同步，仓库作用域只增删个人入选不删除总货盘。

## 6. 大健云仓地区货盘自动带出与防覆盖（对第 4 节缺省口径的补充）

1. **适用场景**：大健云仓（`warehouseCode === 'GIGACLOUD'`）商品经优选 `APPROVED` 直写（`upsertSupplyWarehouseProduct`）或货盘仓库「入库处理」确认入库队列（`confirmInboundQueue`）进入正式仓，以及总货盘卡片展示 `item.region`。
2. **默认地区自动带出**：大健云仓为单一美国仓货源，上述入库/回写链路在商品尚无 `region` 时必须自动写入 `'美国货盘'`（服务端 `defaultWarehouseRegion` / `resolveWarehouseRegion`），不得绕过入库队列与地区解析留下空 `region`；非大健云仓平台（如 1688）仍不默认写 `'美国货盘'`。
3. **手动标记与防覆盖**：商品已有非空 `region`（含正式入库页 `setRegion` 手动标记写入 `payload.region` 的值）必须优先保留；重审 APPROVED 或确认入库时 `upsertSupplyWarehouseProduct` 须以既有 payload 打底（不得从零构造抹掉 `region`、`coreTermZh`、`coreTermEn` 等共享事实），`confirmInboundQueue` 也不得让空 `snapshot.region` 覆盖已有地区。
4. **存量补标与展示**：历史存量大健云仓 `ACTIVE` 且 `region` 为空的正式仓行经一次性服务端补标后，本机经 `pallet.list` 回源物化到 `pallet_warehouse_items.region` 即显示「美国货盘」；卡片 `item.region || '—'` 缺省兜底仍保留，仅针对非大健云仓或未补标异常空值，不再把大健云仓空地区视为正常业务状态。

## 7. 目录基线收敛与待分目录虚拟桶（对第 2 节目录筛选与点击旧条的例外与补充）

1. **适用场景**：货盘仓库与我的货盘共用的 `PalletWarehousePage` 左侧产品目录库（`catalogTree`）、一级/二级计数与存放卡归类展示；一级数量基线按第 8、10 节后续扩容条款执行。
2. **原基线虚拟桶**：本节原规定一级目录固定为 `MOCK_CATEGORIES` 5 项（`汽车用品`、`汽摩及配件`、`五金工具`、`办公文化`、`居家日用品`）+ 末位 `待分目录`（`PENDING_CATEGORY`，`children: []`）；其中「固定 5 项」已被第 8 节扩为 10 项、再被第 10 节扩为 22 项取代。`buildCatalogTree` 只追加基线类目下二/三级，禁止把商品数据里的非基线 `category` 生成一级节点，「待分目录」恒在最后一项。
3. **读取态收敛**：`五金、工具`→`五金工具`、`办公、文化`→`办公文化` 经 `canonicalCatalogCategory` 别名归一；被删 8 类（汽车配件与运输、花园与户外、家具、宠物用品、家居用品与装饰、卫浴与水龙头、照明、旅行用品）及未知/空 `category` 经 `resolveCatalogCategory` 归入 `待分目录`；不得为改目录名或删目录改写商品库 `category` 原字符串或写 SQLite/服务端。
4. **筛选与计数例外**：对第 2 节 `selected` 直接匹配旧条，`visible`/`delistedVisible` 目录过滤统一走 `matchCatalogFilter(item, selected)`（一级比较先过 `canonicalCatalogCategory`，`待分目录` 命中所有 `resolveCatalogCategory` 为兜底桶的商品），计数统一走 `countCatalogCategory`/`countCatalogSubcategory`。
5. **交互与原类目行**：点「待分目录」只切筛选、不展开二级，手动分类 `manualPick` 期间点「待分目录」忽略（不得把虚拟桶名写库）；凡 `resolveCatalogCategory(item.category) === PENDING_CATEGORY` 的商品卡，在存放卡「货盘类目」行下方以 `.pending-origin-fact` 琥珀色行显示「原类目」（原始 `category / subcategory`，空则 `未填写`），不限于选中「待分目录」时才显示。

## 8. 目录基线扩至 10 个一级并对齐 1688 公开类目树（对第 7 节「固定 5 项」的例外与补充）

1. **适用场景与优先级**：约束共用 `PalletWarehousePage` 左侧产品目录库的一级登记序、二三级名称与三级 flyout 图标。本节是对第 7 节「一级目录固定为 `MOCK_CATEGORIES` 5 项」的替换性例外，但一级「10 项」数量口径随后又被第 10 节扩为「22 项」取代；第 7 节其余收敛、筛选、计数与原类目展示条款继续生效。
2. **10 项基线构成**：一级登记 10 项＝原 5 项（汽车用品、汽摩及配件、五金工具、办公文化、居家日用品）保持原序在前，其后按用户截图序追加 `服饰配件、饰品`、`运动户外`、`日用餐厨饮具`、`收纳清洁用具`、`家装建材`；「待分目录」仍恒为末位虚拟桶（现行完整序列见第 10 节）。
3. **批1 二三级真源**：新增 5 个一级的二级（37/52/10/6/35 项）与三级（合计 1746 项）名称、顺序、层级 100% 取自 1688 公开类目树快照（匿名 mtop `mtop.cbu.national.multilang.pcindex.catelist` 返回 `treeData`，无需登录），不得遗漏、改名、合并或意译；快照抓取脚本与中间清单不入库，落库真值即 `warehouseCatalogData.ts` 静态登记。
4. **批1 三级图标**：1688 类目缩略图经 `querycategories` 取 `imgUrl` 下载后本地转 96×96 白底 PNG，资产名 `cate-<cateId>.png`（与原 948 张同目录同渲染样式）；接口无图或下载失败者以 `📦` emoji 兜底，不得留空 icon 或引远程 URL。
5. **同名二级替换**：`客厅家具`、`卧室家具` 原为已删「家具」一级遗留的 mock 三级表，现被 1688「家装建材」下同名二级的三级清单整体替换（对象键全局唯一，禁止同键双表）；`电竞家具` 等其余遗留键不动。
6. **禁止改写存储与样式**：不得因扩目录改写存量商品 `category`/`subcategory`/`tertiaryCategory` 存储值或写 SQLite/服务端；不得改目录面板、绿色高亮、三级浮层的样式与交互；数据派生追加、别名归一与待分目录兜底逻辑保持第 7 节口径。

## 9. 三级 flyout 图标渲染分支兼容 Vite 内联 data URL（对第 8 节「三级图标口径」的补充）

1. **适用场景**：三级类目 flyout 图标网格（`.tertiary-icon-grid`）读取 `MOCK_TERTIARY_CATALOG` 渲染每条 `{ name, icon }` 的分支判断，对第 8 节图标口径作读取态兼容补充。
2. **三类 icon 来源**：`icon` 可能是随包 PNG 经打包器解析出的资源 URL、小图被 Vite 内联成的 `data:image/...;base64` 串，或 `📦` 等 emoji 文本。`PalletWarehousePage` 判定分支必须为 `option.icon.endsWith('.png') || option.icon.startsWith('data:image/')`——命中者按 `<img>` 渲染，其余按 emoji 文本节点渲染，不得回退只认 `.png` 而把内联图当纯文本吐出。
3. **守卫与不变边界**：本节仅约束读取态渲染兼容判定，不改样式、圆形裁切、flyout 交互与第 7、8 节其余口径；`data:image/` 前缀判定须与源码字面串一致，由 `warehouseCatalogTree.test` 源码守卫用例锁定，改动渲染表达式时同步该守卫。

## 10. 基线一级扩至 22 个并对齐 1688 批2 类目树（对第 8 节「基线 10 项」的例外与补充）

1. **适用场景**：货盘仓库与我的货盘共用 `PalletWarehousePage` 左侧产品目录库的一级登记序、二三级名称与三级 flyout 图标。
2. **22 项现行基线**：本节作为对第 8 节「一级登记为 10 项」的替换性例外，一级登记为 22 项＝第 8 节 10 项保持原序在前，其后按用户截图序追加 `家用电器`、`数码、电脑`、`家纺家饰`、`箱包皮具`、`个护/家清`、`美容护肤/彩妆`、`玩具`、`宠物及园艺`、`灯饰照明`、`电工电气`、`安全、防护`、`新能源` 共 12 项。`数码、电脑`、`安全、防护` 各为 1688 单个合并一级（非两项），「待分目录」仍恒为末位虚拟桶；第 7、8 节其余收敛、筛选、计数与原类目展示条款逐字继续生效。
3. **批2 二三级真源**：新增 12 个一级的二级（12/18/30/25/16/20/21/19/30/31/44/11，合计 277 项）与三级（合计 2729 项）名称、顺序、层级 100% 取自 1688 公开类目树权威快照（匿名 mtop `mtop.cbu.national.multilang.pcindex.catelist` 返回 `treeData`，落盘为 `target-tree-batch2.json`），不得遗漏、改名、合并或意译；快照抓取脚本与中间清单不入库，落库真值即 `warehouseCatalogData.ts` 静态登记。
4. **批2 图标与兜底数**：同第 8 节口径——缩略图经 `cate.querycategories` 取 `imgUrl` 下载转 96×96 白底 PNG，资产名 `cate-<cateId>.png`（与批1 同目录同渲染样式）；接口无图（85 项）或下载失败（2 项 http 404）合计 87 项以 `📦` emoji 兜底，不得留空 icon、引远程 URL 或在数据模块落 base64 文本串。
5. **禁止改写与旧名映射**：不得因本批扩目录改写存量商品 `category`/`subcategory`/`tertiaryCategory` 存储值或写 SQLite/服务端；旧名（照明、宠物用品、家居用品与装饰等）不映射到新一级，相关商品仍落「待分目录」；不得改目录面板、绿色高亮、三级浮层样式与读取态收敛、筛选、计数逻辑；别名归一与待分目录兜底保持第 7、8 节口径。

## 11. 商品列表分页栏与每页条数本机记忆

1. **公共分页组件**：「全部产品」卡片网格底部统一使用 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 类（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
2. **分页栏与条数**：仅在过滤结果非空时渲染，含「共 X 条 / 共 N 页」、`‹`/`›` 上下页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或跳页给完整中文提示（带「知道了」按钮）并保持当前生效值/页码、清空草稿输入。
3. **本机条数记忆**：每页条数写本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用 `ebay-library-page-size:v1`），各列表互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重读对应键值。
4. **全集与切片**：过滤后的原列表保持完整全集供计数与空态判断，仅卡片/表格行渲染切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
5. **全选当前页例外**：有商品勾选的列表「全选」只勾当前页切片、翻页保留已选、批量条显示已选总数并提供清空，文案改为「全选当前页」（或保留原入口文案并配 `aria-label`/提示明确当前页口径）。切 tab、跨筛选、跨类目切换仍按各页既有清理逻辑收敛勾选，不得把其它筛选范围不可见项误提交批量操作；本列表存储键为 `warehouse-all`。
6. **两套 ID 与清理不变**：「全选当前页」只把当前切片卡片 `item.id` 集写入 `checkedKeys`；批量「加入我的货盘」仍经 `addToMyPallet(checkedWarehouseIds())` 传 `warehouseProductId` 集，「删除已选」仍经 `removeItems([...checkedKeys])` 传 `item.id` 集给 `pallet.remove`（第 3 节 L25 两套 ID 严格区分与无 confirm 现状均不改）。切目录、切 `membershipFilter` 或切 tab 按既有逻辑清空 `checkedKeys`；分页键与搜索/会员筛选重置第 1 页。
