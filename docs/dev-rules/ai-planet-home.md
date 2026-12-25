# 开发规则：AI星球 → 栏目首页

pageKey：`ai-planet-home`　对应文件：`docs/dev-rules/ai-planet-home.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：「AI星球」栏目首页，`location.page === 'ai-planet'`，在 `src/renderer/App.tsx` L2732 通用栏目 IIFE 内以 `if(page==='ai-planet') return (...)` 分支内联渲染。
- 外层权限与导航锚点：`aiModuleNav` 中 `{ page: 'ai-planet', label: 'AI星球', icon: 'ai-planet', perm: 'menu.planet' }`（L134，无 `hidden`）。L2732 IIFE 先执行 `const current = aiModuleNav.find(item => item.page === page); if(!current) return null; if(!canMenu(current.perm)) return null;`，因此整页渲染前提是 `canMenu('menu.planet')` 为真。
- DOM 结构与样式类：外层 `<section className="ai-crossborder-page">`（复用跨平台卡片页样式），头部 `<h2>AI星球</h2><p>聚合AI能力入口</p>`，卡片容器 `<div className="ai-crossborder-entries">`。
- 侧栏与栏目记忆：侧栏按钮文字为 `AI星球`，权限码 `menu.planet`。`src/renderer/sectionMemory.ts` 中 `SECTION_HOME_PAGES['ai-planet'] = 'ai-planet'`，`SECTION_MEMBER_PAGES['ai-planet'] = ['ai-planet', 'compliance-knowledge', 'ops-knowledge', 'cb-news']`（注意还包含合规知识库 `compliance-knowledge` 与隐藏侧栏项 `cb-news`）：若用户上次在 `ops-knowledge` 或 `compliance-knowledge` 且通过 `isAllowed` 检查，点侧栏「AI星球」会直接回该成员页而非首页。
- 规则解析：pageKey `ai-planet-home` 通过 `DIRECT_PAGE_RULE_PAGES['ai-planet']` 纯按 `page` 映射，`label` 为 `'AI星球 → 栏目首页'`；本页不拆卡片、不读 `subTab`。

## 2. 流程框架与上下游衔接

- 卡片 1「知识库」：`{hasPermission(profile, 'menu.planet.ops') && <div className="ai-crossborder-card clickable" onClick={() => setPage('ops-knowledge')}>...</div>}`。内含蓝色书本线性 SVG（`#2563eb`）、`<b>知识库</b>`、`<small>智能体知识库 · 自定义知识库</small>`、`<em className="ready">进入</em>`。
- 「知识库」下游落地：目标 `page='ops-knowledge'` 在 App.tsx L2747 经 `pageAllowed('ops-knowledge')` 判定后挂载 `<KnowledgeHub onOpenEmployee={() => setPage('ai-employee')} />`（`PAGE_PERM['ops-knowledge'] === 'menu.planet.ops'`，`alive('ops-knowledge')` + `PageFrame` 保活）。`KnowledgeHub` 内的 `onOpenEmployee` 可把用户送往 `page='ai-employee'`（对应 `employee-hub` 规则）。该目标页已另立独立规则 `ops-knowledge`（`docs/dev-rules/ops-knowledge.md`），修改其内部逻辑前须先读该篇。
- 卡片 2「CB资讯」：`{hasPermission(profile, 'menu.cb-news') && <div className="ai-crossborder-card clickable" onClick={() => setPage('cb-news')}>...</div>}`，副标 `<small>跨境行业资讯聚合</small>`，标签 `<em className="ready">进入</em>`，权限码为独立的 `menu.cb-news`（不是 `menu.planet.*` 前缀）。
- 关键已知现状（CB资讯目标页走通用占位兜底分支）：`aiModuleNav` 保留 `{ page: 'cb-news', label: 'CB资讯', perm: 'menu.cb-news', hidden: true }`（L129，`hidden: true` 故侧栏不显示）。`cb-news` 在 App.tsx 中没有专属业务组件分支：L2732 通用栏目 IIFE 能通过 `aiModuleNav.find` 找到该项且 `canMenu('menu.cb-news')` 通过后，依次跳过各专属 `if(page===...)` 分支，最终落入该 IIFE 末尾的统一兜底 `return`，渲染 `<section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>CB资讯</h2><p>…建设占位提示文案…</p></div></section>`（标题取 `current.label`，正文为未实现建设提示文案，有明确卡片 DOM，并非空文档）。该落地页的完整边界见独立规则 `cb-news`（`docs/dev-rules/cb-news.md`）。
- 另一个易混页 `compliance-knowledge`：它在 `SECTION_MEMBER_PAGES['ai-planet']` 里，App.tsx L2746 有 `<ComplianceKnowledgePage/>` 挂载（受 `pageAllowed('compliance-knowledge')` 判定，`PAGE_PERM['compliance-knowledge'] === 'menu.planet.compliance'`，`sectionOfPage` 归 `ai-planet` 高亮，`alive` + `PageFrame` 保活），但**本页（`ai-planet`）卡片区并没有它的入口卡片**——它的卡片放在「AI总部」首页（`ai-hq`），权限码 `menu.planet.compliance`（注意 `menu.planet.cards` 只含 `menu.planet.ops` 与 `menu.cb-news`，不含 `menu.planet.compliance`；后者归在 `menu.hq.cards`）。不要因为栏目记忆包含它就误在 `ai-planet` 首页补卡或改跳；修改该目标页前须先读独立规则 `compliance-knowledge`（`docs/dev-rules/compliance-knowledge.md`）。

## 3. 硬门禁与禁止事项

- 权限码精确对应：外层 `canMenu('menu.planet')`、知识库卡 `menu.planet.ops`、CB资讯卡 `menu.cb-news` 三者互不替代。注意 `canMenu('menu.planet')` 走 `hasMenuAccess`（持 `menu.planet` 本身或其二级卡 `menu.planet.ops`/`menu.cb-news` 任一即可通过），而卡片层的 `hasPermission` 是精确码判断（`isOwner`/`ALL` 除外）。禁止把 CB资讯卡权限改成 `menu.planet`（会扩大卡片可见范围），也禁止把外层 `menu.planet` 改成 `menu.planet.ops`（会让只有 `menu.cb-news` 权限的用户在 IIFE 外层被 `canMenu` 拦截而看不到 CB资讯卡）。
- CB资讯落地页现状边界：当前 `page='cb-news'` 落在 L2732 IIFE 末尾统一兜底占位卡（标题 `CB资讯` + 建设占位提示，详见独立规则 `cb-news`），并非业务资讯列表。在补齐真实资讯组件或调整入口前，不得把卡片改成 `openExternal` 外链或随意指向 `ops-knowledge` 冒充资讯页；若产品要求把占位页替换为真实资讯功能，必须先向用户确认方案（补 `cb-news` 业务组件或调整入口展示）并同步更新 `cb-news.md` 与本篇交叉说明，不得只在前端伪装已接数据。
- `aiModuleNav` 保留 `cb-news` 项：尽管 `cb-news` 在侧栏 `hidden: true`，L2732 IIFE（依赖 `current.label` 渲染兜底标题并在 `!current` 时提前 return）与 `pageReachable` 仍用 `aiModuleNav` 查权限码；若从 `aiModuleNav` 删掉该项，`!current` 会使兜底占位卡一并消失。删改该项前必须全局核对 `resolveSectionTarget`、`pageReachable` 与 `sectionMemory` 的影响。
- 样式与 SVG 边界：沿用 `ai-crossborder-page` / `ai-crossborder-header` / `ai-crossborder-entries` / `ai-crossborder-card clickable` 类名与内联 SVG，不换外链图片、不改 `ai-crossborder-page` 全局 CSS 去影响其它复用该类的栏目（`ai-crossborder`、`ai-search-collect`、`ai-hq`、占位 tab 等都在用）。
- 规则粒度：本篇只管 `page='ai-planet'` 首页；`ops-knowledge`（知识库工作台）与 `cb-news`（CB资讯落地占位页）均为独立 `page` 取值，已分别另立 `ops-knowledge`、`cb-news` 规则文件，不并入 `ai-planet-home`。

## 4. 错误文案与持久化边界

- 页面文案真值表：标题 `AI星球`、副标 `聚合AI能力入口`；卡 1 标题 `知识库`、副标 `智能体知识库 · 自定义知识库`、标签 `进入`；卡 2 标题 `CB资讯`、副标 `跨境行业资讯聚合`、标签 `进入`。
- 权限裁剪与空态：本分支不发请求、无 loading、无 `[role="alert"]` 错误条。若用户只有 `menu.planet` 而既无 `menu.planet.ops` 也无 `menu.cb-news`，`.ai-crossborder-entries` 渲染为空容器，页面只剩标题和副标——属正常权限过滤表现，不得显示报错或自动补出未授权卡片。
- 占位页排障提示：当用户反馈「AI星球点 CB资讯后只有 CB资讯标题和一句建设提示、没有资讯内容」，根因是 `page='cb-news'` 命中 L2732 IIFE 末尾的统一占位兜底（见第 2 节核实结论），不是数据加载慢或接口超时；按 `sessionStorage['yd:last-page']` 恢复机制（`resolveProfileLandingTarget` 经 App `canRenderPageContent` 校验，`cb-news` 需 `canMenu('menu.cb-news')` 为真才恢复），刷新前若停在 `cb-news` 且用户持 `menu.cb-news`，刷新后 `location.page` 恢复为 `'cb-news'` 并由 L2732 IIFE 渲染兜底占位卡；若无 `menu.cb-news` 则不恢复，落到可达的首帧 `ie-browser` 或 `resolveLandingFallback` 兜底页。排障时先查 `location.page` 与 `canMenu('menu.cb-news')` 结果。
- 持久化边界：本首页组件自身不写 localStorage / sessionStorage。外部相关存储仅 `sectionMemory`（内存 + 栏目切换记忆，键空间由 `sectionMemory.ts` 管理，`ai-planet` 记忆成员集合含 4 个 `page`）与 App 全局 `yd:last-page`（sessionStorage，记录最后 `page` 字符串）。
