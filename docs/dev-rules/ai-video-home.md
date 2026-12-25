# 开发规则：AI视频 → 栏目首页

pageKey：`ai-video-home`　对应文件：`docs/dev-rules/ai-video-home.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：「AI视频」栏目首页。规则键是 **`ai-video-home`**（与目录内 `video-watch-skill`、`video-resource2skill` 两个子页规则区分），而代码里的 `location.page` 值是 **`ai-video`**（`AGENTS.md` 映射表写的是 `page='ai-video'`）。
  - `src/shared/devRules.ts` 中 `DIRECT_PAGE_RULE_PAGES` 以**页面值 `'ai-video'` 为键**：`'ai-video': 'ai-video-home'`（`resolveDevRuleKey({page:'ai-video'})` 在 `DIRECT_PAGE_RULE_PAGES` 查找阶段就返回 `'ai-video-home'`）。`DEV_RULE_REGISTRY` 里注册的 pageKey 是 `'ai-video-home'`，文件名 `ai-video-home.md`，label `AI视频 → 栏目首页`。
  - 不要把 `DIRECT_PAGE_RULE_PAGES` 的键误写成 `'ai-video-home'`——那是规则键不是 `page` 值，写错会导致 `resolveDevRuleKey({page:'ai-video'})` 落空并掉进 L2732 IIFE 分支映射或返回 null。
- 当前最显著的渲染特征（关键事实）：当 `page === 'ai-video'` 且 `canMenu('menu.video')` 为 true 时，`<main>` 下会**同屏先后渲染两个根 class 完全相同的 `<section className="ai-crossborder-page">`**——第一段来自 `L2732` 通用 IIFE 末尾的「功能建设中…」兜底，第二段才是 `L2738` 的双卡栏目首页。
  - **第一段（DOM 在前）**：`src/renderer/App.tsx` L2732 通用栏目 IIFE 末尾最终兜底 `return`：
    `<section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>{current.label}</h2><p>功能建设中…</p></div></section>`
    - 本页在 `aiModuleNav`（`App.tsx` L133）里有定义：`{ page: 'ai-video', label: 'AI视频', icon: 'ai-video', perm: 'menu.video', hidden: true }` → `current` 存在且 `current.label === 'AI视频'`。
    - IIFE 开头门禁：最前是独立 `dashboard` 分支（仅匹配 `page==='dashboard'`），随后 `if(!current) return null; if(!canMenu(current.perm)) return null;`（本页 `current.perm` = `'menu.video'`）；再往后 4 个早退 `return null`（`ai-crossborder`、`ai-hub-warehouse`、`ai-hub-my-pallet`、`ie-browser`）与其余具名 return 分支（`'ai-employee'`、`'ai-art'`、`'ai-hq'`、`'ai-planet'`、`'ai-search-collect'`、`'ai-collect'` 等，不含已前置的 `'dashboard'`）都不匹配 `'ai-video'` → 落入末尾兜底段。
    - 第一段 DOM：`<section class="ai-crossborder-page">` → `<div class="ai-crossborder-header"><h2>AI视频</h2><p>功能建设中…</p></div>`（末尾是中文省略号 `…` U+2026，无 `.ai-crossborder-entries` 卡片列表）。
  - **第二段（DOM 在后，紧跟 L2732 之后的兄弟条件块）**：`App.tsx` **L2738** 逐字：
    `{page==='ai-video'&&canMenu('menu.video')&&<section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>AI视频</h2><p>视频理解与智能创作能力</p></div><div className="ai-crossborder-entries"><div className="ai-crossborder-card clickable" onClick={()=>setPage('ai-video-watch')}><b>Watch Skill</b><small>独立解析视频</small><em className="ready">进入</em></div><div className="ai-crossborder-card clickable" onClick={()=>setPage('ai-video-resource')}><b>Resource2Skill</b><small>生成 SKILL.md</small><em className="ready">进入</em></div></div></section>}`
    - 标题区：`<h2>AI视频</h2><p>视频理解与智能创作能力</p>`（有 `<p>` 副标 `视频理解与智能创作能力`，与第一段的 `功能建设中…` 可据此区分）。
    - 卡片容器 `.ai-crossborder-entries` 内恰好 2 张卡：
      - 卡 1：`Watch Skill` / `独立解析视频` / `进入`（`<em className="ready">进入</em>`），点击 `setPage('ai-video-watch')`。
      - 卡 2：`Resource2Skill` / `生成 SKILL.md` / `进入`，点击 `setPage('ai-video-resource')`。
    - 两张卡细节：都是 `<div className="ai-crossborder-card clickable">`（非 `<button>`，无 `role="button"`/`tabIndex`），**都没有 `<span className="ai-crossborder-logo">` 图标**，**卡本身没有单独 `hasPermission(...)` 包裹**（全靠外层 `canMenu('menu.video')` 一把门控）。
- 两段共同的挂载与保活属性：
  - 两段都直接挂在 App 的 `<main>`（L2702）下，**都不包 `<PageFrame>`、都不包 `alive(...)`、都不包 `pageAllowed(...)`**（第二段用的是 `canMenu('menu.video')`）。
  - `'ai-video'` **不在 `KEEP_ALIVE_PAGES`**（`src/renderer/pageKeepAlive.ts` L6–15）→ 离开 `ai-video` 两段静态 JSX 一起卸载，切回重新挂载（自身无内部 state，无状态丢失问题）。
- 权限门禁精确口径：
  - `MENU_PERMISSION_TREE` 中 `menu.video` 节点（`src/shared/menuPermissionTree.ts` L189 附近）为 `{ code: 'menu.video', label: 'AI视频', group: 'entry', cards: [] }`——`group` 是 `'entry'`（**不是 `'sidebar'`**），`cards` 是**空数组 `[]`**。
  - 因此 `hasMenuAccess`（`hasPerm(node.code) || node.cards.some(card => hasPerm(card.code))`）中后半段恒 false → `canMenu('menu.video')` **完全等价于** `hasPermission(profile, 'menu.video')`（owner 或 `permissions === 'ALL'` 恒 true，否则精确 `permissions.includes('menu.video')`）。
  - `PAGE_PERM`（L1383–1406）对照：
    - 不含 `'ai-video'` → `pageAllowed('ai-video')` **恒为 `true`**（但这只是 `pageAllowed`，不代表内容可见！本页两段 JSX 都用 `canMenu('menu.video')` 把关）。
    - 含 `'ai-video-watch': 'menu.video'`（L1405）→ `pageAllowed('ai-video-watch') = hasPermission('menu.video')`。
    - 不含 `'ai-video-resource'` → `pageAllowed('ai-video-resource')` **恒为 `true`**，但子页挂载内层用的是 `canMenu('menu.video')`（见 L2740），所以运行时仍受 `menu.video` 约束。
  - `pageReachable('ai-video')`（L1417–1422）：`pageAllowed` true → 非 `system-admin` → `aiModuleNav` 里 `page:'ai-video'` 的 `nav` 存在且 `MENU_PERMISSION_TREE` 存在 `code==='menu.video'` 的节点 → `canMenu('menu.video')` = `hasPermission('menu.video')`。即 `pageReachable('ai-video')` 受权限约束，与恒 true 的 `pageAllowed('ai-video')` **不相等**。

## 2. 流程框架与上下游衔接

- 上游入口 a：AI员工大全（`ai-employee` Hub）的「AI视频」智能体卡：
  - `App.tsx` L2732 的 `page==='ai-employee'` 分支渲染 `<AIEmployeeHub onEnterAgent={navigateEmployeePosition} onOpenPage={target=>setPage(target as AppPage)} agentAccess={agent=>!agent.perm||hasPermission(profile,agent.perm)} />`（进入 `ai-employee` 本身要求外层 `canMenu('menu.employee')`）。
  - 智能体定义（`src/shared/agentCategories.ts` L357–370）：`{ id: 'ai-video', name: 'AI视频', shortName: '视', icon: '🎬', color: '#ef4444', categoryId: 'visual-media', description: '短视频脚本 · 解析与生成', readiness: 'live', modelId: '', available: true, perm: 'menu.video', targetPage: 'ai-video' }`。
  - 所属部门（`CROSSBORDER_DEPARTMENTS`）：`id: 'cb-visual-media'`，部门名 **`三、视觉传媒部`**（色 `#ef4444`，成员 `['art-studio', 'art-realshift', 'ai-video']`，副标 `3 个智体`，见 `CrossborderAgentGrid.tsx`）。
  - 点击链路：`AIEmployeeHub.tsx` 的 `onSelect` 判断 `if (agent.targetPage) onOpenPage?.(agent.targetPage)` → 本 agent 有 `targetPage: 'ai-video'` → 调 App 的 `onOpenPage` → **直接 `setPage('ai-video')`，不经 `pageAllowed`/`pageReachable`**。
  - 卡片权限与文案（`CrossborderAgentGrid.tsx`）：`permitted = hasPermission(profile, 'menu.video')`，`live = readiness==='live' && permitted`；按钮 `<button type="button" role="listitem" className="crossborder-agent-card..." aria-disabled={!live}>`：有权限徽标 `已上线`（class `crossborder-agent-badge live`）、图标 `🎬`、标题 `AI视频`、副标 `短视频脚本 · 解析与生成`（**无「进入」字样按钮，整张卡可点**）；无权限徽标 `无权限`（class `... soon`）、`aria-disabled` 为 true，`onClick` 里 `if (live)` 拦截不可点击（未设原生 `disabled` 属性）。
- 上游入口 b：两个子页的「返回 AI视频」按钮（显示条件有坑）：
  - `WatchSkillPage` 子页挂载在 **`App.tsx` L2739**：`{alive('ai-video-watch')&&<PageFrame show={page==='ai-video-watch'}>{pageAllowed('ai-video-watch')&&<WatchSkillPage onBack={()=>setPage('ai-video')} />}</PageFrame>}`。其 `返回 AI视频` 按钮固定在 L1326 `.watch-skill-actions` 内第一个 `<button onClick={onBack}>返回 AI视频</button>`，只要组件渲染就一定存在。规则文件交叉引用 `docs/dev-rules/video-watch-skill.md`（规则键 `video-watch-skill`）。
  - `Resource2SkillPage` 子页挂载在 **`App.tsx` L2740**：`{alive('ai-video-resource')&&<PageFrame show={page==='ai-video-resource'}>{canMenu('menu.video')&&<Resource2SkillPage onBack={()=>setPage('ai-video')} />}</PageFrame>}`（注意内层用的是 **`canMenu('menu.video')`** 而不是 `pageAllowed`；当前两者都等于 `hasPermission('menu.video')`，但若未来给 `menu.video` 增加二级 `cards` 两者就会分叉）。规则文件交叉引用 `docs/dev-rules/video-resource2skill.md`（规则键 `video-resource2skill`）。
    - **返回按钮不一定存在（测试与验收严禁无条件断言）**：`Resource2SkillPage`（L1353–1372）前置早退 `if(!domains.length) return modelPanel`（L1370）——当 `domains` 为空（初始 `[]` 或 `resource2SkillStatus()` 返回空/失败）时，整页只渲染「02 官方模型蒸馏」`modelPanel`，**连标题栏和返回按钮都没有**；即便 `domains.length > 0`，`返回 AI视频` 按钮还包在 `{active && ...}`（编辑器 section header 内）——无 `active` 草稿（`drafts` 为空且未生成/选择草稿）时**也不渲染**。此时只能靠刷新（若 `yd:last-page` 未覆盖）离开；而侧栏也没有 AI视频按钮。
- 下游子页的保活差异与子页自身 IPC（非首页发出，供衔接知悉）：
  - `'ai-video-watch'` 与 `'ai-video-resource'` 都在 `KEEP_ALIVE_PAGES`（`pageKeepAlive.ts` L14）中 → 首次访问后常驻 `<PageFrame>`，切走只 CSS 隐藏不卸载。
  - `WatchSkillPage` 挂载时调 `window.desktop.system.watchSkillStatus()` + `watchSkillTasks()`；`Resource2SkillPage` 挂载并行拉 `resource2SkillStatus()` / `watchSkillTasks()` / `resource2SkillDrafts()` / `resource2SkillModelSettings()`（`domains` 来自 `resource2SkillStatus()`，初始 `domain` 默认 `'general'`）。
- 侧栏、`sectionMemory` 归属与刷新恢复：
  - 侧栏渲染（`App.tsx` L2696–2697）：`aiModuleNav.filter(item=>!item.hidden).filter(item=>item.page==='ai-hub-warehouse'?pageAllowed(item.page):canMenu(item.perm))`。
    - 因为 `ai-video` 项带 `hidden: true` → **侧栏永不渲染「AI视频」按钮**。
    - 侧栏按钮高亮 class 是 `nav-active`（`NavButton` L6487 `active ? 'nav-active' : ''`），而 `active={sectionOfPage(page)===item.page}`：虽然 `sectionOfPage('ai-video')` 等于 `'ai-video'`，但侧栏没有任何 `item.page === 'ai-video'` 的按钮 → **在本页以及两个子页（它们也不在 `aiModuleNav`）侧栏均无任何按钮高亮**。
  - `src/renderer/sectionMemory.ts`：`SECTION_MEMBER_PAGES['ai-video'] = ['ai-video', 'ai-video-watch', 'ai-video-resource']`，`SECTION_HOME_PAGES['ai-video'] = 'ai-video'` → `sectionOfPage` 返回 `'ai-video'`。访问本页/子页时 `sectionMemoryRef.current.record(page)`（L1426）会正常把 `'ai-video' → 当前页` 写入内存 Map；**但侧栏没有 `item.page==='ai-video'` 的按钮消费这条记忆**（`PAGE_SECTION` 按 `SECTION_MEMBER_PAGES` 建表，`'ai-video'` 只属于栏目 `'ai-video'`，`ai-art`/`ai-employee` 是别的栏目键），所以这段记忆只写不读（对侧栏点击无影响）。`resolveSectionTarget` 的 `isAllowed` 参数在侧栏调用处固定传 `candidate => pageAllowed(candidate)`，不是 `canMenu`。
  - 刷新恢复（`yd:last-page`）权限漏洞式静默空白（与 `cb-news` 同类机制）：
    - App L1508–1510 写 `sessionStorage['yd:last-page'] = 'ai-video'`。
    - 刷新后 `[profile]` effect（deps **仅 `[profile]`**）读 `saved = sessionStorage.getItem(LAST_PAGE_KEY)`，调 `src/renderer/pageLanding.ts` 的 `resolveProfileLandingTarget` 并以 `canRenderPageContent` 校验：`ai-video` 在 `aiModuleNav` 中需 `canMenu('menu.video')` 才可渲染 → 有 `menu.video` 时恢复 `'ai-video'`（不再要求首帧 `'ie-browser'` 先过 `pageReachable`）；无 `menu.video` 不恢复（首帧 `ie-browser` 可达则留在 `ie-browser`，不可达则走 `resolveLandingFallback`；注意 `ai-video` 带 `hidden: true`，纠偏兜底本身不会选中它）。
    - `pageAllowed('ai-video')` **恒为 true**（`PAGE_PERM` 无 `'ai-video'`）→ **即使成员没有 `menu.video` 权限，`setPage('ai-video')` 照样执行**；而 deps 只有 `[profile]`，`setPage('ai-video')` 不会触发 `[profile]` 重新检查（`yd:last-page` 已被 `[page]` effect 再次写成 `'ai-video'`）。
    - 结果：`page === 'ai-video'` 但 `canMenu('menu.video')` 为 false → L2732 IIFE `canMenu` 失败 `return null`，L2738 条件 `canMenu('menu.video')` 为 false 也不渲染 → **`<main>` 业务区一片空白**（无占位卡、无错误文案），侧栏也无高亮，且下次刷新仍恢复这个空白状态。
    - 若成员**有** `menu.video`：刷新恢复后 L2732 兜底段与 L2738 双卡段两个 `<section class="ai-crossborder-page">` 会再次同屏出现。
- 本页自身 IPC、存储与浏览器联动：
  - 两段卡片 JSX 本身纯静态 + `onClick={()=>setPage(...)}`：**0 次 `window.desktop.*` 调用、0 次 `fetch`、0 个 `useEffect`/定时器/订阅**。
  - App 外壳间接行为：
    - `sessionStorage.setItem('yd:last-page', 'ai-video')`（L1509）；
    - 内存 `sectionMemory` 记录 `'ai-video' → 'ai-video'`；
    - App 全局浏览器 effect（L1897–1909）：`ai-video` 不在 L1900 豁免白名单（`ebay`/`ie-browser`/`ebay-search-collect`/`article-crawler`），且 `page !== 'tasks'` → 进入本页执行 `void window.desktop.browser.hide()`，隐藏原生内嵌浏览器视图并置 `rendererAllowsBrowser=false`。
  - `selectionModulePages`（L2623）不含 `'ai-video'` → 不显示货盘采集流程导航条。

## 3. 硬门禁与禁止事项

- 双 `<section>` 同屏结构不可遗漏（DOM 查询与自动化硬约束）：
  - 只要 `page==='ai-video' && canMenu('menu.video')` 为真，`<main>` 下就**必然同时存在两个 `section.ai-crossborder-page`**：上面是 `L2732` 的 `功能建设中…` 段，下面是 `L2738` 的 `视频理解与智能创作能力` + 两张卡。
  - **禁止在测试/验收脚本里用 `document.querySelector('.ai-crossborder-page')` 或 `getByRole('heading', {name:'AI视频'})` 不处理多匹配地断言第一张卡**——`querySelector` 第一个命中的是「功能建设中…」那段，`<h2>AI视频</h2>` 在 DOM 里有两个同名标题（Playwright `getByText`/`getByRole` 严格模式会因 multiple elements 报错）。必须按包含 `.ai-crossborder-entries` 或 `<p>` 文本 `视频理解与智能创作能力` 精确过滤定位（如 `page.locator('section.ai-crossborder-page').filter({ hasText: '视频理解与智能创作能力' })`）。
- 权限判定口径不得混写：
  - 本页可见性的唯一门控是 **`canMenu('menu.video')` = `hasPermission(profile, 'menu.video')`**；不要写成「由 `pageAllowed('ai-video')` 保护」——`pageAllowed('ai-video')` 恒 true，根本不起拦截作用，这正是无权限刷新恢复后变空白 `<main>` 的根因。
  - 不要把 `menu.video` 写成带二级卡的菜单节点：它 `cards: []`、`group: 'entry'`。禁止写「侧栏 AI视频 按钮高亮」或「点击侧栏 AI视频 进入本页」——侧栏无此按钮。
- 修改双段重复或权限分裂须先确认（不得顺手大改）：
  - 若要让 `ai-video` 不再同时显示「功能建设中…」段（例如把 `'ai-video'` 加进 L2732 早退 `return null` 列表、或去掉 `aiModuleNav` L133 的 `ai-video` 项、或在本页加具名分支），**各有副作用**：
    - 加进 L2732 早退 `return null`：只消掉第一段兜底，第二段 L2738 照常渲染（最小副作用方案，但属代码改动需测试覆盖）；
    - 从 `aiModuleNav` 删掉 `ai-video`：会让 `pageReachable('ai-video')` 因 `!nav` 恒 true（不再检查 `canMenu('menu.video')`），失去 `menu.video` 收回时的 L1493 纠偏跳转，同时侧栏记忆 `sectionMemory` 不变——副作用大，禁止未评估就这么改。
  - 两个子页内层门禁写法不一致（L2739 `pageAllowed('ai-video-watch')` vs L2740 `canMenu('menu.video')`）：改 `PAGE_PERM` 或改 `menu.video` 的 `cards` 时必须同步核对两处，避免改后出现一个子页能进另一个不能进。
- 子页返回路径边界：
  - 不要为了让 `Resource2SkillPage` 一定能返回而未经确认改它的布局——当前 `domains` 为空或无 `active` 草稿时确实没有 `返回 AI视频` 按钮；自动化测试与验收步骤遇到这两个子页时，要么先保证有草稿/domain，要么不要假设页内必有返回按钮（本页卡片点击本身永远可用，因为首页两张卡恒在）。
- 规则键与 page 值区分红线：
  - 本页 pageKey 是 `ai-video-home`（文件 `ai-video-home.md`、label `AI视频 → 栏目首页`），但 `page='ai-video'`；`resolveDevRuleKey` 必须返回 `'ai-video-home'`。不要把规则键和 `location.page` 混成一个字符串导致「开发规则」按钮弹窗查不到规则。

## 4. 错误文案与持久化边界

- 本页出现的全部固定文案（按 DOM 顺序）：
  - 第一段（L2732 兜底段）：`<h2>AI视频</h2>` + `<p>功能建设中…</p>`（中文省略号 `…` U+2026，不是 `...`）。
  - 第二段（L2738 首页段）：
    - `<h2>AI视频</h2>` + `<p>视频理解与智能创作能力</p>`
    - 卡 1：`<b>Watch Skill</b><small>独立解析视频</small><em className="ready">进入</em>`
    - 卡 2：`<b>Resource2Skill</b><small>生成 SKILL.md</small><em className="ready">进入</em>`（`SKILL.md` 中 SKILL 全大写、后缀 `.md` 小写）。
- 错误、加载与提示边界：
  - 本页两段 section **都没有 `error` state、没有 `EmptyState`、没有 loading 文案、没有 `role="alert"`/`role="status"`、没有任何异步请求或错误横幅**。
  - `window.alert` / `window.confirm` / `window.prompt`：**0 处**。
  - `canMenu('menu.video')` 为 false 时两段都不渲染（L2732 IIFE `!canMenu(current.perm)` 返回 `null`，L2738 `&&` 短路）→ **无任何「无权限」提示，主内容区业务空白**。App 级 `{error && <div className="error">…}`（L2845）在采集浏览器 `<section>` 内部，本页不渲染；`MigrationBanner` 已停用返回 `null`。
  - 进入子页后的加载/错误提示属于子页自己的规则范围（`docs/dev-rules/video-watch-skill.md`、`docs/dev-rules/video-resource2skill.md`），不在本页 DOM 内。
- 持久化与存储读写清单：
  - 本页两段 JSX 自身：**0 处写 `localStorage`、0 处直接写 `sessionStorage`、0 处写 SQLite、0 处调用后端持久化接口**。
  - App 外壳因 `page === 'ai-video'` 触发的存储/内存变化只有：
    1. `sessionStorage['yd:last-page'] = 'ai-video'`（`App.tsx` L1307 `LAST_PAGE_KEY = 'yd:last-page'`，L1508–1510 写入；会话级存储）；
    2. 内存 `sectionMemory` Map 中的 `'ai-video' → 'ai-video'`（`src/renderer/sectionMemory.ts` 内存 `Map`，不序列化到任何 storage，App 重挂载即清空；且如前述无侧栏按钮读取此键导航）。
  - 本页不读写 `'app-panel-collapse:v1'`（无面板折叠 hook）、不写 `'product-catalog-definition'`、不写任何视频草稿键（视频草稿持久化属于 `ai-video-watch` / `ai-video-resource` 子页自身的职责与存储边界）。
  - 保活与重挂载：本页不在 `KEEP_ALIVE_PAGES` 且无 `PageFrame`/`alive` 包裹，离开 `page='ai-video'` 后两段 JSX 立即从 React 树卸载；再次进入时重新创建全新静态 DOM（除上述 App 外壳 `yd:last-page` 外无任何跨访问保留的本页前端状态）。
