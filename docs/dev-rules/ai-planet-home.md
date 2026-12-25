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
- 「知识库」下游落地：目标 `page='ops-knowledge'` 在 App.tsx L2747 挂载 `<KnowledgeHub onOpenEmployee={() => setPage('ai-employee')} />`（不受 `PAGE_PERM` 单独映射时 `pageAllowed` 按默认逻辑判定，首页卡片自身已用 `menu.planet.ops` 把门）。`KnowledgeHub` 内的 `onOpenEmployee` 可把用户送往 `page='ai-employee'`（对应 `employee-hub` 规则）。
- 卡片 2「CB资讯」：`{hasPermission(profile, 'menu.cb-news') && <div className="ai-crossborder-card clickable" onClick={() => setPage('cb-news')}>...</div>}`，副标 `<small>跨境行业资讯聚合</small>`，标签 `<em className="ready">进入</em>`，权限码为独立的 `menu.cb-news`（不是 `menu.planet.*` 前缀）。
- 关键已知现状（CB资讯目标页无渲染分支）：侧栏 `aiModuleNav` 第 7 项为 `{ page: 'cb-news', label: 'CB资讯', perm: 'menu.cb-news', hidden: true }`（L129，`hidden: true` 故侧栏不显示）。但在 App.tsx 当前代码中，**没有任何 `page === 'cb-news'` 的内容区渲染分支**——L2732 通用 IIFE 先查 `aiModuleNav.find`（能找到 `cb-news`，`current` 存在），但后续 `if(page===...)` 链没有匹配 `'cb-news'` 的 return，最终 IIFE 无返回（undefined），其它 `PageFrame` 也不匹配。因此有 `menu.cb-news` 权限的用户点「CB资讯」卡片会 `setPage('cb-news')` 并成功切路由，但主内容区呈空白，没有「建设中」兜底卡片，也没有自动跳回。
- 另一个易混页 `compliance-knowledge`：它在 `SECTION_MEMBER_PAGES['ai-planet']` 里，App.tsx L2746 有 `<ComplianceKnowledgePage/>` 挂载，但**本页（`ai-planet`）卡片区并没有它的入口卡片**——它的卡片放在「AI总部」首页（`ai-hq`），权限码 `menu.planet.compliance`。不要因为栏目记忆包含它就误在 `ai-planet` 首页补卡或改跳。

## 3. 硬门禁与禁止事项

- 权限码精确对应：外层 `canMenu('menu.planet')`、知识库卡 `menu.planet.ops`、CB资讯卡 `menu.cb-news` 三者互不替代。禁止把 CB资讯卡权限改成 `menu.planet`（会让无资讯权限者看见并跳进空白页），也禁止把外层 `menu.planet` 改成 `menu.planet.ops`（会让只有资讯权限的用户看不到 CB资讯卡）。
- CB资讯跳转现状禁止盲目“美化”：在 `page='cb-news'` 尚未补齐真实渲染分支或落地修复前，不得把卡片改成 `openExternal` 外链或随意指向 `ops-knowledge` 冒充资讯页；若产品要求修「点 CB资讯空白」问题，必须先向用户确认方案（补 `cb-news` 内容组件并接规则，或临时禁用/隐藏卡片并去掉 `ready` 标签），改动后同步更新本文件。不得仅在前端假装已修好。
- `aiModuleNav` 保留 `cb-news` 项：尽管 `cb-news` 在侧栏 `hidden: true` 且无页面内容分支，L2732 IIFE 与 `pageReachable` 仍用 `aiModuleNav` 查权限码；随意删改该项前要全局核对 `resolveSectionTarget`、`pageReachable` 与 `sectionMemory` 的影响。
- 样式与 SVG 边界：沿用 `ai-crossborder-page` / `ai-crossborder-header` / `ai-crossborder-entries` / `ai-crossborder-card clickable` 类名与内联 SVG，不换外链图片、不改 `ai-crossborder-page` 全局 CSS 去影响其它复用该类的栏目（`ai-crossborder`、`ai-search-collect`、`ai-hq`、占位 tab 等都在用）。
- 规则粒度：本篇只管 `page='ai-planet'` 首页；`ops-knowledge`（知识库工作台）是独立功能页，若后续要给它建规则应另立 pageKey，不并入 `ai-planet-home`。

## 4. 错误文案与持久化边界

- 页面文案真值表：标题 `AI星球`、副标 `聚合AI能力入口`；卡 1 标题 `知识库`、副标 `智能体知识库 · 自定义知识库`、标签 `进入`；卡 2 标题 `CB资讯`、副标 `跨境行业资讯聚合`、标签 `进入`。
- 权限裁剪与空态：本分支不发请求、无 loading、无 `[role="alert"]` 错误条。若用户只有 `menu.planet` 而既无 `menu.planet.ops` 也无 `menu.cb-news`，`.ai-crossborder-entries` 渲染为空容器，页面只剩标题和副标——属正常权限过滤表现，不得显示报错或自动补出未授权卡片。
- 空白页排障提示：当用户反馈「AI星球点 CB资讯后白屏/没内容」，根因是 `page='cb-news'` 在 App.tsx 无渲染分支（见第 2 节核实结论），不是数据加载慢或网络超时；按 `sessionStorage['yd:last-page']` 恢复机制，若 `pageReachable('cb-news')` 因 `aiModuleNav` 中存在该项且 `canMenu('menu.cb-news')` 为真而放行，下次刷新可能仍停在空白的 `cb-news`——排障时先查 `location.page` 是否为 `'cb-news'`。
- 持久化边界：本首页组件自身不写 localStorage / sessionStorage。外部相关存储仅 `sectionMemory`（内存 + 栏目切换记忆，键空间由 `sectionMemory.ts` 管理，`ai-planet` 记忆成员集合含 4 个 `page`）与 App 全局 `yd:last-page`（sessionStorage，记录最后 `page` 字符串）。
