# 开发规则：AI跨境（eBay平台）→ 跨机云同步总纲

> pageKey：`ebay-cloud-sync`　对应文件：`docs/dev-rules/ebay-cloud-sync.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 适用范围：本总纲是 AI跨境（eBay平台，`page='ebay'`）跨电脑、跨设备数据一致性的公共约束，覆盖 9 个业务页：本地产品（`ebay-local`，`activeTab='local'`）、AI优化 5 模式（`ebay-title` / `ebay-content` / `ebay-image` / `ebay-video` / `ebay-pricing`，`activeTab='optimize'`）、优品仓库（`ebay-premium`，`activeTab='premium'`）、线上发布（`ebay-publish`，`activeTab='publish'`）、线上产品（`ebay-library`，`activeTab='library'`）。修改上述 9 页任何代码（含渲染层、主进程、preload、共享模块、服务端 ebay 模块）时，除本页规则外必须同时完整阅读并遵守本总纲。
- 开发规则弹窗入口：上述 9 页在顶栏「开发规则」弹窗内提供「当前页规则 / 跨机云同步总纲」下拉切换；映射上 `resolveDevRuleKey({ page: 'ebay', subTab: 'cloud-sync' })` 返回 `ebay-cloud-sync`，而各业务页默认 `resolveDevRuleKey` 仍返回原单页 key（不得改成总纲 key）。
- 跨机店铺身份纯函数锚点：`src/shared/ebayStoreIdentity.ts`（`computeEbayExternalStoreKey` 等纯函数，禁止在渲染层或主进程各处散落字符串拼接公式）。
- 服务端锚点：Fastify 路由前缀 `/api/ebay`（`server/src/app.ts` 注册 `server/src/modules/ebay/routes.ts`），仓储 `server/src/modules/ebay/repository.ts` 的 `EbayRepository(orgId, db)`；Prisma 模型 `EbayStore`、`EbayListing`、`EbayStoreCategory`、`EbayLocalProduct`、`EbayLocalProductSnapshot`、`EbayLocalProductMedia`、`EbayOptimizationDraft`、`EbayTitleDecision`、`EbayContentOptimizationRecord`、`EbayPublishTask`；媒体路由 `/api/media/uploads`、`/api/media/sign-upload`、`/api/media/sign-download`（`server/src/modules/media/routes.ts`，驱动由服务端 `MEDIA_DRIVER` 决定 local 或 oss）。
- 桌面端锚点：主进程 `src/main/main.ts` 的 ebay 相关 IPC（`database?.getEbayLocalProducts`、`saveEbayLocalProductSnapshot`、`optimizationDrafts`、`listings` 等现有入口）改为经统一服务端客户端访问 `/api/ebay/*`（服务端地址取 `src/main/serverConfig.ts` 的 `readServerUrl()`，鉴权复用当前登录会话 `accessToken` 的 `Authorization: Bearer` 头，`net.fetch` 带超时），本机 `AppDatabase`（SQLite）只作本机缓存与浏览器执行工作集。

## 2. 流程框架与上下游衔接
- 稳定店铺身份（跨机关联唯一键）：同一组织（`orgId`）内，两台电脑可能给同一个 eBay 店起不同本机店名（如「美国主店」与「砚都汽车店」）并生成不同本机 `store.id`，**店名与本机 `store.id` 均不得作为跨机关联键**。统一使用 `externalStoreKey`：
  - 首选登录帐号键：当 `loginUsername` 去空白非空时，取 `login:` + `trim(loginUsername).toLowerCase()` + `|` + `marketplaceId`（`marketplaceId` 空时归一为 `EBAY_US`，统一大写）。
  - 兜底卖家键：当 `loginUsername` 为空但 `sellerId` 非空且不等于占位串（如 `待同步`）时，取 `seller:` + `trim(sellerId).toLowerCase()` + `|` + `marketplaceId`。
  - 两者均缺失时返回 `null`：此类店铺不参与跨机自动合并，保持本机独立展示并中文提示「该店铺缺少 eBay 登录帐号或卖家 ID，暂不能跨机同步，请补全店铺登录信息」。
  - 服务端 `ebay_stores` 持久化 `externalStoreKey` 列并建 `(orgId, externalStoreKey)` 唯一索引（迁移前允许 NULL，回填后由写入路径保证非空）。桌面端连接服务端时，按 `externalStoreKey` 在本组织内解析（或经服务端创建/认领）唯一的云端 `storeId`，把本机店铺映射到该 `storeId`；**不得因两端本机 `store.id` 不同就各建一条店铺数据**。
  - 历史同名/同身份多店归并：同 `orgId` 下已存在多条 `EbayStore` 指向同一 `externalStoreKey` 时，保留最早创建且数据完整的一条为主记录，其余店铺的本地产品、草稿、标题/描述优化记录、线上 listing 按商品键重挂到主 `storeId`（重挂时遵守下述去重与冲突规则），不删除 eBay 线上任何商品。桌面端切换为云端 `storeId` 后，本机店名可保留本机偏好显示，但数据读写一律走映射后的云端 `storeId`。
- 数据真源与读写链路：联网状态下，本地产品快照、AI优化各阶段草稿（标题/描述/图片/视频/售价）、优品草稿（`EbayOptimizationDraft`）、线上产品 `EbayListing` 与店铺目录 `EbayStoreCategory` / 类目工作区，均以服务端 PostgreSQL 为唯一真源；本机 SQLite 仅保存已同步副本的缓存，写入必须先写服务端成功、再落本机缓存并刷新界面，严禁先写本机 SQLite 就返回成功。
- 幂等键与去重口径：本地产品按 `(云端 storeId, marketplaceId, listingId)` 唯一（与服务端 `EbayLocalProduct` 现有 `@@unique` 一致；若 listingId 尚未分配为空串时，以快照业务指纹字段去重并避免把不同商品混成空串键）；优品草稿与本地产品互斥展示规则（见 `ebay-local` / `ebay-premium`）在服务端数据层面同样成立——某商品转入优品草稿后，云端其它端拉取时本地产品列表不得再出现该商品有效行，反之打回本地同理。
- 冲突处理（乐观锁 + 明确新者胜）：
  - 更新类接口必须携带客户端读到的 `baseUpdatedAt`（或版本号）；服务端发现记录当前 `updatedAt` 晚于 `baseUpdatedAt` 时，不得静默覆盖，返回 HTTP 409 冲突错误（中文说明）并在响应中附服务端最新版本数据，由桌面端提示「该商品刚在另一台电脑更新（最新修改时间 …）。为避免覆盖对方修改，本次未保存；请核对最新内容后重试」并提供「载入最新」动作。
  - 首次把历史本机数据并入云端（首次同步迁移）时，按记录自身业务修改时间 `updatedAt` 比较：同键已存在云端记录则新者胜（时间相等时保留云端版本，不覆盖云端）；较旧本机副本只写入本机缓存备份，不覆盖云端较新版本。首次迁移须幂等，可重复执行不产生重复记录。
  - 草稿分阶段独立字段（如标题草稿与图片采纳与描述草稿属于同一草稿记录的不同字段）优先做字段级合并：仅提交本次实际变更的字段补丁，避免整篇旧快照覆盖另一台电脑刚保存的其它阶段成果。
- 图片与媒体跨机同步：服务端 `EbayLocalProductMedia` / 草稿图片引用的远端地址必须指向可跨机访问的媒体存储（`/api/media` 的 local 服务端存储或 OSS key，禁止只把某台电脑的 `file://` 本机绝对路径或临时本机 HTTP 地址当成云端图片地址写入同步 payload）。另一端拉到含远端图片的产品/草稿时，由主进程下载图片落盘到本机产品媒体目录，校验尺寸/大小后回填本机 `localPath` 与 `downloadStatus='DOWNLOADED'`，保持 `ebay-local` 的本地图片门禁（≥500px、≤12MB、最多 24 张、DOWNLOADED）继续成立；尚未下载完成时界面显示下载中状态，不得谎报图片已就绪。已下载且内容哈希一致的文件直接复用本机缓存，不重复下载。
- localStorage 中商品级状态的同步口径：图片优化最终图集采纳状态（本机键 `ebay-image-simplified:v1:<listingId>`，含 `keptByCategory`、`preConfirmKept` 等决定 `imageAdoptionComplete` 的数据）与售价设定利润假设（前缀 `ebay-profit-assumptions:`）属于跨机一致性范围：随对应商品/草稿的同步载荷在服务端持久化，换机后拉取商品时恢复；本机 `localStorage` 仍可作为即时读写缓存，但与云端不一致时以服务端版本更新者为准。图片采纳恢复后不得绕过 `ebay-image` 原有检查门禁或伪造 `finalImageInspectionPassed`。
- 明确不同步、仅留本机的数据：
  - eBay 登录密码明文、本机 Cookie/浏览器会话分区（`persist:...`）、本机 OAuth 授权浏览器会话、证书与本机文件对话框临时路径不上云；服务端店铺凭据沿用既有 `MarketplaceAccountCredential` 与服务端 OAuth 接口，不改动 eBay OAuth、凭据存储与登录判定口径。
  - 线上发布的**定时发布开关、定时计划与后台 tick 调度状态**继续仅存本机 scoped localStorage 与主进程 DB（主进程 DB 仍为调度执行权威），**不跨机同步 enabled 开关与调度计划**，避免两台电脑同时自动刊登同一草稿。跨机同步的是发布结果与商品状态：优品 `returnedAt`、本地行移除/互斥关系、发布任务与 listing 结果（`publishRef`、`draftQuantity`、线上 `listings` 新增/更新）。
  - 纯会话内 UI 状态（搜索词、当前选中目录、弹窗勾选、滚动位置、加载进度）不同步。
- 线上产品（`listings`）与目录：`listings` 与 `categoryWorkspace` 改为读写服务端 `/api/ebay/listings`、`/api/ebay/stores/:storeId/categories/workspace`、`/api/ebay/stores/:storeId/categories`，`EbayListing` 按 `(storeId, listingId)` 跨机一致；从 eBay 拉取的增量同步/目录同步仍可由当前操作电脑发起，但同步结果落服务端库，另一台电脑直接读取同一云端数据。删除语义必须区分：
  - 「移出本地产品/打回优品/退回报价阶段」（如 `sendBackToPremium`、删除本地快照接口语义中属于业务流转的动作）：写服务端真源，按既定互斥规则让两端本地产品列表同步移除；历史快照版本（`EbayLocalProductSnapshot`）保留用于追溯。
  - 「仅清理本机缓存」与「删除云端记录」分开：断网/清理缓存/移除本机浏览器工作集不得调用云端 DELETE。`removeLocalListing` 等删除线上产品本机记录的操作，在云端真源模式下只删除本机缓存副本或按规则解除本机关联，绝不因一台电脑清缓存而误删组织内其它同事共享的线上产品真源或改动 eBay 在架商品。
  - 服务端 DELETE `/local-products/:id` 只由明确的业务删除动作触发，且须传 `baseUpdatedAt` 校验与操作者权限校验；服务端按 `orgId` 隔离并写审计日志。

## 3. 硬门禁与禁止事项
- 授权门禁（服务端不可省略）：所有 `/api/ebay` 同步读写接口必须校验登录态、按 `request.currentUser.orgId` 隔离（`EbayRepository(orgId)`），并按 `currentUser.storeScope`（源自 `UserStoreGrant` 店铺授权范围，`null` 表示全店授权）过滤或 `assertStoreAccess(user, storeId)` / `scopedList` 校验目标 `storeId` 在授权范围内；写入接口继续挂既有权限码（`product.edit` 写产品/草稿/本地产品，`publish.run` 写发布任务，`collection.run` 触发目录/listing 同步，`store.manage` 管店铺），不得为图省事放开成跨组织或越权店铺可读可写。
- 桌面端不得伪造成功或静默降级为离线写：服务端不可达（网络超时、`net::` / `ERR_` 失败、5xx）时，读路径可展示本机最近一次同步缓存但必须在页面显著位置提示「当前离线，展示本机缓存数据（最后同步时间 …），修改已暂停，联网后自动恢复」；写路径（保存本地产品、保存优化草稿、移入/打回优品、修改图片采纳、保存利润假设、删除快照、修改目录归类等）必须直接拒绝并提示联网后重试，严禁「服务端写失败但写本机 SQLite 后提示保存成功」。恢复联网后提示用户刷新或自动拉取服务端最新真源。
- 禁止跨机重复刊登与凭据上云：不得把定时发布 `enabled` 开关、定时计划同步到另一台电脑自动开启调度；不得上传、记录或提交 eBay 密码明文、会话 Cookie、accessToken/refreshToken 到日志或规则文档；不得在同步接口里绕过既有 eBay OAuth 与店铺登录状态判定。
- 禁止破坏既有业务门禁：跨机同步只是改「数据存哪里、怎么对齐」，绝不放宽任何页面原有硬门禁——`ebay-local` 图片/标题≤80/价格等保存门禁、`ebay-title` 80 字符与 `auditEbayTitle` 审核门禁、`ebay-content` 完整性/事实门禁与「中文仅供内部核对，不会写入 eBay」、`ebay-image` 图片采纳与检查门禁、`ebay-pricing` 图片检查与售价核算门禁、`ebay-premium` 互斥与就绪门禁、`ebay-publish` 发布前校验与「手动发布不点最终提交」口径、`ebay-library` 安全下架/删除保护。
- 禁止跨组织/跨身份串数据：同一台电脑切换登录不同组织或不同 `storeScope` 账号时，必须重新按当前 `orgId + externalStoreKey` 解析云端 `storeId`，本机缓存键须带组织/云端 `storeId` 维度或及时失效，严禁把上一个组织/账号的本机缓存当当前组织数据展示或上传。
- 生产迁移与部署边界：对生产 PostgreSQL 执行 Prisma schema 迁移、历史店铺回填或重复数据归并前，必须先给出只读影响评估/diff（涉及表、预计行数、重复归并清单、回滚方式）并取得用户明确确认；未经确认只允许在测试库/本地隔离库执行迁移与测试。
- 测试纪律：新增服务端与主进程同步逻辑必须先写失败测试（RED）再实现转绿（GREEN）；判定、键计算、冲突比较、映射选择逻辑抽成可单测的纯函数；测试临时目录统一使用已在 `src/main/__tests__/tempDirSweep.ts` 登记的前缀。

## 4. 错误文案与持久化边界
- 报错统一中文「根因＋下一步指引」并经 `readableError` 处理，严禁把 `net::` / `ERR_`、Prisma 原始错误码或英文堆栈直出界面；常见场景口径：
  - 网络不可达（读缓存）：「暂时连不上服务器，当前展示本机缓存数据（最后同步：<时间>）；联网后将自动刷新。」
  - 网络不可达（写被拒）：「暂时连不上服务器，本次修改未保存；请检查网络连接，联网恢复后重试。」
  - 乐观锁冲突（409）：「该商品已在另一台设备被更新，本次未覆盖对方修改；请点击「载入最新」核对后重试。」
  - 店铺无法跨机关联：「该店铺缺少 eBay 登录帐号或卖家 ID，暂不能跨机同步；请在店铺设置补全登录信息后重试。」
  - 云端图片下载失败：「第 N 张云端商品图片下载失败，本地尚未就绪；请联网后点击重试下载，或手动选择本地图片。」
  - 越权店铺（403）：「当前帐号未被授权操作该店铺，请联系主帐号在成员管理中开通店铺权限。」
- 持久化分层边界一句话口径：云端 PostgreSQL（按 `orgId` 与 `externalStoreKey` 组织的店铺、本地产品/快照/媒体、优化/优品草稿、标题与内容优化记录、线上 listings 与目录、以及随商品存储的图片采纳状态与利润假设）是跨机共享真源；本机 SQLite `AppDatabase`、产品媒体目录与 `localStorage` 只是本机缓存/执行工作集（其中定时调度开关与计划只在本机主进程 DB/localStorage，不进云端）。各单页规则正文中出现「存本地数据库」「保存本地产品快照」「均存后端数据库」「保存到草稿资产」等持久化表述时，自各页追加的「跨机云同步落点」节起，统一按本节口径解释为「联网时先写服务端真源并同步本机缓存，断网拒绝写入」，而非「只写本机 SQLite」；各页第 1–4 节（及既有追加节）的其它流程、校验门禁、UI 互斥与禁止事项不变。
- 修改同步字段范围、冲突规则或新增同步页面时，须先经用户确认，同步更新本文件与受影响的 9 篇单页规则追加节（追加新 `##` 节续编号，不改既有章节正文），并同步更新 `AGENTS.md`、`src/shared/devRules.ts` 与相关守卫测试。
