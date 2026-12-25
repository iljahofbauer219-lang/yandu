# 开发规则：AI星球 → CB资讯

pageKey：`cb-news`　对应文件：`docs/dev-rules/cb-news.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：「AI星球 → CB资讯」，`location.page === 'cb-news'`。当前**没有专属组件、没有具名 `if(page==='cb-news')` 分支**，而是由通用栏目 IIFE 的最终兜底分支渲染建设占位卡。
- 渲染锚点（`src/renderer/App.tsx` L2732 IIFE 末尾，源码位于 `if(page==='ai-collect')` 等具名分支之后）：
  1. IIFE 开头：`const current=aiModuleNav.find(item=>item.page===page);if(!current)return null;if(!canMenu(current.perm))return null;`
  2. 随后 4 个早退 `return null`（`ai-crossborder`、`ai-hub-warehouse`、`ai-hub-my-pallet`、`ie-browser`）与具名分支（`'dashboard'`、`'ai-employee'`、`'ai-art'`、`'ai-hq'`、`'ai-planet'`、`'ai-search-collect'`、`'ai-collect'`）均不匹配 `cb-news`。
  3. 落入最终兜底 JSX（逐字）：
     `return <section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>{current.label}</h2><p>功能建设中…</p></div></section>`
     - `current.label` 取 `aiModuleNav` 中该项的 `label` = `'CB资讯'`。
     - 实际 DOM：`<section class="ai-crossborder-page"><div class="ai-crossborder-header"><h2>CB资讯</h2><p>功能建设中…</p></div></section>`（注意结尾省略号是**单个中文字符 `…`（U+2026）**，不是三个英文点 `...`）。
     - 本页 DOM 内**没有 `.ai-crossborder-entries` 卡片容器**、没有卡片、没有按钮/链接/输入框。
  - 渲染位置与保活：这段 JSX 直接挂在 App 的 `<main>`（L2702）下，**不包 `<PageFrame>`、不包 `alive(...)`、也不包 `pageAllowed('cb-news')`**；`'cb-news'` **不在** `KEEP_ALIVE_PAGES`（`src/renderer/pageKeepAlive.ts`）中。离开 `cb-news` 即卸载这段静态 JSX（本身无内部 state，重进只是重渲染相同静态 DOM）。
- `aiModuleNav` 中的锚点项（`App.tsx` L129 逐字）：
  `{ page: 'cb-news', label: 'CB资讯', icon: 'cb-news', perm: 'menu.cb-news', hidden: true }`
  - 字面包含 `hidden: true`：侧栏渲染前执行 `aiModuleNav.filter(item=>!item.hidden)`（L2696），因此侧栏**永不渲染「CB资讯」按钮**。
  - `aiModuleNav` 里有这一项又是 L2732 IIFE `current` 非空的前提：如果把该项从 `aiModuleNav` 删掉，L2732 `if(!current) return null` 会让本页连占位卡都不渲染，只剩完全空白 `<main>`（此联动亦记录于 `docs/dev-rules/ai-planet-home.md`）。
- 权限三层口径分裂（本页最核心的硬事实，务必区分）：
  - `MENU_PERMISSION_TREE` 中 `menu.cb-news` 是 `menu.planet.cards` 里的一张二级卡（`src/shared/menuPermissionTree.ts`），**不是顶级树节点 code**，所以 `canMenu('menu.cb-news')` 找不到同名顶级节点，走兜底 `hasPermission(profile, 'menu.cb-news')`（`menu.cb-news` 本身或 owner/`permissions==='ALL'` 即为 true，**没有任何子卡**）。
  - `PAGE_PERM`（L1383–1406）**不包含 `'cb-news'`** → `pageAllowed('cb-news')` 因 `!code` **恒为 `true`**。
  - `pageReachable('cb-news')`（L1417–1422）：先过 `pageAllowed`（true）→ 非 `system-admin` → `aiModuleNav.find(item=>item.page==='cb-news')` 找到 `nav`（perm `'menu.cb-news'`）→ `!MENU_PERMISSION_TREE.some(node => node.code === nav.perm)` 为 true（`menu.cb-news` 不是顶级节点）→ **短路返回 `true`**。即 `pageReachable('cb-news')` 也**恒为 `true`**！
  - 结论汇总：
    - 落地占位卡可见条件 = L2732 IIFE 的 `canMenu('menu.cb-news')` = `hasPermission(profile, 'menu.cb-news')`。
    - 当 `page='cb-news'` 但成员没有 `menu.cb-news` 时：L2732 IIFE 在 `if(!canMenu(current.perm)) return null` 返回 `null`，且 `<main>` 下**没有任何其它分支渲染 `cb-news`**（`cb-news` 不在 `selectionModulePages`、无独立条件 section），最终 `<main>` 只剩全局固定元素而**无任何业务区块、无「无权限」提示、无自动跳转**（空白主内容区）。
- 开发规则键映射：
  - `src/shared/devRules.ts` 的 `DIRECT_PAGE_RULE_PAGES` 含 `'cb-news': 'cb-news'`，`DEV_RULE_REGISTRY['cb-news']` 指向 `docs/dev-rules/cb-news.md`（label `AI星球 → CB资讯`）。
  - `resolveDevRuleKey` 在 `subTab`/`ebayTab`/`optimizeMode` 分支之前先查 `DIRECT_PAGE_RULE_PAGES[location.page]`，所以即使外部传入 `{page:'cb-news', subTab:'home', ebayTab:'optimize', optimizeMode:'title'}` 也固定解析为 `'cb-news'`。顶栏「开发规则」按钮仅 `profile?.isOwner` 可见（`App.tsx` L2687），主进程 `DevRulesService.ts` 强制 `isOwner === true`。

## 2. 流程框架与上下游衔接

- 上游入口（唯一 UI 入口卡片）：`ai-planet` 栏目首页（L2732 `page==='ai-planet'` 分支）第 2 张卡：
  `{hasPermission(profile,'menu.cb-news')&&<div className="ai-crossborder-card clickable" onClick={()=>setPage('cb-news')}><span className="ai-crossborder-logo" style={{color:'#f2635f',background:'#f2635f14',borderColor:'#f2635f30'}}>...svg...</span><b>CB资讯</b><small>跨境行业资讯聚合</small><em className="ready">进入</em></div>}`
  - 卡本身门禁：`hasPermission(profile, 'menu.cb-news')`（精确卡码，owner/`ALL` 放行）。
  - 所在 `ai-planet` 页的外层门禁是 `canMenu('menu.planet')`（`hasMenuAccess`：`menu.planet` 一级码 **或** `menu.planet.ops` **或** `menu.cb-news` 任一卡码即可）。
  - 推论：一个**只持有 `menu.cb-news` 卡码**、没有 `menu.planet` 一级码也没有 `menu.planet.ops` 的成员：
    - 侧栏能看到「AI星球」按钮（因为 `canMenu('menu.planet')` 因 `menu.planet.cb-news`? 不——是 `menu.cb-news` 属于 `menu.planet.cards` 而判 true）；
    - 能进入 `ai-planet` 页，且页面上**只看到「CB资讯」这一张业务卡**（「知识库」卡因无 `menu.planet.ops` 不渲染）；
    - 点「CB资讯」进 `page='cb-news'` 后，`canMenu('menu.cb-news')` 为 true，正常看到 `<h2>CB资讯</h2><p>功能建设中…</p>` 占位卡，且侧栏「AI星球」带 `nav-active`。
  - 上游首页完整规则见 `docs/dev-rules/ai-planet-home.md`（规则键 `ai-planet-home`）。
  - 其它非 UI 路径：控制台/代码直接 `setPage('cb-news')`、刷新恢复 `yd:last-page='cb-news'`、或侧栏「AI星球」栏目记忆回流（见下）。全仓除 `ai-planet` 这张卡外**没有其他 `setPage('cb-news')` 的 UI 按钮**，本页落地后也没有任何前进或返回按钮。
- 侧栏高亮与栏目记忆回流（「回不去 `ai-planet` 首页」陷阱）：
  - `src/renderer/sectionMemory.ts` 的 `SECTION_MEMBER_PAGES['ai-planet']` 含 `'cb-news'` → `sectionOfPage('cb-news') === 'ai-planet'`。侧栏「AI星球」按钮（`item.page === 'ai-planet'`）的 `active={sectionOfPage(page)===item.page}` 为 true，`NavButton` 加 class `nav-active`（前提是侧栏该项被 `canMenu('menu.planet')` 渲染出来）。
  - 访问 `cb-news` 时 L1426 `sectionMemoryRef.current.record('cb-news')` 把内存 Map 中 `'ai-planet'` 的记录设为 `'cb-news'`（`sectionMemory` 是模块内 `Map`，不写 localStorage/sessionStorage）。
  - 之后点击侧栏「AI星球」执行 `setPage(resolveSectionTarget('ai-planet', sectionMemoryRef.current, candidate => pageAllowed(candidate as AppPage)))`（L2697）：
    - `remembered = 'cb-news'`；`isAllowed = pageAllowed`，而 `pageAllowed('cb-news')` **恒为 true** → `resolveSectionTarget` 返回 `'cb-news'` → **点击侧栏「AI星球」仍留在 `cb-news`，无法借此回到 `ai-planet` 卡片首页**！
    - 唯一能靠 `ai-planet` 内其它页（如先进入 `ops-knowledge` 再点侧栏「AI星球」——但那也会回 `ops-knowledge`）或刷新清空内存记忆（刷新后若无 `yd:last-page` 覆盖则落 `'ai-planet'`）等方式离开；在 `cb-news` 页面上本身**没有「返回 AI星球」按钮**。
- 刷新恢复与权限丢失的「静默变空白」行为（与 `ops-knowledge`、`ai-tasks` 对比的关键差异）：
  - App 在 `[page]` effect（L1508–1510）写 `sessionStorage['yd:last-page'] = 'cb-news'`。
  - 刷新后 `[profile]` effect（L1491–1506，deps **仅 `[profile]`**）顺序：
    1. `if (!pageReachable(page))`：检查的是当前 state `page`（刷新首帧默认 `'ie-browser'`，L1423），不是 `saved`；
    2. 读 `sessionStorage.getItem('yd:last-page')` 得 `saved='cb-news'`，执行 `if (saved && pageAllowed(saved)) { setPage('cb-news'); return }`。
    - 因为 `pageAllowed('cb-news')` **恒 true**，**即使没有 `menu.cb-news` 权限的成员，只要首帧 `'ie-browser'` 通过 `pageReachable`（或经下方纠偏逻辑），刷新也会被 `setPage('cb-news')` 放到 `cb-news` 上**，随后 L2732 `canMenu` 失败 → 主内容区空白，且 `[page]` effect 继续把 `'cb-news'` 写回 `yd:last-page`（**每次刷新都重新掉进空白页**）。
  - 停留在 `cb-news` 时权限被收回（例如管理员移除了该成员的 `menu.cb-news`，`SessionGate.tsx` 60s 轮询或 focus/visibilitychange 检测到 `profile` JSON 变化并更新 `profile` 引用）：
    - `[profile]` effect 重跑，`!pageReachable('cb-news')` 求值为 `!true = false` → **不触发 L1493 的跳走纠偏**；
    - 接着读 `saved`（此时 `sessionStorage` 里就是 `'cb-news'`），`pageAllowed('cb-news')` 仍为 true → 再次 `setPage('cb-news')`（无变化）；
    - 结果：页面上原本渲染的「CB资讯 功能建设中…」卡片**静默消失**，变成无提示的空白 `<main>`，侧栏「AI星球」若仍满足 `canMenu('menu.planet')`（例如还持有 `menu.planet` 一级码）**还保持 `nav-active` 高亮**。
    - 对比：`ops-knowledge`、`ai-tasks` 的 `pageAllowed`/`pageReachable` 与权限码绑定，权限被收回时 `pageReachable` 变 false，会触发 L1493–1496 跳转（跳到 `aiModuleNav.find(item => canMenu(item.perm))`——注意不过滤 `hidden`——或兜底 `'dashboard'` 空白陷阱）；`cb-news` 因 `PAGE_PERM` 缺项而不会触发这次纠偏。
- 页内流程、IPC 与外部副作用：
  - 落地页是纯静态 JSX（`<section className="ai-crossborder-page">` + 标题与一句 `功能建设中…`）：没有 `useState`/`useEffect`、没有 tab、没有搜索/筛选、没有分页、没有表格或 `EmptyState`、没有弹窗、没有定时器、没有事件订阅。
  - 页面自身**发送 0 次 `window.desktop.*` IPC**（不拉资讯、不请求 RSS、不调 `apiFetch`），不读也不写任何业务后端数据；当前并不存在「跨境行业资讯聚合」的数据流实现（入口卡副标 `跨境行业资讯聚合` 只是规划文案）。
  - 全局外壳副作用（由 App 发起，不是 `cb-news` JSX 发起）：
    - `sessionStorage.setItem('yd:last-page', 'cb-news')`（L1509）；
    - 内存 `sectionMemory` 记录 `'ai-planet' → 'cb-news'`（L1426）；
    - App 全局浏览器 effect（L1897–1909，deps `[platform, page, collectorActiveTabId]`）：`cb-news` 不在 L1900 白名单（`ebay`/`ie-browser`/`ebay-search-collect`/`article-crawler`），且 `page !== 'tasks'`，故进入 `cb-news` 时执行 `void window.desktop.browser.hide()`（IPC `'browser:hide'`），隐藏并摘除原生 `WebContentsView` 浏览器视图（若当时有内嵌网页开着会被收起）。
  - 本页不在 `selectionModulePages`（L2623）中，不渲染货盘采集流程导航条；App 顶栏「开发规则」在 `cb-news` 上按 `page` 直接解析到 `cb-news` 规则卡（4 张 `.dev-rule-card`）。

## 3. 硬门禁与禁止事项

- 占位兜底的结构约束（改动 L2732 或 `aiModuleNav` 前必须知道）：
  - 当前 `cb-news` 的内容渲染完全依赖 L2732 IIFE 末尾兜底 + `aiModuleNav` L129 的 `{ page: 'cb-news', ..., hidden: true }` 项同时存在。删除 `aiModuleNav` 中的 `cb-news` 项会让 `current` 为 undefined → `if(!current) return null` → 连占位卡都消失。
  - 把 `cb-news` 的 `hidden: true` 改成 `false` 会让侧栏多出一个「CB资讯」按钮（其点击又会受 `resolveSectionTarget` 记忆影响），属于产品侧栏结构变更，必须经用户确认。
  - 若未来要为 `cb-news` 做正式资讯页（独立组件或具名分支），必须新增在 L2732 IIFE 最终兜底 `return` **之前**的具名分支（或独立挂载行），并明确是否加入 `PAGE_PERM['cb-news'] = 'menu.cb-news'`、`PageFrame`/`alive`/`pageAllowed` 以及是否去掉 `hidden: true`——每一项都会改变权限恢复与空白页行为，须先给方案确认，不能只加卡片内容而留下权限口径分裂。
- 权限码不可混用、不可想当然收紧：
  - 入口卡用 `hasPermission(profile, 'menu.cb-news')`、L2732 内层用 `canMenu('menu.cb-news')`（当前因 `menu.cb-news` 非顶级节点而等价于 `hasPermission('menu.cb-news')`）。**不得把入口卡权限改成 `menu.planet` 或 `menu.planet.ops`**——那会把只持 `menu.cb-news` 的用户挡在门外、或把有 `menu.planet` 无 `menu.cb-news` 的用户放进来看到空白 `<main>`。
  - 若未来给 `menu.cb-news` 在 `MENU_PERMISSION_TREE` 中增设为带 `cards` 的顶级节点，`canMenu('menu.cb-news')` 会从精确 `hasPermission` 变成 `hasMenuAccess`（认任一子卡），而 `pageAllowed` 仍恒 true，三者分叉会进一步扩大；修改权限树时必须同步复核本页三处判定。
  - 不要在未与用户确认的情况下通过给 `PAGE_PERM` 加 `'cb-news': 'menu.cb-news'` 来「顺手修复空白页」：加了之后虽然 `pageReachable` 会在无权限时触发纠偏，但同时也会改变 `resolveSectionTarget` 的 `isAllowed` 结果（点侧栏「AI星球」变成回 `ai-planet`）与刷新恢复行为——这正是行为变更，应单独立项确认。
- 禁止伪造业务数据与跳转：
  - 禁止把 `CB资讯` 卡或 `cb-news` 占位页接到未经确认的第三方资讯接口、外部爬虫或自动跳转外链；禁止在占位页写死伪造的资讯列表冒充已上线功能。
  - 禁止让本页复用 `tasks`/`ozon` 等采集页浏览器视图来「预加载资讯网页」——当前 `cb-news` 明确不在浏览器白名单，进入即 `browser.hide()`，这是避免抢占采集/内嵌页签的既有边界（见 L1898–1899 注释）。
  - 本页无业务表单、无 IPC、无数据库表；不得为本页占位状态新增无意义的 SQLite 表或后端路由（参考死表守卫测试约束）。

## 4. 错误文案与持久化边界

- 页面固定文案（逐字）：
  - `<h2>CB资讯</h2>`（来自 `aiModuleNav` L129 `label: 'CB资讯'`）
  - `<p>功能建设中…</p>`（省略号为 U+2026 `…`）
  - 上游入口卡文案（位于 `ai-planet` 页，不属于本页落地 DOM）：`<b>CB资讯</b><small>跨境行业资讯聚合</small><em className="ready">进入</em>`。
- 错误与提示展示：
  - 本页落地 JSX **没有 `error` state、没有 loading 态、没有 `.error` 提示条、没有 `role="alert"`/`role="status"`、没有 `EmptyState`、没有 `try/catch`**。
  - `window.alert` / `window.confirm` / `window.prompt`：**0 处**。
  - 当 `canMenu('menu.cb-news')` 为 false 时，L2732 直接 `return null`，**不显示任何「无权限」「权限不足」「功能未开放」文案**——这就是「无提示空 `<main>`」的来源，验收时不能把「页面有错误提示」当作缺权限的预期行为。
  - App 级 `{error && <div className="error">…}`（L2845）在采集浏览器 `<section className="browser-panel…">` 内部，本页不可见；即使后台其它 effect 调用了 `setError(...)`，`cb-news` 页面也看不到这条错误。`MigrationBanner` 已于 2026-09-23 停用完结返回 `null`，也不会显示。
- 持久化与存储读写清单（区分「本页写」与「App 外壳写」）：
  - `cb-news` JSX 自身：**0 处 `localStorage`、0 处 `sessionStorage`、0 处 SQLite、0 处服务端写入**。
  - App 外壳因 `page === 'cb-news'` 产生的写入：
    1. `sessionStorage.setItem('yd:last-page', 'cb-news')`（`App.tsx` L1509，`LAST_PAGE_KEY` 常量 L1307 = `'yd:last-page'`）——会话级存储，标签页/渲染进程会话结束即失效（Electron 内随 session 分区生命周期，刷新保留）。
    2. 内存 `sectionMemory`（`src/renderer/sectionMemory.ts` 内 `Map`）：`pages.set('ai-planet', 'cb-news')`——**纯内存，不序列化到任何 storage**，App 重挂载即清空。
    3. 不触碰 `'app-panel-collapse:v1'`（本页无折叠面板 hook）、不触碰 `'yd.activeWarehouse'`、不触碰 `'product-catalog-definition'`。
  - 保活与重挂载：因不在 `KEEP_ALIVE_PAGES` 且无 `alive`/`PageFrame` 包裹，离开 `page='cb-news'` 后这段 JSX 完全从 React 树移除；下次进入重新执行 L2732 IIFE 生成全新静态 DOM（没有任何跨访问保留的本页组件状态，唯一跨访问留存的是上述 App 层的 `yd:last-page` 与内存 `sectionMemory`）。
