# 开发规则：货盘仓库 → 即将到货

> pageKey：`warehouse-arriving`　对应文件：`docs/dev-rules/warehouse-arriving.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：「货盘仓库」（`page='ai-hub-warehouse'`，组件 `scope='warehouse'`）顶部 9 个 tab 中的第 8 个「即将到货」，组件内 `hubTab = '即将到货'`，开发规则 `subTab` 同为 `'即将到货'`。位于「限时促销」与「下架产品」之间。
- **当前代码事实：该 tab 尚未接入业务数据源**，属于 `PalletWarehousePage` 内置的未接数据源兜底分支，主内容区只展示「即将到货 · 即将上线」占位说明，**不展示任何商品卡片**。规则键已配置不等于业务数据已接入，两者互不矛盾。
- 代码锚点：`src/renderer/erp/PalletWarehousePage.tsx` 顶部常量 `HUB_TABS`（第 3 项/顺序固定）与 `DATA_READY_TABS`（当前精确值 `['入库处理', '全部产品', '新品速递', '下架产品']`，**不包含** `'即将到货'`）。渲染条件链顺序为：`hubTab === '入库处理'` → `hubTab === '下架产品'` → `hubTab === '地区货盘'` → `!DATA_READY_TABS.includes(hubTab)` 兜底占位分支。
- `visible` 锚点：`visible` 首行 `if (hubTab !== '全部产品' && hubTab !== '新品速递' && !(scope === 'mine' && hubTab === '地区货盘')) return [] as PalletWarehouseItem[]`，因此仓库 `即将到货` 下 `visible` 恒为 `[]`。`它**不在** `MINE_HIDDEN_TABS` 中，所以在「我的货盘」（`scope='mine'`）里也会显示同名 tab；但 mine 下的「即将到货」因 `isSecondaryMine` 走紧凑工具栏与摘要、且同样不在 `DATA_READY_TABS` 而落入同一个 `即将上线` 兜底占位。两篇规则文件（`warehouse-arriving` 与 `my-pallet-arriving`）分别服务两个 `page` 下的同名 tab，不可互相删改或混用 `subTab` 映射。`
- 规则接线锚点：组件 `useEffect(() => { onDevRuleTabChange(hubTab) }, [hubTab, onDevRuleTabChange])` 把 `'即将到货'` 上报给 `App.tsx` 独立的 `warehouseRuleTab`（初值 `'全部产品'`），`resolveDevRuleKey` 在 `location.page === 'ai-hub-warehouse'` 时查 `WAREHOUSE_TAB_RULE_PAGES['即将到货']` 得到本 key `warehouse-arriving`；`DEV_RULE_REGISTRY` 中 label 为 `'货盘仓库 → 即将到货'`。

## 2. 流程框架与上下游衔接

- 页面外壳与切换流程：进入本 tab 时顶部仍渲染 `.selection-module-nav.warehouse-flow-nav`（「栏目首页」按钮 + 9 个 tab 按钮，本 tab 带 `active`）；切 tab 点击统一执行 `setHubTab(tab)` 并重置 `batchMode=false`、`checkedKeys=new Set()`、`activeInboundId=''`、`manualPick=null`。切到本 tab 或从本 tab 切走时均触发 `onDevRuleTabChange` 上报最新 tab。
- 左侧目录树仍渲染：外层 `<section className="candidate-page pallet-catalog-page...">` 的左侧 `catalog-panel`（产品目录库，`catalogTree = buildCatalogTree(masterItems)`）在本 tab 依然可见，点目录节点会正常改 `selected`/`expanded`/`selectedSubcategory` 并高亮，但因占位分支不读 `selected` 而不会改变占位说明；左侧目录计数 `items.length` 来自总货盘全量（非本 tab 数据）。
- 工具栏外壳现状（全部为通用外壳，非本栏目已接数据）：标题行 `warehouse-page-heading` 因本 tab 不匹配任何专属标题分支，显示 `'全部货源 · 已存放'` 加计数 `visible.length`（0）；工具栏类 `'pallet-toolbar'`（非紧凑），包含搜索输入框（`query` state，placeholder `'搜索商品标题、商品ID或供应商'`）、`batchId` 下拉（仅「全部采集批次」）、`status` 下拉（全部状态 / AI已入选 / 待人工复核 / 已删除）与「批量管理 / 退出批量」按钮。
- 摘要与批量条现状：`toolbarSummary` 非下架分支显示 `货盘商品 items.length`（总货盘数，非本栏目数）、`采集批次 —`、`采集方式 items.length ? 1 : 0`、`当前显示 visible.length`（0）。若用户点「批量管理」，还会显示通用 `candidate-batchbar`（「全选当前结果」基于 `visible` 为空而不可勾选、`已选 0 个`、仓库分支「加入我的货盘」按钮及 `canEdit` 时的「删除已选」按钮，均因 `checkedKeys` 为空而 disabled）。
- 上下游数据流事实：本分支当前**不发起任何专属数据请求**（除组件级 `pallet.list()`、`myPallet.ids()` 等全页公共 effect 外，没有为本栏目拉取热销榜/时节榜单/促销池/在途批次的 IPC）；`warehouses.downloads()` 与核心词补跑 effect 的白名单（`['入库处理', '全部产品', '新品速递', '地区货盘', '下架产品']`）**不包含**本 tab，因此本 tab 也不会触发下载档案拉取或千问核心词生成请求。

## 3. 硬门禁与禁止事项

- 严禁伪造商品数据与假接口：在业务方确认上游真值源之前，禁止往 `即将到货` 塞入 mock 商品卡、硬编码排行、假促销价、假库存/在途数量，或把 `items`（总货盘）直接过滤改名冒充 `即将到货` 专属数据（例如把总货盘前几名当「热销」、把总货盘直接当时节/促销品）。也不得新增调用 preload 未注册 IPC 通道的假按钮（运行时会触发 No handler registered 类报错）。
- `DATA_READY_TABS` 语义不可半改：不要只是把 `'即将到货'` 加进 `DATA_READY_TABS` 而不实现 `visible`/专属数据分支——那样会跳过 `即将上线` 占位落入 `visible.length === 0` 的 `'暂无货盘商品'` 通用空态，破坏可解释的占位说明。若业务要求正式接入本 tab，必须一次性补齐：真实数据源与拉取 `useEffect`（带 `alive` 取消保护）、`visible` 或专属过滤分支、`DATA_READY_TABS` 收录、空态与错误文案、权限门禁，并经用户确认后同步更新本规则文件。
- 保留规则映射与上报链：必须保留 `DEV_RULE_REGISTRY['warehouse-arriving']`、`WAREHOUSE_TAB_RULE_PAGES['即将到货'] = 'warehouse-arriving'`、组件 `onDevRuleTabChange` prop 默认值 `= () => undefined` 及 `useEffect` 依赖数组，以及 App 的 `warehouseRuleTab` 传参；不得因「反正页面是空的」删掉上报，否则主帐号在此 tab 打开开发规则会显示「本页暂未配置开发规则」。
- 作用域隔离门禁：仓库的 `warehouseRuleTab` 与我的货盘 `myPalletRuleTab` 必须保持独立 state；本 tab 在 warehouse 下展示的 `'全部货源 · 已存放'` 标题和通用工具栏是共享 JSX 分支的产物，不要为了美化本占位 tab 粗暴给 `hubTab` 加特判而误伤 mine 的同名/相邻 tab 或 `全部产品`/`新品速递` 的真实分支。
- 占位文案跨页共享边界：兜底说明字符串 `'该栏目暂未接入数据源，敬请期待；当前可使用「入库处理 / 全部产品 / 新品速递 / 下架产品」。'` 由 4 个未接入 tab 及 mine 的未接入 tab 共用，修改它会影响多个页面规则守卫与用户体验，未经用户确认不得单独改写或删除。
- 禁止假交互：工具栏现有的批次/状态下拉与批量按钮属于共享外壳现状，不要为它们添加只 `console.log` 或假弹「已操作成功」的伪逻辑；`onDevRuleTabChange` 上报后弹窗只读真实 `.md` 文件内容，与本页业务数据是否接入无关。

## 4. 错误文案与持久化边界

- 占位主文案（逐字保持）：标题 ``即将到货 · 即将上线``（JSX 为 `{hubTab} · 即将上线`），说明段落 `该栏目暂未接入数据源，敬请期待；当前可使用「入库处理 / 全部产品 / 新品速递 / 下架产品」。`；占位容器为 `<div className="empty-state"><span>◎</span><h2>...</h2><p>...</p></div>`，图标字符 `◎` 保持不变。
- 标题行与工具栏既有字符串：本 tab 下标题行 `<b>` 为 `'全部货源 · 已存放'`（不是 `'即将上线'`），搜索框 `aria-label="搜索商品标题、商品ID或供应商"`、placeholder `'搜索商品标题、商品ID或供应商'`，批量切换按钮文案 `'批量管理'` / `'退出批量'`。这些是当前代码真实字符串，改守卫或测试时需同步检索。
- 错误提示边界：本 tab 自身无业务请求与专属错误文案；若左侧公共数据（如总货盘 `reloadItems`）加载失败，错误仍按组件通用机制显示在顶部横幅区（`notice` → `describeDesktopError(reason, '货盘仓库加载')` 附「重试」按钮，`inboundNotice` 走 `erp-banner-error`），占位 `empty-state` 本身不弹错、不显示堆栈，也不把公共加载失败伪装成「暂无数据」。
- 持久化边界：本 tab 没有任何专属持久化数据、草稿或 localStorage 键；用户在占位页输入的 `query`、点选的 `batchId`/`status`/`selected` 只存于 React 内存 state，应用重启后恢复默认（`query=''`、`batchId='ALL'`、`status='ALL'`、`selected='ALL'`、`hubTab` 重启后重新初始化为 `'全部产品'`）。
- 文档维护边界：日后本 tab 若正式接入数据源并移出占位分支，属于本规则的重大变更，必须按 AGENTS.md 第 2/4 条经用户确认后同步更新本 `.md`（更新定位、流程、门禁与错误文案四节），不要只改代码让规则文件继续声称「未接入」。
