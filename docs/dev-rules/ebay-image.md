# 开发规则：AI跨境（eBay平台）→ AI优化 → 图片优化

> pageKey：`ebay-image`　对应文件：`docs/dev-rules/ebay-image.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 页面坐标：`page === 'ebay'`，`EbayPlatformWorkspace` 内 `activeTab === 'optimize'`，`optimizeMode === 'image'`（优化任务第 03 步「图片优化」），容器 `.ebay-image-workbench`。
- 面板组件：`src/renderer/EbayImageStagePanel.tsx`（`keptByCategory` / `preConfirmKept` 持久化、`confirmAllFinalImages` / `undoFinalImagesConfirm`、原图分检 `runSimpleTriage` 与 `onAllStagesConfirmed` 回调）。
- 父层编排：`src/renderer/App.tsx`（`ebayImagePurposes`、`confirmedGeneratedImages`、`isGeneratedImageUsable`、`imageAdoptionComplete`、`finalImageUrls`、`readPersistedFinalAdoption`、`runFinalImageInspectionNow`、`finalImageInspectionPassed` 与 `nextOptimizeStatus`）。
- 共享与规则工具：`src/shared/ebayFinalSetConfirmFill.ts`（`fillMissingFinalCategories` 缺类补齐）；本地落盘键 `localStorage` 的 `ebay-image-simplified:v1:<listingId>`。

## 2. 流程框架与上下游衔接
- 四类图片口径固定为 `HERO`（产品主图）、`PRODUCT`（产品图）、`PAIN_POINT`（解决痛点图）、`SCENE`（应用场景图）（`ebayImagePurposes` / `ebayImagePurposeLabels`），不得随意改名或增删后仍假设四类。
- 最终图集组装（`finalImageUrls`）：以已选原图 `selectedSourceImages` 为基础（为空时回落未失效的 `selectedListing.imageUrl`），用 `HERO` 确认图第 1 张替换列表第 1 张作为新主图，其余三类确认图依次追加到末尾。
- 单图可用性判定：`isGeneratedImageUsable` 只认可审查状态 `status === 'PASSED'` 或人工手动采纳（`manuallyAcceptedShots`）的图；破图或恢复判定不可用的已采纳引用不算有效采纳。
- 「确认所有最终图片」（`confirmAllFinalImages`）：先快照当前 `keptByCategory` 到 `preConfirmKept`（供撤销），调 `fillMissingFinalCategories` 补齐缺类（已采纳类不动、缺类优先该类生成图否则按已选原图角色/池序沿用原图、同 URL 不跨类重复），再持久化并 emit 给父层。
- 跨页与重启恢复：面板未挂载（如停在售价设定页或重启后）时，父层通过 `readPersistedFinalAdoption` 从 `ebay-image-simplified:v1:<listingId>` 回灌采纳态与人工采纳键，保证「已确认所有最终图片」不丢；回灌不得覆盖面板在途新采纳。
- 「下一步：视频生成」口径：图片阶段底部 `nextOptimizeReady` 当前为 `true`（四类未齐、未采纳沿用原图、检查未返回或未通过都只给提示不硬拦进入视频页）；**下游真正卡图的是视频生成按钮与存优品门禁**，未经用户确认不得把「下一步」改成硬拦截。

## 3. 硬门禁与禁止事项
- 全类采纳完成定义：`imageAdoptionComplete` 必须同时满足四类 `acceptedImagePurposes.length === ebayImagePurposes.length` 且扁平去重后的 `confirmedGeneratedImageUrls.length > 0`；缺任何一类都不能视为图片优化已完成。
- 自动检查通过与完全通过区分：`finalImageInspectionPassed` 必须同时满足 `imageAdoptionComplete` 且 `finalImageInspection` 已返回且 `blocked === 0`、`review === 0`；这是视频 AI 生成 `imagesReady` 的依据。
- 存优品图片门禁（被售价环节 `saveToPremium` 与 `pricingSaveBlockers` 引用，改动须两边对齐）：
  - `imageVisualReport`（图片自动初步检查）必须已完成（优品恢复载体 `premiumRestoreCarrier` 例外）；
  - `imageAdoptionComplete` 必须为真；
  - `finalImageInspection` 存在 `blocked` 或 `review`（张数 > 0）时一律拦截；
  - `deadSourceUrlSet` 命中的最终图集死图位置必须清零（`deadFinalPositions`），不得带死图入库。
- 已确认豁免仅限「待检未返回」：当 `imageAdoptionComplete === true` 且 `finalImageStageBlockers` 为空时，`finalImageChecking` / `!finalImageInspection`（自动检查未返回或正在跑）不再拦存优品、不再显示 `pricingImageCheckPending` 提示；`finalImageInspection?.blocked` / `review` 门禁绝不豁免。「立即重新检查最终图集」按钮保留供主动补齐。
- 合规知识库检查与图片绑定：内容或图片变化导致 `complianceIsCurrent === false` 时必须重检；`BLOCKED` / `RECHECK_REQUIRED` 一律拦截，`REVIEW_REQUIRED` 须完成 `complianceReviewed` 人工复核后才放行。

## 4. 错误文案与持久化边界
- 面向用户报错走中文「根因＋补救动作」，不得甩英文栈；典型文案：「图片自动初步检查尚未完成。」「请先完成图片自然化处理并确认所有最终图片。」「最终图集中仍有 N 张未通过、M 张需要人工确认；请处理后再保存。」
- 死图提示必须指明具体第几张并给操作指引：「最终图集第 X、Y 张地址已失效且本机无法恢复，请先在图片优化里取消采纳或重新生成」。
- 状态徽标口径：`imageAdoptionComplete` 为真时第 03 步徽标显示 `✓`；未齐类时如实显示「已确认 N/4」或「待自然化」，不得在未确认齐四类时提前打勾。
- 修改本页采纳、缺类补齐、落盘键结构或门禁口径前，须先经用户确认并同步更新本文件及关联售价设定页规则。

## 5. 人工确认最终图集的入仓豁免
- 适用场景：用户已勾选「已确认所有最终图片」且 `imageAdoptionComplete === true`，在售价设定页确认存入优品仓库。
- 必须将人工确认视为图片环节已全部通过：`resolveFinalImageInspectionIssues` 在该状态下返回零项，`pricingImageStageBlockers` 与 `saveToPremium` 必须共同使用这一结果，不得再因 `finalImageInspection.blocked/review` 阻断入仓或要求重回图片优化。
- 未人工确认时必须保留原有 `blocked/review` 阻断；不得把豁免扩散到四类未齐、最终图集为空、图片自动初步检查未完成、死图、合规检查或核算售价等独立门禁。
- 自动检查真实通过时才可表述「通过自动检查」；人工确认豁免自动检查未返回、未通过或待复核时，成功文案必须写「已由人工确认」，不得伪报自动检查通过。
- 视频 AI 生成的 `finalImageInspectionPassed/imagesReady` 严格口径不随本豁免放宽。本节是对第 3 节「blocked/review 一律拦截、绝不豁免」及第 4 节相应错误文案在已确认入仓场景下的例外，其它条款继续有效。

## 6. 跨机云同步落点与图片采纳状态同步
- 本页纳入跨机云同步范围，实现与硬门禁统一遵守 `docs/dev-rules/ebay-cloud-sync.md`（改本页代码前须同读该总纲）。
- 云端落点：图片优化阶段草稿（图片排序、移除、合规状态、最终图集）落服务端草稿与媒体存储；本机 `localStorage` 键 `ebay-image-simplified:v1:<listingId>`（含 `keptByCategory`、`preConfirmKept` 等决定 `imageAdoptionComplete` 的采纳态）必须随商品同步载荷在服务端持久化，换机拉取时恢复，不得只留在单机 `localStorage`。
- 图片跨机可用性：最终图集中的自有图片地址须为 `/api/media` 或 OSS 可跨机访问地址，不得写入单机 `file://` 或临时本机地址；他端拉到后下载落盘回填本机 `localPath` 供后续售价/发布门禁使用。
- 门禁与持久化衔接：采纳态跨机恢复后仍须满足本页四类采纳完整、图片自动初步检查（或已确认的入仓人工豁免）等原门禁，不得把「同步过来了采纳态」等同于「已通过最终检查」。与第 4 节本机持久化表述冲突处，以「服务端真源＋本机 `localStorage`/目录缓存、断网禁写」为准，其余流程与文案不变。

## 7. 最终图集检查未通过逐张显性化
- 适用场景：图片优化页最终图集自动检查（`inspectFinalImages`）返回报告后，存在 `BLOCKED` 或 `REVIEW` 图片。
- 必须逐张显性提示：`BLOCKED` 显示「检查未通过」、`REVIEW` 显示「待人工确认」徽标，并在「① 原图优化」卡片与「③ 图片排序」行内直显中文原因（`findings`）；不得只在底栏汇总而过程无提示。
- 必须在「③ 图片排序」区提供集中未通过清单：头部汇总「N 张未通过、M 张待人工确认」（取报告 `blocked/review` 计数），逐行按最终图集位序列出缩略图、原因与处理入口——「定位」高亮对应卡片，原图给「重生成这张/沿用原图」、重生成结果给「撤销重生成」、多生图给「↻ 重生成」，并附「删除」；清单可收起/展开。
- 清单展开态与定位高亮仅会话内存态，不得写入 `localStorage` 持久化键或随云同步载荷上服务端。
- 不得以显性提示替代或改变既有门禁口径：第 3 节存优品 `blocked/review` 拦截与死链清零、第 5 节人工确认豁免、「下一步」不硬拦均保持不变；底栏汇总文案口径不变。

## 8. 最终图集检查抓取传输层
- 适用场景：最终图集自动检查（`inspectEbayImages`）http(s) 分支抓取图片字节。
- 内部服务器（自签证书）图片必须经 Electron `net.fetch` 抓取（复用主进程 `setCertificateVerifyProc` 证书钉扎，与 `AiAssetRehostService` 同口径）；不得用 Node 全局 fetch 直抓内部自签地址（undici 拒证书，必报「图片无法读取：fetch failed」）。
- 内部判定必须复用 `readServerUrl()` 配置的同源 hostname 口径（协议可不同，如配置 http、资产 https），不得硬编码服务器 IP；实现落点 `src/main/services/imageInspectionTransport.ts`。
- 外部公信证书站点仍走 Node 全局 fetch；`net` 不可用（单测环境）时回退全局 fetch。
- 传输层改动不得变更检查超时、UA、瞬时失败重试、findings 文案与门禁口径（第 3 节拦截与死图清零、第 5 节人工确认豁免、「下一步」不硬拦均保持不变）。
