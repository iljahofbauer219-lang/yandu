# 开发规则：AI跨境（eBay平台）→ AI优化 → 标题优化

> pageKey：`ebay-title`　对应文件：`docs/dev-rules/ebay-title.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 页面坐标：`page === 'ebay'`（左侧导航「AI跨境」高亮），`EbayPlatformWorkspace` 内 `activeTab === 'optimize'`（AI优化），`optimizeMode === 'title'`（优化任务 · V2 第 01 步「标题优化」）。
- 渲染与状态主文件：`src/renderer/App.tsx`（`EbayPlatformWorkspace` 内的标题阶段 UI、`optimizeTitleFromFacts`、`optimizeTitle`、`confirmTitleDecision`、`persistTitleStageDraft`、底部 `nextOptimizeReady` / `nextOptimizeStatus` 与「下一步：描述优化」按钮）。
- 生成与清洗主文件：`src/main/services/EbayOptimizationService.ts`（`optimizeTitleFromFacts`、`optimizeTitle`、`generateTitleVariants`、`enforcePreferredTitleLength`、`keepVerifiedTitleWords`、`sanitizeTitleText`、`truncateTitle`）。
- 共享规则工具：`src/shared/ebayTitleAudit.ts`（`auditEbayTitle`）、`src/shared/ebayTitleSourceVariants.ts`（`EBAY_TITLE_SOURCE_VARIANT_IDS`、`ebayTitleVariantsMatchSource`）、`src/shared/ebayTitleFactsSource.ts`（事实源摘要与失败文案）、`src/shared/ebayTitleStageDraft.ts`（草稿指纹与待译标题去重）、`src/shared/ebayOriginalTitle.ts`（可验证原标题）。

## 2. 流程框架（不可跳步、不可混源）
- 进入 AI优化 前置：本地产品必须已选好「店铺类目」，未选类目不得放入 AI优化。
- 原标题准入：必须取得可验证的 eBay 原标题（`selectedOriginalTitleVerified`）；未取得时显示占位提示并禁止生成，引导回「店铺采集」在商品列表页重新采集，不得拿本地自填标题冒充 eBay 原标题。
- 五阶段顺序：`title`（标题优化）→ `content`（描述优化）→ `image`（图片优化）→ `video`（视频生成）→ `pricing`（售价设定）。左侧步骤按钮可切换查看，但底部「下一步」必须受当前环节门禁约束（标题环节 `nextOptimizeReady = titleDecisionCurrent`）。
- 标题阶段双来源页签：`ORIGINAL_FACTS`（原标优化）与 `MARKET`（数据优化）。切换时各自 `result / selectedTitle / decision` 独立保存在 `titleDraftStore.current[source]`，互不覆盖、互不串用；方案列表只渲染属于当前来源 id 集合的 variants（`visibleTitleVariants`）。

## 3. 原标优化（ORIGINAL_FACTS）规则
- 事实源口径：「原标题＋产品下载页内容」。优先使用服务器下载页（`SERVER_PAGE`），服务器页不可读时按设计回落本地快照（`LOCAL_SNAPSHOT`）并明确标注「已回落本地快照」；完全没有事实时返回明确失败原因，禁止用空事实硬编标题。
- 事实源面板展示：只报本次生成实际采用的属性条数、正文字数与读取时间；读取失败给出四类中文原因（`NO_DOWNLOAD_RECORD` / `PAGE_UNREACHABLE` / `PAGE_EMPTY` / `LOCAL_EMPTY`）及对应动作指引。「重试读取」只重读事实，不冒充生成。
- 核心商品词：面板展示英文核心词（如 Running Boards）与中文释义（如「中文：侧踏板」）；有映射才显示中文，不臆造中文行。提供「重新生成两套标题方案（会调用模型）」显式付费按钮。
- 生成方案数量与 id 固定为 2 个：`ORIGINAL_TRIM`（原标精简型）、`FIT_SEARCH`（搜索适配型）。默认选中优先 `FIT_SEARCH`（`pickDefaultFactsTitleVariant`）。
  - 原标精简型：仅基于原标题保留最重要商品事实并压缩到 80 字符内，不得引入原标题以外的新事实。
  - 搜索适配型：基于原标题与下载页事实按「产品核心词＋应用车型＋产品型号」组织；缺失要素不得臆造。
- 事实纪律：只基于真实事实写作，不虚构品牌、材质、颜色、尺寸、功能、认证、兼容性、包装数量、促销、排名或商品状态。
- 字数与词法：每个实义词只出现一次；不得以 for、with、and、of、to 等连接词开头或结尾；硬性不超过 80 字符，优先写到 62–80 字符；已核实事实不足时宁可短一些也不得填充虚构内容（`enforcePreferredTitleLength` 只允许用已核实短语扩展）。
- 方案说明（rationale）：必须用简短中文说明依据的原标题或下载页事实，不得引用市场样本数、关键词覆盖率或内部字段名。
- 两方案必须有明确侧重点，不能只是轻微换序；不足两套完整方案时抛中文错误引导重试，不拿残次结果充数。

## 4. 数据优化（MARKET）规则
- 前置门禁：必须已检索且 `marketResearch` 与当前关键词、时间范围、类目、Condition 条件一致（`marketResearchCurrent`）；检索条件变化后提示重新检索，禁用旧结果生成。
- 市场词确认：至少确认 1 个与商品事实一致的市场词（`confirmedMarketTerms > 0`）才可生成；市场词状态分已确认（`CONFIRMED`）、待核对（`REVIEW`）、已排除（`EXCLUDED`），只有已确认关键词与已确认核心词变体进入生成依据，已排除词绝不使用。核对原则：根据核心商品词扩展、根据原产品标题优化、根据原产品页内容补充。
- 检索结果变化或任一市场词「确认/排除/恢复待核对」决策变化后，清空旧标题方案与旧审核确认，不自动付费重生成。
- 生成方案数量与 id 固定为 6 个：`SEARCH`（搜索覆盖型）、`PARAMETER`（核心参数型）、`BENEFIT`（产品卖点型）、`SCENARIO`（使用场景型）、`INTENT`（购买意图型）、`BALANCED`（综合推荐型）；默认选中 `BALANCED`（缺失时回落 `optimizedTitle`）。同一来源方案集合必须恰好匹配（`ebayTitleVariantsMatchSource`）：跨来源、缺项、多或重复项一律判为不匹配。
- 词表清洗：`keepVerifiedTitleWords` 剔除不在「原标题＋已核实描述＋已确认市场词/组合词」词表内的实义词与重复实义词；`sanitizeTitleText` 清理首尾悬空连接词、压缩空白、去尾标点，`truncateTitle` 按词边界截断 ≤80 字符。

## 5. 方案审核卡、中文直译与审计规则
- 卡片要素：单选按钮、策略中文名、`字符数/80`、英文标题、「中文直译」与中文内容、审计标签（如「不超过80字」「长度62-80字」「无重复词」「商品事实已核对」）。标题顶部展示商品缩略图、英文原标题与中文直译。
- 中文直译去重：`pendingEbayTitleVariantTranslations` 只请求未缓存且互不重复的新标题，已缓存不重复付费调用。
- 审计标准（`auditEbayTitle`）：
  - 长度：`20 <= 字符数 <= 80`（`withinLimit`）；
  - 重复词：非连接词实义词不得重复（`duplicateTerms`）；
  - 首尾：不得以连接词开头或结尾（`danglingConnector`）；
  - 词源合法：每个词必须来自原标题、已确认市场词（数据优化）或已核实事实，或属连接词白名单；未核实词经人工核认（`manuallyVerifiedTerms`）后只豁免「未核实词」一项（计入 `manuallyVerifiedTerms`），审计仍如实列出，重复/长度/连接词/市场词命中门禁不放宽；
  - 市场词命中：有已确认市场词时至少命中 1 个完整词组（`confirmedTermHits`）；
  - 综合 `passed` 必须同时满足上述全部阻断项通过。

## 6. 审核确认与「下一步」门禁
- 未确认态：方案区右上角显示「待确认」，底部栏显示「当前环节：标题优化 / 请先完成标题方案审核确认」，「下一步：描述优化」按钮禁用。
- 确认动作 `confirmTitleDecision`：必须已选本次生成方案中的一个标题（非外部粘贴任意串），且 `selectedTitleAudit.passed === true`，否则拦截「当前标题未通过字符、重复词或商品事实检查，请改选其他方案」。
- 确认落库内容：按来源分别记录 `source: 'ORIGINAL_FACTS'`（附 `factsKey`、空 `researchSnapshotId`）或 `source: 'MARKET'`（附当前 `researchSnapshotId`），并保存 `verifiedFacts` 与 `manuallyVerifiedTerms` 证据快照。
- 确认新鲜度（`titleDecisionCurrent`）：仅当已保存 decision 的来源＝当前页签、选中标题＝当前选中标题，且 `ORIGINAL_FACTS` 的 `factsKey` 等于当前结果 `factsKey`（或 `MARKET` 的 `researchSnapshotId` 等于当前市场快照 id）时才算已确认。重新生成、换方案、改事实或换市场快照后确认态立即失效，须重新审核确认。
- 交付边界：标题审核确认只在本地保存审核结果与证据快照，不在当前环节打开或写入 eBay 后台，最终发布确认时才统一交付；提示文案不得谎称「已上架/已修改 eBay」。确认后左侧第 01 步徽标与底部文案变为已确认口径（如「标题方案已审核确认」），「下一步：描述优化」解锁。

## 7. 草稿落库、恢复与付费去重
- 自动落库：生成结果、当前选中标题与中文直译按「店铺＋商品 listingId＋来源＋指纹」调用 `saveTitleStageDraft` 持久化；来源与方案集合不符时一律不落库，避免把另一来源结果固化成当前来源草稿。
- 草稿指纹：`source | 归一化原标题 | (source==='MARKET' ? researchSnapshotId : '')`（`buildEbayTitleStageDraftFingerprint`）。原标题或市场快照变化即指纹过期；过期草稿只提示、绝不自动重新付费生成（`isEbayTitleStageDraftFresh`）。
- 恢复与清空：中途退出或重新进入可恢复已落库结果与翻译；显式切换本地产品时清空标题结果、选中标题、审核结论及双来源内存草稿，重置 `optimizeMode` 为 `'title'` 并进入 `'optimize'` 页签，防止串商品。

## 8. 错误文案与禁止事项
- 面向用户的报错一律中文「根因＋补救动作」（例如无下载页属性与正文时提示先到我的货盘下载图文或重试；DeepSeek 余额不足时提示「AI服务余额不足，标题、属性和描述生成暂不可用；产品合规检查仍可正常使用。」），不得把英文异常栈或原始 HTTP 码直接甩给用户。
- 严禁把未通过审核或未确认的标题放行进入描述优化。
- 严禁两个来源（原标优化 / 数据优化）共用或互相覆盖草稿、审核结论。
- 严禁为凑 62–80 字符或美观加入未核实词；严禁绕过 `auditEbayTitle` 直接置确认态。
- 后续对本页的开发若改变上述流程或规则，须先由用户确认，并同步更新本文件（界面顶栏「开发规则」保存或修改本文件后保持一致）。

## 9. 跨机云同步落点与标题草稿持久化衔接
- 本页纳入跨机云同步范围，实现与硬门禁统一遵守 `docs/dev-rules/ebay-cloud-sync.md`（改本页代码前须同读该总纲）。
- 云端落点：标题草稿（`saveTitleStageDraft` 按「云端 storeId＋listingId＋来源＋指纹」区分）与标题审核结论、证据快照经服务端持久化（复用/扩展 `/api/ebay` 的标题决策与草稿接口及 `EbayTitleDecision`），换机后按同一云端 `storeId` 与 listingId 恢复；原标优化与数据优化两来源仍严禁互相覆盖。
- 事实源与乐观锁衔接：第 2 节 `SERVER_PAGE` 优先、回落 `LOCAL_SNAPSHOT` 的事实源优先级不变（此处 `SERVER_PAGE` 指服务端产品页/服务端真源）；并发保存携带 `baseUpdatedAt`，冲突返回 409 中文提示，不静默覆盖另一台电脑的新草稿。
- 对第 4/6 节「只在本地保存审核结果与证据快照」的衔接：「不直接改 eBay 线上标题、上架前须人工最终确认」的边界不变；「本地保存」解释为服务端真源持久化＋本机缓存。断网时禁止写入或确认新审核结果，只读展示本机缓存并提示离线。
