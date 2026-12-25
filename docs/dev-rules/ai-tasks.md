# 开发规则：AI总部 → AI任务

pageKey：`ai-tasks`　对应文件：`docs/dev-rules/ai-tasks.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：AI总部下的「AI任务」，`location.page === 'ai-tasks'`，label `AI总部 → AI任务`。规则键固定为 `ai-tasks`（`src/shared/devRules.ts` `DIRECT_PAGE_RULE_PAGES['ai-tasks'] = 'ai-tasks'`，`resolveDevRuleKey` 优先于 `subTab`/`ebayTab`/`optimizeMode` 命中）。
- 当前形态：**纯静态建设占位页**，不是 货盘采集的 `tasks` 页（后者是货盘采集流程子页签「AI采集」，`page='tasks'`，规则文件为 `docs/dev-rules/collect-tasks.md`）。两者 `page` 值相差一个前缀、权限码完全不同，切勿混淆。
- 挂载锚点（`src/renderer/App.tsx` L2737 逐字）：
  `{page==='ai-tasks'&&pageAllowed('ai-tasks')&&<section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>AI任务</h2><p>功能建设中…</p></div></section>}`
  - 实际 DOM：`<section class="ai-crossborder-page"><div class="ai-crossborder-header"><h2>AI任务</h2><p>功能建设中…</p></div></section>`（结尾省略号为中文单字符 `…` U+2026）。
  - 该分支位于 L2732 通用栏目 IIFE **之后**（独立兄弟 JSX 条件块），不在 IIFE 内部。本页不在 `aiModuleNav`（`App.tsx` L122–136）中，所以 L2732 IIFE 在 `dashboard` 前置分支后的 `const current=aiModuleNav.find(item=>item.page===page);if(!current)return null` 对本页返回 `null`，不会渲染 L2732 末尾的 `功能建设中…` 兜底卡，也不会与本分支产生双份 DOM。
  - 落地页**没有 `.ai-crossborder-entries` 卡片列表**，没有任何子入口卡、按钮、链接或输入框。
- 保活与组件结构：
  - `'ai-tasks'` **不在** `KEEP_ALIVE_PAGES`（`src/renderer/pageKeepAlive.ts`），L2737 也**不包** `alive(...)` / `<PageFrame>`。离开 `ai-tasks` 即条件卸载这段静态 JSX，回来重新挂载；因组件无内部 state，无状态可丢。
  - 无专属子组件文件，无 `KnowledgeHub`/`AiSupportFramework` 之类子树；无 props、无回调注入。
- 权限门禁精确口径（三者完全一致）：
  - `PAGE_PERM['ai-tasks'] = 'menu.tasks'`（`App.tsx` L1401）。
  - `menu.tasks` 在 `src/shared/menuPermissionTree.ts` 中是**顶级树节点**（`group: 'entry'`，`cards: []`），不是二级卡。
  - 因此：
    - `hasPermission(profile, 'menu.tasks')`：owner 或 `permissions === 'ALL'` 恒 true，否则看 `permissions.includes('menu.tasks')`（`src/renderer/serverApi.ts` L78–82）。
    - `canMenu('menu.tasks')` = `hasMenuAccess(c => hasPermission(profile, c), node)`，因 `cards` 为空等于 `hasPermission(profile, 'menu.tasks')`。
    - `pageAllowed('ai-tasks')`（L1407–1412）= `hasPermission(profile, 'menu.tasks')`（`ai-tasks` 非 `system-admin`、非 `ai-hub-warehouse`/`ai-hub-my-pallet` 特例）。
    - `pageReachable('ai-tasks')`（L1417–1422）：`aiModuleNav.find(item => item.page === 'ai-tasks')` 找不到 `nav`（`aiModuleNav` 里没有本页，注意 **`aiModuleNav` 字面不含 `ai-tasks`**），`!nav` 为 true → 直接 `return true`（在 `pageAllowed` 已通过之后）→ **`pageReachable('ai-tasks') === pageAllowed('ai-tasks') === hasPermission('menu.tasks')`**。
- 权限态分叉结果：
  - `page === 'ai-tasks'` 且 `pageAllowed` 为 true：正常渲染 `<h2>AI任务</h2><p>功能建设中…</p>`。
  - `page === 'ai-tasks'` 但因非响应式直接 `setPage` 等原因出现 `pageAllowed` 为 false 而未触发 `[profile]` effect 时：L2737 三个与项中 `pageAllowed('ai-tasks')` 为 false → 不渲染该 `<section>`；L2732 IIFE `current` 为 undefined 返回 `null`；其它所有具名分支均不匹配 → `<main>` 内无任何本页内容，也不显示「无权限」文案。

## 2. 流程框架与上下游衔接

- 上游入口（唯一 UI 卡片入口）：`ai-hq` 栏目首页（`App.tsx` L2732 IIFE 内 `page==='ai-hq'` 分支，外层门禁 `canMenu('menu.hq')`）的「AI任务」卡：
  - 卡片级条件：`{hasPermission(profile,'menu.tasks')&&...}`（精确权限码，非 `canMenu`）。
  - 点击行为：`onClick={() => setPage('ai-tasks')}`（`div className="ai-crossborder-card clickable"`）。
  - 卡片视觉与文案：logo 色 `#8b5cf6`（剪贴板形 SVG），`<b>AI任务</b><em className="ready">进入</em>`，**没有 `<small>` 副标**。
  - 上游完整规则见 `docs/dev-rules/ai-hq-home.md`（规则键 `ai-hq-home`）。
- 入口门禁与页面门禁错位（预设角色与自定义角色落点）：
  - 外层要 `canMenu('menu.hq')`（`menu.hq` 一级码或 `menu.hq.cards` 任一二级卡码：`menu.hq.finance`/`menu.hq.support`/`menu.hq.feishu`/`menu.hq.vpn`/`menu.hq.crossborder`/`menu.planet.compliance`/`menu.hq.crawler`/`menu.hq.admin`——**注意 `menu.tasks` 不在 `menu.hq.cards` 里**）。
  - 内层卡片与页面要 `menu.tasks`。
  - 预设角色 `OPERATOR`（`server/src/modules/rbac/permissions.ts` `PRESET_ROLES`）同时拥有 `menu.hq` 与 `menu.tasks`：侧栏能看到「AI总部」，进 `ai-hq` 能看到「AI任务」卡，点击顺利进入本页。
  - 假设自定义角色**只持有 `menu.tasks`**：虽然 `pageAllowed('ai-tasks')` 与 `pageReachable('ai-tasks')` 都为 true，但 `canMenu('menu.hq')` 为 false → 侧栏不显示「AI总部」按钮、`ai-hq` 页 L2732 IIFE 返回 `null`（空白 `<main>`）→ **正常 UI 没有任何入口能点到本页**，只能靠：
    1. 刷新前已停在 `ai-tasks` 留下的 `sessionStorage['yd:last-page']='ai-tasks'` 恢复（`pageAllowed('ai-tasks')` 为 true 即恢复，不要求 `menu.hq`）；
    2. 代码/调试直接 `setPage('ai-tasks')`。
- 侧栏高亮、栏目记忆与刷新恢复：
  - `aiModuleNav` **没有** `page: 'ai-tasks'` 的项 → 侧栏**永不渲染「AI任务」独立导航按钮**。
  - `src/renderer/sectionMemory.ts` 中 `SECTION_MEMBER_PAGES['ai-hq']` 包含 `'ai-tasks'` → `sectionOfPage('ai-tasks') === 'ai-hq'`。因此当侧栏「AI总部」按钮被渲染（`canMenu('menu.hq')` 为 true）时，按钮上带 `active` prop → `NavButton` 加 class `nav-active`（`App.tsx` L6487）；只持 `menu.tasks` 时侧栏无按钮高亮。
  - 访问本页触发 `sectionMemoryRef.current.record('ai-tasks')`（L1426），把内存 Map 中 `'ai-hq'` 的记忆页设为 `'ai-tasks'`。
    - 之后点击侧栏「AI总部」（L2697 `resolveSectionTarget('ai-hq', sectionMemoryRef.current, candidate => pageAllowed(candidate))`）：记忆页 `'ai-tasks'` 通过 `pageAllowed`（`menu.tasks` 在）→ **返回 `'ai-tasks'`，点侧栏「AI总部」会留在本页而不是回 `ai-hq` 卡片首页**。
    - 本页落地自身**没有「返回 AI总部」按钮**，要离开只能点其它侧栏入口、顶栏入口或再次刷新（清内存 `sectionMemory`）。
  - 刷新恢复链：App 挂载首帧 `useState<AppPage>('ie-browser')` → `[profile]` effect（依赖数组**仅 `[profile]`**）读取 `sessionStorage.getItem(LAST_PAGE_KEY)`（`'yd:last-page'`），调纯模块 `src/renderer/pageLanding.ts` 的 `resolveProfileLandingTarget(page, saved, ctx)`（`ctx.isPageRenderable` 由 App 的 `canRenderPageContent` 提供，核对 `pageReachable` + 各分支内层 `canMenu`/`pageAllowed` + `RENDERABLE_EXTRA_PAGES`）：
    1. 首帧 `ie-browser` 可渲染且 `saved` 不等于当前页、可真实渲染（`canRenderPageContent(saved)`，含 `ai-tasks` 的 `menu.tasks` 校验）时恢复 `saved`；`saved` 不可渲染时留在可达的 `ie-browser` 不乱跳。
    2. 首帧 `ie-browser` 不可渲染（如成员无 `menu.ie-browser`）时同样优先恢复可渲染的 `saved`（不再提前 return 跳过恢复），否则走 `resolveLandingFallback` 兜底。
    3. 当前页可达且不满足恢复条件时返回 `null` 原地不动，不会把用户从正在浏览的页面拽走。
  - 权限被收回（`profile` 引用变化，例如 `SessionGate.tsx` 60s 轮询/节流 focus 检测到 `JSON.stringify(profile)` 变化）：当前页 `canRenderPageContent` 变 false 时触发纠偏，调 `resolveLandingFallback`：
    - 依次取 `aiModuleNav` 中**非 `hidden`**（排除 `ai-art`、`cb-news`、`ai-video`）且 `canMenu(item.perm)` 通过的项，优先落 `SECTION_HOME_PAGES[item.page] ?? item.page`（如 `ai-advisor` 落 `online-advisor`），该首页不可渲染但栏目原页可渲染则落原页，均不可渲染继续找下一可见项；
    - 无可见栏目可落但有 `dashboard.view`（`canViewDashboard`）时落 `'dashboard'`（`dashboard` 已在 L2732 IIFE `current` 之前独立渲染 `<Dashboard/>`，是真实团队工作台而非空白页，并写入 `yd:last-page='dashboard'`、`sectionMemory['ai-hq']='dashboard'`）；
    - 两者都无则落全员可达的 `'system-admin'`（个人自助改密页），绝不落到空白 `<main>`。
- 上下游数据流与相邻页面：
  - 本页占位实现**不消费也不产生任何业务数据**，不从 `products`/`tasks`/`activeTask` 等 App state 读取任何内容，不向上下游页面传参，也没有跳往采集任务 `tasks` 或 `publishing` 的按钮。
  - `selectionModulePages`（`App.tsx` L2623 = `['warehouse-dashboard','tasks','ozon','sourcing','comparison','eliminated','review','catalog']`）**不含 `'ai-tasks'`** → 本页不渲染货盘采集流程子导航条（L2749）。
- 全局外壳副作用（进入本页时由 App 触发）：
  - `[page]` effect（L1508–1510）写 `sessionStorage.setItem('yd:last-page', 'ai-tasks')`。
  - 内存 `sectionMemory` 写入 `'ai-hq' → 'ai-tasks'`。
  - 全局浏览器 effect（L1897–1909，deps `[platform, page, collectorActiveTabId]`）：L1900 白名单为 `page === 'ebay' || page === 'ie-browser' || page === 'ebay-search-collect' || page === 'article-crawler'`，`'ai-tasks'` 不在白名单，随后 `if (page !== 'tasks') { void window.desktop.browser.hide(); return }` → **进入本页必调 `window.desktop.browser.hide()` 隐藏原生内嵌浏览器视图**（注意 `page === 'tasks'` 采集页才是显示浏览器的分支，再次说明 `ai-tasks ≠ tasks`）。
  - App 顶栏「开发规则」按钮（仅 `profile?.isOwner` 可见，`App.tsx` L2687）在本页 `activeDevRuleKey = resolveDevRuleKey(...)` 解析为 `'ai-tasks'`，弹窗显示本文件 4 张 `.dev-rule-card`。主进程 `DevRulesService.ts` L31/L34 强制 `isOwner === true`，非主帐号调用返回 `'仅主帐号可查看或修改开发规则'`。

## 3. 硬门禁与禁止事项

- 命名与路由隔离门禁：
  - 严禁把 `ai-tasks` 当成货盘采集 `tasks`（`collect-tasks`）来改；给 `ai-tasks` 加内容时不得复用 `page='tasks'` 的浏览器显示分支或把 `'ai-tasks'` 加进 L1900 白名单/去白名单以外的浏览器显示分支（那会让静态占位页背后弹出原生 WebContentsView 盖住页面）。
  - 若未来给「AI任务」做真实任务中心，应新建独立组件或清晰挂载分支（保留或替换 L2737 条件块），不得直接改 `tasks` 页的权限码来迁就本页。
- 权限门禁保持：
  - 保持 `PAGE_PERM['ai-tasks'] = 'menu.tasks'` 与 L2737 的 `page==='ai-tasks' && pageAllowed('ai-tasks')` 双条件，不得把外层 `pageAllowed('ai-tasks')` 删掉（删掉后无权限者 direct `setPage` 也能看到占位内容，且破坏权限一致性约定）。
  - 不要为「让侧栏高亮正常」而把 `ai-tasks` 加进 `aiModuleNav` 或 `menu.hq.cards`：加入 `aiModuleNav` 会改变 L2732 `current`（命中早退或兜底卡）、改变 `pageReachable`（改走 `canMenu(nav.perm)`）和侧栏按钮列表，属于必须单独确认的路由结构变更。
- 保活变更约束：
  - 当前 `ai-tasks` 非保活（无 `alive`/`PageFrame`，不在 `KEEP_ALIVE_PAGES`）。若未来本页有表单、筛选或分页 state 需要保活，必须**三处同时改**：`KEEP_ALIVE_PAGES` 增加 `'ai-tasks'`、L2737 包 `{alive('ai-tasks')&&<PageFrame show={page==='ai-tasks'}>...}`、内层继续保留 `pageAllowed('ai-tasks')`（`pageKeepAlive.test.ts` 对 `App.tsx` 字面串 `{alive('<key>')` 与 `show={page==='<key>'}` 有硬断言）。
- 内容与跳转真实性：
  - 当前页面是纯静态占位，禁止在占位卡里写死伪造的任务列表、进度条或「运行中」状态冒充真实任务数据。
  - 禁止让「AI任务」卡跳到 `dashboard`（`dashboard` 团队工作台不属 AI任务上下游，保持本占位页入口语义不变）。`dashboard` 在 `resolveDevRuleKey` 中必须保持返回 `null`（不单独建 `dashboard` 规则文件、不注册进 `DEV_RULE_REGISTRY`/`AGENTS.md` 规则表；`dashboard` 页面本身已在 IIFE 前置分支可渲染，与此规则键映射无关）。

## 4. 错误文案与持久化边界

- 页面固定文案（逐字）：
  - `<h2>AI任务</h2>`
  - `<p>功能建设中…</p>`（末尾为 U+2026 `…`）
  - 上游 `ai-hq` 卡片文案（非本页落地 DOM）：`<b>AI任务</b><em className="ready">进入</em>`（无 `<small>`）。
- 错误、加载与弹窗表现：
  - 本页 JSX **没有 loading 文案、没有 error state、没有 `.error` / `role="alert"` / `role="status"` 元素、没有 `EmptyState`**。
  - `window.alert` / `window.confirm` / `window.prompt`：**0 处**；本页无任何弹窗（除主帐号主动打开的顶栏「开发规则」弹窗，它由 App 层管理）。
  - 无权限时若触发 L1491–1506 纠偏会自动跳走；未触发纠偏（`profile` 未变且被直接置页）时表现为**无文案的空白 `<main>`**，不会显示「无权限访问」提示。
  - App 级 `{error && <div className="error">…}`（L2845）位于采集浏览器 `<section>` 内部，本页不渲染；`MigrationBanner` 返回 `null` 不可见。
- 持久化位置清单（本页自身零存储写入）：
  - 本页 JSX **不写 `localStorage`、不写 `sessionStorage`、不写 IndexedDB、不写 SQLite、不发任何 IPC**。
  - App 外壳写入项：
    - `sessionStorage['yd:last-page'] = 'ai-tasks'`（键名常量 `LAST_PAGE_KEY = 'yd:last-page'`，`App.tsx` L1307 定义、L1509 写入）；
    - 内存 `sectionMemory`（`src/renderer/sectionMemory.ts` 内部 `Map`）：`'ai-hq' → 'ai-tasks'`，刷新即清空。
  - 不读也不写 `'ozon-publish-stores'`、`'app-panel-collapse:v1'`、`'product-catalog-definition'` 等任何本仓库业务存储键。
