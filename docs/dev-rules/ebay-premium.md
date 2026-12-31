# 开发规则：AI跨境（eBay平台）→ 优品仓库

> pageKey：`ebay-premium`　对应文件：`docs/dev-rules/ebay-premium.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 页面坐标：`page === 'ebay'`，`EbayPlatformWorkspace` 内 `activeTab === 'premium'`（`EbayWorkspaceTab` id `'premium'`，「优品仓库」页签），容器 `.ebay-premium-layout`，卡片类 `.ebay-premium-card`。
- 渲染与流转主文件：`src/renderer/App.tsx`（`optimizationDrafts`、`premiumStageDrafts`、`draftPublishIssues` / `draftPublishAdvisories`、`openOptimizedVersion`、`sendPremiumBackToLocal`、`openPublishEditorFromDraft`、筛选状态 `premiumCategoryId` / `premiumSearch` / `premiumStatus` 与 `publishNoMatchDraft` 弹窗）。
- 上游入仓门禁：`docs/dev-rules/ebay-pricing.md`（AI优化第 05 步 `saveToPremium` 调 `saveOptimizationDraft` 写优品草稿并移除同 `listingId` 本地产品、转存最终图到自有服务器）；`src/main/main.ts`（`seedEbayLocalProductFromPremiumDraft`、`saveEbayOptimizationDraft`）。

## 2. 流程框架与上下游衔接
- 入仓来源与边界：优品草稿是 AI优化 经合规、图片与核算售价门禁后保存的人工确认版本；入库与后续打回均**不直接覆盖或修改 eBay 线上商品**。空态区分「优品仓库暂无商品」（引导去 AI优化）与「当前筛选下暂无优品」（引导切换目录、状态或清空搜索）。
- 优品仓库与本地产品互斥展示：`premiumStageDrafts` 必须等 `localProductsReady` 为真才计算，只列出：
  - 未打回（`!draft.returnedAt`）；
  - 未在架（`draft.publishRef?.kind !== 'listing'`，已上架的优品记录仅作历史保留，优品仓库据此让位）；
  - 不在线上发布当前列出清单（不与 `scheduledCandidates` 的 `listingId` 重合）；
  - 且不存在「带后台草稿证据（`publishRef` 或 `draftSavedAt`）的本地行」——但 eBay 草稿后台核实未落定期间（`!publishDraftSettled`）本地行让位，核实落定后以 eBay 后台真相为准。
  对称地，本地产品列表排除存在未打回优品草稿的同 `listingId` 行（只过滤展示，不动原始 state）。
- 卡片状态与筛选项：左侧目录除全部优品与目录树外，「状态与缺失项」含 `PREMIUM_READY`（发布就绪）、`PREMIUM_REVIEW`（待人工复核）、`PREMIUM_MISSING_IMAGE`（缺少主图）、`PREMIUM_MISSING_DECISION`（缺少市场决策）、`UNCLASSIFIED`（未分类）；顶部工具条支持关键词搜索（`selectedTitle`/`listing.title`/`sku`/`listingId`）与状态筛选 `ALL`（全部状态）/ `READY`（发布就绪）/ `REVIEW`（待人工复核）/ `INCOMPLETE`（待完善）。目录 `PREMIUM_READY`、状态 `READY`/`INCOMPLETE` 与 `publishReadyDrafts` 计数均只按 `draftPublishIssues` 6 项硬门禁判定。
- 卡片角标与主按钮口径（现行双轨，未经用户确认不得擅自合并）：`issues = draftPublishIssues(draft).concat(draftPublishAdvisories(draft))`，`fullyReady = !issues.length` 用于卡片角标（`发布就绪` / `待复核`（`premiumNeedsReview`）/ `待完善`）、`ready`/`incomplete` 样式类与主按钮文案（`fullyReady` 时「优化成功」，否则「重新优化」）；而 `READY`/`INCOMPLETE` 筛选、`PREMIUM_READY` 目录与 `publishReadyDrafts` 只看 `draftPublishIssues`。因此本地行存在 `draftPublishAdvisories` 缺口时，卡片角标/主按钮会按未完全就绪显示，但仍会被「发布就绪」筛选与计数命中——调整此双轨须先经用户确认。
- 「优化成功 / 重新优化」（`openOptimizedVersion`）：回到 AI优化 并直接落 `optimizeMode = 'image'`（图片优化）阶段；恢复 `titleResult`（原标题、选中标题、方案 variants、itemSpecifics、描述、市场决策）与 `selectedTitle`、`complianceReviewed`，清空旧图片审查/采纳与 `contentResult` 防串旧态。若有同 `listingId` 本地行则绑定该本地行并清空恢复载体；若无本地行则构造 `restore-<draft.id>` 恢复载体 `premiumRestoreCarrier` 进入图片阶段。
- 「打回本地」（`sendPremiumBackToLocal`）：先 `window.confirm` 提示「该优品草稿将标记为已打回、退出优品仓库，产品回到本地产品环节继续编辑与优化」；确认后调 `seedLocalProductFromPremium`（草稿 ref 带 draftId）建/复用本地行 → 调 `saveOptimizationDraft` 写入 `returnedAt` 标记已打回（保留历史记录不物理删除）→ 若该产品在定时发布调度中处于 `enabled` 则置为 `enabled: false` → 刷新本地产品与优品草稿列表。完成后卡片提示「已打回本地产品：…」。
- 「进入发布」（`openPublishEditorFromDraft`）：把优品草稿推进到 `publish` 栏目的内联发布编辑器（共用 `EbayLocalListingEditor inline mode="core"`，编辑器细则属线上发布规则）：
  1. 先按 `listing.listingId` 找本地行 `lp`；
  2. 无本地行时先查是否已存在在线商品（`listings` 按 `listingId` 或标题空白归一/大小写归一匹配，或从 `viewUrl` / `listingId` 解析 9–15 位 itemId）：若已在线或已有 itemId，直接切 `browser` 并 `show('web', ...)` 导航到 `ReviseItem` 修改页（`mode=ReviseItem&itemId=…`），提示「该优品已存在在线商品…不重复新建」后返回，不进内联编辑器；
  3. 无在线证据时先 `seedLocalProductFromPremium` 毫秒级 seed 本地行并立即打开发布编辑器（eBay 找回刮页与图片下载放后台，不阻塞编辑器）；
  4. 若重建后仍无 `lp` 则弹 `publishNoMatchDraft` 对话框「该优品尚未同步为本地产品」，主按钮引导「去本地产品」。
  编辑器打开后未落盘图片在后台下载（`downloadLocalProductMedia`），按 `publishEditorSession`（`<premium.id>:<lp.id>`）会话守卫回写，杜绝跨会话串写；合并图片以快照全量为底按 `remoteUrl` 回填成功行。

## 3. 硬门禁与禁止事项
- 优品就绪硬门禁 `draftPublishIssues`（6 项全部为空才算就绪 `fullyReady`，不得放宽单项）：
  1. 合规快照：缺 `complianceGateStatus` 记「缺少合规快照」；为 `BLOCKED` 或 `RECHECK_REQUIRED` 记「合规门禁未通过」；为 `REVIEW_REQUIRED` 且 `!complianceReviewedAt` 记「待人工复核」；
  2. 标题：`selectedTitle.trim()` 非空且 `length <= 80`（「缺少标题」/「标题超过80字符」）；
  3. 类目：`draft.listing.categoryName` 非空（「缺少类目」）；
  4. 主图：`draft.imageUrl` 非空（「缺少主图」）；
  5. 英文详情：`draft.description.trim()` 非空（「缺少英文详情」）；
  6. 属性：`itemSpecifics` 中无 `needsConfirmation === true` 或 `value.trim()` 为空的行（「属性待确认：…最多点名前 6 项」）。
- 提示与硬门禁分级：`draftPublishAdvisories`（按开页路由判定的 eBay 硬必填表单缺口，仅在有本地行时计算）只用于点名展示「eBay 必填待补齐…」，**不得塞进 `draftPublishIssues` 硬阻断，也不影响 `READY` 筛选与 `publishReadyDrafts` 计数**（`ReviseItem` 修改页留空字段会沿用线上原值，挂硬门禁会误吞可用按钮）。
- 恢复载体诚实性：`openOptimizedVersion` 构造的恢复载体图片 `localPath` 必须为 `''`、`downloadStatus` 为 `'FAILED'`，绝不把仅有远端 URL 的草稿图标成已落盘；`saveToPremium` 对恢复载体仅豁免「图片自动初步检查 `imageVisualReport` 尚未完成」，其余合规、标题 ≤80、描述非空、图片采纳与核算售价门禁不放宽。
- 图片本地化的异步安全：优品图下载必须先更新本地快照再回填草稿；部分失败如实标 `FAILED` 并在提示点名，不得让整个 grid 冻结或把 seed 行当作全量图源覆盖掉已成功下载的好图。
- 环节互斥与不可逆动作告知：打回本地后必须同步关掉该产品的本地自动/定时发布开关 `enabled`，防止产品回到本地后仍被定时任务续作发布；打回确认框、进入发布去重提示不可省略。业务政策、目录与草稿均按当前店铺 `activeStore` / `draft.storeId` 隔离，切店不串数据。

## 4. 错误文案与持久化边界
- 所有失败经 `readableError` / `reportEbayFailure` 中文上屏并给出可操作指引，禁止英文异常栈；既有文案口径：「已打回本地产品：…」「按优品草稿重建本地版本失败：…」「该优品已存在在线商品（全流程后本地行已移除属预期），进入发布改为打开 eBay 修改页（ReviseItem），不重复新建。」「该优品尚未同步为本地产品」。
- 成功与状态文案不得谎称上架或修改线上商品：优品仓库只保存与流转草稿记录（`EbayOptimizationDraft`），线上发布与最终 eBay 提交发生在后续环节；本地产品移入优品或打回本地只在本地数据库与优品草稿间流转，不结束、不修改 eBay 在架 listing。
- 持久化边界：优品草稿通过 `optimizationDrafts(storeId)` 与 `saveOptimizationDraft` 持久化（含 `returnedAt` 历史标记与 `publishRef`）；打回本地后原优品草稿记录保留为历史。修改上述展示互斥、就绪门禁或流转链路前须先经用户确认并同步更新本文件及关联的 `ebay-pricing.md` / `ebay-local.md`。

## 5. 跨机云同步落点与优品草稿流转衔接
- 本页纳入跨机云同步范围，实现与硬门禁统一遵守 `docs/dev-rules/ebay-cloud-sync.md`（改本页代码前须同读该总纲）。
- 云端落点：优品草稿 `EbayOptimizationDraft`（含 `returnedAt` 历史标记与 `publishRef`）读写服务端 `/api/ebay/drafts` 接口；「优品仓库与本地产品互斥展示」以服务端数据为准——移入优品后云端本地产品有效行同步移除（或标记转入优品），打回本地后云端恢复本地产品并保留优品历史记录，另一端刷新即一致。
- 打回本地衔接：第 2 节「按优品草稿重建本地版本」在云端执行重建服务端 `EbayLocalProduct` 与快照，并触发图片下载回填各端本机 `localPath`；各端本机 SQLite 与媒体目录只作重建结果的本机缓存。
- 对第 4 节持久化边界的衔接：`optimizationDrafts(storeId)` / `saveOptimizationDraft` 的 `storeId` 指按 `externalStoreKey` 归并后的云端 `storeId`；「只在本地数据库与优品草稿间流转，不修改 eBay 在架 listing」中「不修改 eBay 在架 listing」不变，持久化位置改为服务端真源优先。断网时禁止移入/打回并提示联网后操作，严禁本机单边流转造成两端互斥状态分裂。

## 6. 商品列表分页栏与每页条数本机记忆
- 适用场景：eBay 优品仓库草稿列表（`visiblePremiumDrafts`）底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 无商品勾选列表：不新增勾选列或批量勾选框，仅做卡片/表格行分页切片。存储键：`ebay-premium`。未接数据占位页、栏目首页平台入口卡与未挂载组件不接入分页。
- 分页只切 `visiblePremiumDrafts` 渲染切片，优品草稿入仓/编辑/退回与同步门禁不变；与 `docs/dev-rules/ebay-cloud-sync.md` 同读。
