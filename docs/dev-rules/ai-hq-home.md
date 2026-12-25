# 开发规则：AI总部 → 栏目首页

pageKey：`ai-hq-home`　对应文件：`docs/dev-rules/ai-hq-home.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：「AI总部」栏目首页，`location.page === 'ai-hq'`，在 `src/renderer/App.tsx` L2732 通用栏目 IIFE 内通过 `if(page==='ai-hq') return (...)` 分支内联渲染。
- 外层门禁与侧栏锚点：`aiModuleNav` 末项 `{ page: 'ai-hq', label: 'AI总部', icon: 'ai-hq', perm: 'menu.hq' }`（L135，无 `hidden`）。IIFE 在最前独立的 `dashboard` 分支（仅匹配 `page==='dashboard'`）之后执行 `if(!current) return null; if(!canMenu(current.perm)) return null;`，故本页整页渲染前提是 `canMenu('menu.hq')`。
- DOM 结构与样式：`<section className="ai-crossborder-page">`，头部 `<h2>AI总部</h2><p>管理与服务功能入口</p>`，卡片列表容器 `<div className="ai-crossborder-entries">`。共 **15 张卡片**，全部用 `ai-crossborder-card clickable` 与 `<em className="ready">进入</em>`（外链卡为「打开」类语义但同样带 `ready`），其中 **11 张**外包 `{hasPermission(profile, '<权限码>') && ...}`，**4 张不包 `hasPermission`**（仅靠外层 `menu.hq` 门禁）。
- 栏目记忆边界：`src/renderer/sectionMemory.ts` 中 `SECTION_HOME_PAGES['ai-hq'] = 'ai-hq'`，`SECTION_MEMBER_PAGES['ai-hq'] = ['ai-hq', 'system-admin', 'finance', 'ai-support', 'feishu', 'amazon-data-source', 'llm-keys', 'article-crawler', 'ai-tasks', 'ai-sample-library', 'dashboard']`（注意：成员列表**不含** `linduo-mall`、`bailian-mall` 和 `compliance-knowledge`，从这三个页点侧栏「AI总部」会直接回 `ai-hq` 首页，而非按记忆留在原页）。侧栏 `system-admin` 另有权限/分流规则（`system-admin-*` 4 篇），本篇只覆盖 `page='ai-hq'` 入口页本身。

## 2. 流程框架与上下游衔接

按源码顺序逐张列出（标题 → 权限包裹 → 点击行为与目标）：
1. `AI财务` → `hasPermission(profile, 'menu.hq.finance')` → `setPage('finance')`。目标在 App.tsx L2883 挂载 `<section className="content-page">` 标题 `财务成本利润台账` + `<EmptyState .../>`（静态空态台账页，未接真实财务数据流），对应独立规则 `finance`。
2. `AI客服` → `'menu.hq.support'` → `setPage('ai-support')` → L2884 挂载 `<AiSupportFramework/>`（过 `pageAllowed('ai-support')`），对应独立规则 `ai-support`。
3. `AI飞书` → `'menu.hq.feishu'` → `setPage('feishu')` → L2885 挂载 `<FeishuBotPage activeTask={activeTask}/>`（过 `pageAllowed('feishu')`），对应独立规则 `feishu`。
4. `跨境导航` → `'menu.hq.crossborder'` → 不跳内部路由，调 `window.desktop.system.openExternal('http://114.55.149.192/nav/')`（系统默认浏览器打开外部导航站，副标 `<small>amz123 镜像 · 12区 130+ 平台</small>` 为硬编码文案）。
5. `翻墙管理` → `'menu.hq.vpn'` → 不跳路由，调 `window.desktop.system.openVpnPanel()`（打开主进程 VPN 面板窗口，停留在 `ai-hq`）。
6. `报告样例库` → `'menu.advisor'`（注意权限码属参谋 `menu.advisor`，不是 `menu.hq.*`！）→ `setPage('ai-sample-library')` → L2745 `<SampleLibrary onBackToHub={() => setPage('ai-hq')}/>`，对应规则 `advisor-sample-library`。
7. `AI任务` → `'menu.tasks'` → `setPage('ai-tasks')` → L2737 挂载静态占位页（`<h2>AI任务</h2>` + 未实现建设提示文案，无业务数据；已另立独立规则 `ai-tasks`，见 `docs/dev-rules/ai-tasks.md`）。注意 `menu.tasks` 在 `MENU_PERMISSION_TREE` 中是独立顶级 `entry`（不在 `menu.hq.cards` 中），只有 `menu.tasks` 而无 `menu.hq` 系权限的成员过不了本页外层 `canMenu('menu.hq')`；目标分支另有 `pageAllowed('ai-tasks')`（`PAGE_PERM['ai-tasks']='menu.tasks'`）判定。
8. `大模型API Key` → **无 `hasPermission` 包裹** → `setPage('llm-keys')` → L2887 `<LlmApiKeysPage onBack={() => setPage('ai-hq')} onOpenAmazonDataSource={() => setPage('amazon-data-source')}/>`，对应规则 `hq-llm-keys`。
9. `模型广场` → **无 `hasPermission` 包裹** → `setPage('linduo-mall')` → L2888 `<LinduoModelMallPage .../>`，副标硬编码 `<small>零度API 旗下 28 个大模型浏览与筛选</small>`（与目录 `LINDUO_MODELS` 28 个一致），对应规则 `hq-linduo-mall`。
10. `百炼模型广场` → **无 `hasPermission` 包裹** → `setPage('bailian-mall')` → L2889 `<BailianModelMallPage onBack={() => setPage('ai-hq')}/>`，副标硬编码 `<small>阿里百炼 24 个大模型浏览与筛选</small>`（与 `BAILIAN_MODELS` 24 个一致），对应规则 `hq-bailian-mall`。
11. `MaxKB智体` → **无 `hasPermission` 包裹** → 不跳路由，调 `window.desktop.system.openExternal('http://114.55.149.192:8080/admin/login')`（系统浏览器打开 MaxKB 后台登录页）。
12. `合规知识库` → `'menu.planet.compliance'`（权限码属星球 `menu.planet.*`，但卡片挂在 AI总部页！）→ `setPage('compliance-knowledge')` → L2746 `<ComplianceKnowledgePage/>`，对应独立规则 `compliance-knowledge`（注意 `sectionOfPage` 把 `compliance-knowledge` 归 `ai-planet` 侧栏高亮、栏目记忆归 `ai-planet` 成员）。
13. `文章抓取` → `'menu.hq.crawler'` → `setPage('article-crawler')` → L2735 `<ArticleCrawlerPanel ... onBack={() => setPage('ai-hq')}/>`，副标硬编码 `<small>NewsCrawler · 12 平台一键抓取</small>`（与系统管理内 `subTab='crawler'` 不是同一入口路由），本入口对应独立规则 `article-crawler`（区别于 `system-admin-crawler`）。
14. `系统管理` → `'menu.hq.admin'` → `setPage('system-admin')` → `SystemAdmin`（其内部按主帐号/成员分管理员视图与个人自助视图，规则见 `system-admin-members/review/crawler/org` 4 篇）。
15. `团队工作台` → `'dashboard.view'` → `setPage('dashboard')` → 渲染 `<Dashboard/>`（`src/renderer/Dashboard.tsx`，请求 `GET /api/dashboard/summary` 的团队工作台页，含加载/错误重试/数据三态）。路由已按方案 B 修复为可达：L2732 IIFE 最开头（`const current` 与 `if(!current) return null` **之前**）独立执行 `if(page==='dashboard')return hasPermission(profile,'dashboard.view')?<Dashboard/>:null;`，不依赖 `aiModuleNav` 命中；同时 `PAGE_PERM['dashboard']='dashboard.view'` 使 `pageAllowed('dashboard')` 与 `pageReachable('dashboard')` 均按 `dashboard.view` 判定。

## 3. 硬门禁与禁止事项

- 外层 `menu.hq` 不可去：本页所有卡片（含 4 张未单独包 `hasPermission` 的卡）都受 L2732 IIFE 的 `canMenu('menu.hq')` 保护。不得把 `ai-hq` 从 `aiModuleNav` 移除或把其 `perm` 改成其它码，否则整页因 `!current` 或权限不符返回 `null`。
- 4 张无子权限卡的边界须知：「大模型API Key」「模型广场」「百炼模型广场」「MaxKB智体」在卡片层**不做** `hasPermission` 二次过滤——凡有 `menu.hq` 的成员都能点进 `llm-keys`、`linduo-mall`、`bailian-mall` 或用系统浏览器打开 MaxKB。其中 Key 的读写与主进程接口鉴权由 `LlmApiKeysPage` 内部及后端/IPC 各自承担（详见 `hq-llm-keys.md`）。不要误以为「卡片没包 `hasPermission` 所以后端也没鉴权」，也不要未经确认擅自给这 4 张卡补权限码改变成员现有可达范围。
- 特殊权限码前缀禁止误改：`报告样例库` 用 `menu.advisor`、`合规知识库` 用 `menu.planet.compliance`、`团队工作台` 用 `dashboard.view`、`AI任务` 用 `menu.tasks`——它们故意不用 `menu.hq.` 前缀（复用各业务模块既有权限码）。批量替换 `menu.` 字符串时严禁误改成 `menu.hq.*`。
- 外链与原生窗口调用边界：`跨境导航` 与 `MaxKB智体` 必须走 `window.desktop.system.openExternal(url)`（固定 http 内网/公网地址，不带用户输入拼接，不在应用内 WebContentsView 打开以免导航出壳）；`翻墙管理` 只调 `window.desktop.system.openVpnPanel()`，禁止改成 `setPage` 跳不存在的 VPN 路由。
- 「团队工作台」已落地修复的保持纪律（用户已确认方案 B）：独立 `dashboard` 分支必须保持在 L2732 IIFE 的 `const current` / `if(!current) return null` **之前**，并单独校验 `hasPermission(profile,'dashboard.view')`；`PAGE_PERM` 必须保留 `dashboard: 'dashboard.view'`。严禁把 `dashboard` 加进 `aiModuleNav` 或 `MENU_PERMISSION_TREE`（不改 12 顶级节点与 156 权限码，不新增侧栏入口），严禁把权限码改成 `menu.hq.*`，严禁删除 `if(!current) return null` 让其它未注册 `page` 掉进 IIFE 兜底，也不把 `dashboard` 加入 `KEEP_ALIVE_PAGES`。

## 4. 错误文案与持久化边界

- 页面文案真值：标题 `AI总部`、副标 `管理与服务功能入口`。卡片 `<b>` 文字依次为：`AI财务`、`AI客服`、`AI飞书`、`跨境导航`、`翻墙管理`、`报告样例库`、`AI任务`、`大模型API Key`、`模型广场`、`百炼模型广场`、`MaxKB智体`、`合规知识库`、`文章抓取`、`系统管理`、`团队工作台`。
- 硬编码副标清单（仅 4 张卡有 `<small>`，改模型数或镜像说明时须同步核对真实目录）：`amz123 镜像 · 12区 130+ 平台`、`零度API 旗下 28 个大模型浏览与筛选`、`阿里百炼 24 个大模型浏览与筛选`、`NewsCrawler · 12 平台一键抓取`。其余 11 张卡不渲染 `<small>`。
- 空态与错误表现：本分支不发请求、不显示 loading 或错误红框；权限不足只表现为对应卡片不渲染（4 张无子权限卡始终显示）。点击外链/`openVpnPanel` 失败不在本页捕获渲染错误条（`void window.desktop.system.openExternal(...)`），异常留在主进程 Promise/控制台。
- 持久化边界：本页不写任何 localStorage / sessionStorage。相关外部状态：`sectionMemory`（记录 AI总部栏目最近所在成员页，见第 1 节 11 个成员列表）、App 的 `sessionStorage['yd:last-page']`（记录最后 `page`；刷新恢复由 `[profile]` effect 调纯模块 `src/renderer/pageLanding.ts` 的 `resolveProfileLandingTarget`，并经 App `canRenderPageContent` 核对 `dashboard.view` 等真实渲染门禁：持 `dashboard.view` 时 `dashboard` 刷新后真实恢复 `<Dashboard/>`，权限被收回则按 `resolveLandingFallback` 纠偏到可见栏目首页、`dashboard` 或 `system-admin` 个人自助页）。
