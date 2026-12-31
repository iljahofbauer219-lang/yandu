# 开发规则：AI跨境（eBay平台）→ 线上发布

> pageKey：`ebay-publish`　对应文件：`docs/dev-rules/ebay-publish.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 页面坐标：`page === 'ebay'`，`EbayPlatformWorkspace` 内 `activeTab === 'publish'`（`EbayWorkspaceTab` id `'publish'`，「线上发布」页签），容器 `.ebay-stage-panel.ebay-publish-stage`（`src/renderer/App.tsx:6327-6349`）。
- 页面三块结构：顶部 `notice`（`.ebay-success-notice`）与 `ebayError`（`.ebay-error-notice`，会话失效时挂「重新登录砚都跨境」动作按钮）；可选内联发布编辑器 `<EbayLocalListingEditor inline mode="core">`（`publishEditorDraftId && publishEditorProduct && publishEditorDraft` 同时存在才渲染）；「本地定时发布」列表 `.ebay-scheduled-publish`。
- 渲染层主逻辑：`src/renderer/App.tsx`（`publishDraftVerification` / `publishDraftsReady` / `publishDraftSettled` / `scheduledCandidates`、`preparePublishEditorInSellerHub`、`manualPublishLocal` / `viewPublishDraft`、`openPublishVersion`、`sendBackToPremium`、`schedulePlan` / `scheduleScope` / `schedulePlanDraft` 及 `confirmSchedulePlan` / `confirmSelectSchedule` / `confirmProductSchedule` / `turnOffProductSchedule`、`runPublishedReconcile` / `migratePublishedRow`）。
- 共享与主进程：`src/shared/ebayScheduledPublish.ts`（`normalizeScheduledPublish`、`dueScheduledPublish`、`validateSchedulePlan`、`allocateBatches`、`applyScheduleConfigToAll` / `applyOwnScheduleToProduct`、`scheduleStatus`、`nextRunBeijingText`、`clearScheduleFailure` / `clearScheduleRunTraces`）；`src/shared/scheduledPublishRun.ts`（`runScheduledPublishChain`、`SCHEDULED_RUN_TIMEOUT_MS = 300_000`）；`src/main/main.ts`（`startEbayBackgroundScheduler`、`publishCurrentListingInternal`、调度配置 `scheduler:put-config` / `scheduler:get-config` 与 `scheduler:changed` 推送）；`src/main/browser/BrowserWorkspace.ts`（`publishEbayCurrentListing`、`dismissEbayPublishedConfirm`）。

## 2. 流程框架与上下游衔接
- 环节定位：承接「优品仓库 → 进入发布」与本地已有版本，在 eBay 后台形成唯一草稿并发布上架；上架成功后产品移出本栏目并同步到「线上产品」（`listings`）。本页只列**已通过 eBay 后台草稿核实**的可发布本地行，不直接平铺全部 `localProducts`。
- 内联发布编辑器的两个入口（均在 `publish` 页内打开，不另弹窗）：
  - 优品仓库「进入发布」（`openPublishEditorFromDraft`）：`publishEditorDraftId = draft.id`，会话键 `publishEditorSession.current = '<draftId>:<lp.id>'`（分支与恢复前置见 `ebay-premium.md`）；
  - 行内「本地版本」（`openPublishVersion`）：`publishEditorDraftId = product.id`，会话键 `'local:'+product.id`（本栏目本身无「新建空白商品」入口）。
  编辑器属性：`nativeChinese={ebayDeliveryCountry==='CN'}`，`routeKind` 取 `resolveEbayListingTargetForProduct(publishEditorProduct).kind`，`gaps` 按 `requiredFormGaps` 与 `ebayHardRequiredFieldsForRoute(publishEditorRouteKind)` 计算。点「×」关闭（`onClose`）只清空会话与内联三态（`publishEditorSession.current=''`、`publishEditorDraftId=''`、`publishEditorProduct=null`、`publishEditorDraft=null`），不删除已存数据。
- 内联编辑器「保存并准备」（`preparePublishEditorInSellerHub`）：先补齐未落盘 IMAGE 行（`downloadLocalProductMedia` 并合并快照媒体）→ `updateLocalProduct` 校验保存（硬校验同 `ebay-local.md`）→ 若会话仍是当前会话则同步编辑器 draft → **无条件先 `setActiveTab('browser')` 切到店铺浏览页**（避免原生 WebContentsView 盖住内嵌编辑器造成上下重叠乱态）→ `prepareLocalProductRevision` 在 eBay 页面填写。成功则按 `routeKind` 输出提示（revise 提示「已在 Seller Hub 修改页填写 N 项」；add 提示政策/所在地由 eBay 默认；prelist 明示「本次没有自动写入任何字段。」），点名未写项与 `APP 尚未记录`（revise 沿用线上原值，非 revise 页面逐项补齐），结尾固定「最终提交按钮仍需由您点击。」，随后清空并关闭内联编辑器；失败保留草稿，仅在会话仍当前时报「本地版本已保留，但准备 eBay 修改页面失败…」。
- 后台草稿核实（`verifyPublishDrafts`）：应用激活且有 `activeStore`、且 `activeTab` 为 `publish`/`premium`/`local` 时立即核实一次并每 60 秒轮询（`running` 防重入、卸载 `cancelled` 守卫）。`publishDraftsReady`（storeId 与 `inputKey` 对得上且状态为 `ready`/`refreshing`）为真才计算 `scheduledCandidates`；`publishDraftSettled`（storeId/inputKey 匹配且 `status !== 'checking'`，成功或失败均算落定）供优品仓库互斥让位使用。刷新失败时若已有成功结果则保留并提示「后台更新失败，当前保留上次成功核实结果：…」，从未成功则不推进线上发布并报「无法核实 eBay 后台草稿，本地内容已保留，未推进线上发布」。
- 线上发布候选集（`scheduledCandidates`）：必须同时满足 ①`publishDraftsReady`；②本地行在后台核实结果中有对应 `ref`（`verified`）；③`product.publishRef?.kind !== 'listing'`；④存在同 `listingId` 且未打回（`!draft.returnedAt`）的优品草稿。列出对象用 `{...product, publishRef: verified.ref}`，即以后台核实到的 `publishRef` 为准。离开候选集但仍 `enabled` 的调度记录由 effect 自动清 `enabled:false`（第一道互斥，主进程 due 循环内还有第二道守卫）。
- 行内五个动作按钮（`busy` 期间禁用）：
  - 「打回优品」（`sendBackToPremium`）：见第 3 节不可逆流程；完成后跳 `premium` 并滚动定位到对应 `Item ID <listingId>` 卡片。
  - 「重新优化」：优先找同 `listingId` 未打回优品草稿调 `openOptimizedVersion`（回 AI优化 `image` 阶段）；无对应草稿才调 `selectForOptimization(product)`（回 `title` 阶段）。
  - 「本地版本」：调 `openPublishVersion` 在本页上方打开内联编辑器。
  - 「手动发布」：`product.publishRef?.kind === 'draft'` 时走 `viewPublishDraft` 直开既有草稿「继续完成草稿」页（`draftId` ≥6 位用 `buildEbayDraftContinueUrl`，否则 `ref.url || buildEbayDraftContinueUrl`，`ReturnURL` 回草稿栏；打开后 4s 起读草稿库存 `readDraftQuantity` 并按 5s 间隔最多重试 3 次回填 `draftQuantity/draftQuantityAt`），不重新填写、不点提交；非草稿态走 `manualPublishLocal`：先 `ensurePlatformCategoryBeforePublish` → `setActiveTab('browser')`（等 900ms 让浏览器就位）→ `prepareLocalProductRevision` → `runCurrentTabFill('auto')` → `runCurrentTabFill('fixed')` → 提示「系统没有点击最终提交按钮。」→ 调 `saveCurrentDraft` 保存到 eBay 草稿栏（成功追加「已保存草稿：草稿号 …；到点自动发布会续作这条草稿并直接刊登。」）→ `clearScheduleFailure` 清除失败留痕。
  - 「自动发布 / 自动发布·开」：打开该产品单设计划弹窗（`scheduleScope = {kind:'product', id}`），按钮高亮随 `sch.enabled`。
- 行内状态 chip 与失败详情：`scheduleStatus(sch)` 只分四态——`lastFailedAt` 为真 → `failed`（红字「发布失败」，下方展示 `lastError` 或「自动发布失败但未取得原因，请到 eBay 页面人工核对」及「打开 eBay 核对」按钮调 `viewPublishDraft`）；否则 `lastSkippedAt` 为真 → `skipped`（「已在草稿·跳过」，title「已在 eBay 草稿栏，本次到点跳过重复发布」）；否则 `enabled` → `waiting`（显示 `nextRunBeijingText` 下一次自动发布的北京时间）；其余 `idle` 不显示 chip。上架成功的产品直接离开本列表，因此**没有 `success` 状态位**。
- 顶部表头两个计划入口与行内计划弹窗：弹窗共用 `schedulePlanDraft` 草稿态；「取消」/「×」/点遮罩只走 `closeScheduleDialog` 关弹窗，**不改任何已生效原值**。「确认」时先过 `validateSchedulePlan`，失败仅 `setSchedulePlanError` 留窗提示。

## 3. 硬门禁与禁止事项
- 后台核实门禁与错误透明：`scheduledCandidates` 未过 `publishDraftsReady` 一律为空（空态按 `checking` / `refreshing` / 失败原因如实提示「正在核实 eBay 后台草稿…」），严禁未经 eBay 后台核实就把本地行当可发布项列出；不得因单次刷新失败清空已核实的商品列表或伪造草稿 ref。
- 「手动发布」与最终提交边界：手动链可以按串联执行 `prepare → fillAuto → fillFixed → saveCurrentDraft`（存草稿），但**绝不点击 eBay 最终「刊登」按钮**；`viewPublishDraft` 只导航到草稿继续页或 `ReviseItem` 修改页并提示「核对无误后请在页面点「刊登」发布。」；无 `publishRef` 调 `viewPublishDraft` 必须报「该商品尚无 eBay 草稿/刊登，请先点「手动发布」创建唯一草稿。」。
- 「打回优品」是不可逆删除本地行流程（`sendBackToPremium`，现行无 `window.confirm`，不得悄悄改成只隐藏本地行）：
  - 先把当前本地内容写回优品草稿（保留原优品草稿已有字段与 `titleVariants`，图片取快照 IMAGE 按 `sortOrder` 排序后的 `remoteUrl` 服务器原图；`itemSpecifics` 以 `needsConfirmation: true, source: 'LOCAL_SNAPSHOT'` 重新生成），调 `saveOptimizationDraft`；
  - 再调 `removeLocalProduct(product.id)` **物理删除本地产品行并清理其本地媒体目录**（不可逆），因此优品仓库的排除条件随之解除、草稿重新显示在优品仓库；
  - 成功后提示必须如实说明「本地媒体目录已清理，草稿图用服务器原图」，不得说「本地图片已保留」。失败走 `reportEbayFailure(reason, '打回优品失败')` 并保留本地行。
- 计划校验与作用范围（`validateSchedulePlan`）：
  - `custom.selected`（自行设置分钟）时 `minutes` 必须为有限正数，否则报「自行设置的发布分钟须大于 0」，此时生成一次性 `mode:'once'`（`at = now + minutes`）；
  - 非 custom 时：选中行不得为空（「请至少选取一个目标时区行」）、选中行 `ratio` 之和必须恰好等于 100（「选中行的发布%合计须为 100（当前 N）」）、起止时间匹配 `HH:MM`（24 小时制），否则报「…的当地时间起止不完整」；时区只允许美东 `America/New_York`、美中 `America/Chicago`、美西 `America/Los_Angeles`（IANA 时区换算、DST 自适应，禁止写死与北京的小时差）。
  - 默认全店计划 `DEFAULT_SCHEDULE_PLAN`：美东 19:00–21:00（60%）、美中 18:00–20:00（10%）、美西 18:00–20:00（30%）。
  - 三个确认入口写入范围不得串：表头「时间设置」（`confirmSchedulePlan`）写全店 `schedulePlan` 并 `applyScheduleConfigToAll` 套到**全部 `localProducts`**（删除各自 `ownPlan`、开启 `enabled:true`）；表头「全选自动发布」（`confirmSelectSchedule`）写全店计划并套到**当前 `scheduledCandidates`**（同样删 `ownPlan`、`enabled:true`）；行内确认（`confirmProductSchedule`）**只写该产品自己的 `ownPlan`**（`applyOwnScheduleToProduct`），不动全店计划与其它产品；弹窗内关闭（`turnOffProductSchedule`）置 `enabled:false`。开关切换只改 `enabled`/`at`，不抹掉 `mode/tz/start/end/lastRunAt`（`toggleScheduledPublish`）。确认新计划会清 `clearScheduleRunTraces`（旧失败与跳过留痕作废），但行内手动发布只调 `clearScheduleFailure`。
- 批次分配与到点判定（`allocateBatches` / `dueScheduledPublish`）：无 `ownPlan` 的 enabled 产品按 `id` 排序后用最大余数法按选中行比例分配（有 `ownPlan` 的产品单独按自己计划分配，**不占全店批次名额**）；具体触发分钟用 `jitterMinutes`（`productId|dayKey` 哈希对窗口分钟数取模）做确定性抖动（同产品同日稳定、跨产品跨日不同）。`daily` 只在目标时区当日窗口内触发（窗口终点跨午夜则落到次日），**过窗不补跑等次日**，且同一目标时区日只跑一次（按 `lastRunAt` 的目标时区年月日判重）；非 `daily` 按 `at <= now` 判定。
- 持久化与主进程权威：`writeScheduledPublish` / `writeSchedulePlan` 双写 scoped localStorage（`ebay-scheduled-publish:v1`、`ebay-schedule-plan:v1`）并调 `schedulerPutConfig` 同步主进程 DB；首启 DB 无配置时把渲染器存量推上 DB 迁移，此后**主进程 DB 为调度权威**（`onSchedulerChanged` 回刷渲染器，旧状态一次性迁移标记 `ebay-sched-status-v2`）。固定填写预设保存也会同步 `schedulerPutConfig`。后台 tick 在主进程运行，不依赖前端切在 `publish` 页或窗口前台。
- 主进程到点执行链硬门禁（`startEbayBackgroundScheduler` + `runScheduledPublishChain`）：
  - 15 秒一轮扫描 DB 中各店铺调度配置，单产品内存锁 `scheduledRunningMain` **必须先于一切 `await` 获取**（防在架查重超 15s 时被下一轮 tick 重入）；本地行不存在、`publishRef.kind === 'listing'`、无未打回优品草稿的一律跳过。
  - 在架查重优先：先按标题在 Seller Hub 查在架（`findEbayActiveListingIdByTitle`），命中则直接标记上架、写 `publishRef` 为 listing、`landEbayPublishedListing` 落线上产品、删本地行并清调度项，**绝不重复刊登**。
  - 已存草稿直刊登（现行代码 `savedDraft = true`）：执行前必须经 `verifyStorePublishDrafts` 找到该本地行的后台草稿 ref，找不到直接失败并报「eBay 后台没有该商品对应的草稿，本次未执行自动发布；本地内容已保留，请从优品仓库继续编辑并保存 eBay 草稿。」；随后用 `openEbaySavedDraftForRun` 打开专用运行页签并标记为 run 页签，`skipFill: true` 跳过自动/固定填写直接进标题门与刊登（`runScheduledPublishChain` 虽保留 `!skipFill` 分支，但当前定时链不走重填；改为重填链须先经用户确认）。
  - 草稿已删与标题门：`prepare` 返回 `refDeleted` 时中止并抛「eBay 草稿已删除，已中止自动发布（不新建顶替）」，绝不另建新草稿顶替；`readDraftTitle` 读到页面标题非空且与本地 `title.trim()` 不一致时抛「草稿标题与本地不符（…），已中止自动发布，请先修复草稿」，中止在点提交之前。
  - 最终刊登门禁（`publishEbayCurrentListing`）：指定 `runTabId` 时若页签已不在 `lstng?` 刊登 URL 上立即中止（「已中止，未在任何其它页面提交」）；页上已有正向上架证据直接判成功返回（幂等不重点）；只点文案精确匹配 `刊登 / List item / List your item / Submit / 发布` 且排除保存草稿/预览的按钮；点后轮询确认，**必须 `readEbayPublishedLanding` 正向上架证据**（卖家列表/Item 页或「物品刊登已上线 编号-…」面板，验证码/错误页即使离开 `lstng` 也不算）才返回 `PUBLISHED` 并写回 `publishRef` listing 与 `markEbayDraftPublished`。
- 超时、重试与收尾纪律：
  - 整链 300 秒超时（`SCHEDULED_RUN_TIMEOUT_MS`），超时后 `expired` 标志与每个 `await` 后的 `guard()` 必须拦截迟到续跑（防超时后重复刊登或误删本地行）。
  - 链内最多 2 次尝试（间隔 1500ms），但**一旦 `publishAttempted && !pub`（最终提交已发出但结果不明）立即 break 不重试**，保留页面交人工核对。
  - 上架成功收尾顺序固定：先 `afterPublished` 把真实上架号（`/^\d{6,}$/` 的 itemId，草稿号≠上架号）、标题、价格、库存落库并 await 落定 → 再点「物品刊登已上线」面板上的「完成 / Done」（`dismissEbayPublishedConfirm` 也须有正向上架证据才点）→ 最后只关闭自动发布自己开的 run 页签（`closeEbayRunTab`），绝不关用户手开页签 → 从调度 map 删除该产品并推送变更。
  - 失败处理：`daily` 保留 `enabled` 但写 `lastRunAt` 并记 `lastFailedAt/lastError`（防同窗口反复重试），`once` 失败同时置 `enabled:false`；失败时**保留 eBay 现场页面供人工核对，不关页掩盖问题**；`finally` 必须复位 `scheduledRunningMain`。
- 已上架转出对账（`migratePublishedRow` / `runPublishedReconcile` / 浏览器落地监听）：识别到真实上架证据后由主进程迁移（写 listing 态、同步线上产品、移出本地产品），前端刷新 `localProducts`、`listings`、`optimizationDrafts` 并同步店铺目录；失败给「重试」动作按钮，不得前端手工伪造已上架迁移。

## 4. 错误文案与持久化边界
- 报错统一 `readableError` / `reportEbayFailure` 中文上屏；命中「会话已过期」时附「重新登录砚都跨境」按钮派发 `SESSION_EXPIRED_EVENT`，技术码不外显。既有典型文案：「手动发布准备失败」「打开草稿/刊登失败」（附「重新建草稿」按钮重走 `manualPublishLocal`）「已点刊登但页面未取得上架成功证据，请人工核对是否上架」「已点刊登但落地页非上架成功页（疑似验证码/错误页），未确认上架，请人工核对」「自动发布执行超时（300秒），已中止本轮，可重新开启自动发布重试」。
- 成功提示口径准确：手动串联完成必须保留「系统没有点击最终提交按钮」；自动发布上架成功才可表述为已上架并移出线上发布（「自动发布已上架并转入线上产品」日志口径 / 前端「已在 eBay 上架（Item …），已移出线上发布并同步到线上产品·产品目录」）。
- 持久化边界：本页调度状态存 scoped localStorage 与主进程 DB 双份（主进程 DB 为执行权威），优品草稿的 `returnedAt` 与本地行 `publishRef`/`draftQuantity` 存数据库；「打回优品」只物理删除本地产品行与本地媒体目录，优品草稿与 eBay 后台草稿均保留。修改定时执行语义（如 `skipFill`、重试次数、提交门禁或互斥条件）前须先经用户确认并同步更新本文件及 `docs/dev-rules/ebay-browser.md` 的载体条款。

## 5. 跨机云同步落点与定时调度本机权威边界
- 本页纳入跨机云同步范围，实现与硬门禁统一遵守 `docs/dev-rules/ebay-cloud-sync.md`（改本页代码前须同读该总纲）。
- 云端落点：进入线上发布的草稿数据（优品 `EbayOptimizationDraft`、`publishRef`、描述/图片/标题最新快照）、发布任务 `EbayPublishTask` 结果与上架成功后的线上 `EbayListing` 归属落服务端真源；一台电脑完成上架并移出线上发布后，另一台电脑的线上发布列表同样移除该草稿并可在优品/线上产品看到对应状态。
- 定时调度本机权威（明确例外，防双机重复刊登）：第 2/4 节「调度状态存 scoped localStorage 与主进程 DB（主进程 DB 为调度权威）」继续有效——定时发布开关、定时计划、后台 tick 与执行会话**只留本机，不跨机同步、不跨机启用**。若用户在多台电脑都手动开启同一店铺的定时发布，各端执行前须以服务端最新草稿状态复核（已上架或已打回优品 `returnedAt` 已清的草稿跳过），并在提示中建议只保留一台电脑开启自动发布。
- 打回优品与移出衔接：「打回优品」写服务端业务流转（移除云端本地产品有效行、保留优品草稿），各端本机 SQLite 行与临时媒体目录按云端同步结果清理；单机清理本机缓存不得误删云端共享草稿。断网时手动/自动发布的新增准备与状态写回降级为明确中文报错，不得把未确认的上架伪报成功。

## 6. 商品列表分页栏与每页条数本机记忆
- 适用场景：eBay 线上发布·本地定时发布候选表格（`scheduledCandidates`）底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 本地定时发布表格行按 `scheduledCandidates` 全集分页切片渲染，存储键 `list-page-size:v1:ebay-publish-schedule`；行内开关、手动发布、时间设置等按钮仍按各自行 `item.id` 操作。
- 并存例外（对第 3 节 L41「表头全选自动发布套到当前 `scheduledCandidates`」的补充说明而非缩窄）：「全选自动发布」（`confirmSelectSchedule`）是批量写入发布计划的即时动作而非勾选态，分页后仍作用于全集 `scheduledCandidates`，避免只设置第 1 页导致其余候选漏发；若后续改为勾选集驱动须先经用户确认并再改规则。
- 与 `docs/dev-rules/ebay-cloud-sync.md` 同读；`enabled` 开关仍只留本机不上云。
