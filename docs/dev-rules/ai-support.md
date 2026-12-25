# 开发规则：AI总部 → AI客服

pageKey：`ai-support`　对应文件：`docs/dev-rules/ai-support.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：AI总部下的「AI客服」，label `AI总部 → AI客服`，`location.page === 'ai-support'`，规则键 `ai-support`（`DIRECT_PAGE_RULE_PAGES['ai-support'] = 'ai-support'`，优先于 `subTab` 等参数）。
- 当前形态：多语种 AI 客服**静态功能框架页**（三栏骨架 + 16 语种标签云 + 安全边界说明），所有导航/筛选/输入框/发送按钮均未接后端业务逻辑；**不是** MaxKB/RAGFlow 客服机器人后台，也不连接真实 Ozon 客服会话。
- 挂载锚点（`src/renderer/App.tsx` **L2884** 逐字）：
  `{alive('ai-support')&&<PageFrame show={page==='ai-support'}>{ pageAllowed('ai-support') && <AiSupportFramework />}</PageFrame>}`
  - 注意 `pageAllowed('ai-support')` 内侧空格 `{ pageAllowed(...) && ...}` 的源码格式受 `pageKeepAlive.test.ts` 等字面守卫关注——修改本行必须保持 `{alive('ai-support')` 与 `show={page==='ai-support'}` 字面存在。
  - 组件 `AiSupportFramework` 内联定义于 `App.tsx` L6517–6527（相邻锚点：上方 `supportedLanguages` 常量在 L6515，下方 `AmazonDataSourcePage` 在 L6529），函数签名 `function AiSupportFramework()` —— **零 props，无 `onBack`**。
  - 本页不在 `aiModuleNav`（L122–136）中 → L2732 IIFE `!current` 返回 `null`，不重复渲染。
- 权限门禁精确口径：
  - `PAGE_PERM['ai-support'] = 'menu.hq.support'`（`App.tsx` L1393）。
  - `menu.hq.support` 是 `menu.hq.cards` 里的二级卡（`src/shared/menuPermissionTree.ts`），不是顶级节点 code → `canMenu('menu.hq.support')` = `hasPermission(profile, 'menu.hq.support')`。
  - `pageAllowed('ai-support')` = `hasPermission(profile, 'menu.hq.support')`（owner 或 `permissions==='ALL'` 恒 true，否则精确卡码匹配）。
  - 本页不在 `aiModuleNav` → `pageReachable('ai-support')` = `pageAllowed('ai-support')` = `hasPermission('menu.hq.support')`。
  - 一级码 `menu.hq` 不蕴含 `menu.hq.support`：`hasPermission` 不做前缀通配。只持 `menu.hq` 一级码（如预设角色 `OPERATOR`）能看到侧栏「AI总部」但看不到本页入口卡；只持 `menu.hq.support` 卡码的用户则 `canMenu('menu.hq')` 为 true（`hasMenuAccess` 认二级卡），侧栏显示「AI总部」且能进 `ai-hq` 看到本页卡片。
- 三层保活与权限叠加语义（与 `ai-support` 相关的核心架构）：
  - `'ai-support'` 在 `KEEP_ALIVE_PAGES`（`src/renderer/pageKeepAlive.ts`）。
  - 第一层 `alive('ai-support')`：`keepAliveRef`（`App.tsx` L1428–1430 `createKeepAliveRegistry([page])`，render 期 `visit(page)`）的 visited Set 只增不减 → 首次进入后永远为 true，直到整个 `App` 卸载。
  - 第二层 `<PageFrame show={page==='ai-support'}>`（`src/renderer/PageFrame.tsx` L9–11）：内部**始终渲染 `{children}`**，外层 `<div className={show ? 'yd-page-frame' : 'yd-page-frame yd-page-frame-hidden'}>` 用 `display: contents` / `display: none` 切换可见性，并通过 `PageVisibilityContext.Provider value={show}` 提供可见性。切走时 React 组件树与 DOM 全部保留、`useState`/`useRef`/非受控 input 的 DOM value 均不丢，也不重跑 mount effect。
  - 第三层内层 `pageAllowed('ai-support')`：**为 false 时直接卸载 `<AiSupportFramework/>`**（连带未受控搜索框 DOM 文本、折叠 hook state 订阅关系全部销毁），外层 `<PageFrame>` 仍存在（隐藏或可见但内容为空）；重新获得 `menu.hq.support` 后重新挂载 `<AiSupportFramework/>`，hook 初始 state 重算（搜索文本清空）。
  - 页面隐藏时的内联弹窗行为：本页组件内部**没有任何弹窗**，无需考虑 portal 重现问题；外层 `PageFrame` 隐藏时 `PageVisibilityContext` 为 false（供折叠面板 hook 判断是否在可见页）。

## 2. 流程框架与上下游衔接

- 上游入口（唯一 UI 卡片入口）：`ai-hq` 栏目首页（`App.tsx` L2732 `page==='ai-hq'` 分支，外层 `canMenu('menu.hq')`）第 2 张卡「AI客服」：
  - 权限：`hasPermission(profile, 'menu.hq.support')`。
  - 点击：`setPage('ai-support')`。
  - 卡片外观与文案：logo 色 `#0891b2`（耳机形 SVG），`<b>AI客服</b><em className="ready">进入</em>`，**无 `<small>` 副标**。
  - 上游规则见 `docs/dev-rules/ai-hq-home.md`（规则键 `ai-hq-home`）。
  - 非 UI 路径：`yd:last-page='ai-support'` 刷新恢复（需 `menu.hq.support` 通过 `pageAllowed`）或直接 `setPage('ai-support')`。
- 下游与返回：
  - 组件**没有任何 `setPage` 回调 prop、没有返回 `ai-hq` 的按钮、没有任何可跳走的链接**。子导航按钮、队列页签、「筛选」按钮均无 `onClick`。
  - 要离开本页只能通过侧栏导航、顶栏按钮或刷新后落在其它页。
- 侧栏高亮与栏目记忆：
  - `src/renderer/sectionMemory.ts` `SECTION_MEMBER_PAGES['ai-hq']` 含 `'ai-support'` → `sectionOfPage('ai-support') === 'ai-hq'` → 侧栏「AI总部」按钮（若 `canMenu('menu.hq')` 通过而渲染）带 `nav-active`。
  - 访问本页在内存 `sectionMemory` 写入 `'ai-hq' → 'ai-support'`。从本页点击侧栏「AI总部」时，只要 `pageAllowed('ai-support')`（`menu.hq.support`）仍为 true，就会因 `resolveSectionTarget` 采用记忆页而**留在 `ai-support` 本页**，回不到 `ai-hq` 卡片首页。`sectionMemory` 仅存内存 Map，刷新即清空。
- 刷新恢复与权限收回：
  - App 的 `[page]` effect 写 `sessionStorage['yd:last-page'] = 'ai-support'`。刷新后 `[profile]` effect（deps 仅 `[profile]`）调 `src/renderer/pageLanding.ts` 的 `resolveProfileLandingTarget`，按 `canRenderPageContent` 校验 `saved` 真实可渲染 → 有 `menu.hq.support` 即恢复到本页（不再先要求首帧 `ie-browser` 可达才恢复）。
  - 停留期间 `menu.hq.support` 被收回（`SessionGate.tsx` 60s 轮询 / 15s 节流 focus/visibilitychange 且 `profile` JSON 变化更新 ref）：`canRenderPageContent('ai-support')` 变 false → 自动纠偏到 `resolveLandingFallback`：首个非 `hidden` 且 `canMenu` 通过的栏目首页（取 `SECTION_HOME_PAGES[item.page] ?? item.page` 且可渲染者优先）→ 无可见栏目但有 `dashboard.view` 则落 `'dashboard'`（IIFE 前置分支真实渲染 `<Dashboard/>`）→ 否则落全员可达的 `'system-admin'` 个人自助页。
  - 若 `profile` 引用未变而 `pageAllowed` 变成 false（非标准途径）：触发第三层内层卸载 → `PageFrame` 空白（保留外层 `PageFrame` DOM，不显示「无权限」提示文字，也不自动跳走）。
- 全局顶栏面板折叠联动（`ai-support` 特有）：
  - App 顶栏在 `App.tsx` L2669 渲染 `<TitlebarPanelToggle />`。
  - `AiSupportFramework` 调用唯一 hook：`usePanelCollapse('support-conversations')`（来自 `src/renderer/panel-collapse.tsx`）。
  - `usePanelCollapse` 默认参数 `{ primary: true, active: true }`：`primary: true` 表示它向全局 `primaryStack` 注册为「主面板候选」；`active` 由 `inVisiblePage = useContext(PageVisibilityContext)` 决定（即只有 `PageFrame show` 为 true、本页可见时才把自己的 key `'support-conversations'` 推入 `primaryStack`）。
  - 因此**只有 `ai-support` 可见时**，顶栏 `TitlebarPanelToggle` 才拿到 `'support-conversations'` 并显示「收起」/「展开」按钮（控制左侧「客户会话」栏折叠）；切到其它页面时该 toggle 自动让给当前可见页的主面板或消失。不要给 `AiSupportFramework` 去掉 `PageFrame` 包裹或去掉 `show`，否则 `PageVisibilityContext` 缺失会改变顶栏 toggle 显隐逻辑。
- 页面完整 DOM 与静态文案（`App.tsx` L6515–6527，全部无 `onClick` 除非特别注明）：
  - `supportedLanguages`（L6515）固定 16 项，顺序逐字为：
    `'中文 zh-CN'`、`'英语 en-US'`、`'俄语 ru-RU'`、`'西班牙语 es-ES'`、`'葡萄牙语 pt-BR'`、`'法语 fr-FR'`、`'德语 de-DE'`、`'意大利语 it-IT'`、`'波兰语 pl-PL'`、`'土耳其语 tr-TR'`、`'阿拉伯语 ar-SA'`、`'日语 ja-JP'`、`'韩语 ko-KR'`、`'泰语 th-TH'`、`'越南语 vi-VN'`、`'印尼语 id-ID'`。
  - 根节点 `<section className="support-page">`：
    - 顶部 `.support-subnav` 5 个 `<button>`（**均无 `type` 属性、均无 `onClick`**）：
      `会话工作台`（`className="active"` 写死，永远高亮）、`知识库`、`自动化`、`质检报表`、`渠道设置`（其余 4 个无 className）。点击无任何反应，纯静态占位。
    - 三栏工作区容器 `className={\`support-workspace${conversationPanel.collapsed ? ' side-collapsed' : ''}\`}`（源码无空格模板串 `side-collapsed`）：
      - **左栏（两种互斥形态）**：
        - 折叠态（`conversationPanel.collapsed === true`）：渲染 `<PanelExpandRail panel={conversationPanel} label="客户会话" />`（展开按钮 `title`/`aria-label` 为 `展开客户会话`）。
        - 展开态：`<aside className="conversation-pane collapsible-aside">`：
          - `<PanelCollapseButton>`（`panel={conversationPanel}`，`label="客户会话"`，按钮 title `收起面板` 一类来自 `PanelCollapseButton` 实现）；
          - `<div className="pane-title"><div><b>客户会话</b><small>0 个待处理</small></div><button>筛选</button></div>`（`筛选` 按钮无 `onClick`）；
          - `<input className="support-search" placeholder="搜索客户、订单号、会话" />`：**非受控 input（无 `value`/`onChange`）**，没有 `<label>` 也没有 `aria-label`；输入文字只留在 DOM value 里，**不过滤任何列表**（列表本来就是固定空态文案）；
          - `.queue-tabs` 3 个按钮：`待处理`（`className="active"` 写死）、`AI 处理中`、`待人工`，**均无 `onClick`**；
          - `.support-empty` 固定显示：`<span>◌</span><b>尚未接入客服渠道</b><small>后续可连接 Ozon、邮件、网站聊天及其他跨境平台。</small>`（无论搜索框输入什么、点什么页签都一直显示）。
      - **中栏 `<main className="chat-pane">`**（**嵌套 `<main>`**——位于 App 外壳 `<main>` L2702 内部，HTML 语义上属于 `main` 套 `main`）：
        - 头部 `多语种 AI 客服` / `建议回复模式 · 人工确认后发送` + `<span className="support-status">安全模式</span>`；
        - `.chat-onboarding`：字母球 `AI`、`<h2>客服功能框架已就绪</h2>`、`<p>接入渠道后，客户原文会自动识别语言、生成中文工作译文，并以客户语言生成回复草稿。</p>`；
        - `.language-cloud`：按上述 `supportedLanguages` 渲染 16 个 `<span>`；
        - `.composer-disabled`：文案 `AI 建议回复将在这里生成` + `<button disabled>发送回复</button>`（**`disabled` 写死，永远不可点**，不是 textarea 而是提示文字 + 禁用按钮）。
      - **右栏 `<aside className="context-pane">`** 3 个 `.context-section`（全部静态文字）：
        1. `客户与订单上下文`：`客户→待关联`、`销售订单→待关联`、`物流状态→待查询`、`原始语言→自动检测`、`回复语言→跟随客户`；
        2. `AI 处理边界` 4 个 `<li>`：`查询订单、库存和物流` / `基于知识库建议回复` / `低置信度自动转人工` / `退款、取消、补发必须审批`；
        3. `知识与审计`：`保存知识引用、模型版本、翻译记录、工具调用和人工修改，支持全程追溯。`。
- 后端与数据库真实边界（切勿按文案假设已建表）：
  - `AiSupportFramework` 组件内部 `window.desktop.*` 调用 **0 次**、`fetch`/`apiFetch` **0 次**、自身 `useEffect` **0 个**（除 `usePanelCollapse` 内部 effect）、定时器 **0 个**、IPC 事件订阅 **0 个**。
  - 本地 SQLite 早期设计的 14 张客服/知识库表（`support_channels`、`support_customers`、`support_customer_identities`、`support_conversations`、`support_messages`、`support_attachments`、`support_tickets`、`knowledge_documents`、`knowledge_document_versions`、`knowledge_chunks`、`ai_support_runs`、`ai_support_replies`、`ai_support_tool_calls`、`ai_support_escalations`）**已从 `AppDatabase.ts` 的 `CREATE TABLE` 中移除**（见 `src/main/database/AppDatabase.ts` L85–92 注释），并且 `src/main/database/__tests__/AppDatabase.deadTables.test.ts`（L29–34 `REMOVED_TABLES` 清单与 L66–74 新装不建断言）**明确禁止重新创建这 14 张死表**。

## 3. 硬门禁与禁止事项

- 死表红线（最高优先级）：
  - **严禁在 `AppDatabase.ts` 重新添加上述 14 张 `support_*`/`knowledge_*`/`ai_support_*` 表的 `CREATE TABLE`**，`AppDatabase.deadTables.test.ts` 会直接失败。未来做真实 AI 客服持久化必须先设计新数据层方案（服务端库或经评审的表迁移）并更新死表测试策略，不能绕过测试偷建。
- 权限与保活字面守卫：
  - 保持 `PAGE_PERM['ai-support'] = 'menu.hq.support'` 和 L2884 的三层结构 `{alive('ai-support')&&<PageFrame show={page==='ai-support'}>{ pageAllowed('ai-support') && <AiSupportFramework />}</PageFrame>}`。去掉 `pageAllowed` 会让无权限用户在 direct `setPage` 时看到框架页；去掉 `alive`/`PageFrame` 会破坏保活与顶栏 `TitlebarPanelToggle` 的 `PageVisibilityContext` 联动（`pageKeepAlive.test.ts` 有字面断言）。
  - 不要给 `.support-subnav` 的静态按钮接上未经实现的「假切换」后又保留无内容的空白中栏——若要把 `知识库`/`渠道设置` 做成真实子页，必须先有对应数据源与交互方案确认；不要把这些静态入口改跳 `ops-knowledge` 或 `system-admin` 等不相关页面而不告知用户。
- 交互真实性与安全边界：
  - 当前页面明示 `安全模式` 与「退款、取消、补发必须审批」「人工确认后发送」：未来接入真实客服渠道时，禁止让 AI 自动执行退款/取消/补发或未经人工确认直接发送买家消息（除非用户明确修改产品规则）。
  - 搜索框 `.support-search` 当前是非受控 input：若改成受控 `value`/`onChange` 以支持过滤会话列表，必须同步考虑保活下输入值保留语义与清空按钮；不得让受控 input 变成永远输入不进去的只读框。
  - `disabled` 的「发送回复」按钮在未接入渠道前不得去掉 `disabled` 伪装可发送。
- 可访问性已知现状（修改 UI 时知悉，勿在测试里断言相反结论）：
  - 当前存在嵌套 `<main className="chat-pane">`；`.support-subnav` 与 `.queue-tabs` 只是普通 `<button>`，没有 `role="tablist"`/`role="tab"`/`aria-selected`；搜索 `<input>` 无 `<label>`/`aria-label`。做无障碍整改时可以修正这些点，但属于 UI 语义变更，应同步检查样式 class 不丢。

## 4. 错误文案与持久化边界

- 固定文案与无障碍标签（逐字核对要点）：
  - 子导航：`会话工作台`、`知识库`、`自动化`、`质检报表`、`渠道设置`
  - 左栏：`客户会话`、`0 个待处理`、`筛选`、placeholder `搜索客户、订单号、会话`、队列页签 `待处理`/`AI 处理中`/`待人工`、空态 `<b>尚未接入客服渠道</b>` 与 `<small>后续可连接 Ozon、邮件、网站聊天及其他跨境平台。</small>`（符号 `◌`）
  - 折叠控件 label：`客户会话`（`PanelExpandRail` 展开按钮 `title`/`aria-label` 含 `展开客户会话`）
  - 中栏：`多语种 AI 客服`、`建议回复模式 · 人工确认后发送`、`安全模式`、`AI`、`客服功能框架已就绪`、`接入渠道后，客户原文会自动识别语言、生成中文工作译文，并以客户语言生成回复草稿。`、`AI 建议回复将在这里生成`、禁用按钮 `发送回复`
  - 右栏三节标题：`客户与订单上下文`、`AI 处理边界`、`知识与审计`（条目文案见第 2 节）。
- 错误处理与全局弹窗：
  - 本组件 **0 处错误 state、0 处 `failure`/`error` 渲染、0 处 `role="alert"`、0 处 `role="status"`**。不发起网络/IPC 请求，因此没有加载失败或超时错误 UI。
  - `window.alert` / `window.confirm` / `window.prompt`：**0 处**。没有任何按钮触发确认框。
  - 无 `menu.hq.support` 时通常被 `[profile]` effect 纠偏跳走；若未触发纠偏则只显示空 `<PageFrame>`（无任何错误文案）。
  - App 级 `{error && <div className="error">…}`（L2845）在采集浏览器 `<section>` 内，本页不可见；`MigrationBanner` 返回 `null`。
- 持久化与跨页保留边界（精确到 key）：
  - 本组件唯一持久化写入来自 `usePanelCollapse('support-conversations')`（`src/renderer/panel-collapse.tsx`）：
    - 写入 `localStorage`，key 为 **`app-panel-collapse:v1`**（常量 `STORAGE_KEY` 在 `panel-collapse.tsx` L6）。
    - 存储内容是 JSON 对象 map，写入本键时形如 `{"support-conversations":true|false}`（值语义按 hook 存储的 collapsed 布尔或对应字段序列化，读取时合并已有 JSON 其它键），异常被 `try/catch` 静默吞掉（隐私模式/配额满不报错）。
    - 小屏默认值 `SMALL_SCREEN_DEFAULT = window.innerWidth < 1280`（初次挂载无本地记录时的默认折叠判定）。
  - 会话搜索框 `.support-search` 的文字：
    - **只在 DOM input value 里**，不写 `localStorage`/`sessionStorage`/数据库。
    - 普通切页（`PageFrame` `display:none` 保活隐藏）→ **文字保留**；刷新应用或 `pageAllowed('ai-support')` 变 false 导致组件卸载 → **文字丢失**。
  - 其它持久化/内存项均来自 App 外壳：
    - `sessionStorage['yd:last-page'] = 'ai-support'`（L1509）；
    - 内存 `sectionMemory['ai-hq'] = 'ai-support'`（刷新即清）；
    - 全局进入本页调用 `window.desktop.browser.hide()`（`App.tsx` L1901–1903），隐藏原生浏览器视图（若本页无浏览器可见，调用幂等无副作用）。
