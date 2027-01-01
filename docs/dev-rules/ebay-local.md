# 开发规则：AI跨境（eBay平台）→ 本地产品

> pageKey：`ebay-local`　对应文件：`docs/dev-rules/ebay-local.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

1. **页面坐标**：`page === 'ebay'`，`EbayPlatformWorkspace` 内 `activeTab === 'local'`（`EbayWorkspaceTab` id `'local'`，「本地产品」页签），容器 `.ebay-local-products-layout`。
2. **卡片与类目交互**：`src/renderer/App.tsx` 中的 `localStageProducts`、`openLocalEditor`、`selectForOptimization`、`autoClassifyLocalCard` / `adoptLocalSuggestion` / `enterLocalManualPick` / `confirmLocalManualPick`、批量自动补齐 effect `5429-5471`、`removeLocalFromStage`、`openOriginalProduct`。
3. **编辑器组件**：`src/renderer/EbayLocalListingEditor.tsx`（`validateDraft`，三种 `mode`：本地打开为 `'core'`、浏览器「刊登资料」为 `'details'`、发布页内联为 `'full'` 或内联 `'core'`）及 `useEbayPlatformCategory.ts`。
4. **主进程与共享模块**：`src/main/main.ts`（`updateEbayLocalProduct`、`prepareLocalProductRevisionInternal` / `Once`）、`src/shared/ebayListingTarget.ts`（`resolveEbayListingTargetForProduct`、`resolveEbayListingTarget` 三分支路由、`buildEbayDraftContinueUrl`）、`src/shared/ebayUploadMediaPlan.ts`（`EBAY_IMAGE_LIMIT`）、`src/shared/ebayLocalMedia.ts`（`ebayImageRuleRows`）。

## 2. 流程框架与上下游衔接

```mermaid
flowchart LR
  A["读取当前店铺产品"] --> B["互斥过滤展示列表"]
  B --> C["补齐店铺类目与核心词"]
  C --> D["打开自愈本地编辑器"]
  D --> E["双端硬校验并保存"]
  E --> F["补平台类目并切浏览器"]
  F --> G["填eBay资料不提交"]
  B -->|AI优化| H["重置优化态进标题阶段"]
  B -->|移除入选| I["移出展示保留快照"]
```

1. **列表口径与互斥**：数据来自当前店铺 `localProducts`（主进程已按当前登录 `session.userId` 过滤出 `ownerUserId` 为空或等于本人的行，成员之间本地产品列表互相独立，见第 5 节与 `docs/dev-rules/ebay-cloud-sync.md`）；从我的货盘新送入的行 `listingId` 形如 `PALLET-<warehouseProductId>~<userId>`，货盘编号反查统一走共享 `palletWarehouseIdFromListingId`（兼容 `~` 后缀），保证 `localPalletByWp` 与核心词反查同源；`localStageProducts` 过滤掉已存在未打回（`!draft.returnedAt`）优品草稿（按 `listing.listingId` 匹配）的产品——与优品仓库反向排除同口径，**只过滤展示，不动 `localProducts` state**。本地产品库为空时引导去「我的货盘」点「送eBay」或从线上产品下载。
2. **店铺与平台类目双轨**：`categoryId/categoryName` 是「店铺类目」（店铺类目树归类），`platformCategoryId` 才是 eBay 真叶「平台类目」。拼 `AddItem` 链接只允许用 `platformCategoryId`（`resolveEbayListingTargetForProduct`），不得拿店铺类目 id 顶替。
3. **卡片类目指派**：点「AI优化」前必须已选店铺类目 `product.categoryId`，否则拦截并引导「点击卡上类目行进入指派模式后在左侧本地产品目录点选，或点击类目行中的「自动分类」」。手动「自动分类」（`autoClassifyLocalCard`）只产出建议，点「采纳建议」才写库；未匹配到合适类目归 `Other tools`（缺 Other tools 提示手动分类）；手动分类先存草稿 `localManualPick`，点「确定」才调 `setLocalCategory` 写盘。
4. **进页自动补齐**：`activeTab==='local'` 且当前店铺本轮未跑过补齐（`localCategoryBackfillAttempted` 按店铺去重）时，对缺 `categoryId`（最多 10 个）与缺核心词（最多 10 个）的后台自动分类（批量回填命中直接落库，未命中归 Other tools）并调 `localCoreTerms` 补核心商品词；失败如实汇总提示不阻塞操作。`local` 与 `publish` 可见期间也对缺核心词行自动补取（每行只尝试一次）。
5. **编辑器打开自愈**：`openLocalEditor` 遇到非 `PALLET-` 来源且保存币种不等于 marketplace 期望币种、或描述为空/疑似混入 `item specifics condition` 等模板段落时，先从 Seller Hub 修改页重下快照恢复原刊登价格与真实描述；店铺不存在或重下失败报错不打开编辑器，避免拿错价/错描述编辑。
6. **编辑器交付链**：`local` 打开为 `mode='core'`（仅核心段，隐藏 eBay 资料六段），`nativeChinese` 跟随收货地（`CN` 为原生中文单语）。主按钮走 `prepareLocalEditorInSellerHub`：`updateLocalProduct` 保存 → `ensurePlatformCategoryBeforePublish` 补平台类目 → 关编辑器并 `setActiveTab('browser')` → `prepareLocalProductRevision` 在 eBay 页填写，不自动提交；失败保留已存草稿并跳回 `local` 报错。
7. **其余卡片动作**：AI优化（`selectForOptimization` 清空旧标题/市场/图片/内容结果，重置 `optimizeMode='title'` 后跳 `optimize`）；本地详情（仅货盘来源可下载 `downloadable` 时显示，打开货盘下载图文页）；原商品 ↗（跳 `browser` 新开标签）；移除入选（`removeLocalFromStage`，二次确认由后端/流程口径约束，移出列表但保留历史快照与本地图片，不改 eBay 线上刊登）。

## 3. 硬门禁与禁止事项

1. **双端保存硬校验**：前端 `validateDraft` 与主进程 `updateEbayLocalProduct` 判据一致，改动必须两边同步：
  - **标题长度**：`trim()` 非空且 `<= 80` 字符（含 ©®™ 只警告不拦保存）。
  - **落盘图片**：至少 1 张 `downloadStatus === 'DOWNLOADED'` 且 `localPath` 非空（主进程先用 `mergeEbaySavedMedia` 合并快照已落盘媒体再判，防后台结果被草稿空行覆盖）；视频行不参与图片宽高/格式判据。
  - **媒体数量与质量**：总数不超过 `EBAY_IMAGE_LIMIT`（本地上传硬上限 24 张，超量截断并提示）；已落盘图片最长边 ≥500px、单张 ≤12MB、符合 `ebayImageFormat` 支持格式。
  - **描述与价格**：英文/正文 `descriptionText.trim() || descriptionHtml.trim()` 非空；`Number(price) > 0`；币种匹配 `/^[A-Z]{3}$/`。
  - **数量与格式**：数量非空须匹配 `/^[1-9]\d{0,5}$/` 正整数；SKU ≤50 字符；刊登格式（前端校验）仅 `FIXED_PRICE` / `AUCTION`。
2. **警告与阻断分级**：所在地邮编不匹配 `/^[A-Za-z0-9][A-Za-z0-9 -]{2,11}$/` 只列 `WARNING` 不列 `ERROR`，不得 brick 保存；主进程校验失败汇总抛 `本地刊登资料未通过校验：…`。
3. **保存报错回滚**：主按钮在 `preparing || uploading || errors.length > 0` 时禁用；保存/准备抛错时 `prepareLocalEditorInSellerHub` 必须恢复点击时草稿（`localEditorDraft` 回滚）并切回 `local` 提示「本地版本已保留，但准备 eBay 修改页面失败…」，不得丢未保存编辑。
4. **开页路由顺序**：`resolveEbayListingTarget` 严格按序判定，编辑器文案（`ROUTE_COPY`）与之保持一致：
  - **已有 publishRef**：在架 `listing`（id ≥6 位数字）→ `ReviseItem`；草稿 `draft`（id ≥6 位或有 `url`）→ `lstng?draftId=…&ReturnURL=…/sh/lst/drafts` 继续完成草稿页。
  - **真实 itemId**：无可用 ref 但 `listingId` 通过 `checkEbayPolicyCarrierItemId` → `ReviseItem`（`PALLET-` 前缀不是 itemId）。
  - **平台类目与兜底**：`platformCategoryId` 匹配 `/^\d{2,12}$/` → `lstng?mode=AddItem&categoryId=…`；皆不满足 → `prelist` 落 `https://www.ebay.com/sl/prelist/suggest?sr=shstart`（List an item 首页）。禁止拼不带合法数字类目的 `mode=AddItem`（会被拒 `MISSING_CATEGORY_PRODUCT_ITEM_ID`）。
5. **缺口提示按路由分**：只有 `revise` 允许提示「留空字段沿用 eBay 线上原值」；`add` / `prelist` 无线上原值，须提示由 eBay 默认带出或用户逐项补齐；`prelist` 本次不写任何字段。
6. **类目属性与政策**：未读到现网属性清单（`attributeSlots` 为空）禁止「类目属性填写」（提示先点「读取类目属性」）；只填待填槽位不覆盖人工值，自动填入标来源与 `specificsFilledAt`。`ensurePlatformCategoryBeforePublish` 优先编辑器已选平台类目，其次核心词候选第一个默认项落库；取不到候选不伪造类目 ID。
7. **移除入选非物理删**：本栏目只移出当前入选环节并保留快照与本地图片；不得误接物理删除 `removeLocalListing`（属「线上产品」本地库删除并弹明确确认框）。AI优化 门禁 `product.categoryId` 不得绕过。

## 4. 错误文案与持久化边界

1. **中文报错指引**：面向用户报错为中文「根因＋下一步指引」并走 `readableError` 兜底；既有口径「进入 AI优化 前请先选好该产品的「店铺类目」…」「本地产品所属的 eBay 店铺不存在，无法恢复原刊登价格和真实描述」「eBay 商品图片最多保留 24 张」「未匹配到合适类目…当前店铺类目树缺少 Other tools，请点「手动分类」点选或先补类目」「本地版本已保留，但准备 eBay 修改页面失败」「已把「…」移出本地产品；历史快照与本地图片均保留，eBay 在线刊登未修改。」。
2. **图片校验文案统一**：前后端统一「至少需要 1 张已保存到本地的商品图片」「第 N 张图片最长边不足 500px」「存在单张超过 12MB 的商品图片」等；重试下载仍失败须提示可改用「选择文件」手动上传。
3. **本地保存边界**：本栏目编辑只保存本地快照（`saveEbayLocalProductSnapshot`）与本地媒体文件，不直接修改 eBay 线上价格/描述；进 eBay 修改页填入后仍须卖家人工核对图片并点最终提交。后续改门禁或流程须先经用户确认并同步本文件（云同步存储位置另见第 5 节并存衔接）。

## 5. 跨机云同步落点与本地持久化衔接

1. **总纲同读约束**：本页纳入跨机云同步范围，实现与硬门禁统一遵守 `docs/dev-rules/ebay-cloud-sync.md`（改本页代码前须同读该总纲）。
2. **云端模型与成员独享隔离**：本地产品快照与媒体落服务端 `EbayLocalProduct` / `EbayLocalProductSnapshot` / `EbayLocalProductMedia`（云端存储仍按 `orgId`、映射后云端 `storeId` 与店铺授权 `storeScope` 组织，`(storeId, marketplaceId, listingId)` 去重），本机 SQLite 与媒体目录只作缓存。店铺按 `externalStoreKey` 跨机归并，「美国主店」与「砚都汽车店」类同店不同名共用同一云端 `storeId`。在共享云端存储之上叠加**成员归属 `ownerUserId`**（本机列 `owner_user_id`）：本地产品列表只对归属本人或暂无主且未被他机归属的行可见，实现「同一成员换机可见、不同成员互相独立」。
3. **跨机图片门禁衔接**：第 3 节「`downloadStatus==='DOWNLOADED'` 且 `localPath` 非空、≥500px、≤12MB、最多 24 张」（对应 `downloadStatus==='DOWNLOADED'` 口径）逐字保留；跨机拉取图片须由主进程先从 `/api/media` 下载落盘为本机真实文件并回填 `localPath` 后才算满足，不得只填远端 URL 跳校验。
4. **并存例外与优先级**：本节对第 4 节存储位置构成并存衔接并优先于旧存储位置表述：「不直接修改 eBay 线上价格/描述」继续有效，存储位置改为「联网先写服务端真源，再更新本机缓存与媒体文件」。断网或服务端写失败拒绝保存并中文提示，严禁只写本机库冒充成功；云端删除仅由明确业务动作触发，本机清缓存不得调用云端删除。

## 6. 移除入选跨机防复活与首同步墓碑衔接

1. **移除跨机生效**：`removeLocalFromStage` → `stageRemoveLocalProduct` 先 PATCH 服务端 `stageRemovedAt` 再落本机阶段标记；云端只把 `stageRemovedAt=''` 的行发给各端，其它电脑拉取后同样移出并保留快照与本地图片（第 3 节「移除入选 ≠ 物理删除」不变）。
2. **首同步防复活**：本机 `knownSynced` 缺失时自动首同步推送必须带 `preserveStageRemoved: true`；若服务端返回 `outcome='stage-removed'`，前端不得重新放入本地列表或下次再推云端，本机缓存行同步标记移出。
3. **重新入选白名单**：只有明确重新入选动作——线上产品「下载到本地」、优品仓库「打回本地」——才可经 `syncLocalProductToCloud`（不带 `preserveStageRemoved`）清云端 `stageRemovedAt`；`retry-media` 等被动刷新不得清除移除标记。
4. **成员归属与移除边界**：`stageRemovedAt` 移除与首同步防复活对同一 `ownerUserId` 归属的产品跨机生效；不同成员因 `listingId` 带 `~<userId>` 后缀天然分行，他机其他成员的移除不会误删本成员送入的同名货盘行。远端全集墓碑对账仍基于云端全集而非本成员可见子集，不得误伤他人行（详见总纲第 5 节补充）。

## 7. 货盘字段与「本地详情」跨机回源衔接（对第 2 节旧条的补充，`downloadable` 门控本身不变）

1. **货盘字段同源**：卡片 `palletItem`（`localPalletByWp`）改由 `runWithSessionRetry(token => pallet.list(sessionOrgId, token))` 拉取（主进程先做服务端正式仓 ACTIVE 回源物化本机缓存），与货盘仓库「全部产品」同源；不得另在渲染层用 `warehouses.list` 拼第二套不同口径的 `localPalletByWp`。
2. **本地详情补档门禁**：`downloadable = isSupplyDownloadOpenable(dlRecord)`（要求 `status==='DOWNLOADED' && pageUrl`）保持不变，严禁无真实详情页伪造按钮。`warehouses.downloads(accessToken)` 有 token 时先 GET `/api/product-pages`（本组织真实详情页 meta），仅对本机缺失或非 DOWNLOADED／无 `pageUrl` 的记录补建 `supply_product_downloads` 本机缓存（`status='DOWNLOADED'`、`pageUrl=<serverUrl>/product-pages/<真实 pageId>`、图集数/预估总额/`capturedAt` 取自服务端 meta），已有完整 DOWNLOADED 档案不得覆盖；点击仍走 `openDownload`。
3. **无页与离线回落**：服务端无详情页的商品继续不显示「本地详情」，须正常「下载图文」生成真实详情页后再出现；回源或补档网络失败静默回落本机 SQLite 缓存，不清空已加载卡片、不写服务端库。

## 8. 卡片人民币参考价汇率口径（对第 2/3 节参考价默认汇率的补充）

1. **已保存汇率优先**：卡片人民币参考价（`.ebay-local-price-row` 的 `RMB` 值）沿用 `cnyPrice = priceNumber * readEbayProfitAssumptions(productId).exchangeRate`：已保存利润假设（含售价设定自动填充）或用户手改过汇率的商品，优先沿用 `autoFill.cnyPerUsd || exchangeRate`，不得被实时汇率覆盖。
2. **未保存商品实时汇率**：未保存利润假设的商品默认取主进程实时汇率 `ai-employee:cny-usd-rate`（1 小时缓存）换算的 `CNY/USD`（经 `resolveUnsavedEbayExchangeRate` 校验正有限数，模块级 `liveDefaultCnyPerUsd` 缓存并在拉取成功后触发卡片重渲染）；仅接口失败或返回非法时回落 `7.2`。不得写死固定汇率冒充跨机一致实时参考价，也不得为对齐参考价改写本机已保存利润假设。

## 9. 商品列表分页栏与每页条数本机记忆

1. **公共分页组件**：eBay 本地产品列表（`visibleLocalProducts`）底部统一用 `ListPaginationBar` 与 `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式用全局 `.list-pagination`（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级限制或引入全局裸 `<nav>` 竖排污染。
2. **分页栏与条数口径**：仅过滤结果非空时渲染，含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值下拉临时补显）；非法条数或跳页给完整中文提示（带「知道了」按钮）并保持生效值/页码、清空草稿输入。
3. **独立本机记忆**：每页条数写 `localStorage` 独立键 `list-page-size:v1:<listKey>`（线上产品主列表沿用 `ebay-library-page-size:v1`），各列表互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态键变化时重读。
4. **全集与切片边界**：过滤后原列表保持完整全集供计数与空态判断，仅卡片/表格行改切片渲染（不一次挂载全部节点）；切 tab、目录/地区/筛选、搜索词或每页条数回第 1 页，越界由切片纯函数收敛；手动翻页/跳页平滑滚回列表顶部（弹窗内滚对应容器）。
5. **无勾选与存储键**：不新增勾选列或批量勾选框，仅做卡片/表格行分页切片。存储键：`ebay-local`。未接数据占位页、栏目首页平台入口卡与未挂载组件不接分页。
6. **分页与云同步边界**：分页只切本页展示，不影响 `localProducts`、优品仓库排除逻辑、图片下载/编辑与入仓门禁；本篇规则与 `docs/dev-rules/ebay-cloud-sync.md` 同读。
