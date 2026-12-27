# 开发规则：AI跨境（eBay平台）→ AI优化 → 视频生成

> pageKey：`ebay-video`　对应文件：`docs/dev-rules/ebay-video.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 页面坐标：`page === 'ebay'`，`EbayPlatformWorkspace` 内 `activeTab === 'optimize'`，`optimizeMode === 'video'`（优化任务第 04 步「视频生成」）。
- 工作台组件：`src/renderer/EbayVideoStudio.tsx`（`EbayVideoStudio`：双模式切换、`canGenerate` 生成门禁、`checkCapabilities` / `verifyCapability` 能力检测、脚本/旁白编辑、生成与版本确认）。
- 父层接线：`src/renderer/App.tsx`（`<EbayVideoStudio>` 入参组装、`backfillingVideos` 补原视频下载、`onConfirmOriginalVideo` 确认原视频、`nextOptimizeReady`）。
- 相关下游依赖：描述阶段产出的 `contentResult.storyboard` 与 `currentEnglishDescription`；图片阶段的 `finalImageUrls` 与 `finalImageInspectionPassed`；货盘下载档案 `selectedPalletDownload`（`videoAssets`、`pageUrl`、`status`）。

## 2. 流程框架与上下游衔接
- 内容前置条件：父层仅当 `contentResult` 存在时渲染 `<EbayVideoStudio>`；无描述结果时显示占位「请先完成02描述优化…」并提供「先生成描述与视频脚本」按钮触发 `optimizeContent`。
- 双模式互斥：分 `ORIGINAL`（原产品视频）与 AI 生成 15 秒视频两种模式。`originalVideoUrls.length === 0` 时原视频选项禁用；原视频默认选中态必须按 `originalVideoUrls` 派生而非写死初值（防止原视频异步补齐前闪一下「生成新视频」）。
- 原视频补下载：`originalVideoUrls` 取自 `selectedPalletDownload.pageUrl` 拼接 `videoAssets`；仅当 `canBackfillVideos`（`selectedPalletDownload.status === 'DOWNLOADED'`）为真时显示「重新下载补视频」并调用 `onBackfillVideos`。
- 输入素材来源：传给工作台的视频图片为 `finalImageUrls`，脚本为 `contentResult.storyboard`，英文描述为 `currentEnglishDescription`，中文参考为 `contentResult.chineseReference`。
- 脚本与成片规格：工作台脚本固定为 **3 段 × 5 秒**（产品全貌 / 核心细节 / 应用场景），旁白默认由前三段字幕生成（`defaultNarration`），文案可补充但不能改变商品事实；最终成片固定为 **15 秒、16:9、1280×720 的 MP4**。
- 「下一步：售价设定」：当前代码 `nextOptimizeReady` 在视频环节为 `true`（提示「视频分镜可继续调整，下一步进行售价核算」），不以是否生成新视频作为底部下一步硬门禁；确认原视频后提示「已确认使用原产品视频（N 个），点击『下一步：售价设定』继续。」。若要改为强制确认后才能下一步，须先经用户确认。

## 3. 硬门禁与禁止事项
- `canGenerate` 生成按钮必须同时满足全部条件才可点击，禁止只放开其中一两项绕过：
  - 视频服务已连接（`configuration?.connected`）；
  - 所选视频模型 `selectedVideoModel?.selectable` 为真且字幕与文案模型 `selectedTextModel?.selectable` 为真（下拉中 `!item.selectable` 的选项必须禁用）；
  - 配音就绪（`voiceReady`）；
  - `imagesReady` 为真，且 `sourceImages.length > 0`；
  - 标题 `title.trim()` 与英文描述 `description.trim()` 均非空；
  - 非生成中（`!generating`）。
- `imagesReady` 严格口径：父层传入的 `imagesReady` 必须等于 `finalImageInspectionPassed`，即「已确认所有最终图片」且最终图集自动检查已完成、无未通过且无待人工确认；不同于图片页底部「下一步」的宽松放行，视频 AI 生成必须守住这道门禁。
- 能力真实可验：模型列表标记不可选即禁选；未验证为可调用（`CALLABLE`）的已配置模型只提供「检测可用性」「真实验证」入口，不得伪造可用状态。
- 素材事实纪律：脚本视觉与字幕必须基于已确认商品图与已确认英文描述，不得引入描述/标题之外的新商品事实；不得把未确认或检查未通过的原图当作 AI 视频素材。

## 4. 错误文案与持久化边界
- 所有异步失败必须经 `readableError` 转为中文提示，禁止暴露英文堆栈；既有失败文案场景：「视频工作台读取失败」「补充图片读取失败」「15秒产品视频生成失败」「确认视频版本失败」「模型能力检测失败」「真实调用验证失败」。
- 素材未就绪提示：`imagesReady` 为假时展示明确警示「请先在03图片优化中确认最终图片并通过检查，视频只能使用已确认的商品素材。」，与禁用生成按钮同时生效，不能只禁用不解释。
- 本地保存边界：本工作台生成结果在本机生成、预览并保存到草稿资产，不得直接改写 eBay 线上 listing 视频；确认动作失败须保留原状态可重试。后续修改上述门禁或规格须先经用户确认并同步更新本文件。

## 5. 不制作视频模式的提示分流
- 适用场景：`activeVideoMode === 'SKIP'`（用户选择或默认派生为「不制作视频」）。
- 必须隐藏三类无关提示：无原视频时的「服务器产品页暂无视频块」及补下载行、`imagesReady` 为假时的图片检查警示、方舟未连接时的 `ARK_API_KEY/ARK_VIDEO_MODEL` 配置警示；统一由 `ebayVideoNoticeVisibility` 判定，不得在渲染层另写分叉口径。
- `ORIGINAL` 与 `GENERATE` 模式必须保持既有提示逻辑：使用原视频时仍保留图片检查与方舟配置提示；生成新视频时三类提示仍按原条件出现。
- 本规则只控制提示可见性，不得放宽 `canGenerate`、`imagesReady === finalImageInspectionPassed`、素材事实与模型真实可验门禁。本节是第 4 节素材未就绪提示在「不制作视频」模式下的例外，其它条款继续有效。

## 6. 跨机云同步落点与视频草稿资产衔接
- 本页纳入跨机云同步范围，实现与硬门禁统一遵守 `docs/dev-rules/ebay-cloud-sync.md`（改本页代码前须同读该总纲）。
- 云端落点：视频优化草稿（模式选择 `ORIGINAL`/`GENERATE`、「不制作视频」标记、成片引用与生成参数）随优品/优化草稿在服务端持久化，按云端 `storeId`＋listingId 跨机恢复。
- 成片资产边界：生成或确认采用的视频文件若需换机可用，须上传至 `/api/media`（或对应媒体存储）保存可跨机下载的引用；单机临时生成目录路径只作本机工作文件，同步载荷中不得只写他机打不开的绝对路径。本机尚未下载成片时如实显示下载/未就绪状态，不伪造可发布资产。
- 对第 4 节「生成结果在本机生成、预览并保存到草稿资产」的衔接：本机生成与预览事实不变，「保存到草稿资产」自本节起包含同步至服务端草稿资产引用；`canGenerate`、`imagesReady === finalImageInspectionPassed` 等原门禁全部保留，断网时禁止生成后冒充已保存入库，仅保留本机临时预览并提示联网保存。
