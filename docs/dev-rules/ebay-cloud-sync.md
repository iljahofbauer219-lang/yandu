# 开发规则：AI跨境（eBay平台）→ 跨机云同步总纲

> pageKey：`ebay-cloud-sync`　对应文件：`docs/dev-rules/ebay-cloud-sync.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

1. **适用范围与九页清单**：本总纲约束 AI跨境（eBay平台，`page='ebay'`）跨电脑、跨设备数据一致性，覆盖 9 个业务页：本地产品（`ebay-local`，`activeTab='local'`）、AI优化 5 模式（`ebay-title` / `ebay-content` / `ebay-image` / `ebay-video` / `ebay-pricing`，`activeTab='optimize'`）、优品仓库（`ebay-premium`，`activeTab='premium'`）、线上发布（`ebay-publish`，`activeTab='publish'`）、线上产品（`ebay-library`，`activeTab='library'`）。修改上述 9 页任何代码（含渲染层、主进程、preload、共享模块、服务端 ebay 模块）时，除本页规则外必须同时完整阅读并遵守本总纲。
2. **规则弹窗与映射**：上述 9 页顶栏「开发规则」弹窗提供「当前页规则 / 跨机云同步总纲」下拉切换；`resolveDevRuleKey({ page: 'ebay', subTab: 'cloud-sync' })` 返回 `ebay-cloud-sync`，而各业务页默认 `resolveDevRuleKey` 仍返回原单页 key，不得改成总纲 key。
3. **店铺身份纯函数锚点**：跨机店铺身份计算集中在 `src/shared/ebayStoreIdentity.ts`（`computeEbayExternalStoreKey` 等纯函数），禁止在渲染层或主进程各处散落字符串拼接公式。
4. **服务端与模型锚点**：Fastify 路由前缀 `/api/ebay`（`server/src/app.ts` 注册 `server/src/modules/ebay/routes.ts`），仓储 `server/src/modules/ebay/repository.ts` 的 `EbayRepository(orgId, db)`；Prisma 模型含 `EbayStore`、`EbayListing`、`EbayStoreCategory`、`EbayLocalProduct`、`EbayLocalProductSnapshot`、`EbayLocalProductMedia`、`EbayOptimizationDraft`、`EbayTitleDecision`、`EbayContentOptimizationRecord`、`EbayPublishTask`。媒体路由为 `/api/media/uploads`、`/api/media/sign-upload`、`/api/media/sign-download`（`server/src/modules/media/routes.ts`），驱动由服务端 `MEDIA_DRIVER` 决定 local 或 oss。
5. **桌面端访问锚点**：主进程 `src/main/main.ts` 的 ebay IPC（`database?.getEbayLocalProducts`、`saveEbayLocalProductSnapshot`、`optimizationDrafts`、`listings` 等现有入口）改为经统一服务端客户端访问 `/api/ebay/*`：服务端地址取 `src/main/serverConfig.ts` 的 `readServerUrl()`，鉴权复用当前登录会话 `accessToken` 的 `Authorization: Bearer` 头，`net.fetch` 带超时；本机 `AppDatabase`（SQLite）只作本机缓存与浏览器执行工作集。

## 2. 流程框架与上下游衔接

```mermaid
flowchart TB
  A["本机店铺身份"] --> B["计算跨机统一键"]
  B --> C{"身份键是否有效"}
  C -->|无效| D["提示补全并保持独立"]
  C -->|有效| E["解析云端唯一店铺"]
  E --> F["读服务端共享真源"]
  E --> G["携带版本写服务端"]
  G --> H{"版本冲突检查"}
  H -->|通过| I["落云端并更新缓存"]
  H -->|冲突| J["返回最新并提示载入"]
```

1. **身份键铁律**：同一组织（`orgId`）内两台电脑可能给同一 eBay 店起不同本机店名（如「美国主店」与「砚都汽车店」）并生成不同本机 `store.id`；**店名与本机 `store.id` 均不得作为跨机关联键**，统一使用 `externalStoreKey`。
2. **首选登录帐号键**：当 `loginUsername` 去空白非空时，取 `login:` + `trim(loginUsername).toLowerCase()` + `|` + `marketplaceId`（`marketplaceId` 空时归一为 `EBAY_US`，统一大写）。
3. **兜底卖家键**：当 `loginUsername` 为空但 `sellerId` 非空且不等于占位串（如 `待同步`）时，取 `seller:` + `trim(sellerId).toLowerCase()` + `|` + `marketplaceId`。
4. **身份缺失处理**：两者均缺失时返回 `null`，此类店铺不参与跨机自动合并，保持本机独立展示并中文提示「该店铺缺少 eBay 登录帐号或卖家 ID，暂不能跨机同步，请补全店铺登录信息」。
5. **云端唯一索引与映射**：服务端 `ebay_stores` 持久化 `externalStoreKey` 列并建 `(orgId, externalStoreKey)` 唯一索引（迁移前允许 NULL，回填后由写入路径保证非空）。桌面端连接服务端时按 `externalStoreKey` 在本组织内解析（或经服务端创建/认领）唯一云端 `storeId`，把本机店铺映射到该 `storeId`；**不得因两端本机 `store.id` 不同就各建一条店铺数据**。
6. **历史多店归并**：同 `orgId` 下多条 `EbayStore` 指向同一 `externalStoreKey` 时，保留最早创建且数据完整的一条为主记录，其余店铺的本地产品、草稿、标题/描述优化记录、线上 listing 按商品键重挂到主 `storeId`（遵守去重与冲突规则），不删除 eBay 线上任何商品。切换云端 `storeId` 后本机店名可保留本机偏好显示，但数据读写一律走映射后的云端 `storeId`。
7. **数据真源与写序**：联网时本地产品快照、AI优化各阶段草稿（标题/描述/图片/视频/售价）、优品草稿（`EbayOptimizationDraft`）、线上产品 `EbayListing` 与店铺目录 `EbayStoreCategory` / 类目工作区均以服务端 PostgreSQL 为唯一真源；本机 SQLite 只存已同步副本缓存。写入必须先写服务端成功、再落本机缓存并刷新界面，严禁先写本机 SQLite 就返回成功。
8. **幂等键与互斥**：本地产品按 `(云端 storeId, marketplaceId, listingId)` 唯一（与服务端 `EbayLocalProduct` 现有 `@@unique` 一致；`listingId` 未分配为空串时以快照业务指纹字段去重，避免不同商品混成空串键）。优品草稿与本地产品互斥规则（见 `ebay-local` / `ebay-premium`）在服务端同样成立：转入优品草稿后其它端拉取本地产品列表不得再出现该商品有效行，反之打回本地同理。
9. **乐观锁冲突**：更新接口必须携带客户端读到的 `baseUpdatedAt`（或版本号）；服务端发现当前 `updatedAt` 晚于 `baseUpdatedAt` 时不得静默覆盖，返回 HTTP 409（中文说明）并附服务端最新版本数据。桌面端提示「该商品刚在另一台电脑更新（最新修改时间 …）。为避免覆盖对方修改，本次未保存；请核对最新内容后重试」并提供「载入最新」动作。
10. **首次迁移新者胜**：首次把历史本机数据并入云端按记录自身业务 `updatedAt` 比较：同键已有云端记录则新者胜，时间相等保留云端版本不覆盖；较旧本机副本只写本机缓存备份，不覆盖云端较新版本。首次迁移须幂等，重复执行不产生重复记录（首同步墓碑例外见第 5 节）。
11. **字段级合并**：草稿分阶段独立字段（标题草稿、图片采纳与描述草稿属同一草稿记录不同字段）优先字段级合并，仅提交本次实际变更字段补丁，避免整篇旧快照覆盖另一台电脑刚保存的其它阶段成果。
12. **云端媒体地址门禁**：`EbayLocalProductMedia` / 草稿图片引用的远端地址必须指向可跨机访问的媒体存储（`/api/media` local 服务端存储或 OSS key），禁止把某台电脑 `file://` 绝对路径或临时本机 HTTP 地址写入同步 payload。
13. **图片落盘与门禁**：另一端拉到含远端图片的产品/草稿时，由主进程下载到本机产品媒体目录，校验尺寸/大小后回填本机 `localPath` 与 `downloadStatus='DOWNLOADED'`，保持 `ebay-local` 本地图片门禁（≥500px、≤12MB、最多 24 张、DOWNLOADED）；未下载完界面显示下载中，不得谎报已就绪。已下载且内容哈希一致的文件直接复用本机缓存不重复下载。
14. **图片采纳与利润假设**：本机键 `ebay-image-simplified:v1:<listingId>`（含 `keptByCategory`、`preConfirmKept` 等决定 `imageAdoptionComplete` 的数据）与前缀 `ebay-profit-assumptions:` 的售价利润假设属跨机一致性范围：随商品/草稿同步载荷在服务端持久化，换机拉取时恢复；本机 `localStorage` 只作即时缓存，不一致时以服务端版本更新者为准。恢复图片采纳不得绕过 `ebay-image` 原检查门禁或伪造 `finalImageInspectionPassed`。
15. **凭据与登录态不上云**：eBay 登录密码明文、本机 Cookie/浏览器会话分区（`persist:...`）、本机 OAuth 授权浏览器会话、证书与本机文件对话框临时路径不上云；服务端店铺凭据沿用既有 `MarketplaceAccountCredential` 与服务端 OAuth 接口，不改动 eBay OAuth、凭据存储与登录判定口径。
16. **定时调度只留本机**：线上发布的**定时发布开关、定时计划与后台 tick 调度状态**仅存本机 scoped localStorage 与主进程 DB（主进程 DB 仍为调度执行权威），**不跨机同步 enabled 开关与调度计划**，避免两台电脑同时自动刊登同一草稿。跨机同步的是发布结果与商品状态：优品 `returnedAt`、本地行移除/互斥关系、发布任务与 listing 结果（`publishRef`、`draftQuantity`、线上 `listings` 新增/更新）。纯会话内 UI 状态（搜索词、当前选中目录、弹窗勾选、滚动位置、加载进度）不同步。
17. **线上产品与目录端点**：`listings` 与 `categoryWorkspace` 读写 `/api/ebay/listings`、`/api/ebay/stores/:storeId/categories/workspace`、`/api/ebay/stores/:storeId/categories`，`EbayListing` 按 `(storeId, listingId)` 跨机一致；从 eBay 拉取的增量/目录同步可由当前电脑发起，但结果落服务端库，其它端直接读同一云端数据。
18. **删除语义区分**：「移出本地产品/打回优品/退回报价阶段」（如 `sendBackToPremium` 等业务流转）写服务端真源，按互斥规则让两端本地产品列表同步移除，历史快照 `EbayLocalProductSnapshot` 保留追溯。「仅清理本机缓存」与「删除云端记录」分开：断网/清缓存/移除本机浏览器工作集不得调云端 DELETE；`removeLocalListing` 等删除线上产品本机记录只删本机缓存副本或解除本机关联，绝不因一台电脑清缓存误删组织共享真源或改动 eBay 在架商品。
19. **云端 DELETE 门禁**：服务端 DELETE `/local-products/:id` 只由明确业务删除动作触发，须传 `baseUpdatedAt` 校验与操作者权限校验，服务端按 `orgId` 隔离并写审计日志（局部同步对整店替换的例外见第 7 节）。
20. **成员归属字段与落点**：本地产品归属成员记为 `ownerUserId`（云端随快照 `extras.ownerUserId` 持久化与下发，本机落 `ebay_local_products.owner_user_id` 列并映射为 `ownerUserId`，主进程经 `setEbayLocalProductOwner` 写入、`applyExtrasToLocalCache` 回填）。从我的货盘「送 eBay」产生的新行 `listingId` 为 `PALLET-<warehouseProductId>~<userId>` 并写入 `ownerUserId`；其余既有行按已有归属或首次同步认领规则处理。
21. **返回层过滤、云端仍按店铺全集存储与拉取**：本地产品成员独享不靠把云端存储拆成成员分区实现。云端 GET `/local-products` 仍按 `orgId` 与 `storeScope` 返回店铺全集；主进程 `EbayCloudSyncService` 在推送上云循环、回写本机结果列表（`listLocalProducts` 在线/离线 `'all'` 分支）统一用 `isVisibleToSession(row)` 过滤——`session.userId` 为空（旧会话未传 userId）不过滤以保持兼容；非空时仅 `row.ownerUserId` 为空或等于 `session.userId` 的行对当前成员可见。由此做到「同一账号跨机可见、不同成员互不可见」。
22. **会话身份与缓存重载**：渲染层 `App.tsx` 调 `pushEbayCloudSession` 时 payload 携带 `userId`（当前登录成员 id），并把 `userId` 拼入 `scopeKey` 以便切账号时重置本页本地列表状态；主进程 `EbayCloudSyncService.setSession` 把 `userId` 纳入会话保存，`userId` 变化视为 `changedIdentity`，必须清空 `knownSynced` 等内存身份映射并重新加载，严禁沿用上一位成员会话的同步状态。
23. **无主认领与推送拒绝**：本机 `ownerUserId` 为空的存量行对当前账号可见，在 `listLocalProducts` 同步推送或 `syncLocalProductToCloud` 主动同步时，若属本机未认领/已知同步无主行可认领为 `session.userId`（写本机 `owner_user_id` 并随 `extras.ownerUserId` 上云）；而归属明确是其他成员的本地行，`syncLocalProductToCloud` 必须抛中文错误「该产品属于其他成员账号，请切换回所属账号操作」拒绝推送。云端无主行首次拉回落本机时只写云端带下的非空归属，不擅自把本机无主行改写成当前账号后强占他人数据。

## 3. 硬门禁与禁止事项

1. **服务端授权门禁**：所有 `/api/ebay` 同步读写接口必须校验登录态、按 `request.currentUser.orgId` 隔离（`EbayRepository(orgId)`），并按 `currentUser.storeScope`（源自 `UserStoreGrant` 店铺授权，`null` 表示全店授权）过滤或 `assertStoreAccess(user, storeId)` / `scopedList` 校验目标 `storeId` 在授权范围内。写接口继续挂权限码：`product.edit` 写产品/草稿/本地产品、`publish.run` 写发布任务、`collection.run` 触发目录/listing 同步、`store.manage` 管店铺，不得放开成跨组织或越权店铺可读写。
2. **禁止离线伪造写成功**：服务端不可达（网络超时、`net::` / `ERR_` 失败、5xx）时，读路径可展示本机最近同步缓存，但须在页面显著位置提示「当前离线，展示本机缓存数据（最后同步时间 …），修改已暂停，联网后自动恢复」。写路径（保存本地产品、保存优化草稿、移入/打回优品、修改图片采纳、保存利润假设、删除快照、修改目录归类等）必须直接拒绝并提示联网后重试，严禁服务端写失败却写本机 SQLite 后提示保存成功。恢复联网后提示刷新或自动拉取服务端最新真源。
3. **禁止重复刊登与泄密**：不得把定时发布 `enabled` 开关、定时计划同步到另一台电脑自动开启调度；不得上传、记录或提交 eBay 密码明文、会话 Cookie、accessToken/refreshToken 到日志或规则文档；不得在同步接口绕过既有 eBay OAuth 与店铺登录状态判定。
4. **不放宽原业务门禁**：跨机同步只改数据存哪里与怎么对齐，绝不放宽各页硬门禁：`ebay-local` 图片/标题≤80/价格等保存门禁、`ebay-title` 80 字符与 `auditEbayTitle` 审核、`ebay-content` 完整性/事实门禁与「中文仅供内部核对，不会写入 eBay」、`ebay-image` 图片采纳与检查、`ebay-pricing` 图片检查与售价核算、`ebay-premium` 互斥与就绪、`ebay-publish` 发布前校验与「手动发布不点最终提交」、`ebay-library` 安全下架/删除保护。
5. **跨组织缓存隔离**：同一电脑切换登录不同组织或不同 `storeScope` 账号时，必须重新按当前 `orgId + externalStoreKey` 解析云端 `storeId`；本机缓存键须带组织/云端 `storeId` 维度或及时失效，严禁把上一组织/账号的本机缓存当当前组织数据展示或上传。
6. **生产迁移边界**：对生产 PostgreSQL 执行 Prisma schema 迁移、历史店铺回填或重复数据归并前，必须先给出只读影响评估/diff（涉及表、预计行数、重复归并清单、回滚方式）并取得用户明确确认；未经确认只允许在测试库/本地隔离库执行迁移与测试。
7. **测试纪律**：新增服务端与主进程同步逻辑必须先写失败测试（RED）再实现转绿（GREEN）；判定、键计算、冲突比较、映射选择抽成可单测纯函数；测试临时目录统一使用已在 `src/main/__tests__/tempDirSweep.ts` 登记的前缀。
8. **成员归属不替代组织与店铺权限门禁**：`ownerUserId` 只是本地产品在成员之间的业务隔离维度，不能替代第 1 条 `orgId` 隔离、`storeScope` 店铺授权过滤与 `product.edit` 等 RBAC 权限码校验，也不得把云端 `EbayLocalProduct` 改成按成员隔离存储分区而破坏同店唯一键与台账对账。

## 4. 错误文案与持久化边界

1. **错误统一口径**：报错统一中文「根因＋下一步指引」并经 `readableError` 处理，严禁把 `net::` / `ERR_`、Prisma 原始错误码或英文堆栈直出界面。
2. **网络不可达（读缓存）**：「暂时连不上服务器，当前展示本机缓存数据（最后同步：<时间>）；联网后将自动刷新。」
3. **网络不可达（写被拒）**：「暂时连不上服务器，本次修改未保存；请检查网络连接，联网恢复后重试。」
4. **乐观锁冲突（409）**：「该商品已在另一台设备被更新，本次未覆盖对方修改；请点击「载入最新」核对后重试。」
5. **店铺无法跨机关联**：「该店铺缺少 eBay 登录帐号或卖家 ID，暂不能跨机同步；请在店铺设置补全登录信息后重试。」
6. **云端图片下载失败**：「第 N 张云端商品图片下载失败，本地尚未就绪；请联网后点击重试下载，或手动选择本地图片。」
7. **越权店铺（403）**：「当前帐号未被授权操作该店铺，请联系主帐号在成员管理中开通店铺权限。」
8. **持久化分层解释**：云端 PostgreSQL（按 `orgId` 与 `externalStoreKey` 组织的店铺、本地产品/快照/媒体、优化/优品草稿、标题与内容优化记录、线上 listings 与目录，以及随商品存储的图片采纳状态与利润假设）是跨机共享真源；本机 SQLite `AppDatabase`、产品媒体目录与 `localStorage` 只是本机缓存/执行工作集（定时调度开关与计划只在本机主进程 DB/localStorage，不进云端）。
9. **单页旧表述统一解释**：各单页规则出现「存本地数据库」「保存本地产品快照」「均存后端数据库」「保存到草稿资产」等表述时，自各页追加的「跨机云同步落点」节起统一解释为「联网时先写服务端真源并同步本机缓存，断网拒绝写入」，而非只写本机 SQLite；各页第 1–4 节（及既有追加节）其它流程、校验门禁、UI 互斥与禁止事项不变。
10. **同步变更确认范围**：修改同步字段范围、冲突规则或新增同步页面须先经用户确认，同步更新本文件与受影响 9 篇单页规则追加节（追加新 `##` 节续编号，不改既有章节正文），并同步 `AGENTS.md`、`src/shared/devRules.ts` 与相关守卫测试。

## 5. 首同步墓碑保护与线上产品缓存新鲜度例外

1. **适用场景**：某台电脑「移除入选」（云端 `stageRemovedAt` 非空）或彻底删除某本地产品后，另一台电脑仍留有本机缓存行或 `knownSynced` 缺失（如重装、状态文件丢失）；以及本机线上产品缓存比云端历史存量更新时。本节是对第 2、3 节相关一般口径的并存细化例外。
2. **首同步不复活墓碑**：对第 2 节「首次同步迁移（双向并集、新者胜）」的例外——自动首同步推送（`listLocalProducts` 内对 `!knownSynced` 本地行的 `firstSync` 推送）必须携带 `preserveStageRemoved: true`，**不得清空云端已有的非空 `stageRemovedAt`**。服务端 `syncEbayLocalProductSnapshot` 命中 `preserveStageRemoved && existing.stageRemovedAt !== ''` 时返回 `outcome='stage-removed'`，不得更新该行、不得新增快照版本、不得清空 `stageRemovedAt`。
3. **客户端墓碑落缓存**：收到 `outcome='stage-removed'`（或服务端 `skipped-older` 但该行因云端已移出而不在有效列表中）时，必须把本机对应缓存行按「移除入选」本机标记（`stage_removed_at`）移出，不得加入 `knownSynced`、不得写入本次返回的有效产品列表，也不得在后续轮询反复重推。
4. **显式业务动作豁免**：线上产品「下载到本地」（`downloadLocalProduct`）与优品「打回本地」（`seed-from-premium`）走 `syncLocalProductToCloud`（默认 `preserveStageRemoved=false`）时允许显式清除云端 `stageRemovedAt` 重新放回本地产品；`retry-media` 等被动刷新调用 `syncLocalProductToCloud` 必须传 `preserveStageRemoved: true`。
5. **移除入选跨机闭环**：「移除入选」必须写服务端 `stageRemovedAt`（先云端成功再本机缓存，断网拒写）；服务端 GET `/local-products` 只返回 `stageRemovedAt=''` 有效行。各端拉取时对本机 `knownSynced` 已同步过而云端有效列表已不存在的行，只做本机 `stage_removed_at` 阶段标记移出，保留历史快照与本地图片，绝不因本机拉取反推复活云端。
6. **彻底删除 404 幂等**：彻底删除（`removeLocalProduct`）调云端 DELETE；若云端返回 404（他机已先删）视为云端目标已达成，必须继续完成本机缓存行清理、清理版本/映射内存项并返回成功，不得因 404 中断导致本机残留或复活。
7. **listings 新鲜度例外**：对第 2 节「`listings` 以服务端 PostgreSQL 为唯一真源直接读取覆盖本机」的例外——`listListings` 从云端拉取 ACTIVE listings 后不得无条件用陈旧云端行覆盖本机：当本机 ACTIVE 列表非空且本机最大业务 `updatedAt` 晚于云端 ACTIVE 最大 `updatedAt`（或云端为空而本机非空）时，必须保留并返回本机列表，不执行覆盖写入。
8. **线上真值与生产治理**：线上产品业务真值以最近一次从 eBay API/后台实时同步结果为准（`saveListingsFromEbay` 仍同时写服务端与本机，云端非本批行按既有规则标 `ENDED`；局部同步例外见第 7 节）。服务端历史遗留陈旧 `ebay_listings` / `ebay_local_products` / `ebay_optimization_drafts` 存量清理属生产数据治理，必须先备份、出只读待删 diff 经用户确认后执行，不得靠界面删除逐台手工清理。
9. **远端全集墓碑对账不受成员可见性过滤影响**：计算本机 `knownSynced` 对账与阶段移除标记时，必须以云端返回的完整 `remote` / `remoteListingIds` 全集为依据（先对云端全集判断存续，再在写结果列表与媒体处理循环中按 `isVisibleToSession` 过滤当前成员可见行）。严禁把过滤掉他人 `ownerUserId` 行之后的子集当作「云端已删除」去标记本机 `stage_removed_at` 或反推墓碑上云，避免成员间互相误删快照可见状态。

## 6. 目录同步先写服务端真源与分块推送门禁

1. **适用场景**：线上产品目录同步、商品导入及任何本机 SQLite 与服务端 PostgreSQL 双写的目录/商品落库路径，均受本节「先云端后本机与分块」硬门禁约束。
2. **写序与分块上限**：必须先写服务端真源成功后再写本机缓存；大批量商品分块推送每块不超过 300 条，中间块 `scans` 与 `errors` 传空数组，仅末块携带全量 `scans` 与 `errors`（避免单次事务超过服务端 30s 超时）；跨机回写以云端 ACTIVE listings 为准并映射为本机 `storeId`。
3. **不得颠倒或误判**：不得先落本机缓存再异步补写云端（本机先写后失败或云端未落库会在跨机同步后复活旧数据）；不得把非完整目录扫描结果（`complete=false`）用于缺席下架判定。
4. **禁止伪造同步成功**：不得因推送超时、部分块失败或接口报错伪造同步成功；不得绕过服务端真源直接改本机 SQLite 冒充全组织同步完成。

## 7. 本 APP 上架台账跨机共享与 listings 范围清理例外

```mermaid
flowchart LR
  A["清理非本 APP 商品请求"] --> B["云端与本机双重备份"]
  B --> C{"底表完整与口令核对"}
  C -->|不通过| D["拒绝并中止清理"]
  C -->|通过| E["按块先删云端记录"]
  E --> F{"云端各块全成功"}
  F -->|有失败| G["中止且本机一行不删"]
  F -->|全成功| H["物理清理本机关联缓存"]
```

1. **适用场景**：9 个 eBay 业务页（重点线上产品、线上发布、本地产品、优品仓库）中本 APP 上架成功商品的跨机身份认定、listings 增量/局部同步，以及经用户确认的非本 APP listings 历史行清理。
2. **台账隔离与字段**：本 APP 上架台账（`EbayUploadLedger` / `ebay_app_upload_ledger`）按 `orgId` 与云端 `storeId` 隔离并跨机共享，服务端为唯一真源，唯一键 `(storeId, itemId)`；字段含 `itemId`、`sku`、`localProductId`、`draftId`、`loginUsername`、`sourceUserId` 与时间戳。`recordUploadLedger` 按 `(storeId, itemId)` upsert，`sourceUserId` 记实际操作者，空 `sku` 不得覆盖已有非空 `sku`。
3. **台账写入时机与容错**：本地产品转出落位、手动发布 `PUBLISHED` 成功、调度在架命中/发布成功落位（`landEbayPublishedListing`）时，除本机落位外同步调 `upsertListingScopedToCloud`（`POST /stores/:storeId/listings/scoped-sync` + 本机局部 upsert）与 `recordUploadLedger` 回写台账。云端/台账回写失败只记中文 `console.warn` 并保留已完成本地落位，不阻断本地业务落库；但**不得伪造「云端已同步/台账已上云」成功提示**，也不得把整条本地发布改判失败。
4. **台账认定口径**：Item ID 精确匹配为主、台账 SKU 精确匹配为辅，严禁标题模糊匹配。读取台账接口未连接云端时返回空数组或抛错，消费方在要求台账门禁的同步路径上必须拒绝写入而非按空台账放行全量。
5. **局部 upsert 例外**：对第 2 节 `/api/ebay/listings` 整店同步及第 5 节「云端非本批行按既有规则标 `ENDED`」口径的限定例外——本 APP 口径下 API 同步（`syncListingsScopedFromEbay`）、单条落位上云（`upsertListingScopedToCloud`）与目录同步（`syncEbayDirectoryProducts` 带 `scopeListingIds`）一律走 `/listings/scoped-sync` 与本机 `upsertEbayListingsPartial` 局部 upsert，**不再调用 `POST /listings/sync` 整店替换**，不得把云端或本机未在本次范围内的其它行批量标 `ENDED`。`listListings` 被动拉取仍保留第 5 节新鲜度门禁（收录范围后续放宽见第 8 节）。
6. **清理前置门禁**：非本 APP listings 行清理必须先完成云端 JSON 备份与本机 SQLite 备份、完整在售 SKU 底表（`skuScanComplete=true`，否则拒算）与只读 diff，再经用户口令 `确认清理非本 APP 商品` 与 `expectedRemoveCount` 双重核对（IPC `ebay:listings:cleanup-non-app` 实时重算 diff，数量不一致直接抛错不删任何行）。
7. **先云端后本机顺序**：按每块不超过 300 条调 `POST /stores/:storeId/listings/batch-delete`（权限 `product.edit`，`orgId` + `storeScope` 隔离），**先把云端各块全部删成功，之后才开始本机清理**。任一块云端删除失败立即中止并抛中文错，**本机一行不删**，如实报告已删云端块与失败原因，不得伪造整体成功；local-only 模式直接拒绝清理。
8. **本机物理清理例外**：作为对第 5 节「`listListings` 本机较新/云端为空时保留本机列表」及 `ebay-library.md` 第 6 节新鲜度保留本机条款的明确例外——上述口令确认清理在云端分块全成功后，必须调用 `AppDatabase.removeEbayListingsBatchLocal` **同步物理删除本机 `ebay_listings` 对应缓存行**（含 ACTIVE 与 ENDED）及本机 `ebay_title_decisions`、`ebay_title_handoffs`、`ebay_listing_absence_evidence` 关联记录，不靠 `listListings` 自动覆盖、也不受新鲜度比较拦截；本机无 `ebay_listing_sync_states` 表不得误写。除此之外的常规读取与被动同步，第 5 节与 `ebay-library.md` 第 6 节继续有效。
9. **绝对保护边界**：上述批量删除只作用于 listings 镜像与标题/缺席关联记录，**绝不调用或触碰 `ebay_local_products`（本地产品 7 行）、`EbayOptimizationDraft` 优品草稿及 eBay 线上在架刊登**，不做任何 eBay 下架/结束/删除 API 调用。

## 8. 线上产品店铺在售全集同步对台账过滤的并存例外

1. **并存例外声明**：本节生效后，第 7 节及 `ebay-library.md` 第 8 节中「`syncListingsScopedFromEbay` 与目录 DOWNLOAD 按本 APP 上架台账过滤收录范围」的限定，按 `docs/dev-rules/ebay-library.md` 第 10 节放宽为**收录 eBay 店铺在线在售商品全集（含非本 APP 上架商品）**；第 7 节其余条款逐字继续有效（本条优先于第 7 节台账收录过滤限定，但不取消第 7 节其它门禁）。
2. **台账定位不变**：`EbayUploadLedger` 写入时机、Item ID/SKU 精确认定与跨机共享不变，只作本 APP 上架溯源、不作收录门槛，绝不向台账回填非本 APP 商品。
3. **写入与保护不变**：listings 写入仍一律走 `POST /listings/scoped-sync`（≤300/块，`collection.run` 权限与 `storeScope` 隔离）与本机 `upsertEbayListingsPartial` 局部 upsert，先云端成功后本机缓存，不调整店替换接口；`listListings` 被动拉取第 5 节新鲜度门禁与 `cleanup-non-app` 口令清理门禁不变；绝不触碰 `ebay_local_products`、优品草稿与 eBay 线上刊登。

## 9. 商品列表分页栏与每页条数本机记忆

1. **组件与样式锚点**：eBay 9 个业务页接入分页后的本地界面态底部统一用 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式用全局 `.list-pagination` 系列类（`src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
2. **分页栏组成与条数**：仅过滤结果非空时渲染，含「共 X 条 / 共 N 页」、`‹`/`›` 上下页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或跳页给完整中文提示（带「知道了」按钮）并保持当前生效值/页码、清空草稿输入。
3. **独立本机记忆**：每页条数写本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用 `ebay-library-page-size:v1`），各列表互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重读对应键值。
4. **全集与切片边界**：过滤后的原列表保持完整全集供计数与空态判断，仅商品卡片/表格行渲染切片数组（不一次挂载全部节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
5. **不进同步载荷**：分页页码、每页条数、分页勾选集合与「全选当前页」勾选结果均属本机瞬时界面态/UI 偏好，只存 React state 与本机 `localStorage`（条数记忆键）；绝不写入 `baseUpdatedAt`、不触发乐观锁比较、不进入云端 `PUT`/同步 payload，也不因本机翻页触发跨机拉取或离线横幅。各页数据全集仍以服务端真源与本机镜像规则为准，分页切片不得当作增量同步数据源。
