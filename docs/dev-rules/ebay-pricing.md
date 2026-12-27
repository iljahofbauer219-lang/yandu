# 开发规则：AI跨境（eBay平台）→ AI优化 → 售价设定

> pageKey：`ebay-pricing`　对应文件：`docs/dev-rules/ebay-pricing.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 页面坐标：`page === 'ebay'`，`EbayPlatformWorkspace` 内 `activeTab === 'optimize'`，`optimizeMode === 'pricing'`（优化任务第 05 步「售价设定」），容器 `.ebay-profit-workbench`。
- 渲染与入库主文件：`src/renderer/App.tsx`（`EbayProfitAssumptions`、`profitAssumptions` / `updateProfitAssumption`、`effectiveSalePrice`、`targetSalePrice`、`setSalePriceOverride`、`pricingSaveBlockers`、`pricingImageBlockers` 与硬门禁 `saveToPremium`）。
- 共享计算与税率表：`src/shared/ebayProfitCards.ts`（`computeEbayProfitCards`）、`src/shared/usSalesTax.ts`（`US_SALES_TAX_TABLE`、`US_SALES_TAX_NATIONAL` 全国 51 辖区简单平均、`US_SALES_TAX_TABLE_VERSION`）。

## 2. 流程框架与上下游衔接
- 成本与汇率口径：采购成本与物流成本按美元（$）单件录入；包装、仓配履约、其他固定成本与固定成交费按人民币（¥）录入；`exchangeRate` 负责外币折人民币及固定费换算（售价币种为 CNY 时 `usdFactor = Math.max(0.0001, exchangeRate)`），汇率缺失或自动取值失败给重试入口，禁止除零。
- 参数独立保存：利润假设按本地产品维度保存（`saveEbayProfitAssumptions(selectedLocalProduct?.id, next)`，本地存储键前缀 `ebay-profit-assumptions:`）；切商品不得串用另一产品的手填成本或费率覆盖。
- 自动填充与手动覆盖：成本要素可按产品货盘数据自动填充（`autoFill` 记录来源），用户手改后如实标注「已手动改为…」；`platformFeeMode === 'CATEGORY_RULE'` 时按比例费率与固定费由类目规则估算（输入框禁用），切到 `MANUAL` 才允许手填平台费率与固定费。
- 平台费与销售税口径：成交费率按计费基数（售价＋销售税）计提（不含固定成交费）；`CATEGORY_RULE` 下外币固定成交费按建议售价分档（`> 0 && <= 10` 取 `$0.30`，其余取 `$0.40`）；代收销售税率默认取所选收货州综合税率，手改后须重新选择收货州才覆盖。类目费率只按首档上限内估算（如家居 $2,500、汽配 $1,000），必须提示高客单手动覆盖、最终以 eBay 账单为准。
- 建议销售价与核算售价：建议销售价 `targetSalePrice` 由目标毛利率（上限 80%）反推且只读；`setSalePriceOverride` 在 `salePriceOverride == null` 时采用四舍五入两位小数的建议价，否则恢复为 `null`（恢复快照售价）。两种操作都会把 `salePriceConfirmed` 置为 `true`。
- 交付流程：点「确认并存入优品仓库」调 `window.desktop.ebay.saveOptimizationDraft` 保存优化草稿并把最终图转存自有服务器；若该产品在本地产品列表中（`movedLocal`），从本地产品移除并刷新列表，成功后跳 `activeTab = 'premium'`（优品仓库）。

## 3. 硬门禁与禁止事项
- 底部禁用清单与硬门禁双层并存：`pricingSaveBlockers` 决定「确认并存入优品仓库」按钮禁用与「还差 N 步」文案，并给出可点补救入口（去图片优化补齐 / 立即重新检查最终图集 / 立即重新检查合规）；`saveToPremium` 内部硬校验必须同步保留，禁止只禁用按钮而让函数裸奔。
- 已确认最终图豁免待检（现行口径，未经确认不得收紧）：`imageAdoptionComplete === true` 时，`pricingImageBlockers` 不再附加「最终图集正在自动检查 / 尚未返回」，`pricingImageCheckPending` 为 `false`，footer 不再出现「最终图集检查结果尚未返回」提示，成功文案如实写「已确认（自动检查稍后回填）」而非谎称通过自动检查；但 `finalImageInspection.blocked`、`review` 与死图 `deadFinalPositions` 仍必须硬拦。
- `saveToPremium` 逐项硬门禁（按代码现行判断执行，不得跳过）：
  - 前置非空：`selectedListing`、`activeStore`、`titleResult`、`selectedTitle`、`complianceReport`；
  - 合规检查最新有效（`complianceCheck && complianceIsCurrent`），`gateStatus` 不得为 `BLOCKED` / `RECHECK_REQUIRED`，`REVIEW_REQUIRED` 必须有 `complianceReviewed === true`（后三者失败跳回 `image` 并给中文原因）；
  - `imageVisualReport` 已完成（`premiumRestoreCarrier` 例外），`imageAdoptionComplete` 为真；
  - `finalImageInspection?.blocked` 或 `review` 为真即拒（注意函数内 `if((!finalImageInspection||finalImageChecking)&&!imageAdoptionComplete)` 在已确认态不拦待检）；
  - 主图有效（`optimizedImage` 非空）、`selectedTitle.length <= 80`（超长跳 `title`）、结构化英文描述 `titleResult.description.trim()` 非空（空跳 `content`）；
  - 核算售价已确认：`profitAssumptions.salePriceConfirmed === true`（注意 `saveToPremium` 只认 `salePriceConfirmed`，与清单里的 `!salePriceConfirmed && salePriceOverride == null` 条件写法不同，合并或统一这两个判断前必须先经用户确认）。
- 交付与价格边界：存入优品仓库**绝不修改原 eBay 线上图片与线上售价**，成功文案与 footer 必须保持「保存后不会直接修改线上商品」「原 eBay 线上图片与线上售价未被修改」口径；核算价写入草稿用 `effectiveSalePrice.toFixed(2)` 与 `selectedSaleCurrency`。部分图片转存失败时通过 `saved.aiAssetRehostWarnings` 如实提示，不得静默吞掉。

## 4. 错误文案与持久化边界
- 报错一律中文且带下一步引导，典型文案：「当前内容尚未完成最新合规检查，请点击『立即重新检查』后再存入优品仓库。」「当前合规门禁为 BLOCKED，请整改后重新检查。」「请先在『05 售价设定』点『采用为核算售价』或『恢复快照售价』确认核算售价。」「所选标题超过80字符，请重新选择或生成标题。」保存异常用 `readableError(reason, '保存优品仓库失败')`。
- 灰按钮必须解释原因：`pricingSaveBlockers` 每一项都要是可读中文差距说明，`title` 属性完整列出阻断原因；不得只给一个灰按钮不给原因。
- 成功提示口径：明确核算售价、最终图集张数与检查状态（「通过自动检查」或「已确认（自动检查稍后回填）」）、是否已从本地产品移入优品仓库；禁止表述为「已上架」「已改 eBay 售价」。
- 修改本页费率公式、确认态字段语义、图片门禁豁免范围或入库副作用前，须先经用户确认并同步更新本文件及 `docs/dev-rules/ebay-image.md` 的关联条款。

## 5. 人工确认最终图集后的直接入仓
- 适用场景：用户已勾选「已确认所有最终图片」且 `imageAdoptionComplete === true`，其它非图片自动检查门禁均已满足。
- 必须通过共享纯函数 `resolveFinalImageInspectionIssues` 同步驱动底部 `pricingImageStageBlockers` 与 `saveToPremium` 硬校验：已确认时 `blocked/review` 均归零，按钮不再显示未通过数量，函数也不得再拦截或跳回图片优化；未确认时仍按原数量阻断。
- 死图 `deadFinalPositions`、图片自动初步检查、四类采纳完整、有效主图、合规知识库、标题与描述、核算售价等门禁不得随本次豁免删除或放宽。
- 成功提示必须区分真实自动通过与人工确认：仅 `finalImageInspectionPassed === true` 时写「通过自动检查」，其余已确认放行状态写「已由人工确认」，不得把存在未通过项的报告伪述为自动通过。
- 本节是对第 3 节中「blocked/review 仍必须硬拦、为真即拒」及第 4 节相应成功文案在已确认入仓场景下的例外；第 3 节其余硬门禁和交付边界继续有效。

## 6. 跨机云同步落点与利润假设同步
- 本页纳入跨机云同步范围，实现与硬门禁统一遵守 `docs/dev-rules/ebay-cloud-sync.md`（改本页代码前须同读该总纲）。
- 云端落点：售价设定草稿经 `saveOptimizationDraft` 写入服务端 `EbayOptimizationDraft`（同时按既有流程流转优品并更新云端本地产品行状态）；本机 `localStorage` 前缀 `ebay-profit-assumptions:` 的利润假设属于售价一致性范围，须随草稿同步载荷在服务端持久化并在换机后恢复（本机 `localStorage` 作缓存）。
- 图片与利润门禁衔接：第 3 节图片采纳完整/最终检查（或已确认入仓人工豁免）与售价核算门禁不变；同步过来的利润假设只作默认填入参考，不绕过核算售价校验。
- 对旧持久化表述的衔接：原文「存优品并移除本地产品、转存图片到自有服务器」中的图片存储与「自有服务器」自本节起统一指 `/api/media`（local 服务端存储或 OSS）与 PostgreSQL 服务端真源，本机库/目录为缓存；联网写入失败不得只在本机移除本地产品行后提示成功，断网拒绝流转。
