# 开发规则：IE浏览 → 内嵌浏览器

pageKey：`ie-browser`　对应文件：`docs/dev-rules/ie-browser.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：侧栏第 1 项「IE浏览」，`location.page === 'ie-browser'`，组件文件 `src/renderer/IEBrowserPanel.tsx`（组件 `IEBrowserPanel`）。**本页是 App 启动时的初始 `page`**（`useState<AppPage>('ie-browser')`，App.tsx L1423）。
- 挂载与保活（App.tsx L2708）：`<PageFrame show={page==='ie-browser'}>{canMenu('menu.ie-browser') && <IEBrowserPanel active={page==='ie-browser'} browserFullscreen={browserFullscreen} onBrowserSurface={setBrowserSurface}/>}</PageFrame>`。在 `KEEP_ALIVE_PAGES` 内并用 `PageFrame` 包裹（切走时加 `yd-page-frame-hidden` 类即 CSS `display:none`，组件**不卸载**）。L2732 通用栏目 IIFE 显式 `if(page==='ie-browser')return null` 防止兜底重复渲染。
- 权限门禁事实：`PAGE_PERM` 里**没有** `ie-browser` 项，所以 `pageAllowed('ie-browser')` 恒 true；但侧栏按钮渲染过滤 `canMenu('menu.ie-browser')`（L123、L2696）、挂载处 `canMenu('menu.ie-browser')`（L2708）以及 `pageReachable` 查 `aiModuleNav.find(item=>item.page===p)` 的 `canMenu(nav.perm)`（L1417–1422）三层都查 `menu.ie-browser`（`menu.ie-browser` 的 `cards: []`，`canMenu` 对 `isOwner` 或 `permissions === 'ALL'` 直通）。
- 启动路由回退与 `yd:last-page` 恢复：`[profile]` effect（deps `[profile]`）调 `src/renderer/pageLanding.ts` 的 `resolveProfileLandingTarget`，渲染判定用 App `canRenderPageContent`（对 `ie-browser` 同时要求 `pageReachable` 与 `canMenu('menu.ie-browser')`）：首帧默认 `page` 为 `'ie-browser'` 且可渲染时，优先恢复 `yd:last-page` 中可真实渲染的其它页（否则留在 `ie-browser`）；首帧 `ie-browser` 不可渲染（无 `menu.ie-browser`）时，先恢复可渲染的 `saved`，无则落 `resolveLandingFallback`（首个非 `hidden` 且 `canMenu` 通过的栏目首页 → 持 `dashboard.view` 落 `'dashboard'` → 否则 `'system-admin'`）。因此无 `menu.ie-browser` 成员刷新后不会卡在本页空白处，且恢复 `saved` 的优先级不再被 `ie-browser` 提前拦截。`active` 为 false 时组件仍挂载但隐藏原生视图。
- 与其它浏览器页的共存关系：`IEBrowserPanel` 用的是主进程 `BrowserWorkspace` 的通用网页平台分组 `platform === 'ie'`（与 `ebay`、`ozon`、`1688` 等平台页签并列共享同一个原生浏览器工作区/attached 视图槽），**不依赖 `activeStore`**（不绑 eBay 店铺），也无页内登录门禁。
- 规则解析：pageKey `ie-browser` 在 `DIRECT_PAGE_RULE_PAGES` 按 `'ie-browser'` 纯 page 映射，`label` 为 `'IE浏览 → 内嵌浏览器'`。标签页切换属于主进程 `detailTabs` 状态，不映射 `subTab`、不拆规则文件。

## 2. 流程框架与上下游衔接

- 页签分组过滤与归属：组件内 `tabs` 只保留 `t.platform === 'ie' && !t.scopeId` 的页签（`IEBrowserPanel.tsx` L66–79、L164–193），只存 React 内存 `detailTabs`——**页签列表本身不持久化**，应用重启/刷新后内存页签清空，但浏览器分区 Cookie/localStorage 持久化保留（独立分区罐）。
- 新建页签链路：点 `＋` 按钮（title `新建浏览页`）调 `window.desktop.browser.newTab('ie')`（IPC `browser:new-tab`，主进程把非 `'ie'` 的通用分组参数归一为 `'web'`，传 `'ie'` 保持 `'ie'`）然后 `show('ie')`（IPC `browser:show`，主进程先把 `rendererAllowsBrowser = true` 置真，`main.ts:2501`）。新建页签标题默认 `新标签页`、`partition: 'persist:ie-browser:default'`、`loadURL('about:blank')`（`src/main/browser/BrowserWorkspace.ts:5234-5266`）。favicon 未绑定（`newTab`/`openTab` 未调 `bindTabFavicon`），所以 `faviconUrl` 恒空、UI 图标槽恒显示字母「e」。
- 默认导航站「跨境导航」与 `ensureDefaultNav`：
  - 默认站常量 URL 为 `http://114.55.149.192/nav/`（默认初始标题 `跨境导航`，WS:5211、5227）。
  - 两处触发 `ensureDefaultNav`：①shell 层 `webContents.once('did-finish-load')`（`main.ts:2366`）；②组件每次 `active` 变为 `true` 时。IPC 为 `browser:ensure-default-nav`（WS:5219–5231）。
  - 幂等语义：若当前没有任何 `platform==='ie' && !scopeId` 的页签，才 `openTab` 创建默认导航页；若已经有则只补 `emitTabs` 广播，不重复建页签。Promise 去重防并发重入。
- 页签切换与关闭：
  - 切换：调 `show('ie')`（内部走 `switchTab` → IPC `browser:switch-tab`）后 `getState`（IPC `browser:state:get`）回填地址栏。
  - 关闭：`closeTab`（IPC `browser:close-tab`，`closable` 默认 true）。
  - 关闭最后一个可见页签的连锁兜底（含代码与注释出入，必读）：组件 `prevTabsLengthRef` 初值 0，只在 **`prev > 0 → 0` 且 `active` 为 true** 时触发兜底（IE:244–268）——先等 80ms 调 `newTab`，再隔 80ms 调 `show` + `navigate('ie', 'about:blank')`。但注意两件事：
    1. 主进程 `closeTab` 关掉最后活动页签时自己会调 `showVisibleHome()` 切挂到 `ozon` 或 `1688` 视图（WS:5303、5781–5784）。若用户 80ms 内切走（`active` 变 false 触发 cleanup 的 `cancelled` 标志）则不重建，下次 `active=true` 时由 `ensureDefaultNav` 补建跨境导航页。
    2. 80ms 后执行的 `navigate('ie', 'about:blank')` 会因主进程 URL 规范化把 `about:blank` 拼成 `https://about:blank`，导致 `new URL` 解析失败并抛 `当前标签只允许访问对应平台域名`（WS:4984–4989）——前端 catch 只 `console.warn('IE浏览空白占位标签创建失败：')` 弹 alert！此时视图其实已是前一步 `newTab` 新建的空白页，功能上侥幸落回空白页，但控制台有 warn。改这段代码时不要把 `navigate` 的兜底改成真弹错误窗，正确修法是直接 `loadURL('about:blank')` 或复用主进程白名单放行 `about:blank`（须用户确认）。
- 地址栏导航与输入规则（IE:地址栏相关逻辑）：
  - 初值 `''`，`aria-label="网页地址"`，placeholder `输入网址并访问（首次访问会自动新建标签）`。
  - 提交时补全协议：`raw.startsWith('http') ? raw : 'https://' + raw`（**大小写敏感**：用户输 `HTTP://...` 或 `Https://...` 会被拼成 `https://HTTP://...` 导致 `new URL` 失败，而 `new URL` 失败时**静默 return**，不弹错也不跳转）。没有搜索引擎兜底、没有收藏夹或历史记录下拉 UI。
  - 当 `tabs.length === 0` 时先在地址栏回车新建页签：调 `newTab` 后固定等 **120ms** 再 `show` + `navigate`。
  - 草稿保护：`addressAfterPush`（`src/renderer/addressDraft.ts:5`）保证地址栏输入草稿只在「基准为 null、或当前输入值等于上一次主进程推送地址、或当前为空串」时才跟随页面跳转推送覆盖，避免用户正打字被后台导航事件打断。
- URL 安全白名单与窗口打开策略（WS:4857、4984–4989、5243–5247）：
  - `isAllowedUrl('ie')` 只允许 `http:` 与 `https:` 协议（通用网页不锁特定业务域名，但禁 `file:`、`javascript:`、`data:` 等协议）。
  - `will-navigate` 拦截非 http(s) 导航 `event.preventDefault()`。
  - `setWindowOpenHandler` 恒返回 `deny`（禁止页内弹新窗口）；被允许的 http(s) 链接改为调 `openTab` 在应用内新开一个浏览页签。
  - `disableDialogs: true`（禁用站内网页 `alert`/`confirm` 弹窗，防止恶意网页卡死客户端）与 `sandbox: true`。
- 后退/前进/刷新与视图定位：后退/前进按钮按 `canGoBack` / `canGoForward` 状态禁用（IPC `browser:back` / `browser:forward`），刷新走 `browser:reload`。它们内部走主进程 `getCurrentView('ie')`（逻辑为 `active === 'ie' && attached` 时取 `attached`，否则取分组 `'ie'` 的当前页签；若连一个 `ie` 页签都没有则抛 `通用网页标签不存在`）。
- 原生 `WebContentsView` 边界与上报（`browser:bounds`）：
  - 本组件只渲染一个占位 slot div（IE:423 恒渲染），真正的网页画面是主进程用原生 `WebContentsView` `addChildView` 盖在 HTML 上面的——**HTML/CSS 普通元素盖不住它**。
  - bounds 只在占位矩形 `rect.width > 0` 时通过 ResizeObserver + window resize 上报（`browser:bounds`）；主进程钳制 `x, y >= 0`、宽 `>= 320`、高 `>= 240`（WS:4973–4980）。
  - `active` / `tabs.length` 变化时先 `setBounds` 再 `show('ie', ownTabIdRef.current)`（IE:113–131；`ownTabIdRef` 记录 `activeTabIdOf`，主进程校验 id 存在且 `platform === 'ie'` 才真正 `switchTab`）。
  - `active = false` 时组件**退订渲染层事件监听**（`onState` / `onTabs`，对应主进程推送事件 `browser:state` / `browser:tabs`——注意主进程仍在推送，只是本组件 unsubscribe 了；`onState` 回调内还二次过滤 `next.platform === 'ie'`）。**但组件 `active=false` 本身不主动调 `browser:hide`**——`hide()` 只在组件卸载的 `useEffect(..., [])` cleanup 里调用（IE:276）。切页时真正隐藏视图靠 App 全局 effect（App.tsx L1897–1909：当 `page` 不属于 `'ebay' / 'ie-browser' / 'ebay-search-collect' / 'article-crawler' / 'tasks'` 时调 `hide()`）或其它页自己的 `show()` 顶掉。
- `browserVisible` 与 `rendererAllowsBrowser` 双 flag 门禁（WS:4902–4909、4916–4967）：
  - 主进程 `hide()` 会置 `browserVisible = false`、`rendererAllowsBrowser = false` 并 `removeChildView`。
  - 原生视图 `attachView` 必须 `browserVisible` 与 `rendererAllowsBrowser` 同时为真且无模态抑制才允许挂载；而 `newTab` / `switchTab` 本身**不会把 `browserVisible` 重新置 true**——如果本页刚被 `hide()` 过，仅靠 `newTab`/`switchTab` 视图不会重新贴出来，必须走 `show`（L2501 会重置相关 flag）或重新激活附着流程。
- 全屏与页面工具栏（`browserFullscreen`）：
  - `useBrowserSurfaceRegistration(active ? 'ie' : null, onBrowserSurface)` 向 App 注册当前浏览面；`browserSurface` 非空时顶栏显示「全屏 / 退出全屏」按钮，`browserSurface` 变 null 自动退全屏（App.tsx L1649、L2668）。
  - 全屏 class 为 `app-browser-fullscreen`（`position: fixed; top: 56px; z-index: 700`，样式在 `src/renderer/image-studio.css:172`）；`useBrowserFullscreenBounds` 立即 + rAF 补报 bounds，保证原生视图跟随铺满。
  - 页面顶部工具栏还有刷新、后退、前进、地址输入与加载态（`loading` 时显示 `页面加载中`）。
- 模态弹窗抑制机制（原生视图遮挡问题的全局方案，跨模块共用，必读）：
  - App.tsx L1449 `installModalBrowserSuppression`（`src/renderer/modalSuppression.ts`）：用 `MutationObserver`（监听 `childList` 以及 `class`/`style`/`hidden`/`role`/`aria-modal` 属性）+ `setTimeout 0` 合帧检测 DOM 中是否存在可见模态元素。
  - 匹配选择器为 `'[role="dialog"], [aria-modal="true"], [class*="-backdrop"]'`，**排除** `.titlebar-menu-backdrop` 以及祖先 `hidden` / `display: none` / `visibility: hidden` 的元素。
  - 每发现一个模态分配 token `` `modal-${Date.now().toString(36)}-${seq}` ``，数量变化经 `setModalSuppressed` → IPC `browser:set-modal-suppressed` 发给主进程。
  - 主进程 `modalSuppressionIds` 从空变非空（首个 token）时暂存 `modalPreAttachedView` / `modalPreBrowserVisible` 并 `removeChildView` 摘掉原生视图，期间禁止 `attachView`；最后一个 token 移除时恢复暂存的视图——但若期间用户调了 `hide()`（置 `modalRestoreCancelled = true`）、原视图已失效或期间已有新的 `attached` 视图，则**不恢复旧视图**。shell 的 `did-navigate` / `render-process-gone` 会重置该状态（`main.ts:2375–2376`）。
  - 因此：本页打开的弹窗只要带 `role="dialog"` 或 class 含 `-backdrop`（例如商品库弹窗 `ai-employee-modal-backdrop`），原生浏览器会自动让位；反之普通的绝对定位下拉菜单（例如翻译菜单 `.translation-menu`，普通 `position: absolute; top: 33px` 的 div，无 `role="dialog"`）**不在抑制范围内**，一旦位置伸进网页 slot 区域就会被原生 `WebContentsView` 盖住！`window.alert` 原生模态框也不走这套 DOM 抑制（系统级窗口天然在页之上）。
- eBay 采集插件按钮（识别而非采集入库）：
  - 按钮 title：`eBay 页面商品识别插件（仅识别与选取，确认采集请到 eBay 平台工作台）`。未开启时文字 `🤖 启用采集插件`；已开启时显示 `` `🤖 采集插件 · 已开启 · 已选 ${pluginSelected} / 当前页识别 ${pluginRecognized}` ``。
  - 首次点击调 `startEbayPlugin`（IPC `browser:ebay-plugin:start`），同时 700ms 轮询 `ebayPluginState`（IPC `browser:ebay-plugin:state`，仅 `active === true` 时跑）更新计数。
  - 作用域事实（WS:1510、1594）：启动插件作用于主进程全部 `detailTabs` 中 hostname 为 `ebay.com` / `*.ebay.com` 的视图（**不限于 `ie` 分组**，连 eBay 店铺工作台带 `scopeId` 的页签也会注入！）；若当前没有任何 eBay 视图，抛错 `请先在右侧打开 eBay 页面`。
  - 计数口径：`recognizedCount`（当前页识别）只统计 `view === attached` 的那个附着 eBay 视图（附着非 eBay 页时恒为 0），`selectedCount`（已选）是全局累计。返回的 `pluginProducts` 存在 state 但**本组件不渲染商品列表**。
  - 插件开启后**再点按钮不会关闭/停止插件**，只 `alert('此功能需在「AI 跨境 → eBay 平台」工作台完成。')`；组件卸载时也不会停插件（插件状态由主进程管）。本页只负责「识别与勾选」，真正的确认采集入库必须去 `AI跨境 → eBay 平台` 工作台完成（规则见 `ebay-browser.md`）。
- 网页翻译按钮与菜单（依赖百炼 Key）：
  - IPC：`translate` → `browser:translate`、`restoreTranslation` → `browser:translation:restore`。
  - 按钮文案随状态变化：`翻译中…` / `中文 ✓`（已翻译计数非 0 时加 ` · N`，如 `中文 ✓ · 160`）/ `译 · 中文`。
  - 点击主按钮首次默认执行 `BILINGUAL`（原文 + 中文）模式翻译；下拉菜单（`.translation-menu`）选项包括：`网页翻译`、`Qwen-MT Flash · 自动识别语种`、`原文 + 中文`（标「推荐」，`mode = 'BILINGUAL'`）、`仅显示中文`（`mode = 'CHINESE'`）、`翻译新增内容`、`恢复原网页`。
  - 自动持续翻译：首次开启翻译后每 **5000ms** 静默执行一次增量翻译（不置 `translating` loading、失败不弹 alert；`translationRunningRef` 防重入，上一轮没跑完跳过本轮）。每次从页面 DOM 抽取最多 **80 条**候选文本（长度限制在 2–320 字符之间，跳过已带 `data-codex-translated` 属性的节点，`main.ts:3407`、`WS:5314-5320`），成功后 `translationCount` 累加；点「恢复原网页」调 `restoreTranslation` 清零计数并关闭菜单。
  - 作用目标陷阱（WS:5362–5371）：翻译作用于主进程当前 `this.attached.webContents`——**按「当前附着视图」而非按 `'ie'` 平台过滤**！也就是说如果当前附着的原生视图是 eBay 店铺或 Ozon 页的视图而用户在本页触发翻译，翻译脚本会打进那个当前附着视图的 webContents。改这块时须知悉 `attached` 不一定是 `ie` 分组。

## 3. 硬门禁与禁止事项

- 菜单权限与挂载门禁：侧栏 `perm: 'menu.ie-browser'`、挂载 `canMenu('menu.ie-browser')` 不可删。虽然 `PAGE_PERM` 无 `ie-browser` 使 `pageAllowed` 恒 true，但不能因此把 L2708 的 `canMenu('menu.ie-browser')` 去掉，否则无该权限的成员在初始页或深链下也能看到内嵌浏览器。不得把 `ie-browser` 从 `KEEP_ALIVE_PAGES` 移除或从 `aiModuleNav` 删除（删 `aiModuleNav` 项会让 `pageReachable` 失败、启动回退逻辑改变）。
- 原生视图显隐与遮挡纪律：
  - 严禁在 HTML 上用普通弹窗/toast/下拉菜单直接盖在网页 slot 区域上而不加模态标记——原生 `WebContentsView` 永远浮在 DOM 之上，唯一让位机制是 `modalSuppression.ts` 识别 `[role="dialog"]`、`[aria-modal="true"]`、`-backdrop`。新增本页弹窗**必须**带 `role="dialog"` 或 `-backdrop` class；新增下拉菜单若会伸入 slot，要么收在工具栏 33px 高度内不越界，要么显式接入模态抑制。
  - 修改 `App.tsx` 的 `hide()` 白名单（L1897–1909 的 `ebay / ie-browser / ebay-search-collect / article-crawler / tasks`）时必须同步考虑 `rendererAllowsBrowser` 标志：直接 `hide()` 后 `rendererAllowsBrowser=false`，后续只调 `newTab`/`switchTab` 不会恢复原生视图显示，必须经 `show('ie')`。
  - `active=false` 时不得继续轮询插件状态（700ms）或触发自动翻译（5000ms），也不得继续订阅渲染 `browser:state`/`browser:tabs` 后 setState（切去后台空转与闪烁）。
- URL 协议白名单不可放宽：`isAllowedUrl('ie')` 仅限 `http:`/`https:`，禁止放开 `file://`（本地文件读取风险）、`javascript:`、`data:`；`will-navigate` 的非 http(s) `preventDefault`、`setWindowOpenHandler` 的 `deny`（改 `openTab` 内开页签）、`disableDialogs: true`、`sandbox: true` 都是安全红线，不得为兼容某个站点而关闭。`about:blank` 规范化的已知 bug（拼成 `https://about:blank`）若修复必须在主进程显式对精确 `about:blank` 开白名单，不能用 `startsWith('about:')` 放行所有 `about:` 内部页。
- 地址栏输入与报错方式：地址非法（`new URL` 失败）当前是静默 return；若要改成提示用户，需统一本页报错风格——本页所有操作报错**一律走 `window.alert` 前缀文案**（见第 4 节），没有 toast/内联红条组件，不要单独发明不一致的报错 UI。
- 插件与翻译作用域边界：不得把「启用采集插件」改成本页直接采集入库或弹商品列表（它的职责边界写死在按钮 title 与 alert 里：只识别与选取，确认采集必须去 `eBay 平台` 工作台）。不得删除插件开启后重复点击仅提示的交互去改成「关闭插件」，除非主进程有对应的停止清理逻辑且经用户确认。翻译用百炼 Key（`BAILIAN_API_KEY`），未配置时不能静默失败，必须给第 4 节的固定引导文案。
- 分区持久化隔离：本分组 tab 的 `partition` 固定为 `persist:ie-browser:default`（独立持久化会话罐），不要改成 `persist:ebay` 或其它业务分区，避免通用浏览污染 eBay 店铺登录 Cookie（仓库已有 `supply-browser-cookie-partition-split` 分区隔离规范）。

## 4. 错误文案与持久化边界

- 页签上限与报错文案（主进程 `BrowserWorkspace.ts` 常量 `TAB_LIMIT_PER_GROUP = 8`、`TAB_LIMIT_TOTAL = 24`）：
  - 分组上限：「ie」分组最多同时 8 个页签，超出抛 `当前栏目最多同时打开8个浏览标签，请先关闭不需要的标签`。
  - 全局总上限：所有分组（含固定 `supply`/`marketplace` 等非浏览分组页签）合计最多 24 个页签，超出抛 `全部栏目合计已打开24个浏览标签（${tabCensus()}），请先关闭不需要的标签`（括号内插主进程 `tabCensus()` 实时分组计数明细）。
  - 视图不存在：`通用网页标签不存在`；域名/协议拦截：`当前标签只允许访问对应平台域名`。
- 导航加载失败重试与报错（WS:5011）：`ERR_ABORTED`（Chromium 错误码 `-3`，常见于跳转打断或下载触发）会自动重试 **1 次**，重试仍失败才抛 `` `打开「${url}」失败：${reason}；视图实际停在 ${...}，地址栏已回落实际页面` ``——注意它承诺「地址栏已回落实际页面」，改错误处理时必须保留地址栏回落同步逻辑，不能让地址栏停在打不开的假地址上。
- 本组件 `window.alert` 前缀原文清单（捕获异常后拼接 `reason.message` 或 `String(reason)`，无 toast 组件）：
  - `打开网页失败：`
  - `新建标签失败：`
  - `切换标签失败：`
  - `关闭标签失败：`
  - `采集插件启动失败：`
  - `恢复原网页失败：`
  - 非 alert 的业务提示 alert 原文：`此功能需在「AI 跨境 → eBay 平台」工作台完成。`
  - `console.warn` 静默日志（不弹窗）：`IE浏览空白占位标签创建失败：`（关空重建后的 `about:blank` 规范化报错走这里）。
- 翻译错误专用格式化 `describeTranslateError`（`src/renderer/translateError.ts:8-11`）：
  - 当错误 message 含 `BAILIAN_KEY_MISSING` 或 `未配置百炼 API Key` 时，统一替换为固定引导文案：`网页翻译需要先配置百炼 API Key：请前往 AI总部 → 大模型API Key 保存后重试（保存后立即生效，无需重启）。`（引导用户去 `page='llm-keys'`，对应 `hq-llm-keys.md`）。
  - 其它错误剥掉 Electron IPC 信封前缀（`Error invoking remote method ...:`）后原样展示；剥完为空时兜底 `网页翻译失败`。
  - 注意：「恢复原网页失败：」走 `window.alert`；而 5 秒一次的静默自动增量翻译与 `翻译中…` 按钮触发失败按代码路径处理（静默轮询失败不弹窗，手动点击失败按 `describeTranslateError` 处理）——修改时保持「自动轮询不刷屏弹窗、手动操作给明确反馈」原则。
- 持久化与存储边界：
  - 组件自身**不写任何 localStorage / sessionStorage 键**；`detailTabs`（页签 id/标题/url 列表）、地址栏输入草稿、`pluginSelected`/`pluginRecognized`/`pluginProducts`、`translating`/`translationCount` 全在 React state 或 ref 中。因为 `PageFrame` 保活，切换去别的 `page` 再回来这些 state 保留；应用重启或整窗 reload 后 `detailTabs` 重新拉主进程状态（主进程重启后内存 tabs 同样重建，由 `ensureDefaultNav` 补建跨境导航默认页）。
  - 持久化真正落盘的是 **Chromium 会话分区数据**：`partition: 'persist:ie-browser:default'` 对应 `<userData>/Partitions/ie-browser:default/`（或 Electron 对该分区名的持久化目录映射）下的 Cookie、localStorage、缓存——重启后登录态/网站偏好仍在，但打开的页签 URL 列表不恢复。
  - App 级 sessionStorage 键 `yd:last-page` 会记录 `'ie-browser'`，用于刷新恢复最后所在页（经 `resolveProfileLandingTarget` 与 `canRenderPageContent` 真实渲染门禁过滤）。
