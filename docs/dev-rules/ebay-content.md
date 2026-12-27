# 开发规则：AI跨境（eBay平台）→ AI优化 → 描述优化

> pageKey：`ebay-content`　对应文件：`docs/dev-rules/ebay-content.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 页面坐标：`page === 'ebay'`，`EbayPlatformWorkspace` 内 `activeTab === 'optimize'`（AI优化），`optimizeMode === 'content'`（优化任务第 02 步「描述优化」），容器 `.ebay-description-workbench.ebay-content-v2`。
- 渲染与状态主文件：`src/renderer/App.tsx`（`optimizeContent`、`syncContentTranslation`、`persistContentOptimization`、`editFinalEnglishDescription` / `saveFinalEnglishDescription`、`staleContentTranslationCount` 与底部 `nextOptimizeReady`）。
- 服务端生成主文件：`src/main/services/EbayOptimizationService.ts`（`optimizeContent`、`verifiedConversionContent`、`buildOverviewParagraph`、`factSections`、`reorderDescriptionSections`、`normalizeEnglishDescription`）。
- IPC 通道：生成 `ebay:optimize:content`（`window.desktop.ebay.optimizeContent`）；保存 `ebay:content-optimization:save`（`window.desktop.ebay.saveContentOptimization`）；翻译走 `window.desktop.ebay.translateContent`。

## 2. 流程框架与上下游衔接
- 前置门禁：必须已选本地产品对应 `selectedListing` 与 `activeStore`，且标题阶段已完成当前有效审核确认（`titleDecisionCurrent === true`）；否则报错并自动 `setOptimizeMode('title')` 退回标题优化。
- 生成流程：点击「生成详情内容方案 / 重新生成内容方案」→ DeepSeek 产出转化文案草稿 → 代码过滤无依据表达并按事实确定性组装英文详情 → 数字事实校验通过后持久化 → 同步回写 `titleResult.description`。
- 中文翻译链：中文由独立模型 Qwen-MT Flash（`qwen-mt-flash`）负责，DeepSeek 不产出中文稿；中文仅供内部核对，绝不写入 eBay。`syncContentTranslation` 只翻译 `status !== 'SYNCED'` 的段落，保持中英文编号、数量和顺序一致。
- 「下一步：图片优化」门禁：`nextOptimizeReady = Boolean(contentResult && !staleContentTranslationCount)`，即必须已生成内容且所有中文翻译段为 `SYNCED`；有未同步段落时底部显示「还有 N 段中文翻译待同步」并禁用下一步。

## 3. 硬门禁与禁止事项
- 事实准入：服务端 `itemSpecifics` 键名经 `englishSpecificLabel` 英译、剔除含中文的值（`containsCjk`）；`sourceFacts(request)` 为空时直接抛错拒绝生成，禁止用空事实硬写详情。
- 模型调用参数：DeepSeek 使用 `temperature: 0.1`、`thinking: { type: 'disabled' }`、`response_format: { type: 'json_object' }`；`max_tokens` 首次 3200，过滤后完整度不足时以 4400 重试一次。
- 语言硬约束：所有输出文本字段（overview、benefits 各项、scenarios 各项、storyboard 各项）必须全英文；成品正文再经 `normalizeEnglishDescription` 兜底清理混入的中文行。
- 事实与措辞纪律：只能基于 `sourceFacts` 写作，不得虚构品牌、材质、尺寸、性能、认证、包装数量、配件、适用对象、产地、物流、退货、质保或促销承诺；效果只用 `helps` / `designed to` / `suitable for` 保守表达，禁止 `prevent` / `guarantee` / `never` / `perfect` / `100%` 等绝对化词；痛点、利益、场景必须挂真实 `evidenceFactIds`；场景只能用原文明确出现的物品或用途；视频分镜只能描述如何用现有图，不得假装视频已生成；不得让模型重输规格与包装清单（由 `factSections` 确定性排版保证完整保留）。
- 完整度与数字事实门禁：`verifiedConversionContent` 过滤无依据表达后，benefits 与 scenarios 均须至少 3 组，两次尝试仍不足则抛错，不拿残次结果充数；`missingNumericFacts` 非空（`validation.passed === false`）时直接抛错拒绝保存。
- 正文结构与持久化：`sections` 固定按 `SUMMARY` → `PROBLEMS` → 事实规格段 → `SCENARIOS` 重排，英文正文按 `标题大写\n内容` 拼接；`persistContentOptimization` 必须同时更新 `contentResult` 与 `titleResult.description` 并记录 `contentResultTitle`；手工编辑最终英文保存时非空才写盘。
- 视频分镜数据：生成的 `storyboard` 最多保留 6 项，`durationSeconds` 夹在 1–6 秒（默认 3），供后续视频环节读取。

## 4. 错误文案与持久化边界
- 面向用户报错必须中文可读（`readableError` 包装或固定中文文案），例如：`请先在标题与关键词阶段选择方案并完成第四阶段审核确认`、`未配置 DeepSeek API Key，暂时无法生成详情内容`、`本地快照没有可用的原始详情或商品属性，请先同步 eBay 详情`；禁止直接抛英文异常栈或原始 HTTP 状态码。
- 完整性失败文案：`过滤无依据表达后，客户痛点或应用场景不足3项，系统自动重试后仍未达到完整度要求`、`缺少数字事实：…`，不得吞掉错误或把未通过校验的结果写进草稿。
- 翻译状态提示：无待同步段时提示「中英文逐段翻译已经同步，无需重复翻译」，成功后提示「Qwen-MT Flash 已同步并保存 N 个变化段落，中英文编号、数量和顺序保持一致」；部分失败明确提示「Qwen-MT Flash 翻译未完成：…」。
- 交付边界：本阶段只保存本地内容草稿与翻译，不改 eBay 线上描述；界面必须明示「中文仅供内部核对，不会写入 eBay」。后续若改动上述流程或门禁，须先经用户确认并同步更新本文件。

## 5. 跨机云同步落点与本地草稿持久化衔接
- 本页纳入跨机云同步范围，实现与硬门禁统一遵守 `docs/dev-rules/ebay-cloud-sync.md`（改本页代码前须同读该总纲）。
- 云端落点：内容优化草稿与中英翻译结果（`persistContentOptimization`、IPC `ebay:content-optimization:save`）经服务端 `/api/ebay` 内容优化与草稿接口持久化（对齐 `EbayContentOptimizationRecord` / `EbayOptimizationDraft`），按云端 `storeId`＋listingId 跨机恢复；图片优化阶段读取的描述草稿也来自同一云端记录。
- 门禁衔接：第 3 节完整性/事实门禁与「中文仅供内部核对，不会写入 eBay」逐字保留，不因服务端同步放宽；写入携带 `baseUpdatedAt` 乐观锁，409 冲突提示用户载入最新后重试。
- 对第 4 节「本阶段只保存本地内容草稿与翻译」的衔接：「不改 eBay 线上描述」边界不变；「本地内容草稿」自本节起指服务端持久化草稿＋本机缓存副本。断网时禁止保存或触发依赖保存的下一步流转，仅只读展示缓存并提示离线。
