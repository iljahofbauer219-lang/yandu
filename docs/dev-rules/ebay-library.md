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

## 6. 线上产品列表云端缓存新鲜度门禁
- `window.desktop.ebay.listings(storeId)`（云同步 `listListings`）读取云端 ACTIVE listings 时增加新鲜度比较：本机 ACTIVE 列表非空且本机最大 `updatedAt` 晚于云端最大 `updatedAt`（或云端为空而本机非空）时，保留并返回本机列表，禁止用更旧的云端历史缓存覆盖本机；云端不更旧时才写入本机缓存并返回。
- 线上产品内容以 eBay API/后台实时同步为准：「API同步」（`syncStore` → `saveListingsFromEbay`）或目录同步从 eBay 拉到最新数据后仍同时写服务端与本机缓存，另一台电脑下次拉取即可取得较新的云端结果；云端历史遗留陈旧 listings 清理须走生产只读 diff 确认流程，不靠本机清缓存按钮冒充云端清理。

## 7. 公开店铺页风控时 Seller Hub 后台拉取与筛选门禁
- 适用场景：公开店铺页 `/str/` 触发人机验证风控，需同步线上产品或核对店铺目录在售商品时。
- 必须：遇安全验证立即停止自动重试并如实报告，不绕过验证；改走已登录的 Seller Hub `/sh/lst/active` 后台页拉取时，采信每一页前必须确认目录复选框已勾选（`input[value="storeCatIds:<catId>"]:checked`）、URL `storeCatIds` 与 `offset` 参数精确匹配目标、行数达到 `min(200, 后台筛选实时总数 - offset)`，且间隔约 1.2s 双采样的首尾 Item ID 与行数一致；后台默认排序直接不带 `sort` 参数，避免被规范化剥参。未达后台实时总数的目录必须标 `complete=false` 并在推送/对账时跳过本目录下架判断；店铺目录未覆盖的无归属在售商品不得误判为下架。
- 不得：显式拼接会被 Seller Hub 重定向剥参的 `sort` 值（如 `sort=-watchCount`、`sort=title`、`sort=-startTime`）；以未勾选筛选或仍在全店总数状态下的首屏列表充当目录商品。
- 禁止：绕过、破解 eBay 人机安全验证或 CAPTCHA；遇到风控页面强抓、强刷导致账号被限制。

## 8. 线上产品本 APP 上传口径与同步双向确认门禁
- 适用场景：线上产品「API同步」「同步目录」「同步产品」及非本 APP 历史 listings 清理；本 APP 上传认定跨机统一依赖「本 APP 上架台账」（服务端 `EbayUploadLedger` / 表 `ebay_app_upload_ledger`，按 `orgId` + 云端 `storeId` 隔离与跨机共享，接口 `GET/POST /api/ebay/stores/:storeId/upload-ledger`）。
- 本 APP 商品认定口径：以本 APP 上架台账为主真源，Item ID 精确相等为主认定、台账内非空 SKU 精确相等为交叉认定；**严禁按标题模糊/相似匹配认定本 APP 商品**。上架落位（本地产品转出、手动发布成功、调度在架命中/发布成功落位）必须同步回写台账并把该条 listing 局部 upsert 上云。云端不可达时「API同步」「同步目录」与「同步产品」下载方向一律拒绝写入并中文提示需联网读取本 APP 上架台账，不得退化为全店无差别收录。
- 三同步入口事前确认门禁与「同步产品」双方向口径（对第 2 节无确认直接同步及全店收录口径的例外替代）：
  - 「API同步」（`syncStore` → `ebay:sync` → `EbayCloudSyncService.syncListingsScopedFromEbay`）：点击后先读台账并弹 `window.confirm`（列明店铺、台账收录范围、只保留/收录本 APP 上传商品且不影响 eBay 线上刊登），取消则直接返回不设 busy；确认后仅把台账命中商品局部 upsert 到云端与本机，非本 APP 商品跳过，完成提示如实报告 API 读取总数、收录数与跳过数。
  - 「同步目录」（`syncStoreCategories`）：方向只有 eBay → APP 下载。手动点击（`automatic` 为假）必须先弹 `window.confirm`（说明只下载目录结构、不动线上刊登）再执行；后台自动调用 `syncStoreCategories(store, true)` 保持静默不弹窗，避免打断用户操作。
  - 「同步产品」（`openDirectoryProductSync`）：弹窗标题「同步产品（双方向）」，提供「eBay → APP 下载」（默认 DOWNLOAD）与「APP → eBay 上传」（UPLOAD）两个方向单选。DOWNLOAD 开始前弹确认（列明目录数、台账条数、只收录本 APP 商品并跳过非本 APP 行）后才写云端与本机；UPLOAD 确认弹窗须说明上传必须经「线上发布」既有门禁，确认后仅 `setActiveTab('publish')` 跳转「线上发布」页（或提示前往线上发布），**严禁在同步弹窗内批量直写 eBay 刊登或点最终发布**。
- 局部 upsert 替代整店全量覆盖（对第 6 节 `saveListingsFromEbay` / 云端 `/listings/sync` 先整店标 `ENDED` 再全量 upsert 口径的例外替代）：`syncListingsScopedFromEbay`、`upsertListingScopedToCloud` 与目录同步只写入本 APP 范围内的 listings，统一走服务端 `POST /stores/:storeId/listings/scoped-sync`（`upsertEbayListingsPartial`）与本机 `AppDatabase.upsertEbayListingsPartial` 局部 upsert；**不得调用旧 `saveListingsFromEbay` 或 `database.saveEbayListings`** 把非本批或非本 APP 行整店标 `ENDED`。第 6 节 `listListings` 云端/本机新鲜度比较门禁继续适用于被动拉取缓存场景。
- 目录同步下架核对范围例外（对第 2/3 节全店目录缺失下架判定的限定例外）：`syncEbayDirectoryProducts` 传入 `scopeListingIds`（全部台账 Item ID 集合）时，下架/疑似下架判定只对 `scopeListingIds` 内的 ACTIVE 行生效；非台账商品行不被本次目录同步误标 `ENDED`，台账内商品仍以目录页完整可见列表 `scan.listingIds`（未按台账预过滤的完整可见集合）判断是否页面缺失，且仅 `scan.complete === true` 的完整读取目录参与下架判定。
- 全店在售 SKU 底表补抓与第 7 节 `sort` 禁令的限定例外：清理或交叉核对前补抓在售 SKU 底表（`readEbayActiveSkuMapBackground` / `ebay:sku-scan:active-map`）使用 Seller Hub 后台页内只读 `fetch`（`credentials:'include'`），**仅限不带 `storeCatIds` 目录筛选的全店 `/sh/lst/active` 只读请求**允许拼 `sort=title` 以防不带排序时 `offset>=1000` 被服务端截断返回 0 行；第 7 节「目录筛选页面导航/URL 不拼 `sort`」条款对带 `storeCatIds` 的目录同步与导航继续完全有效，不在此例外内。每页必须校验 HTTP 200、未跳登录、非人机验证/风控页、`sort=title` 未被剥参、行数合理且累计去重 Item ID 数达到后台预期在售总数；任一项失败、遇到安全验证/滑块/登录失效或最终 `byId.size < expectedTotal` 时立即停止并返回 `complete=false` 且不返回半成品 `rows`，绝不绕过风控。
- 清理非本 APP listings 行安全门禁：清理前必须具备完整 `skuScanComplete=true` 的在售 SKU 底表（未完成补抓时 `computeEbayNonAppListingCleanupDiff` 直接抛错拒绝计算）、云端与本机新备份、只读 diff（`keepIds`/`removeIds` 及保留依据）并经用户明确确认（口令 `确认清理非本 APP 商品` 且 `expectedRemoveCount` 与实时重算 diff 完全一致，不一致即拒绝）。清理只删除云端/本机 listings 镜像行及标题决策/交接/缺席证据等关联记录（服务端同时清 `ebayListingSyncState`），**绝不触碰 `ebay_local_products`、优品草稿（`EbayOptimizationDraft`）、本地 7 条或其它业务数据，也绝不结束、删除或修改 eBay 线上刊登**。云端与本机清理先后顺序、本机缓存同步物理删除例外见 `docs/dev-rules/ebay-cloud-sync.md` 第 7 节。

## 9. 卡片人民币参考价汇率口径（对第 2 节参考价汇率的补充）

- 线上产品卡人民币参考价继续按 `readEbayProfitAssumptions(item.id).exchangeRate` 计算：已保存利润假设或手改过汇率的商品优先用其已保存汇率（`autoFill.cnyPerUsd || exchangeRate`），不得被实时汇率覆盖。
- 本机未保存利润假设的商品默认取主进程实时汇率 `ai-employee:cny-usd-rate`（1 小时缓存）换算的 `CNY/USD`（与本地产品卡共用 `liveDefaultCnyPerUsd` 与 `resolveUnsavedEbayExchangeRate` 口径），仅接口失败或返回非法时回落默认兜底值 `7.2`；不得写死固定 7.2 造成未保存机器与已保存机器参考价不一致，也不得为对齐参考价改写已保存利润假设。

## 10. 线上产品收录范围放宽为店铺在售全集（并存追加，对第 8 节台账过滤与下架范围条款的例外）

- 例外声明与台账边界：本节生效后，第 8 节「API同步只收录/保留台账命中商品、非本 APP 商品跳过」「DOWNLOAD 只收录本 APP 商品」以及目录同步传 `scopeListingIds=台账 Item ID 集合` 的过滤口径放宽为——**线上产品页收录并展示 eBay 店铺在线在售商品全集（含非本 APP 上架的店铺存量商品）**。本 APP 上架台账 `EbayUploadLedger` / `ebay_app_upload_ledger` 的写入时机、唯一键 `(storeId, itemId)`、Item ID/SKU 精确认定与跨机共享规则继续按第 8 节与 `ebay-cloud-sync.md` 第 7 节执行，台账改作「本 APP 上架」身份溯源依据（`ledgerCount` 仅作参考信息保留在确认弹窗与返回结构中），**严禁把非本 APP 上架的商品回填伪造进台账**。第 8 节各同步入口「云端不可达/未连接时拒绝写入」门禁继续有效（提示语改为需联网写入服务端真源）。
- 同步写入与确认门禁：「API同步」`syncListingsScopedFromEbay` 与「同步产品」DOWNLOAD 均不再按台账预过滤商品；API 同步将拉取到的有效 `listingId` 非空商品、目录 DOWNLOAD 将本次读取合并后的全部商品（`scopedProducts=[...productMap.values()]`）统一经 `POST /stores/:storeId/listings/scoped-sync` 与本机 `upsertEbayListingsPartial` 局部 upsert，`skippedNonApp` 固定为 `0`。第 8 节「严禁调用 `saveListingsFromEbay` / `database.saveEbayListings` 或 `POST /listings/sync` 整店标 ENDED」门禁与三入口事前 `window.confirm` 确认门禁（文案同步更新为店铺在售全集口径，取消仍直接返回）继续保留；「同步产品」UPLOAD 跳转「线上发布」门禁不变。
- 目录下架核对范围回归完整目录安全口径：`syncEbayDirectoryProducts`（云端与本机）目录 DOWNLOAD 时 `scopeListingIds` 传 `undefined`（`scopeListingSet=null`），不再按台账跳过缺席行；下架/疑似下架判定仍只对 `scan.complete === true` 的完整读取目录、且 `payload.categoryId === scan.categoryId` 归属该目录的 ACTIVE 行生效，并保留「首次缺席只记 `suspectedEnded`、连续两次缺席才标 `ENDED`」证据门禁，未选中或读取不完整的目录绝不错判下架。被动拉取 `listListings` 的跨机云端真源与第 5/6 节新鲜度门禁不变。
- 清理工具定位与防误清：第 8 节 `cleanup-non-app` IPC 与口令 `确认清理非本 APP 商品`、SKU 底表完整、云端与本机备份、实时 diff 数量核对门禁原样保留作显式受控治理工具；**严禁再以「上架台账为 0」为由自动或脚本化清空已由店铺同步收录的 listings 镜像**。
- 2026-12-28 被清理的 5113 条店铺镜像恢复授权：2026-12-28 18:31（北京）因台账为 0 被清理的 5113 条 `EBAY_STORE_LINK` listings 已有全量备份（`artifacts/ebay-cloud-sync-production/ebay-tombstone-20261228T040403Z/pre-cleanup-backup-2026-12-28T10-21-08-585Z/cloud-listings.json`，sha256 与 `manifest.json` 校验一致），恢复时按备份原记录经 `scoped-sync`（≤300/块）原样回写云端与本机 listings 镜像，**不写上架台账、不触碰 `ebay_local_products`（7 行）与优品草稿（3 条）、不修改或下架任何 eBay 线上刊登**。

## 11. 工具条来源三分类筛选与按钮/卡片分色（对第 1/2 节「在线商品」下拉与工具条列序的并存替代）
- 对第 1/2 节「固定『在线商品』下拉 `<select>`」与工具条列序描述的替代：工具条固定「在线商品」`<select>` 已删除；「API同步」（`syncStore` 及确认门禁）、「同步目录」「同步产品」三个同步入口及其功能全部保留不变。搜索框右侧、「API同步」左侧新增 `.ebay-library-source-tabs` 三个来源分类键（会话内状态 `librarySourceFilter`，不入库、不跨机同步），依次为「线上全部产品」「本地上传产品」「平台下载产品」，各键显示对应商品数量。
- 来源认定与筛选口径：直接复用跨机共享的本 APP 上架台账（`window.desktop.ebay.uploadLedger(storeScope)` 读取，进入本页与切换店铺时重新拉取）与共享纯函数 `buildEbayAppScope` / `isEbayListingInAppScope`（Item ID 精确相等为主、非空 SKU 精确交叉认定，严禁标题模糊匹配、严禁伪造回填台账）。「线上全部产品」= 当前 `listings` 全集（默认选中），「本地上传产品」= 台账命中商品，「平台下载产品」= 台账未命中商品；三键互斥切换，与左侧目录树（全部/普通目录/未分类/缺少主图）及搜索框关键词叠加过滤 `visibleListings`；切换店铺时重置回「线上全部产品」。台账读取失败时降级为空台账范围（即暂时全部归入「平台下载产品」），不得导致页面崩溃。
- 分色与空态展示：「本地上传产品」分类键与对应商品卡片（`.is-app-upload`）外边框统一用蓝色（`--yd-ebay-source-app`），「平台下载产品」分类键与对应商品卡片（`.is-platform-download`）外边框统一用橙色（`--yd-ebay-source-platform`），「线上全部产品」选中态沿用品牌青色系；来源筛选非全部且当前库内非空但筛选结果为空时，空态标题显示「当前来源分类暂无商品」，其余空态文案与同步/删除门禁继续遵守第 2–4 节。

## 12. 列表底部 1688 风格分页与每页条数记忆
- 对第 2 节「无额外条数截断」的限定补充：过滤层 `visibleListings`（目录 + 来源三分类 + 搜索叠加结果）保持完整全集，用于三来源分类键计数与空态判断；商品卡片渲染改为按分页切片 `pagedLibraryListings`（共享纯函数 `paginateEbayListings` / `buildEbayLibraryPageNumbers` / `parseEbayLibraryPageJump` / `normalizeEbayLibraryPageSize` 统一位于 `src/shared/ebayLibraryPagination.ts`），不再一次挂载全部卡片。
- 分页栏位置与组成：仅在 `.ebay-library-layout` 商品列表底部（过滤结果非空时）渲染 `.ebay-library-pagination`，纯 CSS 实现；包含「共 X 条 / 共 N 页」、`‹`/`›` 上一页/下一页、页码窗（首尾保留、中间 `…` 折叠，当前页带 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉] 条 + 自定义输入 + 设置」。
- 每页条数档位与记忆：下拉档位为 50 / 100 / 200 / 500，默认 100；支持自定义输入 1～1000 正整数（非预设值在下拉中临时补显当前值）；生效值写入本机 `localStorage`（键 `ebay-library-page-size:v1`）跨重启记忆，仅属本机 UI 偏好、不上云；非法自定义输入给完整中文提示（带「知道了」动作按钮）并保持当前生效条数、回退清空输入草稿。非法跳页输入同样给中文提示并保持当前页。
- 页码收敛与交互边界：切店铺、进出本页、切目录（含未分类/缺少主图）、切来源分类键、改搜索词或改每页条数均回到第 1 页；数据删减导致当前页超出总页数时由切片纯函数自动收敛到有效页；手动翻页/跳页后滚动回列表区块顶部；分页只影响当次展示切片，不修改 `listings` 数据，同步、下载与物理删除等第 2–4 节门禁不变。

## 13. 商品列表分页栏与每页条数本机记忆
- 适用场景：eBay 线上产品主列表与同步变更明细底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 实现落点更新（对第 12 节类名与结构描述的并存更新）：第 12 节分页栏已抽取为公共组件 `<ListPaginationBar>`（`src/renderer/ListPaginationBar.tsx`），CSS 类名由 `.ebay-library-pagination` 等泛化为 `.list-pagination` 系列并去掉 `.ebay-library-layout` 前缀；外观、存储键 `ebay-library-page-size:v1`、默认 100 与交互口径完全不变。
- 同步变更明细分页（并存例外，对第 2 节 L27「变更明细最多列前 100 条」的更新）：「同步目录」结果弹窗变更明细（`directoryProductSyncResult.changes`）与历史同步记录明细（`run.changes`）取消 `slice(0,100)` 硬截断，全集参与分页切片（弹窗内本次结果与每条历史记录各自独立组件实例使用独立存储键，历史记录键含 `run.id`），默认每页 100 时第 1 页与旧视觉一致、翻页可查看第 101 条起；第 2 节「最近同步记录最多展示最近 5 次」与目录统计数字口径保持不变。
