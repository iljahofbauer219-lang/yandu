# 开发规则：AI跨境（eBay平台）→ 线上产品

> pageKey：`ebay-library`　对应文件：`docs/dev-rules/ebay-library.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 页面坐标：`page === 'ebay'`，`EbayPlatformWorkspace` 内 `activeTab === 'library'`（`EbayWorkspaceTab` id `'library'`，「线上产品」页签），容器 `.ebay-library-layout`（`src/renderer/App.tsx:6023-6058`）。
- 左侧目录树：`.ebay-product-catalog`「产品目录」（副标题 `categoryWorkspace.categories.length ? 'eBay店铺目录 · ' + categorySyncedAt : '尚未同步店铺目录'`，`EbayStoreCategoryTree`），「其他筛选」含「未分类」与「缺少主图」。
- 右侧工具条与卡片：`.ebay-toolbar.ebay-toolbar-report`（搜索框、固定「在线商品」下拉、「API同步」按钮与 `.ebay-library-sync` 同步区），卡片网格 `.ebay-listing-grid` / `.ebay-market-card.ebay-online-product-card`。
- 渲染与弹窗主文件：`src/renderer/App.tsx`（`visibleListings` / `categoryMatches` / `selectedCategoryIds`、`syncStore` / `syncStoreCategories` / `openDirectoryProductSync` / `syncDirectoryProducts` / `controlDirectoryProductSync` / `closeDirectoryProductSync`、`openOriginalProduct` / `downloadLocalProduct` / `removeLocalListing`，以及「按目录增量同步」弹窗 `directoryProductSyncOpen`）。
- 数据通道：preload / IPC `window.desktop.ebay.listings`、`sync`（API 同步）、`syncCategories`、`syncDirectoryProducts`、`pendingDirectorySync`、`productSyncRuns`、`downloadLocalProduct`、`removeLocalListing`；本地媒体与图片展示辅助 `ebayDisplayImage` / `ebayDisplayPrice` / `readEbayProfitAssumptions`。

## 2. 流程框架与上下游衔接
- 事实源与范围：本页数据源为当前店铺的在线商品本地库 `listings`（`EbayListing`，由 `window.desktop.ebay.listings(storeId)` 读取）与店铺目录 `categoryWorkspace`。**本页展示已发布到 eBay 的在线商品**，与本地草稿/未上架产品区分；上游本地/优品/定时发布上架成功经 `landEbayPublishedListing`、已上架对账迁移（`migratePublished` / `reconcilePublished`）或本页同步后在此可见。
- 搜索与目录过滤（`categoryMatches` + `visibleListings`）：
  - 目录树选中普通目录时递归包含其全部子孙目录（`selectedCategoryIds` 收集当前树节点及 `parentCategoryId` 链上的后代）；`categoryId` 不在当前 `activeCategoryIds` 的行显示为「未分类」。
  - 特殊筛选项：`ALL`（全部产品，计数 `listings.length`）、`UNCLASSIFIED`（未分类：`!activeCategoryIds.has(item.categoryId)`，计数 `unclassifiedCount`）、`MISSING_IMAGE`（缺少主图：`!item.imageUrl`，计数 `imageIssues`）。
  - 搜索框 `search`（placeholder「搜索标题、SKU、Item ID」）：`trim().toLowerCase()` 后对 `title`、`sku`、`listingId` 做包含匹配，与目录筛选叠加，无额外条数截断。状态 `<select>` 当前固定只有「在线商品」一个选项，不是多状态下拉。
- 三种同步方式及门禁（工具条右侧）：
  - 「API同步」（`syncStore`）：按钮禁用条件 `!activeStore || activeStore.status !== 'CONNECTED' || Boolean(busy)`；调 `window.desktop.ebay.sync(store.id)`，成功后刷新店铺状态与 `listings` 并提示「同步完成：读取 N 个在线商品。」，失败中文报错并刷新店铺状态（可能因 session/风控转为未连接，故刷新 `refreshStores()`）。
  - 「同步目录」（`syncStoreCategories`）：按钮 `disabled={categorySyncing || ebayLogin?.status !== 'ONLINE'}`，登录在线才可点（未登录 title 提示「请先完成店铺登录」）；完成后按 diff 提示新增/改名/移动/删除或「店铺目录已是最新，共 N 个类别」。另外在 `browser` 栏目且店铺 `ONLINE` 时，若目录从未同步或距上次超过 24 小时会自动静默同步一次（每店一次去重）。
  - 「同步产品」（`openDirectoryProductSync`）：按钮 `disabled={!directoryProductCategories.length || ebayLogin?.status !== 'ONLINE'}`，其中可选目录 `directoryProductCategories = categoryWorkspace.categories.filter(c => c.status === 'ACTIVE' && c.listingCount > 0)`；点击打开「按目录增量同步」弹窗（不是 API 同步）。
- 「按目录增量同步」弹窗流程（V2：增量更新＋安全下架识别）：
  - 打开时默认勾选全部 `directoryProductCategories`，可单选或「全部有商品的目录」全选；公开店铺主页输入框默认带 `activeStore.publicStoreUrl || ''`（首次同步自动识别并保存验证，失败可手填 `https://www.ebay.com/str/…`，留空则由后端自动定位）。
  - 点「开始增量同步」调 `syncDirectoryProducts('NEW')`（`restart: true`），同步前先核登录会话并自动定位店铺主页；同步中提供「暂停同步 / 继续同步」（`PAUSE`/`RESUME`）与「取消任务」（`CANCEL`），同步中禁用目录勾选、URL 输入与关闭按钮。
  - 断点续作：存在未完成 checkpoint（`directoryProductSyncCheckpoint`）时顶部提示「发现未完成的同步任务」（已完成 x/y 个目录 · 失败 z 个）并提供「继续上次任务」（`syncDirectoryProducts('RESUME')`，带 `resumeTaskId`）；结果中有失败目录时显示「仅重试失败目录」（选中 `failedCategoryIds` 重跑 `RESUME`）。
  - 结果与历史如实展示：区分「同步完成」与「部分同步完成」，列出新增、更新、移动目录、重新上架、疑似下架、确认下架、未变化、保护优化稿与总数；变更明细最多列前 100 条；「最近同步记录」最多展示最近 5 次（`SUCCESS` 成功 / `PARTIAL` 部分完成 / 其它失败）。
- 卡片信息展示：主图（`imageUrl` 为空显示「无主图」，`onError` 回退原图一次防循环）、标题、原币价格（非 CNY/RMB 且价格 >0 时按 `readEbayProfitAssumptions(item.id).exchangeRate` 附人民币参考价）、Item ID、可售库存、店铺类目（不在当前目录树中则「未分类」）、在架状态（`item.status === 'ACTIVE' ? '在售' : '已结束'`）、更新时间（`updatedAt` 前 10 位日期）与中文标题（`translatedTitle`，缺省 `—`）。
- 卡片 `⋮` 菜单与主图入口：
  - 「原商品 ↗」与点主图（`openOriginalProduct`）：`item.viewUrl` 缺失时禁用（title「原商品链接缺失，请重新同步产品」）；点击记 `pendingOriginalProduct.current` 并 `setActiveTab('browser')` 交店铺浏览页新开标签打开（符合 `ebay-browser.md` 可见载体纪律）。
  - 「下载到本地 / 更新本地版本」（`downloadLocalProduct`）：`localProducts.some(p => p.listingId === item.listingId)` 为真显示「更新本地版本」，否则「下载到本地」。调 `window.desktop.ebay.downloadLocalProduct(activeStore.id, item.listingId)` 从 Seller Hub 读取原商品资料与图片保存本地快照 → 更新 `localProducts`（按 `id` 去重）与 `listings` → 弹 `downloadToast` 汇报版本 `V{n}`、成功/失败图片张数、完整度与缺失字段/语义回退说明。结束后若当前不在 `browser` 页则 `browser.hide()` 回收浏览器视图。
  - 「删除」（`removeLocalListing`）：见第 3 节物理删除门禁。

## 3. 硬门禁与禁止事项
- 同步按钮禁用只是前端表现，处理器内部仍须守住前置条件：`syncDirectoryProducts` 函数首行即检查 `!activeStore || directoryProductSyncing || !categoryIds.length` 直接返回（未选目录或同步进行中严禁并发重复启动）；「开始增量同步」按钮在 `directoryProductCategoryIds` 为空时禁用；`openDirectoryProductSync` 在无可用有商品目录时不开弹窗。
- 增量与安全下架边界（弹窗明示口径，不得违背）：
  - 只写入新增或变化商品，未变化行计 `unchanged`；已有 AI 优化版本的产品受独立保护（`protectedOptimizations` 计数），同步不得覆盖或冲掉优化稿事实。
  - **仅完整读取的目录才执行确认下架（`ended`）判断**：目录未完整读取时只能按证据记疑似下架（`suspectedEnded`），严禁把读取失败/截断误算成商品已下架。
  - 同步失败或部分失败如实展示 `errors` 与失败目录，不得谎报全部成功；取消/暂停/断点续作保留 checkpoint 供继续。
- 「删除」与「移除入选」严格区分（本页删除是物理删除本地线上产品记录）：
  - `removeLocalListing` 必须先弹 `window.confirm`，文案明确「确定从本地“线上产品”库彻底删除这个商品吗？…数据库记录会被物理删除，但不会结束或删除 eBay 平台上的在线刊登。之后再次采集时会作为新商品收录。」，用户取消则一个字段都不动。
  - 确认后调用 `window.desktop.ebay.removeLocalListing(activeStore.id, item.listingId)` 删除本地数据库 `listings` 记录并刷新界面（清空对应 `selectedListingId`）；**绝不调用 eBay 下架/结束刊登接口，也不删已下载到 `localProducts` 的本地产品快照**；后续再次同步或采集会把它作为新商品重新收录。
- 下载到本地 ≠ 修改线上、≠ 自动进 AI优化：`downloadLocalProduct` 只读取 Seller Hub 原商品资料建立/更新本地快照并下载图片，**不修改 eBay 线上刊登、不自动改写线上价格/图片、不自动跳过本地产品或 AI优化门禁**。下载后按钮显示「更新本地版本」是覆盖更新该本地版本（自增 `versionCount`），不是新建重复商品。
- 部分完成必须如实警示：`downloadLocalProduct` 返回存在 `failed > 0`（失败图）、`missingFields` 非空、`semanticFallback.note` 非空或 `product.status === 'INCOMPLETE'` 任一条件时，`downloadToast` 必须为 `warning`「下载部分完成：…可稍后重试更新本地版本。」，不得统一弹绿色成功掩盖缺图缺字段；全部成功才给 `success`。抛异常时同时设置 `ebayError` 与 `downloadToast`（`kind: 'error'`）。
- 跨栏目可见性解释：已下载到本地的商品如果同时存在未打回优品草稿，会被 `localStageProducts` 在「本地产品」列表过滤掉（与 `ebay-local.md` / `ebay-premium.md` 互斥口径一致，只过滤展示不删数据）；不得因此在本页报错或重复建快照。

## 4. 错误文案与持久化边界
- 报错中文可读、走 `readableError` 兜底，典型文案：「eBay商品同步失败」「eBay店铺目录同步失败」「下载本地产品失败」「删除线上产品失败」；同步目录失败时附友好诊断与动作入口（`friendlyEbayError`），不把原始英文异常栈直接甩给用户。
- 空态文案固定区分：无商品时 `selectedCategoryId === 'ALL'` 显示「暂无已上架商品」，否则「当前目录暂无商品」；描述按有无 `activeStore` 给「可切换其他目录，本页展示已发布到 eBay 的商品。」或「请先在顶部添加或选择具体店铺。」；未同步目录时左侧显示「请先在“店铺采集”中同步目录」。
- 持久化边界：`listings`（本地线上产品库）、`categoryWorkspace`（店铺目录及上次同步摘要）、增量同步 checkpoint 与同步运行历史均存后端数据库；`search`、选中目录、弹窗勾选与进度态为会话内 UI 状态。修改本页删除语义、安全下架判定或同步保护逻辑前须先经用户确认并同步更新本文件。

## 5. 跨机云同步落点与 listings/目录持久化衔接
- 本页纳入跨机云同步范围，实现与硬门禁统一遵守 `docs/dev-rules/ebay-cloud-sync.md`（改本页代码前须同读该总纲）。
- 云端落点：`listings` 与 `categoryWorkspace`（店铺目录 `EbayStoreCategory`、同步摘要）以服务端 `/api/ebay/listings`、`/api/ebay/stores/:storeId/categories/workspace`、`PUT /categories` 为跨机真源，按 `orgId` 与云端 `storeId`（`externalStoreKey` 归并后）隔离；本机 SQLite 的 `listings` 与目录表仅作本机缓存与 eBay 浏览器同步执行工作集。
- 删除与下架语义衔接：第 2/3 节安全下架判定与删除保护不变；`removeLocalListing` 等本机移除操作不得等同于删除组织共享的云端真源——本机缓存清理只清本机副本，业务性删除须调用带权限与 `baseUpdatedAt` 校验的服务端接口，且绝不自动改动 eBay 线上在架商品。目录归类变更写服务端成功后各端可见。
- 对第 4 节「均存后端数据库」的衔接：此处「后端数据库」明确指中央服务端 PostgreSQL（不再单指本机后端进程 SQLite）；本机缓存断网时可只读展示并标注最后同步时间，目录修改、同步归类写入等操作断网一律拒绝并提示联网重试。
