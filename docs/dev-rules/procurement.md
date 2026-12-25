# 开发规则：AI财务 → 采购与履约数据库

pageKey：`procurement`　对应文件：`docs/dev-rules/procurement.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：label `AI财务 → 采购与履约数据库`（**不是** `AI总部 → ...`，入口在 `finance` 页而非 `ai-hq` 首页卡片），`location.page === 'procurement'`。规则键 `procurement`（`DIRECT_PAGE_RULE_PAGES.procurement = 'procurement'`，纯按 `page` 映射，忽略 `subTab`/`ebayTab`/`optimizeMode`）。
- 当前形态：页头工具栏 + `EmptyState` 空态与唯一按钮「查看AI发布」的**纯静态空态页**。文案描述的「跨境订单进入后自动生成采购及发货履约记录」目前**没有写入逻辑支撑**。
- 挂载锚点（`src/renderer/App.tsx` L2882 逐字）：
  `{page === 'procurement' && <section className="content-page"><div className="page-toolbar"><div><b>采购与履约数据库</b><small>销售订单、供应商采购单、采购明细、物流单号和履约状态</small></div></div><EmptyState title="暂无采购发货任务" description="跨境订单进入后，按 SKU 和供应商自动生成采购及发货履约记录。" action="查看AI发布" onAction={()=>setPage('publishing')} /></section>}`
  - 关键事实：L2882 只有 `page === 'procurement'`，**没有 `pageAllowed('procurement')` 包裹**！
  - 外层 `<section className="content-page">` 位于 L2732 IIFE 之外；本页不在 `aiModuleNav`（L122–136）中，L2732 `!current` 返回 `null`，不会重复渲染，也不产生 `.ai-crossborder-entries` 卡片网格。
  - `EmptyState`（`App.tsx` L6511–6513）结构：`<div className="empty-state"><span>◎</span><h2>{title}</h2><p>{description}</p>{action&&onAction&&<button className="primary" onClick={onAction}>{action}</button>}</div>`，按钮无 `type` 属性（外层非 `<form>`，不会触发表单提交）。
- 权限门禁精确口径（本页是无权限码保护的「权限孤岛」）：
  - `'procurement'` **不在** `PAGE_PERM`（`App.tsx` L1383–1406）中 → `pageAllowed('procurement')` 因 `!code` **恒为 `true`**。
  - 本页不在 `aiModuleNav` → `pageReachable('procurement')` 在 `pageAllowed` 恒 true 后因 `!nav` 直接返回 true → **`pageReachable('procurement')` 也恒为 `true`**。
  - 后果：
    - 只要 `page === 'procurement'`，任何人（即使没有任何 `menu.hq`、`menu.hq.finance`、`menu.hq.*` 权限，甚至是权限极简的 VIEWER）都会看到完整 `采购与履约数据库` 空态页与「查看AI发布」按钮。
    - 在 `procurement` 页即使把所有权限收光，只要 `profile` 引用变化触发 L1491 effect，`pageReachable('procurement')` 仍为 true，**L1493 的权限纠偏跳转永远不会把用户从本页踢走**；再往后 `page !== 'ie-browser'`（L1502 附近）又提前 `return`，不会触发「无 `menu.ie-browser` 则跳首页」分支。
  - 禁止在规则或验收里写「本页受 `menu.hq.finance` 或 `menu.hq` 权限保护」——当前源码没有这个保护。
- 保活与状态：
  - `'procurement'` **不在** `KEEP_ALIVE_PAGES`，L2882 不包 `alive`/`PageFrame`，离开即卸载、回来重挂；本页无内部 state。

## 2. 流程框架与上下游衔接

- 上游入口（唯一显式 UI 入口按钮）：
  - `finance` 页（`App.tsx` L2883）的 `EmptyState` 按钮 **`查看采购发货`**：`onAction={()=>setPage('procurement')}`。
  - 该按钮所在 `finance` 页本身要求 `pageAllowed('finance')`（`menu.hq.finance`），所以正常点击链路要求用户先有 `menu.hq.finance` 进入 `finance`。
  - **非 UI / 绕过上游权限的路径**：
    - 刷新恢复：`sessionStorage['yd:last-page']` 等于 `'procurement'` 时，App `[profile]` effect 经 `src/renderer/pageLanding.ts` 的 `resolveProfileLandingTarget` 与 App `canRenderPageContent` 校验——`'procurement'` 在 `RENDERABLE_EXTRA_PAGES` 内且 `pageAllowed('procurement')` 恒 true → **即使用户连 `menu.hq` / `menu.hq.finance` 都没有，刷新后照样恢复到 `procurement` 页**（不再额外要求首帧 `'ie-browser'` 的 `pageReachable` 通过）。
    - 代码或调试直接 `setPage('procurement')`。
  - 仓库中**不存在** `onOpenProcurement` 之类 prop 或 `ai-hq` 直接跳 `procurement` 的卡片（`ai-hq` 只有 `finance`「AI财务」卡，没有「采购与履约」卡）。
- 下游出口（本页唯一交互）：
  - 点击 `查看AI发布` → `setPage('publishing')`（L2882，无 `window.confirm`、无参数传递、无订单/SKU 上下文）。
  - 落点 `publishing` 页挂载于 L2881 附近：`<PublishingWorkspace products={warehouseProducts} .../>`（接收的是全局供应仓 `warehouseProducts` 与图片/选品回调，**不是**从 `procurement` 传来的采购单数据）。
  - 完整链路：`finance`（查看采购发货）→ `procurement`（查看AI发布）→ `publishing`（AI发布工作台）。上下游规则交叉引用：`docs/dev-rules/finance.md`（规则键 `finance`）、`docs/dev-rules/publishing.md`（规则键 `publishing`）、`docs/dev-rules/ai-hq-home.md`（规则键 `ai-hq-home`）。
  - 本页**没有返回 `finance` 或 `ai-hq` 的按钮**。
- 侧栏高亮与栏目记忆（本页不属于任何栏目！）：
  - 查 `src/renderer/sectionMemory.ts` 的全部 `SECTION_MEMBER_PAGES`：`'procurement'` **不在任何栏目的成员列表里**（`SECTION_MEMBER_PAGES['ai-hq']` 只含 `'ai-hq','system-admin','finance','ai-support','feishu','amazon-data-source','llm-keys','article-crawler','ai-tasks','ai-sample-library','dashboard'`，**不含 `procurement`**，`publishing` 同样不在任何栏目内）。
  - 因此 `sectionOfPage('procurement') === undefined`：
    - 侧栏 13 个模块按钮的 `active={sectionOfPage(page)===item.page}` 全部为 false → **本页没有任何侧栏按钮带 `nav-active` 高亮**（即使侧栏显示了「AI总部」按钮也不亮）。
    - `sectionMemory.record('procurement')`（`App.tsx` L1426 内部按 `sectionOfPage` 判断归属）发现 `section` 为 undefined 而**跳过写入** → **不会覆盖**内存中已有的 `sectionMemory['ai-hq']`（例如之前从 `finance` 进来时存的 `'finance'`）。
  - 推论（点侧栏「AI总部」去哪）：
    - 若从 `finance` → `procurement` 一路走来，之前访问 `finance` 已把 `memory['ai-hq']` 记为 `'finance'`；在 `procurement` 点侧栏「AI总部」时 `remembered='finance'`，若仍有 `menu.hq.finance`（`pageAllowed` true）→ **跳回 `finance` 页**。
    - 若直接恢复/直达 `procurement` 而此前未访问过 `ai-hq` 成员页，`memory['ai-hq']` 为空 → `resolveSectionTarget` 回落 `SECTION_HOME_PAGES['ai-hq'] = 'ai-hq'` → 跳 `ai-hq` 首页（能否看到卡片取决于 `canMenu('menu.hq')`）。
- 刷新恢复与全局浏览器联动：
  - App L1508–1510 写 `sessionStorage['yd:last-page']='procurement'`；刷新后经上述 `pageAllowed` 恒 true 逻辑恢复本页（不要求 `menu.hq`）。
  - 本页不在 `selectionModulePages`（L2623）中 → 不渲染货盘采集流程子导航。
  - 进入本页时 App 全局浏览器 effect（L1897–1909）：不在 L1900 白名单（`ebay`/`ie-browser`/`ebay-search-collect`/`article-crawler`），且 `page !== 'tasks'` → 调用 `void window.desktop.browser.hide()` 隐藏原生浏览器视图。
- 后端与数据真实现状：
  - 本地 SQLite `src/main/database/AppDatabase.ts` 中存在以下建表（仅为 schema 保留）：
    - `sales_orders`（L1326 附近）
    - `sales_order_items`（L1337 附近）
    - `purchase_orders`（L1347 附近）
    - `purchase_order_items`（L1359 附近）
    - `shipments`（L1370 附近）
  - 上述表**没有面向本页的查询或写入 IPC**：`purchase_orders` 唯一被读取的地方是 `getWorkflowCounts()` 里 `COUNT`（L5073 → `purchasing`），其余表在本链路无 CRUD 调用。`workflow:counts` 虽由 App 全局 effect 周期性触发，但其 `purchasing`/`reconciled` 结果**从不在本页或任何 JSX 中展示**（只 `stocked` 用于 `warehouse-dashboard`）。
  - `src/main/database/__tests__/AppDatabase.deadTables.test.ts`（L37–40 `RETAINED_TABLES` 包含 `purchase_orders`、`reconciliation_records`、`sales_orders`、`shipments` 等）明确要求**保留这些表结构**。
  - 服务端 Prisma（`server/prisma/schema.prisma`）只有 `PurchaseOrder`（注释说明仅服务于 `getWorkflowCounts` 计数）和 `ReconciliationRecord` 等模型，**没有 `SalesOrder` / `Shipment` / `PurchaseOrderItem` 模型**，`server/src/modules/erp/` 下也没有采购单 CRUD 业务实现。
  - 本页 JSX 对 `window.desktop.*` / `apiFetch` 调用为 **0**，所有「暂无采购发货任务」都是写死的常量空态，不是查询数据库为空后的结果。

## 3. 硬门禁与禁止事项

- 权限孤岛属当前事实，改动须显式决策：
  - 不要在顺手修别的 bug 时偷偷给 L2882 加 `pageAllowed('procurement')` 或往 `PAGE_PERM` 塞 `'procurement': 'menu.hq.finance'`：这会立即改变刷新恢复、`pageReachable` 踢出逻辑以及无 `menu.hq.finance` 用户的直达行为。
  - 若用户要求给本页补权限门禁，属于产品权限口径变更：必须先确认绑定哪个权限码（`menu.hq.finance` 还是 `menu.hq` 或新码），并同步处理「无权限用户从 `yd:last-page` 恢复」「`finance` 页「查看采购发货」按钮可见性」「栏目记忆 `sectionMemory['ai-hq']` 是否纳入 `procurement`」三个联动点。
- 栏目归属约束：
  - 当前 `procurement` 不在任何 `SECTION_MEMBER_PAGES` 中 → 无侧栏高亮、`record` 跳过。若要把它归入 `'ai-hq'` 栏目（或保持游离），需明确确认——一旦加入 `SECTION_MEMBER_PAGES['ai-hq']`，侧栏「AI总部」在本页会点亮，且从本页点侧栏「AI总部」会变成因记忆 `ai-hq → procurement` 而**留在本页**（不再是回 `finance` 或 `ai-hq`）。改动 `sectionMemory.ts` 前必须评估 `sectionMemory` 相关单测与现有页面行为。
- 数据真实性与死表红线：
  - 禁止为让页面「看起来有数据」而硬编码假采购单/假物流单号；接入真实采购履约功能前，必须明确 `sales_orders`/`purchase_orders`/`shipments` 的数据从哪个业务动作产生（服务端同步还是本地写入）、如何按组织隔离，以及主进程 IPC 鉴权。
  - 严禁 DROP/改名 `sales_orders`、`sales_order_items`、`purchase_orders`、`purchase_order_items`、`shipments` 等表（`AppDatabase.deadTables.test.ts` 的 `RETAINED_TABLES` 硬约束）。
- 跳转与保活约束：
  - `查看AI发布` 保持 `setPage('publishing')`，不传采购参数（`PublishingWorkspace` 当前 props 接口也不接收采购参数）。
  - 若未来改为保活页，必须同步 `KEEP_ALIVE_PAGES` 与 `alive('procurement')` / `<PageFrame show={page==='procurement'}>`（`pageKeepAlive.test.ts` 字面守卫），是否加 `pageAllowed` 需另按权限决策处理。
- 规则键稳定：`procurement` 已在 `DEV_RULE_REGISTRY` 和 `DIRECT_PAGE_RULE_PAGES` 注册并在 `AGENTS.md` 映射表登记，label 为 `AI财务 → 采购与履约数据库`，不得擅自改成 `AI总部 → ...`（测试逐字断言 label 与 `AGENTS.md` 行的 `page='procurement'`）。

## 4. 错误文案与持久化边界

- 页面固定文案（L2882 + L6511–6513 逐字）：
  - 工具栏 `<b>`：`采购与履约数据库`
  - 工具栏 `<small>`：`销售订单、供应商采购单、采购明细、物流单号和履约状态`
  - 空态符号 `<span>`：`◎`
  - 空态标题 `<h2>`：`暂无采购发货任务`
  - 空态描述 `<p>`：`跨境订单进入后，按 SKU 和供应商自动生成采购及发货履约记录。`
  - 空态按钮 `<button className="primary">`：`查看AI发布`
- 错误、弹窗与提示边界：
  - 本页 **0 个** loading 元素、**0 个**错误提示节点（无 `role="alert"`、无 `role="status"`、无 `.error`），**不读取也不设置 App 的 `error` state**。
  - App 级 `{error && <div className="error">…}` 在 L2845 采集浏览器 `<section>` 里，本页不渲染；`MigrationBanner` 返回 `null`。
  - `window.alert` / `window.confirm` / `window.prompt`：**0 处**；点「查看AI发布」直接跳页无确认弹窗。
  - 本页无权限分支（`page==='procurement'` 为真即渲染），不存在「无权限提示」UI。
- 持久化清单：
  - 本页 JSX 自身 **0 次**写 `localStorage` / `sessionStorage` / SQLite / 后端接口；仅执行内存 `setPage('publishing')`。
  - App 外壳写入：
    1. `sessionStorage['yd:last-page'] = 'procurement'`（刷新恢复依据，`pageAllowed` 恒 true 所以总能恢复）；
    2. 栏目记忆 `sectionMemory` 对 `'procurement'` **不写入**（因 `sectionOfPage` 为 undefined），仅保留历史其它页面的记忆。
  - 本页不使用 `'ozon-publish-stores'`（那是 `publishing` 页的本地店铺列表键）、不使用 `'app-panel-collapse:v1'`、不使用任何财务台账存储。
