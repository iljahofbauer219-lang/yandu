# 开发规则：AI跨境（eBay平台）→ 店铺浏览

> pageKey：`ebay-browser`　对应文件：`docs/dev-rules/ebay-browser.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点
- 页面坐标：`page === 'ebay'`，`EbayPlatformWorkspace` 内 `activeTab === 'browser'`（`EbayWorkspaceTab` id `'browser'`，顶部第 1 个栏目「店铺浏览」），布局容器 `.ebay-browser-workspace` / `.ebay-browser-layout`。
- 左侧工作台：`.ebay-login-workbench`（「ebay工作台」01 平台与登录身份、店铺凭据状态、`CredentialPanel accountId={'ebay:'+activeStore.id}`、`removeActiveStore` 删除店铺）。
- 右侧 eBay浏览器：`.ebay-browser-panel`（工具条 `自动填写` / `固定填写` / `预设` / `刊登资料` / `译 · 中文` / 收货地 `ebayDeliveryButton`、多页签条 `ebayBrowserTabs`、地址栏 `navigateEbay`、挂载槽 `ebayBrowserSlot`）。
- 渲染层逻辑主文件：`src/renderer/App.tsx`（`ensureEbayLogin`、`removeActiveStore`、`runCurrentTabFill` / `fillCurrentTabNow`、`confirmFitmentFill` / `cancelFitmentFill`、`openEbayFixedPreset` / `saveEbayFixedPreset`、`openListingDetails`、`navigateEbay`、`switchEbayDeliveryCountry`、`translateEbayPage` / `restoreEbayTranslation`）；固定填写预设读写 `normalizeEbayFixedFillPreset` / `migrateEbayFixedFillPresetV1`。
- 主进程与共享规则：`src/main/main.ts`（`fillCurrentTabInternal`、`prepareLocalProductRevisionInternal`）、`src/main/browser/BrowserWorkspace.ts`（`fillCurrentEbayTab`、`prepareEbayLocalProductRevision`）、`src/shared/ebaySites.ts`（`EBAY_SITE_ROOT_DOMAINS` 18 个 eBay 根域、`isEbaySiteHost` / `isEbaySiteUrl`、`isEbayDotComHost`、`EBAY_SITE_ALLOWED_MESSAGE`）、`src/shared/ebayListingTarget.ts`（`buildEbayDraftContinueUrl`、`resolveEbayListingTarget`）。
- 跨栏目复用：本页也是「本地产品手动发布/原商品 ↗/保存并准备」「优品仓库打开修改页」「线上产品原商品打开」等跨环节调起的内嵌 eBay 浏览器载体。

## 2. 流程框架与上下游衔接
- 店铺会话隔离与视图归属：每个店铺使用独立浏览会话（分区/scopeId 为 `ebay:<activeStore.id>`）；页签列表只显示 `tab.scopeId === 'ebay:'+activeStore.id` 的本店页签（`onTabs` 过滤），切换店铺不得串显别店页签或凭据。`activeStore` 为空时显示空态引导「添加店铺」，不渲染浏览器面板。
- 保活与挂载/回收：栏目保活切换时，非 `browser` 页签或弹窗打开状态（`activeTab!=='browser'||!activeStore||storeFormOpen||!showBrowser`）须调用 `window.desktop.browser.hide()` 并监听回收；同店铺同入口切回只重新 `show('web', ebayOwnTabId.current)` 附着视图与读回地址，不重复开首页；组件卸载/切走不滥用关闭页签。
- 全局模态弹窗避让原生视图：主窗口 UI 位于 `shell` 原生视图内，业务浏览器是同级原生 `WebContentsView` 且层级更高，DOM 弹窗（含挂在最外层 `app-shell` 的「开发规则」弹窗）无法靠 CSS `z-index` 压过它，禁止试图用提高 z-index 的方式解决遮挡。统一由主进程 `BrowserWorkspace` 的模态抑制集合（`setModalSuppression` / `resetModalSuppression`）管控：抑制从 0→1 时立即摘下当前 `attached` 原生视图并记住恢复目标与 `browserVisible`，期间 `attachView` / `showAiEmployeeBrowser` 一律不挂载原生视图（内部页签状态可更新），抑制期间调 `hide()` 则取消恢复；最后一个抑制 token 释放归零时只恢复抑制前正在显示且仍存活的那个原视图实例（不重载页面、不误拉其它平台视图或新页签），`shell.webContents` 主框架 `did-navigate` 或 `render-process-gone` 时 `resetModalSuppression()` 清零兜底防泄漏。渲染层由 `src/renderer/modalSuppression.ts` 的 `installModalBrowserSuppression` 在 `App` 根部统一监听可见模态弹窗（`[role="dialog"]`、`[aria-modal="true"]`、非菜单类 `*-backdrop`，必须排除 `titlebar-menu-backdrop` 下拉菜单遮罩与 `display:none`/`hidden` 元素），按元素 token 经 `browser:set-modal-suppressed` IPC（preload `browser.setModalSuppressed`）同步；独立 OS `BrowserWindow`（如登录小窗）不在此范围。
- 地址与导航：地址栏 `navigateEbay` 只放行 `isEbaySiteUrl`（18 个官方 eBay 根域及其子域），非白名单网址直接拦截提示；前进/后退/刷新/新建页签/关闭页签/切页签均走 `window.desktop.browser.*` 与 `window.desktop.ebay.newBrowserTab`。卖家后台、登录与店铺身份类业务判定用 `isEbayDotComHost`，不得拿通用站点白名单顶替。
- 登录链：左侧显示凭据状态与登录横幅（`CHECKING` / `AUTO_LOGIN_RUNNING` 时禁用「一键登录」），`ensureEbayLogin` 调 `window.desktop.ebay.ensureLogin(store.id)`；失败经 `friendlyEbayError` 中文上屏。删除店铺（`removeActiveStore`）必须 `window.confirm` 明确提示「不可恢复、删除登录凭据与本地采集数据」，确认后调 `removeStore`。
- 自动填写流程：按钮仅当 `ebayFillOnListing`（当前地址匹配 `^https://([a-z0-9-]+\.)*ebay\.com/lstng\?`）且非填写中时可用；`ebayFillTargetId` 依次取 `publishEditorProduct?.id || localEditorProduct?.id || urlFillTarget || ebayFillLastProduct`（草稿/刊登 URL 反解兜底）。点击「自动填写」→ 先取 `fitmentPlan(productId)`：解析出适用性计划则弹「适用性确认清单」并整次停住（用户确认前一个字段都不落笔）；确认后 `fillCurrentTabNow` 再 `applyFitment`；取消则本次一个字段都不写。取计划异常不阻断原自动填写，但主进程须在 `skippedFields` 点名「适用性（描述里没有可识别的车型信息，需人工填写）」。
- 固定填写与预设：`openEbayFixedPreset` 按店铺维度读写预设（localStorage `ebay-fixed-fill-preset:v2` 经 `scopedStorageKey` 按店铺隔离，兼容 v1 迁移，默认推广·常规已迁移开启、费率补 5）；打开预设弹窗时用 `readCurrentEbaySettings` 回填仍为空的字段（不覆盖已保存选择），刷新政策下拉选项；`saveEbayFixedPreset` 落盘并按店铺同步 `schedulerPutConfig`。「固定填写」把预设传 `fillCurrentTab` 的 `'fixed'` 模式。
- 刊登资料抽屉：`openListingDetails` 复用本地产品编辑器 `EbayLocalListingEditor` 的 `mode='details'`（仅 eBay 资料六段），与本地产品共用同一 draft / `updateLocalProduct` / `prepareLocalEditorInSellerHub` 保存链路；无目标商品时报「请先选定要填写的商品：本地产品「主图点击」或优品仓库「进入发布」」。
- 网页翻译与收货地：翻译用 Qwen-MT Flash（`translateEbayPage('BILINGUAL'|'CHINESE')`），`ebayTranslationRunning` 防重入；「恢复原网页」调 `restoreEbayTranslation` 并清零计数。收货地（中国 CN / 美国）按店铺 localStorage 记忆并与 eBay 现网地址语言同步（`syncEbayDeliveryLanguage`），切换失败给「刷新页面」或「去 eBay 收货地址设置」动作。

## 3. 硬门禁与禁止事项
- 填写页硬门禁：主进程 `BrowserWorkspace.fillCurrentEbayTab` 必须复核当前活动页签存在且 URL 匹配 `^https://([a-z0-9-]+\.)*ebay\.com/lstng\?`，否则抛「当前页签不是 eBay 刊登页（…），填写只作用于刊登页」；前端 `ebayFillOnListing` 禁用只是提示层，不能替代主进程校验。
- 最终提交禁区：自动填写、固定填写、准备到 Seller Hub、保存草稿等链路**一律不得点击 eBay 页面最终「刊登/提交」按钮**；完成提示必须保留「尚未提交，最终提交仍由您在 eBay 页面点击」「系统没有点击最终提交按钮」口径（定时发布到点续作是线上发布栏目单独授权的链路，不在手动填写里放开）。
- 适用性与属性事实纪律：适用性（Fitment）只从标题与描述原文解析，解析不出不写、只点名人工，绝不编造型号；弹确认清单前禁止先写一部分字段（取消即「本次没有写入任何字段，eBay 页面保持原样」）。类目属性自动填只对待填槽位填值、不覆盖人工已填值，无源/未填行点名人工（`ebaySpecificsUnfilledRows`），Yes/No 推断项必须标 `inferred` 待确认并附证据。
- 跨环节调起浏览器必须可见：其它环节（如手动发布准备、打开原商品、打开草稿续作）若要打开或导航 eBay 页，必须先 `setActiveTab('browser')` 并 `show('web', ebayOwnTabId.current)` 让用户看到页面，禁止静默后台开页后用户看不到页面（仅用户明确批准的后台静默检测除外）。
- 草稿/刊登去重与唯一引用：准备发布（`prepareLocalProductRevisionInternal`）必须走 `ebayPrepareFlight.run` 合并同产品在飞准备，先补下载未落盘图片，经 `resolveEbayDraftIdentity` 优先续作既有草稿/刊登；落地引用持久化到 `publishRef`（`draft` 续作只用 `lstng?draftId=` 或草稿栏原 `url`，禁用过时的 `draft_id` URL 参数形态）。仅当主进程返回 `refDeleted`（eBay 侧草稿已删）才清 `publishRef` 并重建一次；清理多余页签只准关本次流程自开页签，绝不关用户手开页签。
- 政策与店铺级资产隔离：业务政策下拉数据（`publishEditorPolicies`）与政策载体 itemId 按店铺隔离，切换店铺必须清空旧店政策选项，跨 `await` 自检当前 `activeStoreIdRef` 防旧店结果覆盖新店。
- 上架证据识别：`onState` 实时监听中草稿落地转在架只认 `readEbayPublishedLanding` 的正向上架判定（captcha/splashui/error 即使带 itemId 也不认），确认上架才触发 `migratePublishedRow` 移入线上产品。

## 4. 错误文案与持久化边界
- 面向用户报错中文可读（`readableError` + 场景兜底或 `friendlyEbayError`），禁止甩英文异常栈；既有文案口径：「请先选定要填写的商品：本地产品「主图点击」或优品仓库「进入发布」」「当前页签不是 eBay 刊登页，打开刊登页后可用」「适用性没有写入：…」「写入适用性失败；请在 eBay 页面人工填写适用性」「eBay浏览器只能访问 eBay 各国官方站点（如 ebay.com、ebay.de、ebay.co.uk、ebay.cn），其它网址已被阻止」。
- 填写完成反馈必须完整透明：列出已写项、跳过项、推断待确认项（含数量与名称）与 warnings，不得只报「填写成功」而掩盖未填项。
- 持久化边界：固定填写预设、登录页地址覆盖（`supply-login-url:ebay:<storeId>`）与收货地选择按店铺存本地；自动填写/固定填写本身只改当前 eBay 页面 DOM，写入 eBay 草稿栏（`saveCurrentDraft`）只发生在用户主动保存草稿（含线上发布行主动点「手动发布」串联末尾自动存草稿，见 `ebay-publish.md`）。后续修改上述规则须先经用户确认并同步更新本文件。
