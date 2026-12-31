# 开发规则：AI跨境（eBay平台）→ 本地产品

> pageKey：`ebay-local`　对应文件：`docs/dev-rules/ebay-local.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 页面坐标：`page === 'ebay'`，`EbayPlatformWorkspace` 内 `activeTab === 'local'`（`EbayWorkspaceTab` id `'local'`，「本地产品」页签），容器 `.ebay-local-products-layout`。
- 卡片与类目交互：`src/renderer/App.tsx`（`localStageProducts`、`openLocalEditor`、`selectForOptimization`、`autoClassifyLocalCard` / `adoptLocalSuggestion` / `enterLocalManualPick` / `confirmLocalManualPick`、批量自动补齐 effect `5429-5471`、`removeLocalFromStage`、`openOriginalProduct`）。
- 本地产品编辑器：`src/renderer/EbayLocalListingEditor.tsx`（`validateDraft`、三种 `mode`：本地打开为 `'core'`、浏览器「刊登资料」为 `'details'`、发布页内联为 `'full'` 或内联 `'core'`）及 `useEbayPlatformCategory.ts`。
- 主进程与共享规则：`src/main/main.ts`（`updateEbayLocalProduct`、`prepareLocalProductRevisionInternal` / `Once`）、`src/shared/ebayListingTarget.ts`（`resolveEbayListingTargetForProduct`、`resolveEbayListingTarget` 三分支路由、`buildEbayDraftContinueUrl`）、`src/shared/ebayUploadMediaPlan.ts`（`EBAY_IMAGE_LIMIT`）、`src/shared/ebayLocalMedia.ts`（`ebayImageRuleRows`）。

## 2. 流程框架与上下游衔接
- 列表口径与互斥：数据来自当前店铺 `localProducts`；展示用 `localStageProducts` 过滤掉已存在未打回（`!draft.returnedAt`）优品草稿（按 `listing.listingId` 匹配）的产品——与优品仓库反向排除同口径，**只过滤展示，不动 `localProducts` state**。本地产品库为空时引导去「我的货盘」点「送eBay」或从线上产品下载。
- 店铺类目与平台类目双轨：`categoryId/categoryName` 是「店铺类目」（店铺类目树归类）；`platformCategoryId` 才是 eBay 真叶「平台类目」。拼 `AddItem` 链接只允许用 `platformCategoryId`（`resolveEbayListingTargetForProduct`），不得拿店铺类目 id 顶替。
- 卡片类目流程：点「AI优化」前必须已选店铺类目 `product.categoryId`，否则拦截并引导「点击卡上类目行进入指派模式后在左侧本地产品目录点选，或点击类目行中的「自动分类」」。卡片手动点「自动分类」（`autoClassifyLocalCard`）只产出建议待用户点「采纳建议」才写库，未匹配到合适类目时归入店铺类目树 `Other tools`（缺 Other tools 则提示手动分类）；手动分类先存草稿 `localManualPick`，点「确定」才调 `setLocalCategory` 写盘。
- 进页自动补齐：`activeTab==='local'` 且当前店铺未跑过本轮补齐（`localCategoryBackfillAttempted` 按店铺去重）时，对缺 `categoryId`（最多 10 个）与缺核心词（最多 10 个）的本地行后台自动分类（批量回填命中建议直接落库，未命中统一归 Other tools）并调 `localCoreTerms` 补核心商品词；失败如实汇总提示，不阻塞页面操作。`local` 与 `publish` 可见期间也会对缺核心词行自动补取（每行只尝试一次）。
- 编辑器打开自愈（`openLocalEditor`）：非 `PALLET-` 来源且保存币种不等于 marketplace 期望币种、或描述为空/疑似混入 `item specifics condition` 等模板段落时，先从 Seller Hub 修改页重新下载快照恢复原刊登价格与真实描述；所属店铺不存在或重新下载失败则报错不打开编辑器，避免拿错价/错描述编辑。
- 编辑器入口与交付：`local` 打开的本地编辑器为 `mode='core'`（仅核心段，隐藏 eBay 资料六段），`nativeChinese` 跟随当前收货地（`CN` 为原生中文单语）。底部主按钮走 `prepareLocalEditorInSellerHub`：先 `updateLocalProduct` 保存新版本 → `ensurePlatformCategoryBeforePublish` 补平台类目 → 关闭编辑器并 `setActiveTab('browser')` → `prepareLocalProductRevision` 在 eBay 页面填写，不自动提交；失败则保留已保存草稿并跳回 `local` 报错。
- 卡片其余动作：AI优化（`selectForOptimization` 清空旧标题/市场/图片/内容结果，重置 `optimizeMode='title'` 后跳 `optimize`）；本地详情（仅货盘来源可下载 `downloadable` 时显示，打开货盘下载图文页）；原商品 ↗（跳 `browser` 新开标签）；移除入选（`removeLocalFromStage`，二次确认由后端/流程口径约束，移出本地产品列表但保留历史快照与本地图片，不改 eBay 线上刊登）。

## 3. 硬门禁与禁止事项
- 本地保存硬校验（前端 `validateDraft` 与主进程 `updateEbayLocalProduct` 双端一致判据，改动必须两边同步）：
  - 标题 `trim()` 非空且 `<= 80` 字符（含 ©®™ 只警告不拦保存）；
  - 至少 1 张真落盘图片：`downloadStatus === 'DOWNLOADED'` 且 `localPath` 非空（主进程先用 `mergeEbaySavedMedia` 合并快照里已落盘媒体再判，防后台下载结果被草稿空行覆盖），视频行不参与图片宽高/格式判据；
  - 媒体总数不超过 `EBAY_IMAGE_LIMIT`（本地编辑器上传硬上限 24 张，超量截断并提示）；
  - 已落盘图片最长边不小于 500px、单张不超过 12MB、`ebayImageFormat` 支持的格式；
  - 英文/正文描述 `descriptionText.trim() || descriptionHtml.trim()` 非空；
  - 价格 `Number(price) > 0`；币种匹配 `/^[A-Z]{3}$/`；
  - 数量非空时必须为 `/^[1-9]\d{0,5}$/` 正整数；SKU 不超过 50 字符；刊登格式（前端校验）仅 `FIXED_PRICE` / `AUCTION`。
- 警告与阻断分级：所在地邮编格式异常（`/^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/` 不匹配）只列 `WARNING` 不列 `ERROR`，门禁不得 brick 保存；主进程校验失败汇总抛 `本地刊登资料未通过校验：…`。
- 按钮禁用与保存报错：编辑器底部主按钮在 `preparing || uploading || errors.length > 0` 时禁用；保存/准备抛错时 `prepareLocalEditorInSellerHub` 必须恢复编辑器草稿状态（`localEditorDraft` 回滚到点击时草稿）并切回 `local` 提示「本地版本已保留，但准备 eBay 修改页面失败…」，不得丢用户未保存编辑。
- 开页路由三分支（`resolveEbayListingTarget`）：严格按顺序判定且编辑器文案（`ROUTE_COPY`）与之一致——
  1. 有可用 `publishRef`：在架 `listing`（id ≥6 位数字）→ `ReviseItem`；草稿 `draft`（id ≥6 位或有 `url`）→ `lstng?draftId=…&ReturnURL=…/sh/lst/drafts` 的继续完成草稿页；
  2. 无可用 ref 但 `listingId` 是真实 eBay itemId（`checkEbayPolicyCarrierItemId`）→ `ReviseItem`（`PALLET-` 前缀不是 itemId）；
  3. 否则平台类目 `platformCategoryId` 匹配 `/^\d{2,12}$/` → `lstng?mode=AddItem&categoryId=…`；
  4. 以上皆不满足 → `prelist` 落 `https://www.ebay.com/sl/prelist/suggest?sr=shstart`（List an item 首页），禁止拼不带合法数字类目的 `mode=AddItem`（会被 eBay 拒为 `MISSING_CATEGORY_PRODUCT_ITEM_ID`）。
- 缺口说明按路由区分：只有 `revise` 允许提示「留空字段沿用 eBay 线上原值」；`add` / `prelist` 没有线上原值，必须提示由 eBay 默认带出或用户逐项在页面补齐；`prelist` 本次不写任何字段。
- 类目属性与业务政策：未读到现网类目属性清单（`attributeSlots` 为空）时禁止执行「类目属性填写」（提示先点「读取类目属性」）；填写结果只填待填槽位、不覆盖人工值，自动填入须标来源与落草稿时间 `specificsFilledAt`。`ensurePlatformCategoryBeforePublish` 优先取编辑器已选平台类目，其次用核心词检索候选取第一个默认项落库；取不到候选时不伪造类目 ID。
- 移除入选 ≠ 物理删除：本栏目「移除入选」只移出当前入选环节，保留快照与本地图片；不得误接成物理删除 `removeLocalListing`（后者属「线上产品」的本地库删除并弹明确确认框）。AI优化 入口门禁 `product.categoryId` 不得绕过。

## 4. 错误文案与持久化边界
- 面向用户报错全部中文「根因＋下一步指引」，走 `readableError` 兜底；既有文案口径：「进入 AI优化 前请先选好该产品的「店铺类目」…」「本地产品所属的 eBay 店铺不存在，无法恢复原刊登价格和真实描述」「eBay 商品图片最多保留 24 张」「未匹配到合适类目…当前店铺类目树缺少 Other tools，请点「手动分类」点选或先补类目」「本地版本已保留，但准备 eBay 修改页面失败」「已把「…」移出本地产品；历史快照与本地图片均保留，eBay 在线刊登未修改。」。
- 图片校验文案统一且前后端一致：「至少需要 1 张已保存到本地的商品图片」「第 N 张图片最长边不足 500px」「存在单张超过 12MB 的商品图片」等；重试下载后仍有失败须提示可改用「选择文件」手动上传。
- 持久化边界：本栏目编辑只保存本地产品快照（`saveEbayLocalProductSnapshot`）与本地媒体文件，不直接修改 eBay 线上价格/描述；进入 eBay 修改页并填入后仍须卖家在页面人工核对图片并点最终提交。后续修改上述门禁或流程须先经用户确认并同步更新本文件。

## 5. 跨机云同步落点与本地持久化衔接
- 本页纳入跨机云同步范围，实现与硬门禁统一遵守 `docs/dev-rules/ebay-cloud-sync.md`（改本页代码前须同读该总纲）。
- 云端落点：本地产品快照与媒体记录落服务端 `EbayLocalProduct` / `EbayLocalProductSnapshot` / `EbayLocalProductMedia`（按 `orgId` 与映射后的云端 `storeId` 隔离，`(storeId, marketplaceId, listingId)` 去重），本机 SQLite 与产品媒体目录只作缓存。店铺归属按 `externalStoreKey` 跨机归并，「美国主店」与「砚都汽车店」类同店不同名场景共用同一云端 `storeId`。
- 图片门禁衔接：第 3 节「`downloadStatus==='DOWNLOADED'` 且 `localPath` 非空、≥500px、≤12MB、最多 24 张」等保存门禁逐字保留。跨机拉取的图片须由主进程先从 `/api/media` 下载落盘为本机真实文件并回填本机 `localPath` 后才算满足该门禁，不得只填远端 URL 跳过校验。
- 对第 4 节持久化条款的衔接：第 4 节「本栏目编辑只保存本地产品快照（`saveEbayLocalProductSnapshot`）与本地媒体文件，不直接修改 eBay 线上价格/描述」中的「不直接修改 eBay 线上价格/描述」继续有效；其中存储位置自本节起改为「联网先写服务端真源，再更新本机缓存与媒体文件」。断网或服务端写失败时拒绝保存并中文提示，严禁只写本机库冒充成功；云端删除仅由明确业务动作触发，本机清缓存不得调用云端删除。

## 6. 移除入选跨机防复活与首同步墓碑衔接
- 「移除入选」（`removeLocalFromStage` → `stageRemoveLocalProduct`）跨机生效：先 PATCH 服务端 `stageRemovedAt` 再落本机阶段标记；云端只把 `stageRemovedAt=''` 的行发给各端，其它电脑拉取后同样移出本地产品列表，并保留历史快照与本地图片（第 3 节「移除入选 ≠ 物理删除」不变）。
- 防止他机已移除产品借「自动首同步」复活：本机 `knownSynced` 缺失时自动首同步推送必须带 `preserveStageRemoved: true`；若服务端返回 `outcome='stage-removed'`，前端不得把它重新放入本地产品列表或下次再推云端，本机对应缓存行同步标记移出。
- 只有明确的重新入选业务动作——线上产品「下载到本地」、优品仓库「打回本地」——才可经 `syncLocalProductToCloud`（不带 `preserveStageRemoved`）清除云端 `stageRemovedAt` 把产品放回本地产品；`retry-media` 等被动刷新不得清除云端移除标记。

## 7. 货盘字段与「本地详情」跨机回源衔接（对第 2 节旧条的补充，`downloadable` 门控本身不变）

- 货盘字段来源：本地产品卡 `palletItem`（`localPalletByWp`）改由 `runWithSessionRetry(token => pallet.list(sessionOrgId, token))` 拉取（主进程先做服务端正式仓 ACTIVE 回源物化本机缓存），与货盘仓库「全部产品」同源；不得另在渲染层用 `warehouses.list` 拼第二套不同口径的 `localPalletByWp`。
- 「本地详情」跨机补档：`downloadable = isSupplyDownloadOpenable(dlRecord)`（要求 `status==='DOWNLOADED' && pageUrl`）判据保持不变，严禁在无真实详情页时绕过门控伪造按钮。`warehouses.downloads(accessToken)` 在有 token 时先 GET 服务端 `/api/product-pages`（本组织真实详情页 meta），仅对本机缺失或非 DOWNLOADED／无 `pageUrl` 的记录补建 `supply_product_downloads` 本机缓存行（`status='DOWNLOADED'`、`pageUrl=<serverUrl>/product-pages/<真实 pageId>`、图集数/预估总额/`capturedAt` 取自服务端 meta），已有本机 DOWNLOADED 完整档案不得覆盖；点击仍走 `openDownload` 打开该真实服务端详情页。
- 无页与离线边界：服务端尚无详情页的商品继续不显示「本地详情」，须正常「下载图文」生成真实详情页后再出现；回源或补档网络失败时静默回落本机 SQLite 缓存，不清空已加载卡片、不写服务端库。

## 8. 卡片人民币参考价汇率口径（对第 2/3 节参考价默认汇率的补充）

- 卡片人民币参考价（`.ebay-local-price-row` 的 `RMB` 值）沿用 `cnyPrice = priceNumber * readEbayProfitAssumptions(productId).exchangeRate` 读取口径：已保存利润假设（含售价设定自动填充）或用户手改过汇率的商品，一律优先沿用其已保存的 `autoFill.cnyPerUsd || exchangeRate`，不得被实时汇率覆盖。
- 本机未保存利润假设的商品默认取主进程实时汇率 `ai-employee:cny-usd-rate`（1 小时缓存）换算的 `CNY/USD`（经 `resolveUnsavedEbayExchangeRate` 校验为正有限数，模块级 `liveDefaultCnyPerUsd` 缓存并在拉取成功后触发卡片重渲染）；仅实时汇率接口失败或返回值非法时回落默认兜底值 `7.2`，不得写死固定汇率冒充跨机一致的实时参考价，也不得为对齐参考价擅自改写本机已保存利润假设。

## 9. 商品列表分页栏与每页条数本机记忆
- 适用场景：eBay 本地产品列表（`visibleLocalProducts`）底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 无商品勾选列表：不新增勾选列或批量勾选框，仅做卡片/表格行分页切片。存储键：`ebay-local`。未接数据占位页、栏目首页平台入口卡与未挂载组件不接入分页。
- 分页只切本页展示，不影响 `localProducts`、已进优品仓库排除逻辑、图片下载/编辑与入仓门禁；本篇规则与 `docs/dev-rules/ebay-cloud-sync.md` 同读。
