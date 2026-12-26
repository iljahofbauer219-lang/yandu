# 开发规则：AI总部 → 文章抓取

pageKey：`article-crawler`　对应文件：`docs/dev-rules/article-crawler.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：AI总部下的「文章抓取」工具页，`location.page === 'article-crawler'`，label `AI总部 → 文章抓取`。规则键 `article-crawler`（`src/shared/devRules.ts` `DIRECT_PAGE_RULE_PAGES['article-crawler'] = 'article-crawler'`，优先于 `subTab` 等映射）。
  - 与「系统管理 → 文章抓取」配置页区分：后者是 `page='system-admin'` + `subTab='crawler'`，经 `SYSTEM_ADMIN_TAB_RULE_PAGES['crawler']` 映射到 `system-admin-crawler`（规则文件 `docs/dev-rules/system-admin-crawler.md`，**仅作交叉引用，两页职责不同**）。
- 挂载锚点（`src/renderer/App.tsx` L2735 逐字）：
  `{alive('article-crawler')&&<PageFrame show={page==='article-crawler'}>{<ArticleCrawlerPanel active={page==='article-crawler'} browserFullscreen={browserFullscreen} onBrowserSurface={setBrowserSurface} onBack={()=>setPage('ai-hq')} />}</PageFrame>}`
  - 组件文件：`src/renderer/ArticleCrawlerPanel.tsx`（约 436 行，导出 `ArticleCrawlerPanel`）。props 定义于 L93：
    `{ active: boolean; onBack: () => void; browserFullscreen: boolean; onBrowserSurface: (next: BrowserSurface | null) => void }`
    其中 `onBrowserSurface` 由 App 传 `setBrowserSurface`（App 根 state，字面变量名 `onBrowserSurface` 出现在 L2735 挂载 props 中）。
  - 本页不在 `aiModuleNav`（L122–136）中 → L2732 通用栏目 IIFE `!current` 返回 `null`。
  - L2735 **不包 `pageAllowed`**（中间是大括号 `<...>` 直写 `{<ArticleCrawlerPanel .../>}`），与 `ai-support`/`feishu` 的 `{ pageAllowed(...) && ...}` 写法不同。
- 权限门禁精确口径（页面、入口卡、接口三层不一致）：
  - `'article-crawler'` **不在 `PAGE_PERM`**（`App.tsx` L1383–1406）→ `pageAllowed('article-crawler')` **恒为 `true`**。
  - 不在 `aiModuleNav` → `pageReachable('article-crawler')` 也**恒为 `true`**。本组件内部也不调用 `useSession()` 做权限检查。
  - 入口卡权限：`ai-hq` 里「文章抓取」卡用 `hasPermission(profile, 'menu.hq.crawler')`（精确子卡码），所在 `ai-hq` 页外层要 `canMenu('menu.hq')`。
  - 推论（三种角色场景）：
    - 只持 `menu.hq` 一级码、无 `menu.hq.crawler`（例如预设角色 `OPERATOR`，`server/src/modules/rbac/permissions.ts`）：侧栏可见「AI总部」并进 `ai-hq`，但看不到「文章抓取」卡；然而直接 `setPage('article-crawler')` 或刷新恢复 `yd:last-page='article-crawler'` 都能完整进入本页并执行启停 Docker/抓取/上传知识库操作。
    - 只持 `menu.hq.crawler` 卡码、无 `menu.hq` 一级码：`menu.hq.crawler` 属于 `menu.hq.cards`，`canMenu('menu.hq')` 因 `hasMenuAccess`（`menuPermissionTree.ts`）认二级卡为 true → 侧栏显示「AI总部」，进 `ai-hq` 也能看到「文章抓取」卡，可正常从 UI 进入本页。
    - 主进程 `article-crawler:*` IPC handler（`src/main/main.ts` L3189–3205）与 `kb:list`（L3175）**全部没有权限码/session/登录态校验**——`menu.hq.crawler` 只是 `ai-hq` 卡片显隐门禁，不是页面路由门禁，更不是接口门禁。
- 保活与可见性三层结构：
  - `'article-crawler'` 在 `KEEP_ALIVE_PAGES`（`src/renderer/pageKeepAlive.ts` L7；受 `pageKeepAlive.test.ts` 对 `{alive('article-crawler')` 与 `show={page==='article-crawler'}` 字面守卫约束）。
  - `alive('article-crawler')` 一旦 true 永不回 false（`App.tsx` L1428–1430）；`PageFrame` 切走只 `display:none` 隐藏并传 `PageVisibilityContext=false`；无 `pageAllowed` 内层卸载 → **组件永远不会因切页或权限变化而卸载（除非整个 App 卸载）**。
  - `ArticleCrawlerPanel` 自己接收 `active={page==='article-crawler'}` prop 来判断是否在前台，并按 `active` 启停轮询、显示原生视图、注册浏览器 surface。
  - 组件内 state 跨页保留：`status`、`articles`、`extractUrl`、`drawerOpen`、`kbList`、`selectedKb`、`importCategory`、`importedArticle`、`message`、`previewing`（预览弹窗虽渲染在普通 DOM 而非 `PagePortal`，切走时随保活祖先留在 `display:none` 容器里，`isVisibleInTree` 为 false 不触发 modal 抑制；**切回本页时若 `previewing` 非 null 预览弹窗会原样重新出现**）。

## 2. 流程框架与上下游衔接

- 上游入口（唯一 UI 卡片入口）：`ai-hq` 栏目首页（`App.tsx` L2732 `page==='ai-hq'` 分支，外层 `canMenu('menu.hq')`）第 13 张卡「文章抓取」：
  - 权限：`hasPermission(profile, 'menu.hq.crawler')`。
  - 点击：`setPage('article-crawler')`。卡片副标 `<small>NewsCrawler · 12 平台一键抓取</small>`。
  - 上游规则见 `docs/dev-rules/ai-hq-home.md`（规则键 `ai-hq-home`）。
  - 其它进入路径：侧栏「AI总部」栏目记忆（本页属 `'ai-hq'` 栏目，见下）与刷新恢复 `yd:last-page='article-crawler'`（`pageAllowed` 恒 true 所以必恢复）。
- 下游与离开本页路径：
  - 返回按钮：`ArticleCrawlerPanel` L295 `<button type="button" className="crawler-back" onClick={onBack}>← 返回 AI总部</button>` → `onBack` = `() => setPage('ai-hq')`（L2735 绑定）。
  - 外部原文链接：卡片 L399 `<a onClick={() => void window.desktop.system.openExternal(article.url)}>🔗 原文</a>`（**无 `href` 属性**，仅当 `article.url` 非空时渲染）→ 调系统默认外部浏览器打开，不在应用内嵌视图打开。
  - 无其它 `setPage` 跳转；页面里的提示文案写「请到「系统管理 → 文章抓取」配置安装路径」，但**提示条本身不可点击**，不会自动跳 `system-admin`。
- 侧栏高亮与栏目记忆：
  - `SECTION_MEMBER_PAGES['ai-hq']` 包含 `'article-crawler'`（`src/renderer/sectionMemory.ts`）→ `sectionOfPage('article-crawler') === 'ai-hq'` → 侧栏「AI总部」按钮（若 `canMenu('menu.hq')` 通过而渲染）带 `nav-active`。
  - 访问本页记录内存 `sectionMemory['ai-hq'] = 'article-crawler'`；点侧栏「AI总部」时 `pageAllowed('article-crawler')` 恒 true → **留在本页而不回 `ai-hq` 卡片首页**（返回 `ai-hq` 要用页面自己的 `← 返回 AI总部` 按钮或先切到其它栏目再回来）。
- 刷新恢复与浏览器表面联动：
  - `sessionStorage['yd:last-page'] = 'article-crawler'`（L1509）刷新恢复：`pageAllowed` 恒 true → 即使无 `menu.hq.crawler` 也会恢复本页（首帧 `'ie-browser'` `pageReachable` 通过的前提下）。
  - App 全局浏览器 effect（`App.tsx` L1897–1909）：L1900 白名单 `if (page === 'ebay' || page === 'ie-browser' || page === 'ebay-search-collect' || page === 'article-crawler') return` **包含 `article-crawler`** → 进入本页 App 外壳**既不主动 `browser.hide()` 也不 `browser.show()`**，把原生浏览器视图交给本组件自我管理。
  - 离开本页去其它普通页时（其它页不在白名单且非 `tasks`），由 App 全局 effect 统一调 `window.desktop.browser.hide()` 收起内嵌浏览器。
- 组件状态、轮询与数据刷新时机（`ArticleCrawlerPanel.tsx`）：
  - state 列表（L94–108 附近）：`status`（`CrawlerStatus | null`，初值 null）、`articles`（初值 `[]`）、`busy`（联合类型仅 `'start'|'stop'|'extract'|'import'|null`，**不含 `'open'`**）、`extractUrl`（`''`）、`drawerOpen`（`true`）、`kbList`（null）、`selectedKb`（`''`）、`importCategory`（默认 `'crawler'`）、`importedArticle`、`message`（`{tone:'info'|'success'|'danger', text:string} | null`，初值 null）、`previewing`（null）、`slotRef`。
  - 单一视图 + 可开关右侧抽屉（`.crawler-drawer`）+ 预览弹窗（`.crawler-preview-backdrop`），**没有 tab 页签状态**。组件**不订阅任何 IPC 事件推送**（`window.desktop.articleCrawler.on...` 无订阅）。
  - L136–143 effect（deps `[active, refreshStatus, refreshArticles, refreshKbs]`）：`if (!active) return` → 立即并发执行 `refreshStatus()`、`refreshArticles()`、`refreshKbs()`，并启动 **`setInterval(refreshStatus, 5000)`（5s 轮询，仅轮询 `status` 状态）**，cleanup `clearInterval`（组件保活下切走 `active` 变 false 触发 cleanup 停止轮询，切回重新立即拉取 + 重启定时器）。
    - `articles`（抓取记录列表）与 `kbList`（知识库下拉）**只在进入 `active=true` 时拉一次**，之后不会随 5s 定时器刷新——在 Web UI 里抓了新文章，必须手动点抽屉 `↻ 刷新` 或切走再切回本页才会出现在列表里。
    - 三个 refresh 的 `catch` 全部只 `console.warn`（前缀 `[article-crawler] status 失败：` / `list 失败：` / `kb.list 失败：`），**不设置 `message` 横幅**（后台状态/列表拉取失败界面静默）。
- 两条抓取路径与数据真值源：
  1. 内嵌 Web UI 路径：NewsCrawler 官方前端跑在原生 `WebContentsView`（platform `'web'`）中，由它自己向后端提交抓取，产物写进 `dataDir`（默认 `~/NewsCrawler/data`）。本面板只在用户点 `↻ 刷新` 或重进页面时通过 `article-crawler:list` 重新扫描磁盘目录。
  2. 顶部 URL 表单 `handleExtract`（L216–232）：
     - `e.preventDefault()`，`if (!extractUrl.trim()) return`（前端只查非空、**不查协议**），设 `busy='extract'` → `window.desktop.articleCrawler.extract(url)` → IPC `article-crawler:extract`（`main.ts` L3198–3201 校验 `/^https?:\/\//`，否则抛 `'请输入 http(s) 链接'`）→ `ArticleCrawlerService.extractByUrl`（L482–536）。
     - `extractByUrl`：`apiUrl = webUiUrl.replace(':3021', ':8000').replace(/\/$/, '')` —— **硬编码把 `:3021` 替换成 `:8000`**（如果用户在系统管理里把 `webUiUrl` 改成其它端口如 `http://localhost:3022`，`.replace(':3021', ':8000')` 不匹配原样保留，会把 `/extract` 请求发到 3022 端口的后端 API 路径导致失败）；常量 `DEFAULT_WEB_API_URL = 'http://localhost:8000'` 虽定义但未被引用。
     - 请求：`POST ${apiUrl}/extract`，body `{url, format:'both'}`，超时 60s，非 2xx 抛 `` `NewsCrawler 后端响应异常（HTTP ${resp.status}）` ``。
     - 落盘：写到 `path.join(dataDir, platform || 'unknown')/${safeSlug}.md`（`safeSlug` 把 `[\\/:*?"<>|]+` 替换为 `_` 并截断 80 字符），文件头 YAML front matter 含 `title/platform/url/author?/publish_time?/fetched_at`；返回给前端的 `article.content` **不含 front matter**。
     - 前端成功后：`message` 设 `tone:'success'` `` `已抓取：${article.title}` ``、清空 `extractUrl`、依次 `await refreshArticles(); await refreshStatus()`。
  - `listArticles` 扫描逻辑（`ArticleCrawlerService.ts` L381–442）：
    - `dataDir` 不存在 → 返回 `[]`；目录递归深度 `depth > 4` 停止，跳过 `.` 开头的隐藏文件/目录。
    - `.md` 用 `parseFrontMatter` 解析：`platform` 取 `meta.platform || meta.source || 父目录名 || 'unknown'`，`title` 取 `meta.title` → 正文首个 `# ` 标题行 → 文件名（去扩展名）。`.json` 文件解析 JSON 中 `texts` 数组并 `join('\n\n')`。
    - 单个文件解析失败只 `console.warn` 跳过，不中断整体列表；结果按 `publishTime` 降序排列。
    - 每条返回带 `content`（完整正文，用于预览）、`charCount`、`sizeBytes`、`filePath`、`fileName` 等。
    - **「12 平台」真相**：代码与组件里**没有任何 12 个平台的常量数组**——只有硬编码文案 `NewsCrawler · 12 平台`（Panel L297）和 `ai-hq` 卡片副标 `NewsCrawler · 12 平台一键抓取`。列表卡上的平台标签完全是动态的 `article.platform || 'unknown'`（来自 front matter、父目录名或 `'unknown'`）。禁止在规则、测试或新代码里编造固定 12 平台名称清单。
- MaxKB 同步链路（`ArticleCrawlerPanel` → `article-crawler:import` → `importToKnowledge`）：
  - 抽屉顶部选项：
    - `目标知识库` `<select>` 选项来自 `allKbs`（由 `kbList.agents` 映射 `{id: kb?.id||'', name: kb?.name||name}` 加上 `kbList.customs` 的 `{id, name}`，过滤空 `id`），通过 `kb.list()` 加载。默认首项 `<option value="">默认（运维/合规/选品 优先）</option>`。
    - `分类标签` `<input>` 默认值 `'crawler'`，placeholder `例如：crawler / news`。
  - 单篇上传 `handleImportOne`（L234–257）：
    - 先弹原生确认 `window.confirm(\`将「${truncate(article.title, 40)}」上传到知识库？\`)`（标题先截 40 字；取消直接 return）。
    - 调 IPC `article-crawler:import` 传 `{ kbId: selectedKb || undefined, filePaths: [article.filePath], category: importCategory.trim() || undefined }`。
    - 当前上传卡加 `importing` class 且按钮显示 `上传中…`；其它卡按钮因 `busy === 'import'` 也被禁用（但上传中样式只加在当前卡）。
  - 批量上传 `handleImportAll`（L259–279）：
    - `articles` 为空直接 return；先弹 `window.confirm(\`将 ${articles.length} 篇抓取记录全部上传到知识库？每篇间隔 2 秒，可能需要 ${articles.length * 2} 秒以上。\`)`（取消直接 return）。
    - **只发一次 IPC** `article-crawler:import` 传入全部 `filePaths`（主进程循环串行处理，不是每篇一次 IPC）。
    - 主进程入参校验（`main.ts` L3203）：`filePaths` 非数组或为空数组 → 抛 `'请选择至少一篇文章'`。
  - 主进程 `importToKnowledge`（`ArticleCrawlerService.ts` L449–479）：
    - 每次调用 `new MaxkbKnowledgeService()` 再 `await service.list()`。
    - 目标库解析：若传了 `kbId`，先在 `customs` 再在 `agents` 里找 `kb.id` 匹配的项；**若传入的 `kbId` 在列表里找不到，不报错而是静默回落到默认链**：`key === 'ops'` 的 agent → `'compliance'` agent → `'sourcing'` agent → 第一个有 `kb` 的 agent → `customs[0]`。若默认链也全空，抛 `'未找到可用的 MaxKB 知识库，请先在 MaxKB Web Console 创建或检查 .env.local MAXKB_KNOWLEDGE_DATASETS'`。返回的 `kbName` 是最终实际选中库的名字。
    - 逐文件循环调 `service.uploadDocs(targetKb.id, [filePath], input.category)`（把本地磁盘 `.md` 文件上传到 MaxKB，随后 `assignDocs` 写 `meta.category`）：
      - `category` 只写入 `doc.meta.category`（底层 `syncDocCategoryServer` 的 try/catch 会吞掉分类写入失败只 `console.warn`），**不会在 MaxKB 自动创建同名分类**，且分类打标失败**不计入 `failed`**。上传文件读取/POST 失败才算入 `failed`（记录 `{ filePath, error }`）。
      - **2 秒 sleep 在 `try` 内部、`uploadDocs` 成功之后**（L470–473）：失败的条目不会 sleep（连续快速失败），最后一条成功的也会先 sleep 满 2 秒再返回结果。
      - `okCount` / `uploaded.length` 统计的是 `uploadDocs` push 进 `uploaded` 的 **MaxKB 文档 ID 条数**（`uploadDocs` 对 MaxKB 返回数组里每个 `item.id` push 一次）——如果 MaxKB 把单个大 `.md` 拆成多个文档返回多个 id，`成功 X 篇` 的 X 可能大于实际上传的文件数。
      - **完全无幂等去重**：不查 sha256 哈希、不记录已上传 `filePath` 或 docId 映射、不写「已同步」标记——**重复点「同步到知识库」会在 MaxKB 里重复上传同一个文件产生重复文档**（与本仓 `KbGuardianService` 的哈希增量去重不同）。
      - 同步上传只读本地磁盘文件，**不检查 `isRunning`**（NewsCrawler 容器停着也能上传已落盘文件）。
- 内嵌原生浏览器视图 `'web'` 的挂载、几何与生命周期（本页最易踩坑的部分）：
  - `isRunning = status?.state === 'RUNNING'`。主进程 `status()`（`ArticleCrawlerService.ts` L288）是 `webUiReachable ? 'RUNNING' : 'STOPPED'` —— **只看 `webUiUrl`（默认 `http://localhost:3021`）HTTP 是否响应，不看 docker 容器内部状态，也不返回 `STARTING`/`START_FAILED`**（`STATUS_LABEL` 里 `STARTING:'启动中'`、`START_FAILED:'启动失败'` 在运行时永远用不上；徽章文字只在无 `status` 时显示 `'检测中'`，否则 `未启动`/`运行中`）。外部手工在终端跑起来的 NewsCrawler 只要 `:3021` 响应，本页就判定 `RUNNING` 且允许点「停止」（`docker compose down`）。
  - slot DOM（L350–360）：
    - `!isRunning`：`.crawler-viewer-empty`（标题 `<h3>NewsCrawler 尚未启动</h3>`、说明 `<p>点击上方「启动 NewsCrawler」后，内嵌浏览器将自动打开 <code>{status?.config.webUiUrl || 'http://localhost:3021'}</code>。</p>`、`<small>抓取记录会出现在右侧抽屉，可逐篇或批量同步到 MaxKB 知识库。</small>`）。
    - `isRunning`：`<div ref={slotRef} className="crawler-viewer-slot" />`——React 树里只有空占位 div，真正的 NewsCrawler 网页是主进程原生 `WebContentsView` 悬浮在该矩形上方（**不是 iframe**）。
  - 显示/定位 effect（L146–162，**deps 仅 `[active]`**，注意不含 `isRunning`）：
    - `active` 为 false 时直接 return（并执行上次 cleanup：`ResizeObserver.disconnect()` 与移除 `resize` 监听，**cleanup 里不调 `browser.hide()`**）。
    - `active` 为 true 时：
      - `updateBounds`：读 `slotRef.current.getBoundingClientRect()`，**仅当 `rect.width > 0` 才调 `window.desktop.browser.setBounds({...})`**（注释明确避免上报隐藏状态的 0 宽矩形，主进程 `setBounds` 也会把宽度最小钳到 320、高度最小钳到 240）；
      - `void window.desktop.browser.show('web')`（**无条件调用且不 `.catch`**，即使当前 `!isRunning` 没渲染 `slotRef` 占位 div 也会先调 `show('web')`，由主进程/下次 geometry 更新对齐）；
      - 注册 `ResizeObserver`（观察 `slotRef.current` 或父容器）和 window `resize` 事件监听。
  - 浏览器表面与顶栏全屏联动：
    - L164 `useBrowserSurfaceRegistration(active ? 'crawler' : null, onBrowserSurface)`：通过 `onBrowserSurface`（即 App 的 `setBrowserSurface`）向 App 上报当前激活的原生浏览器表面 id 为 `'crawler'`（离开本页 `active` 变 false 时上报 `null`）。
    - App 顶栏 `BrowserFullscreenToggle`（`App.tsx` L2668，按钮文案 `全屏` / `退出全屏`）只在 `browserSurface` 非空时显示；`browserSurface` 变回 `null` 时 App 自动把 `browserFullscreen` 重置为 false（L1649 附近）。
    - `browserFullscreen` 经 prop 传回本组件：L165 `useBrowserFullscreenBounds(slotRef, active, browserFullscreen)` 负责全屏切换后重新上报 bounds；根节点 class 变为 `crawler-page` 或 `crawler-page app-browser-fullscreen`（L292）。
  - 自动导航 effect（L168–173，deps `[active, status?.webUiReachable, status?.config.webUiUrl]`）：当 `active && webUiReachable` 时调 `window.desktop.browser.navigate('web', webUiUrl)`（`.catch(() => undefined)` 吞错）。主进程 `BrowserWorkspace.navigate` 会自动补 `https://` 前缀，`platform === 'web'` 的 `isAllowedUrl` 恒 true，并操作 `'web'` 平台 `activeTabId` 对应的页签。
  - 卸载隐藏 effect（L176）：`useEffect(() => () => { void window.desktop.browser.hide() }, [])` —— **只在组件卸载时执行一次**。由于本组件保活常驻，切页时它根本不卸载，真正让浏览器隐藏的是 App 全局 L1901–1903 `if (page !== 'tasks') browser.hide()`。若未来有人把本页移出保活或改 L1900 白名单，必须重新核对这条链路。
  - 共享 `'web'` 平台页签池：`platform: 'web'` 是**通用共享分区**（`partition: 'persist:web-general'`），与货盘采集/跨境导航等使用 `'web'` 的页面共享浏览器会话和页签，并非文章抓取独占。`show('web')` 不传 `tabId` 时复用/创建未指定 tabId 的 `'web'` 活动页签并更新 `activeTabId`，因此 `navigate('web', webUiUrl)` 有可能作用到共享 `'web'` 的当前活动页签上——修改时不要假设 `'web'` 有专属独立分区。
  - 原生视图附着与弹窗抑制（`modalSuppression`）：
    - `attachView` 必须同时满足 `modalSuppressionIds.size === 0 && browserVisible && rendererAllowsBrowser`。
    - 预览弹窗外层 `.crawler-preview-backdrop`（L418）含 `-backdrop` class，命中 `MODAL_SELECTOR = '[role="dialog"], [aria-modal="true"], [class*="-backdrop"]'`（尽管内层 `.crawler-preview-modal` 没有 `role="dialog"`，`titlebar-menu-backdrop` 才被排除）→ **打开预览弹窗会自动把原生 `WebContentsView` 从窗口摘除**（记下 `modalPreAttachedView`）；关闭预览弹窗、`modalSuppressionIds` 清空后，在 `!cancelled` 且视图未销毁等条件下自动恢复附着。
    - `window.confirm` 是原生同步对话框，不触发 DOM `modalSuppression`（不会触发原生视图摘除/恢复循环）。

## 3. 硬门禁与禁止事项

- 权限门禁边界不可臆造：
  - 不要把 L2735 改写成 `{pageAllowed('article-crawler')&&...}` 或把 `PAGE_PERM` 加上 `'article-crawler'` 当成「修复安全漏洞」顺手提交——那会把目前能经 `yd:last-page` 直达本页的存量行为改掉。若要收紧为 `menu.hq.crawler` 路由级门禁，须先与用户确认并同步 `pageReachable`/刷新恢复/侧栏记忆逻辑。
  - 也不要在文档或测试里声称 `article-crawler:*` IPC 有后端鉴权（`main.ts` L3189–3205 无权限检查）。
- `busy` 与各按钮禁用精确条件（不得凭直觉改）：
  - `canStart = status?.dockerAvailable && status?.dockerComposeAvailable && status?.installPathValid`（L290，类型 `boolean | undefined`）。
  - 启动按钮（L314）：`disabled={busy === 'start' || canStart === false}` —— **当 `status` 还是 `null`（首帧检测中，`canStart === undefined`）时启动按钮是可点击的**（点击后由主进程 `start()` 抛错，或成功触发启动）。这与 `SystemAdmin.tsx` L450 的 `canStart = !!status?.dockerAvailable && ...`（null 时禁用）不同，不要混为一谈。
  - 停止按钮（L317）：`disabled={busy === 'stop' || !isRunning}`（busy 文案 `停止中…`）。
  - `📁 打开安装目录`：`disabled={!status?.installPathValid}`（`installPathValid` 检查的是 `docker-compose.yml` 文件存在，Service L283）；`openInstallDir`（Service L367）本身只查目录存在并调 `shell.openPath`，**未 await 也未检查返回的错误码字符串，且不设置 `busy`**（`busy` 无 `'open'` 值）。
  - `📂 打开数据目录`：`disabled={!status?.dataDirValid}`（同样不设 `busy`）。
  - 立即抓取提交按钮（L334）：`disabled={busy === 'extract' || !isRunning || !extractUrl.trim()}`；`handleExtract` 内也只判 `!extractUrl.trim()`。协议 `http(s)` 只在主进程 IPC handler 校验，**且主进程 `article-crawler:extract` handler 不检查 `isRunning`**（只是非运行态 UI 按钮禁用，手工调 IPC 或绕过按钮可在未启动时报网络 fetch 错）。
  - 同步按钮：批量按钮 `disabled={busy === 'import' || articles.length === 0}`（L381）；单卡同步按钮 `disabled={busy === 'import'}`（L405）——**都不校验 `selectedKb` 是否非空（空选走默认库链），也都不校验 `isRunning`**。
- Docker 子进程门禁与已知怪癖（`ArticleCrawlerService.ts`）：
  - `resolveCommand`（L138–163）：查绝对路径/`which`（Windows `where`）后，再扫 `knownExtraBinDirs`（`~/.local/bin`、`~/.orbstack/bin`、`/opt/homebrew/bin`、`/usr/local/bin`、`/Applications/Docker.app/Contents/Resources/bin`、`/Applications/OrbStack.app/Contents/Resources/bin`）。`buildAugmentedPath()` 把这些目录加进子进程 `PATH`。
  - `isDockerComposeInstalled`（L180–193）：先试 `docker compose version`（超时 5000ms，stdout 需匹配 `/Docker Compose version/`），失败则回退 `resolveCommand('docker-compose')` 返回 v1 二进制路径。
    - **已知 bug 口径**：当回退到 v1 `docker-compose` 二进制时，`dockerPath` 是 `docker-compose` 可执行文件路径，而 `start()`/`stop()` 仍然给它传 `['compose', 'up', '-d']` / `['compose', 'down']` —— 会执行成 `docker-compose compose up -d` 而失败。改这块时要先确认修复方向（改成 `['up','-d']`）并告知用户。
  - `start()`（L309–344）：
    - 前置同步抛错依次：`未找到 docker-compose.yml：${installPath}` → `'未检测到 docker 命令，请先安装 Docker Desktop 或 OrbStack'` → `'未检测到 docker compose 子命令'` → `'无法定位 docker 可执行文件路径'`。
    - 执行 `spawn(dockerPath, ['compose','up','-d'], { cwd: installPath, env: {...process.env, COMPOSE_PROJECT_NAME: 'newscrawler', PATH: augmented}, stdio: 'pipe' })`；总超时 `90_000`ms（`DOCKER_START_TIMEOUT_MS`）到时 `SIGKILL` 并 reject `` `NewsCrawler 启动超时（>90s）` ``；非零退出码 reject `` `docker compose up -d 退出码 ${code}：${stderr.slice(-500)}` ``。
    - spawn 成功后最多轮询 30 次 × 1s `webUiReachable`；**30s 后 Web UI 仍不可达也不 throw**，只返回 `this.status()`（此时 `state` 仍是 `'STOPPED'`）→ 前端显示 `tone:'info'` 的 info 色横幅而非红色报错。
  - `stop()`（L346–363）：缺 `docker-compose.yml` 抛 `未找到 docker-compose.yml：...`；找不到 `dockerPath` 只 `console.warn` 后返回 `status()`；`execFileAsync(dockerPath, ['compose','down'], { timeout: 30_000 })` 失败被 catch 吞掉只 `console.warn`，照常返回 `status()`（若 Web UI 仍可访问，`state` 还会是 `'RUNNING'`）。
  - `autoStart` 是**未接线配置**：`saveConfig` 保存它、`SystemAdmin` 有勾选框「应用启动时自动拉起 NewsCrawler」，但 `src/main` **没有任何代码读取 `autoStart` 去自动 `start()`**——`main.ts` L373–374 启动时只调 `articleCrawlerService.load()`（读 JSON 配置）。禁止在规则里写「重启应用会自动启动 NewsCrawler 容器」。
- 原生视图与 HTML 安全禁止事项：
  - 保留 `updateBounds` 的 `rect.width > 0` 判断（防止把隐藏/0 宽 rect 上报导致视图缩错）；`show('web')`/`setBounds` 的 Promise 未 `.catch` 属现状，改动时不要引入未处理 rejection 或删掉 `ResizeObserver`/`resize` 清理。
  - 卡片「原文」`<a onClick={() => void window.desktop.system.openExternal(article.url)}>` 无 `href` 且跳外部系统浏览器；预览弹窗正文用 `<pre className="crawler-preview-body">{previewing.content}</pre>` 纯文本渲染——**严禁改成 `dangerouslySetInnerHTML` 渲染抓取回来的网页 Markdown/HTML**（防 XSS 打进 Electron 渲染层）。
  - 同步到知识库前必须先弹 `window.confirm` 让用户确认目标范围；不要在未确认情况下自动批量上传磁盘文件。

## 4. 错误文案与持久化边界

- 与 `system-admin-crawler.md` 交叉引用时的已知文档偏差（以源码为准，本文不修改对方文件）：
  - `docs/dev-rules/system-admin-crawler.md` 中有 4 处与当前源码不符（阅读或交叉引用时不要继承）：①称状态经 `STARTING → RUNNING/START_FAILED` 流转（源码 `Service` L288 只产 `RUNNING`/`STOPPED`）；②称展示消息前剥离 Electron IPC 包装前缀（`SystemAdmin.tsx` L394/407/... 与 `ArticleCrawlerPanel.tsx` 全部直接拼 `err.message`，未调 `readableError`）；③暗示 `autoStart` 重启会自动拉起服务（`main.ts` L374 只 `load()`）；④把启动失败描述为写入 `state='START_FAILED'` 的 `message`（实际是 throw 后被前端 catch 拼 `启动失败：` 前缀）。
  - `SystemAdmin` 挂载在 `App.tsx` L2748（`alive('system-admin')` + `PageFrame` + `pageAllowed('system-admin')`），`PAGE_PERM['system-admin']='menu.hq.admin'` 但 `pageAllowed` L1411 对 `p==='system-admin'` 特判恒 true；真正的分流在 `SystemAdmin.tsx` L531–535 `isAdmin = hasPermission(profile,'menu.hq.admin')`（非管理员渲染 `PersonalSelfService` 改密码页），管理员 `AdminConsole` 内 state `tab`（L587 默认 `'members'`，`文章抓取` tab 在 L765 渲染 `<CrawlerConfigTab />`），并通过 `onDevRuleTabChange(tab)` 把 `tab` 上报给 App 的 `systemAdminRuleTab` 作为 `resolveDevRuleKey` 的 `subTab`。
  - `CrawlerConfigTab`（`SystemAdmin.tsx` L378–527）与 `ArticleCrawlerPanel` 的差异：前者有 `installPath`/`webUiUrl`/`autoStart` 表单草稿 + `保存配置`（busy `保存中…`，成功 `已保存配置`）+ `📁 选择目录`（原生对话框 title `选择 NewsCrawler 安装目录`，选中即 `saveConfig` 并联动 `dataDir`）+ 4 格环境指标（`Docker ✓ 可用/✗ 不可用`、`docker compose`、`docker-compose.yml`、`Web UI ✓ 响应中/○ 离线`）；**不渲染内嵌浏览器、不调 `browser.show`、不拉文章列表和 `kb.list`、不传 MaxKB、无 5s 轮询**（只挂载时 `refresh()` 一次）。本页 `article-crawler` **没有配置编辑表单**，只展示路径与 warning Notice 指引去系统管理配置。
- 本页全部可见文案（Panel L292–436，按 DOM 顺序）：
  - 返回按钮：`← 返回 AI总部`
  - 标题：`<h2>文章抓取 <small>NewsCrawler · 12 平台</small></h2>`，副标 `<p>Docker 一键启停 · 内嵌 Web UI · 同步到 MaxKB 知识库</p>`
  - 状态徽章 `.crawler-state-tag`：`<i className={isRunning?'pulse':''}/>` + 文字（`!status` 时 `检测中`，否则 `STATUS_LABEL`：`未启动`/`运行中`；`启动中`/`启动失败` 映射存在但不会由后端 state 触发）；右侧说明 `.crawler-state-msg` `title={stateText}`、可见文字 `truncate(stateText, 60)`（`stateText = status?.message || '正在检测服务状态…'`，超 60 字截断加 `…`）。
  - 操作结果横幅（L310）：`{message && <div className={\`crawler-banner crawler-banner-${message.tone}\`} role="status">{message.text}</div>}` —— **注意包括 `tone==='danger'` 的错误横幅 `role` 也是 `"status"`，不是 `"alert"`**！写测试查 `role="alert"` 找不到操作失败横幅（`role="alert"` 只属于下面三条环境 warning Notice）。
  - 工具栏按钮：`▶ 启动 NewsCrawler`（busy `启动中…`）、`■ 停止`（busy `停止中…`）、`📁 打开安装目录`、`📂 打开数据目录`、抽屉开关 `隐藏抓取记录` / `显示抓取记录（${articles.length}）`（括号是全角 `（）`）。
  - 抓取表单：input `aria-label="待抓取文章 URL"`、placeholder `粘贴文章 URL，触发 NewsCrawler 后端抓取`；提交按钮 `＋ 立即抓取`（busy `抓取中…`）。
  - 三条 warning 提示（`<Notice tone="warning" role="alert">`，DOM `<div class="crawler-notice crawler-notice-warning" role="alert">`）：
    1. 条件 `!status?.dockerAvailable`（**`status` 为 null 的首帧也满足**）：`未检测到 docker 命令，请先安装 Docker Desktop`
    2. 条件 `status?.dockerAvailable && !status?.dockerComposeAvailable`：`未检测到 docker compose 子命令，请升级到 Docker Desktop 4.x+`
    3. 条件 `status?.dockerAvailable && status?.dockerComposeAvailable && !status?.installPathValid`：`` 未找到 docker-compose.yml：{status?.config.installPath}。请到「系统管理 → 文章抓取」配置安装路径或先克隆 NewsCrawler 仓库。 ``（句末有句号 `。`，分隔用冒号 `：`）
  - 抽屉（`aside.crawler-drawer`）：
    - `<h3>抓取记录 <small>共 {articles.length} 篇</small></h3>`，按钮 `↻ 刷新`；`目标知识库` select（默认项 `默认（运维/合规/选品 优先）`）；`分类标签` input（placeholder `例如：crawler / news`）；批量按钮 `批量同步到知识库`（busy `上传中…`）。
    - 列表空态（L387）：`尚无抓取记录。先在 Web UI 完成一次抓取，或在顶部粘贴 URL 触发。`
    - 文章卡（`article.crawler-article-card`）：平台标签 class `crawler-platform-${article.platform}` 文本 `article.platform || 'unknown'`；标题 `<b title={article.title}>{truncate(article.title, 40)}</b>`；meta 行（可选）`👤 {truncate(article.author, 18)}`、`🕐 {formatTime(article.publishTime)}`（`toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})`）、必有 `📦 {formatBytes(article.sizeBytes)} · {article.charCount} 字`；有 url 时 `🔗 原文`；操作按钮 **`👁 预览`**（L401，注意文件头旧注释写的「查看 Markdown」不是实际文案）和 `↥ 同步到知识库`（busy 或本卡上传中 `上传中…`）。
  - 预览弹窗（L417–430）：`<div className="crawler-preview-backdrop" onClick={() => setPreviewing(null)}>` 点遮罩关闭；内层 `<div className="crawler-preview-modal" onClick={e => e.stopPropagation()}>` 阻止冒泡；header 含 `<b>{previewing.title}</b>`、`<small>{previewing.platform} · {formatBytes(previewing.sizeBytes)} · {previewing.fileName}</small>`、关闭按钮 `<button type="button" onClick={() => setPreviewing(null)}>×</button>`；正文 `<pre className="crawler-preview-body">{previewing.content}</pre>`。**无 `role="dialog"`、无 Esc 键关闭监听**。组件内 `Notice` 辅助组件（L434–436）为 `<div className={\`crawler-notice crawler-notice-${tone}\`} role={role}>`。
- `window.confirm` / `alert` / `prompt` 精确清单：
  - `window.confirm` 共 2 处（取消均直接 return，不改 `busy`/`message`）：
    - 单篇：`` 将「${truncate(article.title, 40)}」上传到知识库？ ``
    - 批量：`` 将 ${articles.length} 篇抓取记录全部上传到知识库？每篇间隔 2 秒，可能需要 ${articles.length * 2} 秒以上。 ``
  - `window.alert`：**0 处**；`window.prompt`：**0 处**。
- 主进程 `status().message` 四档原文（Service L289–295）：
  - `webUiReachable`：`` NewsCrawler Web UI 已在 ${webUiUrl} 响应 ``
  - 否则无 docker：`未检测到 docker 命令，请先安装 Docker Desktop`（无 OrbStack 后缀，注意与 `start()` 抛错文案不同）
  - 否则 `!installPathValid`：`` 未找到 ${path.join(installPath, 'docker-compose.yml')}；请在系统管理 → 文章抓取 中配置安装路径或克隆仓库 ``（中文分号 `；` 分隔，与上方第 3 条 warning Notice 的冒号句式不同）
  - 否则：`NewsCrawler 尚未启动`
- 面板 `message` 横幅文案模板（tone 与前缀逐字）：
  - 启动成功：`tone: s.webUiReachable ? 'success' : 'info'`，`text: s.message`；启动抛错：`tone:'danger'`，`` `启动失败：${err.message}` ``。
  - 停止返回：`tone:'info'`（即使停止失败被吞导致 Web UI 仍可达也是 info），`text: s.message`；停止抛错：`tone:'danger'`，`` `停止失败：${err.message}` ``。
  - 打开安装/数据目录失败：`tone:'danger'`，`text: err.message`（**不加「打开失败：」前缀**）。
  - 抓取成功：`tone:'success'`，`` `已抓取：${article.title}` ``；抓取失败：`tone:'danger'`，`` `抓取失败：${err.message}` ``。
  - 单篇上传结果：`tone: failCount === 0 ? 'success' : 'danger'`，`` `上传到「${result.kbName}」：成功 ${okCount} 篇，失败 ${failCount} 篇${failCount ? `（${result.failed[0].error}）` : ''}` ``（只附第一条失败原因）；IPC 整体抛错：`tone:'danger'`，`` `上传失败：${...}` ``。
  - 批量上传结果：`tone: result.failed.length === 0 ? 'success' : 'danger'`，`` `批量上传到「${result.kbName}」：成功 ${result.uploaded.length} 篇，失败 ${result.failed.length} 篇` ``（**不附失败原因**）；IPC 抛错：`` `批量上传失败：${...}` ``。
  - **Electron IPC 错误前缀未剥离**：所有 `err.message` 原样包含 `Error invoking remote method '<channel>': Error: ...`。例如非 http 链接提交后 UI 实际显示 `抓取失败：Error invoking remote method 'article-crawler:extract': Error: 请输入 http(s) 链接`。断言测试应匹配包含子串而非整串全等。
- 持久化位置清单（区分文件、SQLite、storage）：
  - 渲染层 `ArticleCrawlerPanel.tsx`：**0 处直接读写 `localStorage` 或 `sessionStorage`**。
  - App 外壳写入：`sessionStorage['yd:last-page'] = 'article-crawler'`（`App.tsx` L1508–1510，`LAST_PAGE_KEY` L1307）；内存 `sectionMemory['ai-hq'] = 'article-crawler'`（刷新即清）。
  - 主进程配置文件：真实路径为 **`path.join(app.getPath('userData'), 'article-crawler-state.json')`**（`ArticleCrawlerService.ts` L75–78；文件头注释写的 `~/.yandu/article-crawler-state.json` 是错误旧注释，不要采信），内容为 `{ config: { installPath, webUiUrl, dataDir, autoStart } }`（`JSON.stringify(payload, null, 2)` 落盘；读取解析失败回默认；`load` 用 `{...defaultConfig(), ...state.config}` 合并）。
  - 默认配置（L71–97）：`installPath = path.join(os.homedir(), 'NewsCrawler')`、`webUiUrl = 'http://localhost:3021'`、`dataDir = path.join(installPath, 'data')`、`autoStart = false`。`saveConfig` 仅 `.trim()`，空串回退旧值（`input.xxx?.trim() || this.config.xxx`），**不校验路径或 URL 合法性**；显式改 `installPath` 而未传 `dataDir` 时会联动重算默认 `dataDir`。
  - 抓取产物：落盘在 `dataDir`（默认 `~/NewsCrawler/data/<platform>/<slug>.md` 以及 Web UI 产生的 `.json`），**不进应用 SQLite 数据库、不进渲染层 storage**；面板的 `articles` state 只是磁盘扫描快照。
  - 上传到 MaxKB 的文档：存在 MaxKB 远端服务（`MAXKB_KNOWLEDGE_DATASETS` / `MAXKB_BASE_URL`），本地无已上传记录表（故无去重）。
  - 本页也不渲染 App 的 `{error && <div className="error">…}`（L2845 在采集浏览器 `<section>` 内）；页面错误只走上述 `crawler-banner`（`role="status"`）、`crawler-notice` 或静默 `console.warn`。

## 5. 行号锚点与交叉引用勘误

- 适用场景：阅读或交叉引用本文件 §§1–4 与 `docs/dev-rules/system-admin-crawler.md` 中的硬编码行号、IPC 错误前缀及 `state`/`autoStart` 口径时。
- 必须：引用行号一律以本节勘误表为准替代旧号——`App.tsx` `L2735`→`L2751`、`L122–136`→`L125–139`、`L2732`→`L2748`、`L1383–1406`→`L1386–1410`、`L1428–1430`→`L1434`、`L1508–1510`/`L1509`→`L1524–1526`、`L1307`→`L1310`、`L1897–1909`→`L1913–1925`（白名单 `L1900`→`L1916`、隐藏 `L1901–1903`→`L1917–1919`）、`L2668`→`L2684`、`L1649`→`L1665`、`L2845`→`L2861`；`SystemAdmin` 挂载 `App.tsx L2748`→`L2764`，`pageAllowed` 特判 `L1411`→`L1411–1415`；`SystemAdmin.tsx` `L450`→`L485`、`L531–535`→`L566–570`、`L587`→`L622`、`L765`→`L814`、`L378–527`→`L400–562`。定位锚点以字面表达式（如 `{alive('article-crawler')`）为准，行号仅作索引。
- 必须：本节取代 §4 L145 ② 中关于 `SystemAdmin.tsx` 的描述——`CrawlerConfigTab` 错误提示已统一经 `crawlerErrorDetail` 调 `unwrapIpcError`（`src/shared/desktopErrorText.ts` L18–26）剥离 `Error invoking remote method` 与 `Error:` 前缀，符合 `system-admin-crawler.md` §4 剥离要求；本页 `ArticleCrawlerPanel.tsx` 仍不剥离前缀（§4 L175–181 不变）。
- 必须：交叉引用 `system-admin-crawler.md` 的 `STARTING`/`START_FAILED` 状态流转与 `state='START_FAILED'` 失败文案时以源码 `ArticleCrawlerService.ts` L288（`status()` 只返回 `RUNNING`/`STOPPED`）为准，启动失败实际走 throw 后前端 `catch` 拼 `启动失败：` 前缀；`autoStart` 仅保存到配置文件（`main.ts` L374 启动仅 `load()`、L3193 保存入参），主进程未接线自动拉起。
- 不得：借本节勘误修改本页权限非门禁、`busy`/`disabled` 公式、面板 `err.message` 原样展示或未剥离前缀口径；不得直接改动 `docs/dev-rules/system-admin-crawler.md` 或 `ArticleCrawlerPanel.tsx` 代码（`本文不修改对方文件` 原则不变）。

## 6. Compose v1/v2 参数分流与旧已知 bug 口径废止

- 适用场景：`ArticleCrawlerService` 的 `isDockerComposeInstalled`、`start()` 与 `stop()` 组装 docker/compose 子进程参数时，以及阅读 §3 L130/L133/L135 的旧命令写法时。
- 必须：`isDockerComposeInstalled()` 返回 `{ available, dockerPath, isV1 }`，其中 `isV1` 严格等于 `legacyPath !== null`（仅当 `docker compose version` 失败并回退定位到 v1 `docker-compose` 二进制时为 `true`）；`start()` 按 `isV1` 传 `['up', '-d']`（v1）或 `['compose', 'up', '-d']`（v2），`stop()` 按 `isV1` 传 `['down']`（v1）或 `['compose', 'down']`（v2）。
- 必须：本节取代 §3 L130「已知 bug 口径」（v1 多传 `compose` 子命令已于提交 `50f21b2c` 修复），并作为 §3 L133 `spawn`、L135 `execFileAsync` 参数列表在 v1 回退场景下的例外说明；§3 L133/L135 中的 `['compose', ...]` 仅对应 v2 分支。
- 不得：改变 `neither`（v2/v1 均不可用）时 `isV1 === false` 的既有回落行为（`start()` 仍在原 `未检测到 docker compose 子命令` 门禁抛错、`stop()` 仍对 `dockerPath` 走 `['compose', 'down']` 并吞错 `console.warn`）；不得借分流改动既有抛错文案、超时时间、`status()` 判定或面板展示口径。

## 7. 抓取产物解析与上传字段勘误及 front matter 落盘回读修复

- 适用场景：`ArticleCrawlerService` 的 `listArticles`/`parseFrontMatter`/`deriveTitle` 扫描解析、`importToKnowledge` 入参与返回结构、`extractByUrl` 落盘与回读一致性及路径安全，以及阅读或交叉引用 §2 L62、L64–66、L82、L85–87 与 §5 L194 旧口径时。
- 必须（行号与字段口径勘误替代）：
  - 本节替代 §5 L194 中 `SystemAdmin.tsx` 的五处映射，更正为：外层权限/渲染分流相关锚点 `L450`→`L490`（`canStart`）、`L531–535`→`L571–575`（`export default function SystemAdmin` 分流段，`isAdmin` 在 `L573`）、`L587`→`L627`（`const [tab, setTab] = useState<AdminTab>('members')`）、`L765`→`L819`（`{tab === 'crawler' && <CrawlerConfigTab />}`）、`L378–527`→`L400–567`（`CrawlerConfigTab` 组件整体范围）。`App.tsx` 各映射（`L2751`、`L125–139`、`L1386–1410`、`L1434`、`L1524–1526`、`L1310`、`L1913–1925` 及白名单 `L1916`、`L2684`、`L1665`、`L2861`、`SystemAdmin` 挂载 `L2764`、`pageAllowed` `L1411–1415`）经复核仍准确，继续按 §5 执行。
  - 本节替代 §2 L64–66 的扫描与字段简化描述（方法行号随本轮新增模块级辅助函数整体后移 11 行，`listArticles` 现为 `L392–453`）：`dataDir` 不存在返回 `[]`；`walk(dir, depth)` 根调用 `depth = 0`，`depth > 4` 停止递归（`L397`）；`readdir` 失败静默返回；**目录分支在隐藏名判断之前**（`entry.isDirectory()` 先递归 `depth + 1` 并 `continue`），因此只跳过 `.` 开头的文件（`L404` `entry.name.startsWith('.')`），**`.` 开头的隐藏目录仍会被递归扫描**（更正 L65「跳过 `.` 开头的隐藏文件/目录」）。单文件读取/解析失败 `console.warn` 跳过，结果按 `(b.publishTime || '').localeCompare(a.publishTime || '')` 降序（`L451`）。
  - `.md` 与 `.json` 字段来源必须分开引用（更正 L66 一笔带过）：`.md` 的 `platform = meta.platform || meta.source || path.basename(path.dirname(full)) || 'unknown'`（`L414`；**直接在 `dataDir` 根目录下的 `.md` 其父目录名是 `dataDir` 的目录名而非 `'unknown'`**），`title` 由 `deriveTitle`（`L237–242`）取 `meta.title` → 正文首个 `line.trim().startsWith('#')` 的行经 `replace(/^#+\s*/, '').trim()`（**匹配任意 `#` 起始行，不限于 `# `**）→ 去 `.md` 扩展名的文件名，`url = meta.url || meta.source_url || ''`、`author = meta.author || meta.author_name || ''`、`publishTime = meta.publish_time || meta.published || ''`；`.json` 的 `meta = parsed.meta_info`（仅对象时），`body = texts.filter(string).join('\n\n')`，`platform = parsed.platform`（string）→ `meta.platform`（string）→ `'unknown'`（**不回落父目录名**，`L434`），`title` 取 `parsed.title`（string）否则去 `.json` 文件名（**不取 `meta.title` 也不取正文 `#` 标题**），`url = parsed.news_url || ''`、`author = meta.author_name || ''`、`publishTime = meta.publish_time || ''`。
  - `parseFrontMatter`（`L223–235`）是简化键值解析而非完整 YAML 解析，口径为：字节 0 必须是 `---`（带 UTF-8 BOM 即 `startsWith('---')` 失败，整文件按无 front matter 处理），结束位置取 `raw.indexOf('\n---', 3)`（找不到则 `meta = {}`、`body = raw`），`head = raw.slice(3, end).trim()`，`body = raw.slice(end + 4).replace(/^\r?\n/, '')`（去掉闭合 `---` 后的一个换行）；逐行匹配 `/^([A-Za-z0-9_\-]+)\s*:\s*(.*)$/`（键名仅限 `[A-Za-z0-9_-]+`），值处理为剥外层成对双引号并在其中配对还原 `\"`→`"`、`\\`→`\` 后再 `.trim()`（正则 `m[2].replace(/^"(.*)"$/, (_full, inner) => inner.replace(/\\(["\\])/g, '$1')).trim()`；**单引号不剥除、行内注释不剥离、多行块标量不支持**；不含 `\"`/`\\` 的旧值输出与旧实现逐字一致，如 `C:\Users` 的单反斜杠原样保留）。
  - 本节替代 §2 L62 落盘路径与 front matter 拼接旧述及 L82、L85–87 对应行号与字段名（`importToKnowledge` 现为 `L460–490`）：服务自身 `L462` 也有 `if (!input.filePaths?.length) throw new Error('请选择至少一篇文章')`；`uploaded` 元素为 `{ fileName, docId }`（`fileName` 取 `path.basename(filePath)`），`failed` 元素为 **`{ fileName, error }`**（`L486` 实际键名是 `fileName` 而非 L86 写的 `filePath`）；打标完整调用链为 `importToKnowledge` 逐文件调 `service.uploadDocs(targetKb.id, [filePath], input.category)`（`L481`）→ `MaxkbKnowledgeService.uploadDocs`（`L304–315`）收集本批全部 docId 后若 `uploadedIds.length && category` 调一次 `assignDocs(kbId, uploadedIds, category)`（`L408–413`）→ `assignDocs` 逐 id `await syncDocCategoryServer`（`L174–187`），后者内部 `try/catch` 吞错只 `console.warn`（故分类失败不计入 `failed` 且不会在 MaxKB 建同名分类的结论不变）；2 秒 sleep 位置现为 `L484`（成功分支末尾，最后一条成功也 sleep，失败不 sleep）。`main.ts` 启动只 `articleCrawlerService.load()` 等其余 §1–§4 未冲突条款不变。
- 必须（`extractByUrl` front matter 单行化转义与落盘回读一致，`extractByUrl` 现为 `L493–547`）：
  - 写入 front matter 的字符串值（`title`、`platform`、`url`、可选 `author`、可选 `publish_time`）必须统一经 `yamlDoubleQuoted`（`L212–215`）处理：先把所有控制空白字符 `/[\u0000-\u001f\u007f]+/g`（含 `\r`、`\n`、`\t` 等）压成单个空格并 `.trim()` 保证单行（杜绝值内 `\n---` 被误判为 front matter 结束符导致正文截断或字段串行），再按 YAML 双引号标量成对转义 `\`→`\\`、`"`→`\"` 并包外层 `"..."`；`fetched_at` 为 ISO 时间字符串保持 `"..."` 直写；front matter 键顺序固定 `title/platform/url/author?/publish_time?/fetched_at`，数组末尾仍带 `''` 经 `.filter(Boolean).join('\n')` 使闭合 `---` 后单换行直接接 `content`，保证 `listArticles` 回读 `content === 原 content`、`charCount === 原 content.length`。
  - 落盘后 `listArticles()` 回读该文件必须满足：`platform` 等于 `data.platform || 'unknown'` 原值、`title` 等于原 `title` 控制空白压空格并 trim 后的单行值、`url`/`author`/`publishTime` 与原始对应值（多行压空格后）一致；不含 `\"`/`\\`/控制字符的旧文件及手写普通 front matter 回读结果不得改变。
- 必须（`platform` 目录段与 `safeSlug` 文件名净化）：
  - `platform` 作为落盘目录段时必须经 `safePathSegment(platform, 'unknown')`（`L217–221`）净化：控制字符替换为 `_`、`[\\/:*?"<>|]+` 替换为 `_`、`.trim()`，结果为空或纯点段（`/^\.+$/`，含 `.`/`..`）时回退 `'unknown'`，落盘目录固定为 `path.join(this.config.dataDir, 净化后目录段)`，任何输入不得越出 `dataDir`；**返回给前端的 `article.platform` 与 front matter `platform` 值仍保留 `data.platform || 'unknown'` 原值**（仅磁盘目录名净化，如 `foo/bar:baz` 落盘目录为 `foo_bar_baz`、front matter `platform` 仍为 `foo/bar:baz`，`platform: '..'` 落盘到 `dataDir/unknown` 而 `article.platform === '..'`）。
  - 文件名 slug 必须经 `safePathSegment(title, Date.now().toString(), 80)` 生成：控制字符与 `[\\/:*?"<>|]+` 替换为 `_`、`.trim()` 后截断至 ≤80 字符，若为空或纯点段（`.`/`..` 等）回退 `Date.now().toString()`，文件名固定 `${safeSlug}.md`，不得再因 `title` 为 `..` 拼出 `...md` 或目录路径导致 `EISDIR`。
- 不得（冻结边界与禁改项）：
  - 例外/替代声明：本节仅在上述明确列出的条目范围内替代 §2 L62、L64–66、L82、L85–87 与 §5 L194 对应片段；本文件 §§1–6 其它条款继续有效，且本节不授权改动 `docs/dev-rules/system-admin-crawler.md`（该文件保持原样）。
  - 不得借本节改动 `listArticles` 的递归深度上限（`depth > 4`）或隐藏目录仍递归的现状，不得给 `importToKnowledge` 增加幂等去重、改变 `kbId` 找不到时的默认库静默回落链、改变 2s sleep 位置或分类打标吞错口径，不得改 `extractByUrl` 的 `apiUrl` 端口替换规则、60s 超时、`POST /extract` body `{url, format:'both'}`、非 2xx 错误文案 `` `NewsCrawler 后端响应异常（HTTP ${resp.status}）` ``、立即返回的 `content`（不含 front matter）与 `charCount` 口径。
  - 不得改动 `ArticleCrawlerPanel.tsx`（含 `busy`/`disabled` 公式、`err.message` 不剥离 IPC 前缀、纯文本 `<pre>` 预览、上传前 `window.confirm`、5s 只轮询 `status`）、本页 `menu.hq.crawler` 卡片权限非门禁现状，也不得触碰版本号 bump、安装包打包、feed/OSS 更新源或生产部署。

## 8. 打开安装与数据目录异步等待及失败透传口径

- 适用场景：`ArticleCrawlerService` 的 `openInstallDir`/`openDataDir`、`ArticleCrawlerPanel` 与 `SystemAdmin` `CrawlerConfigTab` 两侧「打开安装目录/打开数据目录」入口的失败处理与按钮门禁，以及阅读 §3 L123–124 与 §4 L177 时。
- 必须（主进程异步等待与失败透传）：
  - `openInstallDir`（`ArticleCrawlerService.ts` L376–381）与 `openDataDir`（`L383–388`）先 `await this.ensureLoaded()`，再保留 `existsSync` 检查与既有中文抛错原文案（目录不存在分别抛 `` `安装目录不存在：${this.config.installPath}` ``、`` `数据目录不存在：${this.config.dataDir}` ``，此分支不调用 `shell.openPath`）；目录存在时必须 `const errMsg = await shell.openPath(对应目录)` 等待系统打开流程 settle，若 `errMsg` 为非空错误说明字符串则 `throw new Error(errMsg)`，返回空字符串才视为成功并 resolve `undefined`。
  - 主进程 IPC（`main.ts` L3195 `article-crawler:open-install-dir`、L3196 `article-crawler:open-data-dir`）直接返回上述 Service Promise，因此 OS 打开失败会经 IPC reject 传递到两个前端入口各自的 catch；修复前浮动调用 `shell.openPath` 导致 Service 提前 resolve 且丢弃非空错误串的问题不得回退。
- 必须（前端两侧原处理保持与门禁不变）：
  - `ArticleCrawlerPanel.tsx`：`handleOpenInstallDir`（L206–209）与 `handleOpenDataDir`（L211–214）只 `try { await window.desktop.articleCrawler.open...() } catch (err) { setMessage({ tone: 'danger', text: err instanceof Error ? err.message : String(err) }) }`，**不设置 `busy`**，按钮（L320–321）`disabled` 仍为 `!status?.installPathValid` / `!status?.dataDirValid`（其中 `installPathValid` 检查的是 `docker-compose.yml` 存在）；失败横幅不加「打开失败：」前缀、不剥离 Electron IPC 包装前缀（故 OS 失败字符串在面板上带 `Error invoking remote method 'article-crawler:open-...': Error: ` 前缀展示，与 §4 L177、L181 一致）。
  - `SystemAdmin.tsx` `CrawlerConfigTab`：「📁 打开安装目录」（L557）与「📂 打开数据目录」（L560）按钮 handler 自身不改 `busy`，`.catch` 仍设 `tone:'danger'`、`text: \`打开失败：${crawlerErrorDetail(err, '请稍后重试')}\``（经 `unwrapIpcError` 剥离 IPC 包装前缀），`disabled` 仍为 `busy !== null || !status?.installPathValid` / `busy !== null || !status?.dataDirValid`（与 `docs/dev-rules/system-admin-crawler.md` `## 6` L62–63 完全一致，本修复使其 `打开失败：` 分支在 OS 打开失败时也真实可达）。
- 不得（例外声明与禁改边界）：
  - 例外/替代声明：本节仅替代 §3 L123 中的旧行号 `（Service L367）` 及「`openInstallDir`（Service L367）本身只查目录存在并调 `shell.openPath`，**未 await 也未检查返回的错误码字符串**」这一描述，改为上方「查 `existsSync` 后 `await shell.openPath` 并对非空返回串抛错」口径；§3 L123 其余内容（不设置 `busy`、`busy` 无 `'open'` 值、`installPathValid` 检查 `docker-compose.yml`、按钮 `disabled` 公式）、§3 L124 及 §4 L177 继续有效；本节不修改 `docs/dev-rules/system-admin-crawler.md`。
  - 不得借本节新增 `busy='open'` 或修改两侧任何 `disabled` 公式，不得给面板错误文案加「打开失败：」前缀或剥离 IPC 前缀，不得改变 `existsSync` 不存在时的中文抛错文案，不得把 `shell.openPath` 替换为 `openExternal` 或 `showItemInFolder`，不得改动 `ArticleCrawlerPanel.tsx` 或 `docs/dev-rules/system-admin-crawler.md`；不触碰版本号 bump、安装包打包、feed/OSS 更新源或生产部署。

## 9. MaxKB 同步空 docId 失败计入与计数口径勘误

- 适用场景：`ArticleCrawlerService.importToKnowledge` 逐文件上传结果统计、2 秒间隔 sleep 触发条件、`uploaded`/`failed` 计数与面板上传结果横幅，以及阅读或交叉引用 §2 L85–88、§7 L214 与 §7 L215 时。
- 必须（空 docId 返回计入失败）：
  - `importToKnowledge`（`ArticleCrawlerService.ts` L462–492）逐文件循环中，`await maxkbKnowledgeService.uploadDocs(targetKb.id, [filePath], input.category)`（`L483`）返回 `ids` 后必须立即执行 `if (!ids.length) throw new Error('上传未返回文档 ID')`（`L484`），再执行 `for (const id of ids) uploaded.push({ fileName, docId: id })`（`L486`）与 `try` 末尾 2s sleep（`L487`）。
  - 依据：`MaxkbKnowledgeService.uploadDocs`（`MaxkbKnowledgeService.ts` L304–315）在 HTTP 200 且 `code:200` 但 `payload.data` 为空数组、非数组或元素无 `id` 时返回 `[]` 而不抛错；同仓 `KbGuardianService.ts` L562 与 `MaxkbKnowledgeService.updateDoc` L349 均以 `!ids.length` 判失败抛错。补入该守卫后，空 docId 经循环既有 `catch` 推入 `failed`（`L489`，结构 `{ fileName: path.basename(filePath), error: '上传未返回文档 ID' }`），空 docId 文件不再从 `uploaded` 与 `failed` 同时漏掉：非整批前置中断时每个输入文件要么产生至少 1 条 `uploaded` 记录、要么恰好产生 1 条 `failed` 记录（`uploaded` 仍按 docId 条数展开，单文件返回多个 docId 时 `uploaded.length` 可大于文件数）。
  - 行号勘误：`importToKnowledge` 因新增 1 行顺延为 `L462–492`，`failed.push` 位于 `L489`；`extractByUrl` 顺延为 `L496–550`（更正 §7 L214 的 `importToKnowledge` 范围 `L460–490`、2s sleep 行号 `L484` 与 §7 L215 的 `extractByUrl` 范围 `L493–547`；`uploadDocs` 调用仍为 `L483`）。
- 必须（面板与前端联动口径不改代码即生效）：
  - `ArticleCrawlerPanel.tsx` 不改：单篇上传 `failCount = result.failed.length`（`L245`），空 docId 文件计入 `failed` 后 `tone` 自动为 `'danger'`，单篇横幅 `` `上传到「${result.kbName}」：成功 ${okCount} 篇，失败 ${failCount} 篇（上传未返回文档 ID）` ``（仅附第一条失败原因，`L249`）；批量横幅仍为 `` `批量上传到「${result.kbName}」：成功 ${result.uploaded.length} 篇，失败 ${result.failed.length} 篇` `` 不附失败原因，但 `result.failed.length` 现为真实失败文件数且非零时 `tone` 为 `'danger'`。不得把 `okCount` 改回按文件数去重统计（`uploaded` 仍按 docId 展开）。
- 不得（例外声明与禁改边界）：
  - 例外/替代声明：本节仅替代 §2 L86 中「上传文件读取/POST 失败才算入 `failed`」的旧限定（改为「`uploadDocs` 抛错或返回空 docId 数组均计入 `failed`」，且 `failed` 元素键名仍按 §7 为 `fileName` 而非 `filePath`），并将 §2 L87 与 §7 L214 中「失败不 sleep」的「失败」明确涵盖空 docId 失败分支（`L484` 主动抛错进 `catch` 不触发 `L487` sleep）；2s sleep 语句位置仍在 `try` 成功分支末尾不变。本节同时替代 §7 L214、L215 中被顺延的旧行号，§2 L86 的 `assignDocs` 打标链与 `syncDocCategoryServer` 吞错口径及 §§1–8 其它条款继续有效。
  - 不得借本节给 `importToKnowledge` 增加幂等去重、改变 `kbId` 找不到时的默认库回落链、剔除 `ids` 内个别空元素而只统计剩余项（本节只判整次 `ids.length === 0`，与 `uploadDocs` 自身收集口径一致）、把 sleep 移出 `try` 或改为失败也 sleep、改动 `MaxkbKnowledgeService.ts`、`main.ts`、`ArticleCrawlerPanel.tsx`、`SystemAdmin.tsx` 或 `docs/dev-rules/system-admin-crawler.md`；不得触碰版本号 bump、安装包打包、feed/OSS 更新源或生产部署。

## 10. 配置并发初始化去重与 dataDir 联动 trim 口径

- 适用场景：`ArticleCrawlerService` 启动预加载 `load`（`src/main/main.ts` L374 浮动调用 `void articleCrawlerService.load().catch(...)`）与 `getConfig`/`saveConfig`/`status`/`start`/`stop`/`openInstallDir`/`openDataDir`/`listArticles`/`importToKnowledge`/`extractByUrl` 等内部 `ensureLoaded` 并发触发读盘的竞态，`saveConfig` 计算 `dataDir` 的 trim 一致性，以及阅读或交叉引用 §4 L185–186、§7、§8、§9 中的旧行号与 `docs/dev-rules/system-admin-crawler.md` §6 L58、L59 内嵌 `ArticleCrawlerService.ts` 旧行号时。
- 必须（并发 load 复用同一进行中 Promise）：
  - `ArticleCrawlerService` 维护 `private loadPromise: Promise<void> | null = null`；`load()`（`ArticleCrawlerService.ts` L249–259）在已有进行中 `loadPromise` 时直接返回该 Promise，不再次发起 `readStateFile`；无进行中读盘时才创建一次读盘合并任务（保留 `{ ...defaultConfig(), ...state.config }` 合并与 `this.loaded = true` 语义），并经 `.finally(() => { this.loadPromise = null })` 在 settle 后清空引用，后续显式再调 `load()` 仍可重新读盘刷新。
  - `ensureLoaded()`（L261–263）保持 `if (!this.loaded) await this.load()`，自动复用同一 `loadPromise`。依据：`main.ts` L374 启动浮动 `load()` 若在 `saveConfig` 完成 `persist()` 后才读到旧盘快照 resolve，会把内存 `this.config` 回滚为旧值（磁盘新、内存旧）；并发去重从根上消除该双读竞态，同时避免 `ensureLoaded` 并发重复读盘。不得借「合并并发」改动 `status()` 的独立调用语义（防止 `start()` 复用旧的 `webUiReachable:false` 状态探测）。
- 必须（saveConfig 以 trim 后 installPath 联动 dataDir）：
  - `saveConfig`（L274–286）先计算 `const installPath = input.installPath?.trim() || this.config.installPath`（L276），`next.installPath` 使用该值（L278）；`dataDir` 行（L280）固定为 `input.dataDir?.trim() || (input.installPath?.trim() ? defaultDataDir(installPath) : this.config.dataDir)`：显式传入非空 trim 后 `installPath` 且未传有效 `dataDir` 时，以 trim 后路径计算 `defaultDataDir(installPath)`；传入空串或纯空白 `installPath` 回退旧值时，`dataDir` 同步保留旧值不被 `'   /data'` 类脏值污染；显式传非空 `dataDir` 仍优先并 trim。
  - 仅 trim 字符串口径不变：`webUiUrl` 与 `autoStart` 逻辑保持原样（L279、L281），`persist()` 仍在 `this.config = next` 后 `await`（L283–284），仍**不校验路径或 URL 合法性**、仍不新增目录存在性前置拦截；`pickInstallPath`（L288–298）选目录只传 `installPath` 联动默认 `dataDir` 的行为保持不变。
- 必须（因本节净增 8 行引起的方法行号勘误，统一以此为准）：
  - `ArticleCrawlerService.ts` 当前行号锚点：`config` L245、`loaded` L246、`loadPromise` L247；`load` L249–259、`ensureLoaded` L261–263、`getConfig` L269–272、`saveConfig` L274–286、`pickInstallPath` L288–298、`status` L300–326、`start` L328–363、`stop` L365–382、`openInstallDir` L384–389、`openDataDir` L391–396、`listArticles` L402–463、`importToKnowledge` L470–501（其中 `uploadDocs` L491、空 docId 守卫 `!ids.length` L492、2s sleep L495、`failed.push` L497、`return` L500）、`extractByUrl` L504–558（文件共 559 行）。
- 不得（例外声明与禁改边界）：
  - 例外/替代声明：本节仅替代 §4 L186 中「显式改 `installPath` 而未传 `dataDir` 时会联动重算默认 `dataDir`」里未区分 trim 的表述（明确以 `input.installPath?.trim()` 非空为联动条件、以 trim 后路径为计算参数），并将 §4 L185 的 `load` 合并语义补充为「并发去重复用同一 `loadPromise`」；同时替代 §7、§8、§9 与 `system-admin-crawler.md` §6 L58–59 内嵌的所有 `ArticleCrawlerService.ts` 旧行号片段（`system-admin-crawler.md` 文件本身不修改，其所述 `CrawlerConfigTab` 行为、按钮 `disabled`、`saveConfig` trim/回落与重置语义仍继续有效）。§§1–9 其它条款全部继续有效。
  - 不得给 `load()` 增加「`loaded` 已为 true 就不再读盘」的永久短路（保持进行中结束后显式 `load()` 可刷新）、不得把 `loadPromise` 失败后永久缓存（`finally` 必须清空）、不得给 `saveConfig` 新增路径/URL 合法性校验或目录存在性门禁、不得改动 `main.ts`、`ArticleCrawlerPanel.tsx`、`SystemAdmin.tsx`、`MaxkbKnowledgeService.ts` 或 `docs/dev-rules/system-admin-crawler.md`；不得触碰版本号 bump、安装包打包、feed/OSS 更新源或生产部署。

## 11. 配置文件原子落盘、并发串行写与选目录初始化口径

- 适用场景：`ArticleCrawlerService` 的 `writeStateFile` 配置落盘、`saveConfig` 并发保存与失败回滚、`pickInstallPath` 冷启动弹窗默认目录，以及阅读或交叉引用 §4 L185–186、§7、§8、§9、§10 中的旧行号与 `docs/dev-rules/system-admin-crawler.md` §5–§6 内嵌 `ArticleCrawlerService.ts` 行号时。
- 必须（配置文件原子落盘）：
  - `writeStateFile`（`ArticleCrawlerService.ts` L111–122）先 `mkdir` 确保目录存在，再把 `JSON.stringify(payload, null, 2)` 写入同目录隐藏临时文件 `.article-crawler-state.json.<pid>.<uuid>.tmp`（`L116`），写完后 `await fsp.rename(tmpFile, file)` 原子替换目标文件（`L117`）；若 `writeFile` 或 `rename` 任一步失败，须在 `catch` 中 `await fsp.unlink(tmpFile).catch(() => undefined)` 清理残留临时文件并把原错误重新抛出（`L119–120`），不得留 `.tmp` 残片或截断损坏原配置文件。
  - 格式化格式仍为 `JSON.stringify(payload, null, 2)`、结构仍为 `{ config: { installPath, webUiUrl, dataDir, autoStart } }`，读取解析失败回默认、`load()` 用 `{ ...defaultConfig(), ...state.config }` 合并的口径不变。
- 必须（saveConfig 串行队列、落盘成功后提交内存与队列自愈）：
  - `ArticleCrawlerService` 维护 `private saveQueue: Promise<void> = Promise.resolve()`（`L256`）；`saveConfig`（`L279–295`）把整个「`ensureLoaded` → 计算 `next` → `await writeStateFile({ config: next })` → `this.config = next`」任务串行链接在 `this.saveQueue.then(...)` 上（`L280–291`），并在每次入队后执行 `this.saveQueue = run.then(() => undefined, () => undefined)`（`L293`）吞掉队列分支的 rejection，保证单次保存失败不会毒化后续排队任务。
  - `this.config = next`（`L290`）必须在 `await writeStateFile`（`L289`）成功之后执行，落盘写的内容固定为本次局部快照 `next` 而非可变的 `this.config`；任一次 `saveConfig` 落盘抛错时 Promise reject 给调用方、磁盘原文件保持不变且内存 `this.config` 保持上一次已生效配置，后续 `saveConfig` 仍可正常执行。
  - `next` 的 trim 与回退规则逐字保持 §10 L276–281 口径（`installPath` trim 后非空优先、纯空白回退旧 `this.config.installPath`；`dataDir` 取 `input.dataDir?.trim() || (input.installPath?.trim() ? defaultDataDir(installPath) : this.config.dataDir)`；`webUiUrl` 与 `autoStart` 规则不变），`saveConfig` 返回值仍为 `{ ...next }` 浅拷贝。
- 必须（pickInstallPath 冷启动先加载配置）：
  - `pickInstallPath`（`L297–308`）第一行必须先 `await this.ensureLoaded()`（`L298`），再调 `dialog.showOpenDialog`（title `选择 NewsCrawler 安装目录`、`properties: ["openDirectory", "createDirectory"]`、`defaultPath: this.config.installPath`），避免实例尚未读盘时把默认 `~/NewsCrawler` 当作对话框初始目录。
  - 取消或空选择仍返回 `null` 且不写配置；选中后仍调 `await this.saveConfig({ installPath: picked, dataDir: defaultDataDir(picked) })`（`L306`）持久化并返回 `picked`，保留已存 `webUiUrl`/`autoStart`、把 `dataDir` 重置为新目录默认 `data`。
- 必须（因本轮净增 10 行引起的方法行号勘误，统一以此为准）：
  - `ArticleCrawlerService.ts` 当前行号锚点（文件共 569 行）：`stateFilePath` L78–80、`defaultDataDir` L86–88、`defaultConfig` L90–98、`writeStateFile` L111–122；`config` L253、`loaded` L254、`loadPromise` L255、`saveQueue` L256；`load` L258–268、`ensureLoaded` L270–272、`getConfig` L274–277、`saveConfig` L279–295、`pickInstallPath` L297–308、`status` L310–336、`start` L338–373、`stop` L375–392、`openInstallDir` L394–399、`openDataDir` L401–406、`listArticles` L412–473、`importToKnowledge` L480–511（其中 `uploadDocs` L501、空 docId 守卫 `!ids.length` L502、2s sleep L505、`failed.push` L507、`return` L510）、`extractByUrl` L514–568。
- 不得（例外声明与禁改边界）：
  - 例外/替代声明：本节替代 §10 L260 中「`persist()` 仍在 `this.config = next` 后 `await`（L283–284）」的表述（旧私有 `persist()` 方法已移除，改为队列内先 `writeStateFile({ config: next })` 成功后再 `this.config = next`），并勘误 §10 L260「`pickInstallPath` 选目录只传 `installPath`」的字面描述（源码 L306 显式传 `installPath` 与 `defaultDataDir(picked)`，与联动默认 `dataDir` 结果等价）。本节同时替代 §4 L185–186、§7、§8、§9、§10 L256–262 及 `docs/dev-rules/system-admin-crawler.md` §5–§6（含 §6 L59 的 `saveConfig` L256–267 等）内嵌的 `ArticleCrawlerService.ts` 旧行号片段；`system-admin-crawler.md` 文件本身不修改，其所述 `pickInstallPath` 持久化保留 `webUiUrl`/`autoStart`、联动 `dataDir` 的语义继续有效。
  - 不得把原子替换退回直接覆盖写 `statePath`、不得去掉临时文件失败清理、不得把 `saveQueue` 改为并发执行或去掉 `.then(..., ...)`  rejection 复位、不得为 `saveConfig` 新增路径/URL 合法性校验或目录存在性拦截、不得改变 `load()` 并发去重与显式重新读盘刷新语义；不得改动 `main.ts`、`ArticleCrawlerPanel.tsx`、`SystemAdmin.tsx`、`MaxkbKnowledgeService.ts` 或 `docs/dev-rules/system-admin-crawler.md`；不得触碰版本号 bump、安装包打包、feed/OSS 更新源或生产部署。

## 12. start 并发去重、上传失败原因兜底与大写扩展名去后缀口径

- 适用场景：`ArticleCrawlerService` 的 `start()` 并发触发、`importToKnowledge` 循环内失败捕获与 `failed[].error` 字段、`listArticles` 文件名去后缀回退标题，以及阅读或交叉引用 §3、§7、§9、§10、§11 中的旧行号与 `docs/dev-rules/system-admin-crawler.md` §6 L57、L59 内嵌 `ArticleCrawlerService.ts` 行号时。
- 必须（start 进行中复用、settle 后清空可重试）：
  - `ArticleCrawlerService` 维护 `private startPromise: Promise<CrawlerStatus> | null = null`（`ArticleCrawlerService.ts` L257）；`start()`（`L339–380`）在已有 `this.startPromise` 时直接返回该 Promise（`L340`），并发多次调用只执行一次完整启动流程（只 spawn 一次 compose up、只跑一轮最多 30×1s 的 Web UI 就绪轮询）。
  - 启动主任务放在 `this.startPromise = (async () => { ... })().finally(() => { this.startPromise = null })`（`L341–378`）内，无论前置门禁抛错、子进程非零退出/超时/触发 error 或启动成功 resolve，settle 后都必须清空 `this.startPromise`（不得永久缓存失败或已完成 Promise），后续显式再调 `start()` 必须能重新发起一次完整启动。
  - 单次启动内部口径逐字不变：`ensureLoaded`（`L342`）→ `docker-compose.yml` 存在性检查与原文案 `` `未找到 docker-compose.yml：${installPath}` `` → `docker` 可用性原文案 → `compose` 可用性原文案 → `dockerPath` 原文案 → `spawn`（`L356`，v1 `["up","-d"]` / v2 `["compose","up","-d"]`、`cwd`、`env`、`stdio` 不变）→ 90s `SIGKILL` 超时（`L361`）与非零退出 `stderr.slice(-500)` 原文案 → 30×1s 就绪轮询（`L371`，30s 后不可达仍不 throw）→ 返回 `this.status()`。`status()`（`L311–337`）本身不缓存、不去重，仍每次独立探测（遵守 §10 禁止改动 `status()` 独立调用语义条款），`stop()` 逻辑不改。
- 必须（importToKnowledge catch 不抛二次异常且 error 恒为字符串）：
  - `importToKnowledge`（`L487–518`）循环 `catch (error)` 内推入 `failed`（`L514`）时必须写：`error: error instanceof Error ? error.message : (typeof error === 'string' && error.trim() ? error : '上传失败')`（`fileName` 仍为 `path.basename(filePath)`，`L510` 定义供成功分支复用，`L514` 内联 `path.basename` 亦可）。`Error` 实例仍取 `.message` 原文；非空字符串拒绝值原样写入；`null`/`undefined`/空串/纯空白字符串等非 Error 且无可用文本的拒绝值兜底为 `上传失败`。
  - 依据：旧写法 `(error as Error).message` 对字符串拒绝值写入 `undefined`，对 `null`/`undefined` 拒绝值在 `catch` 块内二次抛出 `TypeError: Cannot read properties of undefined (reading 'message')`，直接中断整批循环并丢弃已累积的 `uploaded`/`failed` 返回结果。修复后任何单文件上传失败（含 `uploadDocs` 抛错、非 Error 拒绝、空 docId 触发 L509 守卫）都只计入当前一条 `failed` 并继续处理后续文件；2s sleep 位置（`L512`）与空 docId 守卫（`L509`）不变。
- 必须（listArticles 按 extname 长度去扩展名后缀）：
  - `listArticles`（`L419–480`）中分支扩展名仍取 `const ext = path.extname(entry.name).toLowerCase()`（仅处理 `ext === '.md'` 与 `ext === '.json'`）；回退文件名标题统一用 `entry.name.slice(0, -ext.length)`（`.md` 分支 `L442`、`.json` 分支 `L462`），使 `BLOG.MD`、`DATA.JSON` 等大写/混合大小写扩展名文件回退标题分别为 `BLOG`、`DATA` 而不残留 `.MD`/`.JSON`。
  - `.md` 标题回退顺序 `meta.title` → 正文首个 `#` 起始行 → 去后缀文件名（`deriveTitle`），`.json` 标题 `typeof parsed.title === 'string' ? parsed.title : 去后缀文件名`，以及 `platform`/`url`/`author`/`publishTime`/`body`/`sort`（`L478`）口径全部不变。
- 必须（因本轮净增 7 行引起的方法行号勘误，统一以此为准）：
  - `ArticleCrawlerService.ts` 当前行号锚点（文件共 576 行）：`stateFilePath` L78–80、`defaultDataDir` L86–88、`defaultConfig` L90–98、`writeStateFile` L111–122；`config` L253、`loaded` L254、`loadPromise` L255、`saveQueue` L256、`startPromise` L257；`load` L259–269、`ensureLoaded` L271–273、`getConfig` L275–278、`saveConfig` L280–296、`pickInstallPath` L298–309、`status` L311–337、`start` L339–380、`stop` L382–399、`openInstallDir` L401–406、`openDataDir` L408–413、`listArticles` L419–480、`importToKnowledge` L487–518（其中 `uploadDocs` L508、空 docId 守卫 `!ids.length` L509、2s sleep L512、`failed.push` L514、`return` L517）、`extractByUrl` L521–575。
- 不得（例外声明与禁改边界）：
  - 例外/替代声明：本节仅替代 §7 L214 与 §9 L243–245 中关于「`failed.push` 旧行号及非 Error 拒绝取值」的隐含假设（明确 `error` 字段恒为非 undefined 的失败原因字符串），并对 §7 L212「去 `.md`/`.json` 扩展名的文件名」补充大小写不敏感后缀剥离说明（不改变回退优先级）；同时替代 §§3–11 与 `docs/dev-rules/system-admin-crawler.md` §6 L57（`status` L281–288）、L59（`saveConfig` L256–267）内嵌的 `ArticleCrawlerService.ts` 旧行号片段。`system-admin-crawler.md` 文件本身不修改，其所述 `CrawlerConfigTab` 的 UI `busy`/`busyRef` 门禁与渲染层语义继续有效（Service 层 `startPromise` 是主进程防重补充，不替代也不改动前端 `busy` 公式）。
  - 不得给 `stop()` 或 `status()` 强加结果缓存导致 `status()` 不重新探测、不得把 `startPromise` 在 settle 后保留不清空、不得改变 `start()`/`stop()` 单次错误文案/超时/退出码/compose 参数分支；不得给 `importToKnowledge` 增加幂等去重、改动默认库回落链或把 sleep 移到失败分支；不得改动 `extractByUrl` 的 `apiUrl` 端口替换、`${safeSlug}.md` 文件名规则等 §7 冻结项；不得改动 `ArticleCrawlerPanel.tsx`、`SystemAdmin.tsx`、`main.ts`、`MaxkbKnowledgeService.ts` 或 `docs/dev-rules/system-admin-crawler.md`；不得触碰版本号 bump、安装包打包、feed/OSS 更新源或生产部署。

## 13. start 子进程 stdout 排空、非字符串上传路径兜底与 status 并行探测口径

- 适用场景：`ArticleCrawlerService` 的 `start()` 子进程 stdio 消费与超时防死锁、`status()` 单次状态探测的内部并发与 5s 轮询耗时、`importToKnowledge` 循环内 `fileName` 计算与异常路径元素容错，以及阅读或交叉引用 §3、§6、§9、§10、§11、§12 中的旧行号与 `docs/dev-rules/system-admin-crawler.md` §6 内嵌 `ArticleCrawlerService.ts` 行号时。
- 必须（start 子进程 stdout 消费排空且 stdio 仍为 pipe）：
  - `start()`（`ArticleCrawlerService.ts` L341–383）的 `spawn`（L358）仍使用 `stdio: 'pipe'`、v1 `['up', '-d']` / v2 `['compose', 'up', '-d']`、`cwd: this.config.installPath`、`COMPOSE_PROJECT_NAME: 'newscrawler'` 与 `PATH: buildAugmentedPath()`；在 `spawn` 返回后、`proc.stderr` 监听挂载前必须立即挂 `proc.stdout?.on('data', () => undefined)`（L359）以 flowing 模式消费排空子进程 stdout，仅丢弃输出内容而不累积字符串缓冲。
  - 依据：旧实现只挂 `stderr` 的 `data` 监听而从不读取 `stdout`，`stdio: 'pipe'` 下子进程向 stdout 写入超过 OS 管道缓冲区容量（约 64KB）后即阻塞在写管道上，最终只能等到 90s 超时 `SIGKILL` 误判「NewsCrawler 启动超时（>90s）」。排空 stdout 不改变任何启动参数、超时时间（90s timer L361）、非零退出与 stderr 截取文案（`stderr.slice(-500)`）、30×1s 就绪轮询或 `startPromise` 并发去重语义。
- 必须（status 单次调用内部三路独立探测并行发起、不缓存不去重）：
  - `status()`（L311–339）中 `isDockerInstalled()`、`isDockerComposeInstalled()` 与 `checkWebUiReachable(this.config.webUiUrl)` 三路探测必须以单次 `Promise.all` 并行发起（L315–319），不得再按串行 `await` 依次等待（旧串行下 `docker compose version` 超时 5s 与 Web UI 探测超时 3s 叠加最坏超过 8s，超过面板 5s `setInterval(refreshStatus, 5000)` 间隔导致并发探测调用叠加）。
  - 三路并行只缩短单次 `status()` 内部等待耗时：返回的 `state`（`webUiReachable ? 'RUNNING' : 'STOPPED'`）、四档 `message` 判定公式与文案、`installPathValid`/`dataDirValid`/`config` 浅拷贝/`lastCheckedAt` 全部不变；`status()` 本身仍每次重新探测、不缓存结果、不跨调用共享进行中 Promise（`start()` 内 L373/L376 与轮询对 `this.status()` 的独立探测语义不变，遵守 §10 与 §12 对 `status()` 独立调用语义的限制）。
- 必须（importToKnowledge 循环级 fileName 预计算与非字符串路径拦截）：
  - `importToKnowledge`（L490–522）逐文件循环（L509）在 `try` 外先计算 `const fileName = typeof filePath === 'string' ? path.basename(filePath) : String(filePath)`（L510），并在 `try` 首行执行 `if (typeof filePath !== 'string') throw new Error('文件路径无效')`（L512），非字符串路径元素直接进 `catch` 计入 `failed`（`{ fileName, error: '文件路径无效' }`），不再传给 `uploadDocs`（避免数字路径被底层 `fsp.readFile` 当作文件描述符读取）。
  - 合法字符串 `filePath` 的 `fileName` 仍严格等于 `path.basename(filePath)`；`catch` 内 `failed.push`（L518）复用循环级 `fileName` 变量，不再在 `catch` 内重新调用 `path.basename(filePath)`（杜绝异常路径项在 `catch` 内二次抛 `ERR_INVALID_ARG_TYPE` 中断整批并丢弃已累积 `uploaded`/`failed`），`error` 字段表达式保持 §12 原式不变。
  - 字符串合法路径的上传参数 `service.uploadDocs(targetKb.id, [filePath], input.category)`（L513）、空 docId 守卫（L514）、`uploaded` 按 docId 展开（L515）与 2s sleep 位置（L516，`try` 成功分支末尾、失败与非法路径不 sleep）均不变。
- 必须（因本轮方法行号变化引起的全量行号勘误，统一以此为准）：
  - `ArticleCrawlerService.ts` 当前行号锚点（文件共 580 行）：`stateFilePath` L78–80、`defaultDataDir` L86–88、`defaultConfig` L90–98、`writeStateFile` L111–122；`config` L253、`loaded` L254、`loadPromise` L255、`saveQueue` L256、`startPromise` L257；`load` L259–269、`ensureLoaded` L271–273、`getConfig` L275–278、`saveConfig` L280–296、`pickInstallPath` L298–309、`status` L311–339、`start` L341–383、`stop` L385–402、`openInstallDir` L404–409、`openDataDir` L411–416、`listArticles` L422–483、`importToKnowledge` L490–522（其中 `fileName` 计算 L510、非字符串守卫 L512、`uploadDocs` L513、空 docId 守卫 `!ids.length` L514、2s sleep L516、`failed.push` L518、`return` L521）、`extractByUrl` L525–579。
- 不得（例外声明与禁改边界）：
  - 例外/替代声明：本节以并存追加方式补充，替代 §12 L295 中「catch 内联 `path.basename(filePath)` 亦可」及 §9 L244 对应 `failed.push` 内联写法的表述（改为复用 L510 循环级 `fileName` 并对非字符串项在 try 首行拦截），并将 §12 L292「`status()` 本身不缓存、不去重，仍每次独立探测」明确为允许单次调用内部三路探测 `Promise.all` 并行（不缓存、不去重、每次独立探测的要求继续有效）；同时替代 §§3–12 及 `docs/dev-rules/system-admin-crawler.md` §5–§6 内嵌的所有 `ArticleCrawlerService.ts` 旧行号片段（`system-admin-crawler.md` 文件本身不修改，其 UI `busy`/`busyRef` 门禁与文案剥离语义继续有效）。
  - 不得把 `start()` 的 `stdio` 从 `'pipe'` 改掉、不得改变 v1/v2 compose 参数/超时/非零退出与 `startPromise` 复用清空语义、不得给 `status()` 加缓存或跨调用合并 Promise、不得改变 `status()` 四档 `message` 与 `RUNNING`/`STOPPED` 判定；不得给 `importToKnowledge` 增加幂等去重、改动默认库回落链或把 sleep 移到失败分支；不得改动 `extractByUrl` 的 `apiUrl` 端口替换与 `${safeSlug}.md` 文件名等 §7 冻结项、`parseFrontMatter`/`deriveTitle` 公式、`listArticles` 递归深度与隐藏目录口径；不得改动 `ArticleCrawlerPanel.tsx`、`SystemAdmin.tsx`、`main.ts`、`MaxkbKnowledgeService.ts` 或 `docs/dev-rules/system-admin-crawler.md`；不得触碰版本号 bump、安装包打包、feed/OSS 更新源或生产部署。

## 14. extractByUrl 字段类型容错、配置读盘净化与 which 超时口径

- 适用场景：`ArticleCrawlerService` 的 `extractByUrl` 后端 JSON 响应体解析、`readStateFile`/`isPlainRecord` 配置读盘校验、`resolveCommand` 的 `which`/`where` 查找超时回退，以及阅读或交叉引用 §3、§4、§7、§9–§13 中的旧行号与 `docs/dev-rules/system-admin-crawler.md` §5–§6 内嵌 `ArticleCrawlerService.ts` 行号时。
- 必须（extractByUrl 非对象响应体与非字符串字段容错）：
  - `extractByUrl`（`ArticleCrawlerService.ts` L536–599）在 `resp.json()`（L549 `rawPayload`）返回 `null`、数组或原始值等非普通对象时按 `{}` 兜底（`isPlainRecord` 守卫，L550），`payload.json` 非普通对象时 `data` 取 `{}`（L551），杜绝 `Cannot read properties of null (reading 'json')` 裸 TypeError。
  - `title`/`platform`/`news_url`/`meta.author_name`/`meta.publish_time` 仅接受非空/字符串值，非字符串值（如数字时间戳 `publish_time`、数字 `author_name`）一律回退为字符串默认值：`title` 回退 `url`（L557）、`platform` 回退 `'unknown'`（L558）、`meta` 非普通对象取 `{}`（L559）、`author` 取 `''`（L560）、`publishTime` 取 `''`（L561）、`articleUrl` 取 `data.news_url` 非空字符串否则回退 `url`（L562），front matter `url`/`author`/`publish_time` 与返回值 `url`/`author`/`publishTime` 统一使用上述已保证为 string 的变量（`author`/`publishTime` 为空串时不写对应可选 front matter 键），不再让数字等非字符串值进入 `yamlDoubleQuoted` 触发 `value.replace is not a function` 导致后端已抓取成功的文章落盘中途失败。
  - 全字符串合法响应的输出与旧实现逐字一致：返回的 `title`（原 `title` 字符串不压换行）、`platform`、`url`、`author`、`publishTime`、`content`、`charCount` 及 front matter 键顺序与可选键省略规则均不变；`content` 表达式仍为 `payload.markdown || JSON.stringify(data, null, 2)`（L563），`safeSlug`（L564 `safePathSegment(title, Date.now().toString(), 80)`）、目录段净化（L565）与 `yamlDoubleQuoted` 单行转义不变。
- 必须（readStateFile 配置结构与非基本类型字段净化）：
  - `readStateFile`（L104–120）先 `JSON.parse`，要求解析根与 `parsed.config` 均为非数组普通对象（`isPlainRecord` L100–102），否则返回 `null`；`config` 内仅挑选类型正确的字段（`installPath`/`webUiUrl`/`dataDir` 仅 `typeof === 'string'`、`autoStart` 仅 `typeof === 'boolean'`）返回，非法类型或缺失字段不写入返回对象。
  - `load()`（L270–280）内 `{ ...defaultConfig(), ...state.config }` 合并表达式与 `this.loaded = true` 逐字不变：损坏字段因未进入 `state.config` 而自然回落到 `defaultConfig()` 默认值，合法字段（如仅 `webUiUrl` 合法）仍被保留；避免磁盘 JSON 语法合法但字段类型损坏（如 `installPath: 123`）污染 `this.config` 后在 `status()` 的 `path.join` 或 `extractByUrl` 的 `webUiUrl.replace` 抛错。本节将 §4 L185 与 §11 L272「读取解析失败回默认」的「失败」明确补充涵盖 JSON 合法但根/`config` 非普通对象或字段类型非法的情形。
- 必须（resolveCommand 的 which/where 查找带 5s 超时并落额外目录扫描）：
  - `resolveCommand`（L157–182）中 Windows `where`（L165）与非 Windows `which`（L169）均传 `{ timeout: 5000 }`（与 `docker compose version` 探测超时一致），命令查找子进程超时/出错进入既有 `catch` 后继续扫描 `knownExtraBinDirs()`（L177–179），不在 `which`/`where` 无限挂起时卡死 `resolveCommand` 及 `status()`/`start()`。绝对路径直验、`which`/`where` 正常输出解析、`buildAugmentedPath()` 与扫描顺序全部不变。
- 必须（因本轮净增 20 行引起的全量行号勘误，统一以此为准）：
  - `ArticleCrawlerService.ts` 当前行号锚点（文件共 600 行）：`stateFilePath` L78–80、`defaultDataDir` L86–88、`defaultConfig` L90–98、`isPlainRecord` L100–102、`readStateFile` L104–120、`writeStateFile` L122–133、`resolveCommand` L157–182（`where` L165、`which` L169）、`yamlDoubleQuoted` L231–234、`safePathSegment` L236–240、`parseFrontMatter` L242–254、`deriveTitle` L256–261；`config` L264、`loaded` L265、`loadPromise` L266、`saveQueue` L267、`startPromise` L268；`load` L270–280、`ensureLoaded` L282–284、`getConfig` L286–289、`saveConfig` L291–307、`pickInstallPath` L309–320、`status` L322–350（`Promise.all` L326–330）、`start` L352–394（`spawn` L369、`stdout` 排空 L370）、`stop` L396–413、`openInstallDir` L415–420、`openDataDir` L422–427、`listArticles` L433–494（`ext` L446、`.md` 去后缀 L456、`.json` 去后缀 L476、`return articles` L493）、`importToKnowledge` L501–533（`fileName` L521、非字符串守卫 L523、`uploadDocs` L524、空 docId 守卫 `!ids.length` L525、2s sleep L527、`failed.push` L529、`return` L532）、`extractByUrl` L536–599（`apiUrl` L538、`rawPayload` L549、`safeSlug` L564）。
- 不得（例外声明与禁改边界）：
  - 例外/替代声明：本节以并存追加方式补充，仅替代 §4 L185 与 §11 L272 中读盘解析/回默认的未区分字段类型表述、§3 L128 中 `resolveCommand` 旧行号与 `which`/`where` 未提超时的描述，以及在 §7 L216–217 全字符串输入回读一致前提下补充非字符串字段与非对象响应体回退口径；同时替代 §§3–13 及 `docs/dev-rules/system-admin-crawler.md` §5–§6 内嵌的所有 `ArticleCrawlerService.ts` 旧行号片段（`system-admin-crawler.md` 文件本身不修改，其 UI 语义继续有效）。§§1–13 其余条款全部继续有效。
  - 不得改变 `extractByUrl` 的 `apiUrl` 端口替换规则、60s 超时、`POST /extract` body `{url, format:'both'}`、非 2xx 错误文案、`yamlDoubleQuoted` 与 `safePathSegment` 公式、`${safeSlug}.md` 文件名、立即返回 `content`（不含 front matter）与 `charCount` 口径；不得改变 `load()` 并发去重与显式 `load()` 可刷新语义或给 `saveConfig` 新增路径/URL 校验；不得改变 `status()` 三路并行探测与四档文案、`start()` 的 `stdio`/`startPromise`/stdout 排空/compose 参数分支或 `importToKnowledge` 的字段/循环/2s sleep/默认库链口径；不得改动 `ArticleCrawlerPanel.tsx`、`SystemAdmin.tsx`、`main.ts`、`MaxkbKnowledgeService.ts` 或 `docs/dev-rules/system-admin-crawler.md`；不得触碰版本号 bump、安装包打包、feed/OSS 更新源或生产部署。

## 15. start stderr 流式 UTF-8 解码定长尾部窗口与 extractByUrl markdown 类型兜底口径

- 适用场景：`ArticleCrawlerService` 的 `start()` 子进程 stderr 字节流解码与尾部截取、`extractByUrl` 响应体 `markdown` 字段类型校验与正文落盘/返回/回读一致性，以及阅读或交叉引用 §3、§7、§12、§13、§14 与 `docs/dev-rules/system-admin-crawler.md` §5–§6 中的旧行号时。
- 必须（start stderr 用 StringDecoder 跨 chunk 流式解码并仅保留定长尾部窗口）：
  - `start()`（`ArticleCrawlerService.ts` L353–400）在子进程 stderr `data` 监听前创建 `const stderrDecoder = new StringDecoder('utf8')`（L372，`node:string_decoder` 导入位于 L22），`stderr` 初值 `''`（L373）；`proc.stderr.on('data', ...)`（L378–381）先把非 Buffer 块转 UTF-8 Buffer 后交 `stderrDecoder.write(buf)` 解码，拼入 `stderr` 后执行 `.slice(-2000)` 截尾，杜绝把跨 chunk 边界的多字节 UTF-8 字符（如中文报错「盘」字）拆成两个 U+FFFD `�` 乱码，同时避免 90s 启动/镜像拉取进度日志无限拼接导致内存无界增长。
  - `proc.on('close', ...)`（L383–388）在 `clearTimeout(timer)`（L384）后执行 `stderr = (stderr + stderrDecoder.end()).slice(-2000)`（L385）冲刷解码器内残余字节，随后保留 `if (code === 0) resolve()`（L386）与 `` else reject(new Error(`docker compose up -d 退出码 ${code}：${stderr.slice(-500)}`)) ``（L387）逐字不变；2000 字符窗口右端对齐保证 `stderr.slice(-500)` 与完整 stderr 的最后 500 个 UTF-16 码元严格等价。90s `SIGKILL` 超时（L374–377）、`stdio: 'pipe'`（L370）、`proc.stdout?.on('data', () => undefined)`（L371）与 `proc.on('error', ...)`（L382）全部不变。
- 必须（extractByUrl 仅接受字符串 markdown 进入 content 计算）：
  - `extractByUrl`（L542–609）在 `rawPayload`（L555）之后先取 `const rawRecord = isPlainRecord(rawPayload) ? rawPayload : {}`（L556），再构造 `payload`（L557–560）：仅当 `typeof rawRecord.markdown === 'string'` 时 `markdown` 取原字符串，否则取 `undefined`；`json` 原样透传（`payload.json` 非普通对象仍由 L561 `data` 守卫回 `{}`）。
  - L573 `const content = payload.markdown || JSON.stringify(data, null, 2)` 表达式字面量逐字不变：字符串 `markdown`（含空串回退 JSON）行为与旧实现 100% 一致；非字符串真值 `markdown`（如对象 `{}`、数字、数组）不再原样作为 `content` 返回（旧行为下 `charCount` 为 `undefined` 使卡片显示 `undefined 字`、落盘 `.join('\n')` 把对象写成 `[object Object]` 导致回读正文与返回不一致，且 plain object `content` 在前端 `<pre>` 预览时触发 React 子节点渲染异常），而是统一回退 `JSON.stringify(data, null, 2)` 字符串，保证返回 `content` 恒为 string、`charCount` 恒为 `content.length` 数值，且返回 `content`、落盘正文与 `listArticles()` 回读 `content` 三者严格一致。
- 必须（因本轮净增 10 行引起的全量行号勘误，统一以此为准）：
  - `ArticleCrawlerService.ts` 当前行号锚点（文件共 610 行）：`stateFilePath` L79–81、`defaultDataDir` L87–89、`defaultConfig` L91–99、`isPlainRecord` L101–103、`readStateFile` L105–121、`writeStateFile` L123–134、`resolveCommand` L158–183（`where` L166、`which` L170）、`yamlDoubleQuoted` L232–235、`safePathSegment` L237–241、`parseFrontMatter` L243–255、`deriveTitle` L257–262；`config` L265、`loaded` L266、`loadPromise` L267、`saveQueue` L268、`startPromise` L269；`load` L271–281、`ensureLoaded` L283–285、`getConfig` L287–290、`saveConfig` L292–308、`pickInstallPath` L310–321、`status` L323–351（`Promise.all` L327）、`start` L353–400（`spawn` L370、`stdout` 排空 L371、`stderrDecoder` L372、`stderr` data 监听 L378–381、90s timer L374–377、`close` L383–388）、`stop` L402–419、`openInstallDir` L421–426、`openDataDir` L428–433、`listArticles` L439–500（`ext` L452、`.md` 去后缀 L462、`.json` 去后缀 L482、`return articles` L499）、`importToKnowledge` L507–539（`fileName` L527、非字符串守卫 L529、`uploadDocs` L530、空 docId 守卫 `!ids.length` L531、2s sleep L533、`failed.push` L535、`return` L538）、`extractByUrl` L542–609（`apiUrl` L544、`rawPayload` L555、`rawRecord` L556、`payload` L557–560、`content` L573、`safeSlug` L574）。
- 不得（例外声明与禁改边界）：
  - 例外/替代声明：本节以并存追加方式补充，仅替代 §3 L133、§12 L292 与 §13 L310 中关于 `stderr` 拼接解码方式的隐含未规定状态（补充 `StringDecoder('utf8')` 流式解码 + 2000 字符尾部窗口 + `close` 时 `decoder.end()` 冲刷，`stderr.slice(-500)` 表达式与非零退出/超时报错文案模板逐字不变），并将 §14 L328–330 中「`payload.markdown` 直接进入 `content` 计算」的适用范围明确限定为字符串 `markdown`（非字符串 `markdown` 在 L558 上游归一为 `undefined` 后走原 `content` 表达式回退）；同时替代 §§3–14 及 `docs/dev-rules/system-admin-crawler.md` §5–§6 内嵌的所有 `ArticleCrawlerService.ts` 旧行号片段（`system-admin-crawler.md` 文件本身不修改，其 UI 语义继续有效）。§§1–14 其余条款全部继续有效。
  - 不得把 `stderr.slice(-500)` 改为其它截取长度或改动非零退出/90s 超时/`SIGKILL`/前置四档抛错文案，不得改 `stdio: 'pipe'`、`stdout` 排空或 `startPromise` 复用清空语义；不得改变 `extractByUrl` 的 `content` 表达式字面公式、`apiUrl` 端口替换、60s 超时、`POST /extract` body、非 2xx 错误文案、`yamlDoubleQuoted`/`safePathSegment` 公式、`${safeSlug}.md` 文件名与不含 front matter 的返回 `content` 口径；不得改动 `listArticles` 字段公式、`parseFrontMatter`/`deriveTitle` 公式、`importToKnowledge` 循环/2s sleep/默认库回落链或 `status()` 三路并行与四档文案；不得改动 `ArticleCrawlerPanel.tsx`、`SystemAdmin.tsx`、`main.ts`、`MaxkbKnowledgeService.ts` 或 `docs/dev-rules/system-admin-crawler.md`；不得触碰版本号 bump、安装包打包、feed/OSS 更新源或生产部署。
