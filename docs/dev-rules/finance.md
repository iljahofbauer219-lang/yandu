# 开发规则：AI总部 → AI财务

pageKey：`finance`　对应文件：`docs/dev-rules/finance.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：AI总部下的「AI财务」，规则 label `AI总部 → AI财务`，`location.page === 'finance'`。规则键固定为 `finance`（`src/shared/devRules.ts` `DIRECT_PAGE_RULE_PAGES.finance = 'finance'`，优先于 `subTab` 等参数）。
- 当前形态：带页头工具栏 + `EmptyState` 空态与唯一跳转按钮「查看采购发货」的**静态空态页**；文案提到的自动记账/对账尚未接入页面数据流。
- 挂载锚点（`src/renderer/App.tsx` L2883 逐字）：
  `{page === 'finance' && pageAllowed('finance') && <section className="content-page"><div className="page-toolbar"><div><b>财务成本利润台账</b><small>销售、采购、运费、平台费、退款、汇率和利润对账</small></div></div><EmptyState title="暂无待核算账期" description="订单、采购和物流产生的费用会自动进入财务流水并按账期对账。" action="查看采购发货" onAction={()=>setPage('procurement')} /></section>}`
  - 外层 class 为 `content-page`（不是 `ai-crossborder-page`），**不在** L2732 IIFE 内；本页不在 `aiModuleNav`（L122–136）中，故 L2732 `!current` 返回 `null`，不会重复渲染。
  - `EmptyState` 组件定义于 `App.tsx` L6511–6513：
    `<div className="empty-state"><span>◎</span><h2>{title}</h2><p>{description}</p>{action&&onAction&&<button className="primary" onClick={onAction}>{action}</button>}</div>`
    注意其按钮**没有写 `type` 属性**（默认 `type="submit"`，但本页外层是普通 `<section>` 不在 `<form>` 内，点击仅触发 `onAction`）。
  - 本页 JSX 中按钮回调写的是 `setPage('procurement')`（L2883 内 `onAction={()=>setPage('procurement')}`，无二次确认、无路由参数）。
- 保活：
  - `'finance'` **不在** `KEEP_ALIVE_PAGES`（`src/renderer/pageKeepAlive.ts`），L2883 也无 `alive('finance')` / `<PageFrame>`。切页即卸载、回来重新挂载；组件内无 `useState`，无内部状态可保留。
- 权限门禁精确口径：
  - `PAGE_PERM.finance = 'menu.hq.finance'`（`App.tsx` L1392）。
  - `menu.hq.finance` 在 `src/shared/menuPermissionTree.ts` 中是 `menu.hq.cards` 的二级卡（**不是**顶级树节点），所以 `canMenu('menu.hq.finance')` 走兜底 `hasPermission(profile, 'menu.hq.finance')`。
  - `pageAllowed('finance')` = `hasPermission(profile, 'menu.hq.finance')`（owner 或 `permissions==='ALL'` 恒 true，否则精确 `permissions.includes('menu.hq.finance')`）。
  - 本页不在 `aiModuleNav` → `pageReachable('finance')` = `pageAllowed('finance')` = `hasPermission('menu.hq.finance')`。
  - **一级码与子卡码不等价**：
    - 只持 `menu.hq` 一级码（例如预设角色 `OPERATOR`，见 `server/src/modules/rbac/permissions.ts` `PRESET_ROLES`：`OPERATOR` 有 `menu.hq` 但**没有** `menu.hq.finance`）：`canMenu('menu.hq')` 为 true（能看到侧栏「AI总部」并进入 `ai-hq` 页），但 `ai-hq` 里的「AI财务」卡因 `hasPermission('menu.hq.finance')` 为 false **不显示**；即使直接 `setPage('finance')`，L2883 `pageAllowed` 也为 false → `<main>` 空白。
    - 只持 `menu.hq.finance` 卡码而无 `menu.hq` 一级码：`canMenu('menu.hq')` 因 `hasMenuAccess` 认子卡而为 true → 侧栏显示「AI总部」、`ai-hq` 页可进入（L2732 `canMenu('menu.hq')` 通过）且「AI财务」卡可见，点击进本页一切正常。
  - 命名排歧：`src/shared/agentCategories.ts`（财务智能体分类定义处） 也有一个 `categoryId: 'finance'` 的「财务」智能体分类——那是 AI 员工/智能体分类元数据，与本页 `AppPage` `'finance'` 和 `menu.hq.finance` **完全无关**，不要混用。

## 2. 流程框架与上下游衔接

- 上游入口（唯一 UI 卡片入口）：`ai-hq` 栏目首页（L2732 `page==='ai-hq'` 分支，外层 `canMenu('menu.hq')`）第 1 张卡「AI财务」：
  - 条件：`hasPermission(profile, 'menu.hq.finance')`。
  - 点击：`setPage('finance')`。
  - 卡片文案：`<b>AI财务</b><em className="ready">进入</em>`，logo 色 `#2563eb`（柱状图 SVG），**无 `<small>` 副标**。
  - 上游规则见 `docs/dev-rules/ai-hq-home.md`（规则键 `ai-hq-home`）。
  - 非卡片路径：刷新恢复 `sessionStorage['yd:last-page']='finance'`（受 `pageAllowed` 即 `menu.hq.finance` 门禁约束）或直接 `setPage('finance')`。
- 下游链路（本页唯一出口）：
  - 点击 `EmptyState` 的 `查看采购发货` 按钮 → `setPage('procurement')`（L2883，**跳转本身没有二次权限判断**；`procurement` 页本身也不包 `pageAllowed`，见 `docs/dev-rules/procurement.md`）。
  - 在 `procurement` 页再点「查看AI发布」→ `setPage('publishing')`（`docs/dev-rules/publishing.md`）。链路为 **`finance → procurement → publishing`**，单向向前，不往回传任何财务参数。
  - 本页**没有返回 `ai-hq` 的按钮**；`procurement` 也没有返回 `finance` 的按钮。
- 侧栏高亮与栏目记忆：
  - `src/renderer/sectionMemory.ts` `SECTION_MEMBER_PAGES['ai-hq']` 含 `'finance'` → `sectionOfPage('finance') === 'ai-hq'` → 侧栏「AI总部」按钮（若 `canMenu('menu.hq')` 渲染）带 `nav-active`。
  - 访问本页记录内存栏目记忆 `ai-hq → finance`（`sectionMemory` 为内存 `Map`，不落盘）。从本页点侧栏「AI总部」：记忆页 `'finance'` 若仍满足 `pageAllowed`（仍有 `menu.hq.finance`）→ **留在本页**，回不到 `ai-hq` 首页；若无 `menu.hq.finance` 则回退到 `ai-hq` 自身记忆或 `SECTION_HOME_PAGES['ai-hq']='ai-hq'`（但 `ai-hq` 外层 L2732 要 `canMenu('menu.hq')`）。
- 刷新恢复与权限收回：
  - `sessionStorage['yd:last-page'] = 'finance'` 由 App 的 `[page]` effect 写入；刷新时 `[profile]` effect（deps 仅 `[profile]`）调 `src/renderer/pageLanding.ts` 的 `resolveProfileLandingTarget`，以 App `canRenderPageContent` 校验 `saved` 真实可渲染（`finance` 须仍持 `menu.hq.finance`）：有 `menu.hq.finance` 才恢复本页；无权限则不恢复（首帧 `ie-browser` 可达则留在 `ie-browser`，不可达则落 `resolveLandingFallback` 兜底页）。
  - 停留在本页时 `menu.hq.finance` 被收回（`profile` 引用变化，如 `SessionGate.tsx` 轮询/focus 刷新）：`canRenderPageContent('finance')` 变 false → 自动纠偏到 `resolveLandingFallback`：首个非 `hidden` 且 `canMenu` 通过的栏目首页（取 `SECTION_HOME_PAGES[item.page] ?? item.page` 且可渲染者优先）→ 无可见栏目但有 `dashboard.view` 则落 `'dashboard'`（IIFE 前置分支真实渲染 `<Dashboard/>`）→ 否则落全员可达的 `'system-admin'` 个人自助页，不再落入空白 `<main>`。
- 相邻流程与浏览器视图：
  - 本页不在 `selectionModulePages`（L2623）中 → 不显示货盘采集流程导航条。
  - 进入本页时 App 全局浏览器 effect（L1897–1909）：`finance` 不在 L1900 白名单（`ebay`/`ie-browser`/`ebay-search-collect`/`article-crawler`），且 `page !== 'tasks'` → 执行 `void window.desktop.browser.hide()`，隐藏原生浏览器视图。
- 后端与数据真实现状（重要：文案是规划描述，不是已接通功能）：
  - 本地 SQLite（`src/main/database/AppDatabase.ts`）：
    - `finance_ledger`（建表 SQL 在 L1385–1398）：全仓只有 `CREATE TABLE`，**没有任何 INSERT / SELECT / UPDATE 业务代码，也没有对应 IPC handler**。当前没有任何代码往财务台账写一行数据。
    - `reconciliation_records`（L1399–1413）：唯一读取点是 `getWorkflowCounts()` 里的 COUNT（L5074 `status='COMPLETED'` 计入 `reconciled`），**同样没有任何 INSERT 写入代码**。
    - `purchase_orders`：在 L5073 `getWorkflowCounts()` 里被 COUNT 计入 `purchasing`。
  - IPC `workflow:counts`（`src/main/main.ts` L3479）：由 App 全局 effect（`App.tsx` L1690 附近，依赖 `[products.length, supplyProducts.length]`）在后台调用，即使停在 `finance` 页也会触发查询；但返回的 `workflowCounts.purchasing` / `workflowCounts.reconciled` **从未在 JSX 中渲染**（JSX 里只用到 `workflowCounts.stocked`，在 L2756 / L2766 的 `warehouse-dashboard`）。因此在本页 DOM 上看不到任何台账数字。
  - 服务端 Prisma（`server/prisma/schema.prisma` 及 `server/src/modules`）：存在 `PurchaseOrder` 与 `ReconciliationRecord` 模型，**没有 `FinanceLedger` 模型，也没有 finance 财务模块路由**。所以「订单、采购和物流产生的费用会自动进入财务流水并按账期对账」目前只是空态占位说明文案。
  - 页面自身对 `window.desktop.*` 的调用次数为 **0**（`workflow:counts` 是 App 根组件调的，不传入本页）。

## 3. 硬门禁与禁止事项

- 权限门禁不得放宽：
  - 保持 `PAGE_PERM.finance = 'menu.hq.finance'` 与 L2883 的 `page === 'finance' && pageAllowed('finance')`。
  - **禁止把本页门禁改成 `canMenu('menu.hq')` 或 `hasPermission('menu.hq')`**：那会让只有 `menu.hq` 一级码的 `OPERATOR` 等角色看到原本明确隔离的「AI财务」页。入口卡也继续用 `hasPermission(profile, 'menu.hq.finance')` 精确判定。
- 数据库与死表守卫：
  - `purchase_orders`、`sales_orders`、`shipments` 与 `reconciliation_records` 在 `src/main/database/__tests__/AppDatabase.deadTables.test.ts` 的 `RETAINED_TABLES`（L37–40）中受「新装必须建表」断言保护；`finance_ledger` 虽不在该数组清单内（其 L1385 建表仍在），也**禁止顺手 DROP 或改名**（同属 SQLite 保留表结构）。
  - 若未来为「财务成本利润台账」接入真实台账数据：必须先明确数据源（本地 SQLite 还是服务端接口）、记账触发点（订单/采购/退款/汇率从哪个真值源来）与组织隔离（`org_id` 或服务端 org 维度），不能继续用「文案说会自动进入」冒充已记账，也不能用硬编码假流水填充台账。
- 跳转与权限传递：
  - `查看采购发货` 保持跳 `procurement`；不要未经确认改成直接跳 `publishing`（跳 `publishing` 是 `procurement` 页的职责）。
  - 注意 `procurement` 当前不受 `pageAllowed` 保护（见 `docs/dev-rules/procurement.md`），从 `finance` 跳过去不要求 `procurement` 额外权限；若未来给 `procurement` 加权限，需同步评估从 `finance` 跳入的体验（例如按钮是否该按目标权限隐藏）。
- 保活与测试守卫：
  - 若未来把本页改成有筛选/账期/分页 state 的保活页，必须同步更新 `KEEP_ALIVE_PAGES`、`{alive('finance')&&` 与 `<PageFrame show={page==='finance'}>` 三处字面结构（`pageKeepAlive.test.ts` 按源码字面断言），并保留内层 `pageAllowed('finance')`。
  - 开发规则弹窗由主帐号顶栏按钮触发，`finance` 键已在 `DEV_RULE_REGISTRY` 与 `DIRECT_PAGE_RULE_PAGES` 注册，不得重复注册或改 `pageKey` 拼写。

## 4. 错误文案与持久化边界

- 页面逐字文案（L2883 + L6511–6513）：
  - 工具栏 `<b>`：`财务成本利润台账`
  - 工具栏 `<small>`：`销售、采购、运费、平台费、退款、汇率和利润对账`
  - 空态符号 `<span>`：`◎`
  - 空态标题 `<h2>`：`暂无待核算账期`
  - 空态描述 `<p>`：`订单、采购和物流产生的费用会自动进入财务流水并按账期对账。`
  - 空态按钮 `<button className="primary">`：`查看采购发货`
  - 上游卡片文案（非本页落地 DOM）：`AI财务` / `进入`。
- 错误、加载、原生弹窗与 `role` 属性：
  - 本页无 loading 态、无 error state、无 `role="alert"`、无 `role="status"`（`EmptyState` 只是普通 `<div className="empty-state">`）、无表格空行 `<tr>`。
  - `window.alert` / `window.confirm` / `window.prompt`：**0 处**（点击「查看采购发货」直接 `setPage`，不弹确认）。
  - 无权限时正常走 `[profile]` effect 跳离或留下无文案空白 `<main>`（不会显示「无权限」字样）。App 级 `{error && <div className="error">…}`（L2845）在采集浏览器 `<section>` 内部，本页不渲染；`MigrationBanner` 返回 `null`。
- 持久化与存储边界：
  - 本页 JSX **不写 `localStorage`、不写 `sessionStorage`、不写任何 SQLite 表、不发任何 IPC**（只调内存路由 `setPage('procurement')`）。
  - 财务数据真值本应在后端/数据库 `finance_ledger` 等表，但当前这些表为空且无写入代码；不要误以为空态是因为「查询失败」——这里根本没有发起查询，是常量空态。
  - App 外壳层面的持久化只有：
    1. `sessionStorage['yd:last-page'] = 'finance'`（刷新恢复用，`pageAllowed` 校验 `menu.hq.finance`）；
    2. 内存 `sectionMemory` 的 `'ai-hq' → 'finance'`（刷新即清）。
  - 后台 `workflow:counts` 查询结果存在 App 根组件 state 中（内存），不写入 localStorage，也不展示在本页。
