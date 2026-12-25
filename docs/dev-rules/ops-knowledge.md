# 开发规则：AI星球 → 知识库

pageKey：`ops-knowledge`　对应文件：`docs/dev-rules/ops-knowledge.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：「AI星球 → 知识库」，`location.page === 'ops-knowledge'`（侧栏「AI星球」`page='ai-planet'` 下卡片进入）。规则键固定为 `ops-knowledge`（`src/shared/devRules.ts` `DIRECT_PAGE_RULE_PAGES['ops-knowledge']='ops-knowledge'`，即使传入 `subTab`、`ebayTab`、`optimizeMode` 也优先返回本键）。
- 挂载锚点（`src/renderer/App.tsx` L2747 逐字）：
  `{alive('ops-knowledge')&&<PageFrame show={page==='ops-knowledge'}>{pageAllowed('ops-knowledge')&&<KnowledgeHub onOpenEmployee={()=>setPage('ai-employee')}/>}</PageFrame>}`
  - 组件 `KnowledgeHub` 由 `App.tsx` L80 默认导入 `src/renderer/KnowledgeHub.tsx`（default export `KnowledgeHub({ onOpenEmployee }: { onOpenEmployee?: () => void })`，全文约 1018 行）。本页只传 `onOpenEmployee` 一个 prop，无 `onBack`。
  - 本页不在 `aiModuleNav`（`App.tsx` L122–136）中，故 L2732 通用栏目 IIFE 首行 `if(!current) return null` 直接跳过，不会与本分支重复渲染。
- 权限门禁精确口径：
  - `PAGE_PERM['ops-knowledge'] = 'menu.planet.ops'`（`App.tsx` L1389）。`menu.planet.ops` 在 `src/shared/menuPermissionTree.ts` 中是 `menu.planet` 的二级卡（`menu.planet.cards` 含 `menu.planet.ops` 与 `menu.cb-news`），不是一级树节点 code，因此 `pageAllowed('ops-knowledge')`（`App.tsx` L1407–1412，查 `hasPermission(profile, code)`）=`hasPermission(profile, 'menu.planet.ops')`（`src/renderer/serverApi.ts` L78–82：owner 或 `permissions==='ALL'` 恒 true，否则 `permissions.includes(code)`），**与 `canMenu('menu.planet')` 不同**。
  - 不在 `aiModuleNav` 中，`pageReachable('ops-knowledge') = pageAllowed('ops-knowledge') = hasPermission('menu.planet.ops')`。
  - 注意 `canMenu('menu.planet')`（侧栏「AI星球」按钮显示条件，`hasMenuAccess` = `menu.planet` 或任一 `menu.planet.*` 卡码）与 `pageAllowed('ops-knowledge')` 不等价：仅有 `menu.planet.ops` 卡码的成员 `canMenu('menu.planet')` 也为 true，能看到侧栏「AI星球」并高亮；仅有 `menu.planet` 一级码而无 `menu.planet.ops` 的成员能看到 `ai-planet` 页，但看不到「知识库」卡、进本页也会被内层 `pageAllowed` 拦成空白 `<PageFrame>`。
- 保活三层语义（与 `pageKeepAlive.ts`、`PageFrame.tsx` 一致）：
  - `'ops-knowledge'` 在 `KEEP_ALIVE_PAGES`（受 `pageKeepAlive.test.ts` 字面守卫约束，改动挂载表达式须三处同步：`KEEP_ALIVE_PAGES`、`alive('ops-knowledge')`、`show={page==='ops-knowledge'}`）。
  - `alive('ops-knowledge')` 来自 `keepAliveRef`（`App.tsx` L1428–1430），visited 集合只增不减，一旦 true 在 App 生命周期内永不回 false；`PageFrame` 切走时只加 `yd-page-frame-hidden`（CSS `display:none`）并通过 `PageVisibilityContext` 传 `show=false`，**不卸载 DOM、不丢 React state**。
  - 内层 `pageAllowed('ops-knowledge')` 变 false 时**真正卸载 `<KnowledgeHub/>`**（视图 `view`、`tab`、`query`、已加载 `data`、弹窗草稿全部丢失），重新授权后重新挂载并重新 `load()`。
  - 保活期间保留的状态：`view`（`{kind:'home'}` 或 `{kind:'kb', kb}`）、`tab`（`'all'|'agent'|'custom'`）、`query`、各类内联弹窗开关与草稿；返回本页时若之前在 `kb` 详情视图，仍停留在该详情视图而非首页。

## 2. 流程框架与上下游衔接

- 上游入口（唯一 UI 显式入口）：`ai-planet` 栏目首页（L2732 IIFE 内 `page==='ai-planet'` 分支，外层门禁 `canMenu('menu.planet')`）第 1 张卡：
  `{hasPermission(profile,'menu.planet.ops')&&... onClick={()=>setPage('ops-knowledge')} ... <b>知识库</b><small>智能体知识库 · 自定义知识库</small><em className="ready">进入</em>}`
  上游规则见 `docs/dev-rules/ai-planet-home.md`（规则键 `ai-planet-home`）。
- 下游出口与返回：
  - 已绑定智能体卡片上的「提问它」按钮（`KnowledgeHub.tsx` L152，仅因传了 `onOpenEmployee` 才渲染）调用 `props.onOpenEmployee()` → `App.tsx` L2747 绑定为 `setPage('ai-employee')`。
  - 落点是「AI员工大全」`AIEmployeeHub`（L2732 `page==='ai-employee'` 分支，渲染前提是 IIFE 外层 `canMenu('menu.employee')`）。**不传递 `agentKey` 或具体智能体标识**，不会自动定位到对应智能体对话；若当前成员没有 `canMenu('menu.employee')`，点击后 `page='ai-employee'` 但 L2732 IIFE 返回 `null`，主内容区无该页内容（`ai-employee` 不在 `PAGE_PERM`，`pageAllowed('ai-employee')` 为 true）。
  - 本页（含 `KnowledgeHub` 首页与 `KbFilesView` 文件页）**没有任何返回 `ai-planet` 的按钮**；`KbFilesView` 的 `← 返回` 只回到本组件内部 `view={kind:'home'}`。
- 侧栏高亮、栏目记忆与刷新恢复：
  - `src/renderer/sectionMemory.ts` 中 `SECTION_MEMBER_PAGES['ai-planet']` 含 `'ops-knowledge'`，`sectionOfPage('ops-knowledge') === 'ai-planet'`。侧栏「AI星球」按钮（`aiModuleNav` 中 `page='ai-planet'`，`perm='menu.planet'`，无 `hidden`）在本页带 `nav-active`（前提是 `canMenu('menu.planet')` 使侧栏按钮被渲染）。
  - 访问本页触发 `sectionMemory.record('ops-knowledge')`，把内存 Map 中 `'ai-planet'` 栏目的记忆页设为 `'ops-knowledge'`。此后点击侧栏「AI星球」执行 `resolveSectionTarget('ai-planet', memory, candidate => pageAllowed(candidate))`：`remembered='ops-knowledge'` 且 `pageAllowed('ops-knowledge')` 为 true（只要还有 `menu.planet.ops`）→ **留在本页而不回 `ai-planet` 首页**。`sectionMemory` 仅存内存，刷新即清空。
  - 刷新恢复：App 在 `[page]` effect（L1508–1510）写 `sessionStorage['yd:last-page']='ops-knowledge'`。`[profile]` effect（L1491–1506，deps 仅 `[profile]`）先检查当前 `page`（刷新首帧 `'ie-browser'`）的 `pageReachable` 通过，再读 `LAST_PAGE_KEY`，`if (saved && pageAllowed(saved)) setPage(saved)` → 有 `menu.planet.ops` 才恢复本页（与 `cb-news` 的恒 `pageAllowed` 不同）。
  - 权限收回：`profile` 引用变化（`SessionGate.tsx` L328–358 的 60s 轮询 / 15s 节流 focus/visibilitychange，且仅当 `JSON.stringify` 变化才更新 ref）时，若 `menu.planet.ops` 被收回 → `pageReachable` false → L1493–1496 跳到 `aiModuleNav.find(item => canMenu(item.perm))`（**该 find 不过滤 `item.hidden`**，可能落到 `hidden: true` 的 `ai-art`/`ai-video`）或兜底 `'dashboard'`（`'dashboard'` 不在 `aiModuleNav`，会落入 L2732 `if(!current) return null` 后的不可达死代码导致 `<main>` 空白，且写入 `yd:last-page='dashboard'` 与 `sectionMemory['ai-hq']='dashboard'`）。若 `profile` 引用未变而直接 `setPage` 进入无权限状态，`pageAllowed` false 只卸载 `<KnowledgeHub/>`，保留空 `<PageFrame>`，不触发跳转。
  - 全局浏览器联动：本页不在 `App.tsx` L1900 白名单（`ebay`/`ie-browser`/`ebay-search-collect`/`article-crawler`）且 `page !== 'tasks'`，进入本页时 App 全局 effect（L1897–1909）会调用 `window.desktop.browser.hide()` 隐藏原生浏览器视图。
- 首页视图（`KnowledgeHub.tsx` L50–184，`view.kind==='home'`）结构：
  - 根 `<section className="kb-hub">`：`<h1>知识库</h1><p>两大类：智能体知识库 · 自定义知识库</p>`；搜索框 `<input className="kb-hub-search" placeholder="搜索知识库…">`；按钮 `MaxKB 控制台`（调 `window.desktop.system.openExternal(maxkbConsoleUrl())`，由 `getServerBaseUrl()` 取 origin、`port='8080'`、`pathname='/'` 拼出，异常回退 `'http://114.55.149.192:8080/'`）；主按钮 `＋ 创建自定义知识库`（`setCreateOpen(true)`）。
  - 三个筛选按钮 `.kb-hub-tabs`（当前项 class `active`，**无 `role="tab"`/`aria-selected`**）：`全部`、`智能体知识库 · {generatedCount}/{data.agents.length}`（`data` 非空才显示计数）、`自定义知识库 · {data.customs.length}`。
  - `GuardianSection`（守卫技能区，L129）在 `.kb-hub-body` 最上方、**`all`/`agent`/`custom` 三个页签全部渲染**，位于智能体知识库与自定义知识库两节之上；搜索框 `query` 不影响 `GuardianSection`。
  - 智能体固定 4 槽位 `KB_AGENTS`（`src/main/services/MaxkbKnowledgeService.ts` L22–27）：
    1. `sourcing` 选品分析师（色 `#0ea5e9`，字 `选`，副标 `1688 商品机会评估 · 亚马逊选品分析`）
    2. `listing` Listing精造师（`#10b981`，`精`，`多平台 Listing 文案 · 母语级多语翻译`）
    3. `compliance` AI合规顾问（`#f59e0b`，`规`，`合规规则问答 · 知识库检索`）
    4. `ops` AI运营助理（`#8b5cf6`，`运`，`运营数据 · 文案与推广支持`）
    `NAME_TO_AGENT` 按数组顺序用正则匹配库名：`/Listing精造师/`→`listing`、`/选品|选品分析师/`→`sourcing`、`/合规/`→`compliance`、`/运营/`→`ops`；每个槽位 `kb` 取第一个命中的 dataset。
  - 已绑定卡：徽标 `智能体`，若 `slot.kb.id` 在守卫技能 `targetKbId` 集合（`guardianKbIds`）中追加徽标 `守卫写入`；统计 `<b>{documentCount}</b> 文件` 与 `<b>{chunkCount}</b> 片段`（**`KbView.chunkCount` 在 `MaxkbKnowledgeService.ts` L202 硬编码为 `0`，故这里永远显示 `0 片段`**）；`更新 {formatDate(updateDate)}`（`toLocaleString('zh-CN',{hour12:false})`，空为 `—`）；按钮 `文件管理`（`setView({kind:'kb', kb: slot.kb})`——**传入的是点击当时的 `slot.kb` 快照对象**，详情页头部计数/更新时间是旧快照，不会随后台刷新自动变）与 `提问它`。
  - 未绑定卡：`<small>尚未解析到专属知识库</small>` + 主按钮 `解析已声明知识库`（busy 时 `解析中…`，`disabled={busy === slot.key}`）→ IPC `kb:ensure-agent` → `ensureAgentKb`（`MaxkbKnowledgeService.ts` L239–250）：**不在 MaxKB 创建知识库**，只是按 `MAXKB_KNOWLEDGE_DATASETS` 重新解析声明 ID 列表，成功后调 `load()`（注意 `fetchDatasets` 有 30s `kbCache` TTL）。
  - 自定义知识库：`customs` = 已声明且成功拉取、但未被 `NAME_TO_AGENT` 任何正则命中的库（`category:'custom'`、描述兜底 `个人自定义知识库`、图标字 `自`、徽标 `自定义` + 可选 `守卫写入`）。卡片支持两步内联删除（见第 3 节）。空态 `<div className="kb-hub-empty">暂无自定义知识库，点击右上角「创建自定义知识库」开始。</div>`。
  - 搜索口径：`keyword = query.trim()`，客户端 `includes` **区分大小写**过滤；`agents` 匹配 `slot.name` 或 `kb?.name`，`customs` 匹配 `kb.name` 或 `kb.description`。筛选后 `agents` 为空时只渲染空 `.kb-hub-grid`，无空态文字。
- 文件管理视图 `KbFilesView`（`KnowledgeHub.tsx` L264–523，`view.kind==='kb'`）：
  - 头部 `<section className="kb-hub kb-files">`：`← 返回`（`setView({kind:'home'}); void load()`）→ 回首页并重新拉取；`<h1>{kb.name}` + 徽标（`智能体`/`自定义`）；副标 `<p>{kb.documentCount} 文件 · {kb.chunkCount} 片段 · 更新 ...</p>`（props 快照，`kb.chunkCount` 为 0）。
  - 右上 `<select className="kb-cat-select" title="上传归类到">`：首项 `上传到：未分类`（`value=''`），其余选项文案 `上传到：{item.path}`（`path` 以 `' / '` 连接父子路径），**option 的 `value` 是叶子 `item.name` 而非 `path`**。隐藏 `<input type="file" multiple accept=".md,.mdx,.txt,.pdf,.docx,.pptx,.png,.jpg,.jpeg,.gif,.svg,.webp">`；主按钮 `↑ 上传文件`/`上传中…`（`disabled={busy==='upload'}`）。
  - 分类栏 `.kb-cat-bar`（L439–463）：根按钮 `全部 {allDocs.length}`（`rootFilter='all'`）、顶层分类 `{node.name} {countSubtree(node.name)}`（点击 `drill=[node.name]`）、`未分类 {noneCount}`（`rootFilter='none'`）；下钻后显示 `← 全部` 与 `/ {name}` 面包屑（最后一段 class `current`）及子分类按钮。`subtreeSet` 按 **`name`** 关联 `parent`（因此同一 kb 内分类名全局唯一是前提）。下钻路径若因重命名/删除失效，由 `useEffect`（L397–408）自动裁剪。右侧 `＋ 新建分类` / `＋ 在「${current}」下新建` 与 `管理`（仅 `categoryNodes.length > 0` 时显示）。
  - 上传分类自动跟随（`useEffect` L411–415）：仅当当前选中分类 `current` 是**叶子分类**（`every node => node.parent !== current`）时把 `uploadCat` 设为 `current`，否则重置为 `''`（未分类）。
  - 上传实现 `uploadDocs`（`MaxkbKnowledgeService.ts` L304–315）：逐文件 `fsp.readFile` → FormData `file` Blob → `POST /workspace/default/knowledge/${kbId}/document` **串行上传**，直接把文件字节交给 MaxKB，**没有客户端 `pdf-parse` 解析**（勿被文件头旧注释误导）。全部传完后若 `uploadedIds.length && category` 调一次 `assignDocs`；随后 UI 调 `kb.parse`（实为 noop，见下）再 `load()`。中途某文件失败会中断循环、已上传文件留在服务端且不调用 `load()` 刷新，仅设置 `failure`（兜底文案 `上传失败`）。
  - 文件表 `.kb-files-table` 7 列：`文件名 | 分类 | 大小 | 片段 | 状态 | 更新时间 | 操作`。空态文案三种：`加载中…`、`暂无文件，点击「上传文件」添加第一篇文档。`、`当前分类下暂无文件。` 表格内**没有预览按钮**（GraphRag IPC `kb:graph-stats`/`kb:graph-expand`/`kb:graph-rebuild` 虽在 `main.ts` L3207–3209 注册，但 `KnowledgeHub.tsx` **完全没有调用**）。
  - 行内 `<select title="移动到分类" value={doc.category ?? ''}>` 调 `assignDocs` → `syncDocCategoryServer`（PUT `.../document/${docId}` 写 `meta.category`，空则删除该键；service 代码用 `meta.category`，旧注释提 `tags[]` 已过时）。
  - `listDocs`（L253–270）字段映射：`size = char_length ?? 0`（**字符数被 `formatSize` 按字节格式化为 `B`/`KB`/`MB` 显示**）、`chunkCount = paragraph_count ?? 0`（注意此处读的是 `paragraph_count`，与 `KbView.chunkCount=0` 不同）、`category = doc.meta.category`（字符串 trim，否则 `''`）。`categories` 为本地注册表节点加服务端出现的孤儿 `doc.category` 拼成的顶层节点。
  - 状态与进度映射缺陷（写规则与测试必须按源码事实）：
    - `mapStatus`（L273–279）：空→`'UNSTART'`，`'nnn2'`→`'DONE'`，`'nnn1'`→`'EMBEDDING'`，其余 `toUpperCase()`。
    - `RUN_META`（L18–24）只定义 `DONE`(已解析,`done`)、`RUNNING`(解析中,`running`)、`UNSTART`(未解析,`idle`)、`FAIL`(解析失败,`fail`)、`CANCEL`(已停止,`idle`)——**缺 `EMBEDDING`**，导致 `'nnn1'`/`EMBEDDING` 回落成 `UNSTART` 显示 `未解析`（`idle`），按钮也渲染 `解析` 而非 `停止`。
    - 3 秒轮询 `useEffect`（L287–291）只在 `payload.docs.some(doc => doc.run === 'RUNNING')` 时启动，因此 `EMBEDDING`/`nnn1` 与 `UNSTART` 都不会维持轮询。
    - `parseProgress`（L290–302）：无 `status_meta`→`0`；`aggs` 非数组或空→`100`；否则 `Math.round((total-pending)/total*100)` 夹紧 0–100（**本身已是百分数 0–100**）；UI L483 却写 `` ` ${Math.round(doc.progress * 100)}%` `` —— **再乘一次 100**，50% 会显示成 `5000%`。
  - 操作按钮：
    - `run==='RUNNING'` → `停止`（`kb:stop-parse`），否则 `解析`（`DONE` 时 `重新解析`，`kb:parse`）。**`parseDocs`（`MaxkbKnowledgeService.ts` L318–320）与 `stopParse`（L322–324）是纯 noop stub**（内部只返回「MaxKB v2 自动解析，无需手动触发」/「不暴露停止解析 API」类说明，不发 MaxKB 请求），点击后 UI 仅重新 `load()`，不会真正重试失败文档或取消解析。
    - 删除文档：两步内联 `删除` → `确认`/`取消`（无 `window.confirm`）→ `kb:delete-docs` → `deleteDocs`（L326–335）逐个 `DELETE`，每个失败只 `console.warn('[maxkb-kb] 删除 doc ... 失败：')` 吞掉、**从不 rethrow** → UI 视为成功并重新 `load()`（若真删失败，reload 后文档仍在）。
- 守卫技能区 `GuardianSection` 与日志/编辑弹窗（`KnowledgeHub.tsx` L630–1017，`src/main/services/KbGuardianService.ts`）：
  - 数据加载：顶层 `KnowledgeHub` 挂载时 `loadGuardian()` 调 `window.desktop.kbGuardian.listSkills()`（`kbGuardian:list-skills`），失败 `catch {}` 静默忽略 → `guardian` 保持 `null`（页面表现为无守卫区数据而非报错）。
  - 事件订阅有两处 `window.desktop.kbGuardian.onRunEvent`：顶层订阅每个事件都 `loadGuardian()`，`event.type === 'finished'` 额外 `load()`；`GuardianSection` 内 L652–675 再订阅一次维护本地 `runStartedAt`/`progress` map（`started`/`progress`/`finished`）。两者卸载时各自清理订阅。
  - 区头：`守卫技能` + `自动收集本地内容 · 增量更新目标知识库` + 主按钮 `＋ 新建技能`。空态 `暂无守卫技能，点击「＋ 新建技能」配置第一条自动更新规则（源目录 → 目标知识库）。`。错误 `<div className="kb-hub-error"><span>{error}</span></div>`（无重试按钮）。
  - 频率标签 `GUARDIAN_FREQ_LABEL`：`manual: '手动'`、`daily: '每日 09:00'`、`weekly: '每周一 09:00'`（弹窗下拉文案为 `仅手动`/`每日 09:00`/`每周一 09:00`，表单 label `运行频率`）。
  - 技能卡：图标 `卫`、`{skill.name}`（`skill.running` 时加 `运行中` 徽标）、`{sourcePath} → {targetKbName}`、启用勾选框 `checked={skill.enabled}` `title={skill.enabled?'已启用':'已停用'}`（切换调 `kbGuardian:update-skill` 传整份技能字段+新 `enabled`）。统计 `上次运行 ...`（无则 `—`）、`lastStats` 的 `新增 / 更新 / 跳过` 及 `失败`（>0 才显示）。按钮 `立即执行`/`运行中…`（`disabled={skill.running || busy===\`run:${id}\`}`）、`日志`、`编辑`、两步删除 `删除`→`确认`/`取消`。
  - `runNow`（`kbGuardian:run-now`）返回 `{queued, reason?}`；`!result.queued && result.reason` 时 `setError(result.reason)`（如 `'技能不存在'`、`'该技能正在运行'`）。主进程所有技能执行共用一条全局 Promise 链 `this.queue` 串行排队。
  - 进度条 `.kb-guardian-progress` **只在 `skill.running && (prog || startedAt) && elapsed > 30_000`（严格大于 30 秒）才显示**；有运行中技能时本地 1s `setInterval` 刷新计时。文案形如 `⏳ 已运行 Xs · 已处理 P/T · 新增 ... · 更新 ... · 跳过 ... · 软→硬 ...`，百分比 `Math.min(100, Math.round(processed/total*100))`，`total<=0` 时走不确定进度样式。
  - 新建/编辑守卫弹窗 `GuardianSkillDialog`（L797–884，`.kb-dialog-backdrop` 内 `role="dialog" aria-modal="true"`）：
    - 挂载即调 `window.desktop.kb.list()` 汇总 `agents[].kb` 与 `customs` 作为候选 `kbs`；`targetKbId` 未设时默认第一个候选；`kb.list()` 失败 `catch` 设置 `'知识库列表加载失败'`。
    - 字段：`技能名称 *`（maxLength 40）、`源目录 *` + `选择目录`（`kbGuardian:pick-dir`，原生 `openDirectory`，title `选择守卫源目录`）、`文件类型` 固定四项开关 `['.md','.txt','.pdf','.docx']`（新建默认 `['.md','.txt']`）、`目标知识库 *` select（空候选时 `<option value="">暂无可选知识库</option>`）、`运行频率`、勾选框 `启用该技能（定时与启动补跑生效）`。
    - 校验顺序逐字：`技能名称不能为空` → `请选择源目录` → `请至少选择一种文件类型` → `请选择目标知识库`（且必须在已加载 `kbs` 中找到——若 `kb.list()` 失败，即使手填了 `targetKbId` 也过不了这条校验而无法保存）。提交失败 `<p className="kb-dialog-error">` 兜底 `保存失败`。
  - 运行日志弹窗 `GuardianLogsDialog`（L887–1017，`role="dialog" aria-modal="true"`，`<h3>运行日志 · {skill.name}</h3>`）：
    - 打开时 `kbGuardian:list-logs`，**加载失败 catch 设 `[]`**（接口失败与「无日志」同样显示 `暂无运行日志。`）。`skill.running` 时每 3s 轮询，但 `skill` 是打开弹窗那一刻的快照 prop——若父组件后续把 `running` 刷成 false，`logsFor` 里的旧快照 `skill.running` 不会自动更新，轮询可能继续按旧值跑。
    - 触发方式标签 `手动`/`定时`/`补跑`；状态文案 `成功`(`done`)/`部分失败`/`失败`(`fail`)，但 class 判定里 **`partial` 也套 `kb-run fail` 红色样式**。
    - `▼ 详情`/`▲ 收起`（带 `aria-expanded`）展开后显示 `耗时：Xs` 或 `运行中…`、失败明细 `{name}：{reason}`、统计 chips `新增/更新/跳过` + `失败 N` + `🧹 孤儿 N`（title `本次清理的孤儿文档数`）+ `🔁 软→硬 N`。
    - `🔁 重试失败项`/`⏳ 重试中…`（`disabled={log.failures.length===0 || isRetrying}`）调 `kbGuardian:retry-failed` `{skillId, logId}` → 成功显示 `重试完成：处理 X · 成功 Y · 跳过 Z · 仍失败 W`（`failed===0` 用 `ok` 样式否则 `err`），异常显示 `err`（兜底 `重试失败`）。
  - 守卫调度器与增量机制（主进程独立运行，不依赖本页是否打开）：
    - 启动点：`app` ready 流程（`main.ts` L5171–5174）调 `startScheduler()`、`scheduleCatchup()` 与 `SampleLibraryKbGuardianLauncher.ensure(...)`；另在 `main.ts` L377 调用 `setCategoryResolver(buildSampleLibraryCategoryResolver())`（守卫上传可按样例库分类解析器打 `meta.category`）。
    - 常量：`TICK_MS = 60_000`（`unref`）、`CATCHUP_DELAY_MS = 60_000`（启动 60s 后 `tick(true)` 补跑）、`DAILY_HOUR = 9`、`PARSE_POLL_MS = 4_000`、`PARSE_TIMEOUT_MS = 5*60_000`、`LOG_LIMIT_PER_SKILL = 20`。
    - 到期判定 `due`：`manual` 永不自动触发；`daily` 正常 tick 要求 `now.getHours() >= 9 && last < startOfToday()`，而**启动补跑 `catchup` 只判 `last < startOfToday()`，不看小时——凌晨 00:30 启动也会在 60s 后补跑当天任务**；`weekly` 以周一 00:00 为界（`day = getDay()===0 ? 7 : getDay()`），正常 tick 要求周一且 `getHours() >= 9 && last < startOfWeek()`，补跑只判 `last < startOfWeek()`。跳过 `!skill.enabled` 或运行中的技能，触发类型记 `'schedule'`/`'catchup'`。
    - 持久化在 `userData/kb-guardian-skills.json`（结构 `{skills, hashes, logs}`），**不是 localStorage**。按文件 sha256 做增量；内容变化的文件采用**先删旧 MaxKB 文档再上传新文档**（产生新 docId，避免旧切片残留）。`window-all-closed` 等主进程退出时定时器随之终止。

## 3. 硬门禁与禁止事项

- 权限与接口边界（前端门禁 ≠ 接口门禁）：
  - 页面可见性必须保持 `pageAllowed('ops-knowledge')`（`menu.planet.ops`）与 `alive('ops-knowledge')` + `PageFrame` 的既有三层结构，不得把内层 `pageAllowed` 删掉或放宽成 `canMenu('menu.planet')`（否则仅有 `menu.planet` 一级码的成员会看到知识库内容）。
  - `kb:*` 与 `kbGuardian:*` IPC handler（`src/main/main.ts` L3175–3187、L3207–3209、L3219–3232）**全部没有权限码、登录 session 或 orgId 校验**（主进程全文无 `assertPermission`/`requirePermission` 拦截这些通道）。`menu.planet.ops` 纯粹是渲染层入口门禁，规则与验收不得声称「后端接口已校验 `menu.planet.ops`」。如需补 IPC 鉴权属于行为变更，须先与用户确认。
- MaxKB 数据源与环境变量硬约束（`MaxkbKnowledgeService.ts`）：
  - 声明库列表只来自 `process.env.MAXKB_KNOWLEDGE_DATASETS`（英文逗号分隔、逐项 trim），在**主进程启动时定格**；运行中修改 `.env.local` 的 `MAXKB_KNOWLEDGE_DATASETS` 不会生效，必须重启应用。
  - `baseUrl()` 取 `process.env.MAXKB_BASE_URL`（去末尾 `/`），缺失抛 `'未配置 MAXKB_BASE_URL（请检查 .env.local）'`；token 取 `process.env.MAXKB_ADMIN_TOKEN`，缺失抛 `'未配置 MAXKB_ADMIN_TOKEN：阶段 1.5 publish-maxkb-agent.mjs 注入；运行期只读场景可使用 secret_key 替代'`。请求发往 `${base}/admin/api${pathname}`，`Authorization: Bearer <token>`；HTTP 非 ok 抛 `` `MaxKB admin 服务响应异常（HTTP ${status} ${statusText}）` ``；业务体 `code !== 200` 抛 `payload.message || 'MaxKB admin 业务错误（code=...）'`。
  - `fetchDatasets()` 对声明 ID **逐个串行**请求 `GET /workspace/default/knowledge/${id}`，单个库拉取失败只 `console.warn('[maxkb-kb] 拉取 KB ... 失败：')` 跳过（所以「声明了 N 个但列表少几个」是静默丢库而非报错）；结果缓存 30 秒（`KB_CACHE_TTL_MS = 30_000`）。`fetchRawDocs`（`GET .../document`）**不走缓存**。
  - `ensureAgentKb` 绝不向 MaxKB 发起创建知识库请求，只做重新解析；三档失败文案逐字见第 4 节，不得篡改其中的操作指引（MaxKB Web Console 地址、`.env.local` 变量名、重启应用要求）。
  - 创建与删除自定义知识库在 CE 版被硬禁用：`createCustom` 无条件抛 `ERR_KB_CREATE_UNSUPPORTED` = `'MaxKB v2.10.5-lts CE 暂不支持 API 创建知识库；请在 MaxKB Web Console（http://114.55.149.192:8080/admin）手动创建后，将 KB ID 加入 .env.local 的 MAXKB_KNOWLEDGE_DATASETS'`；`deleteKb` 无条件抛 `ERR_KB_DELETE_UNSUPPORTED` = `'MaxKB v2.10.5-lts CE 暂不支持 API 删除知识库；请在 MaxKB Web Console 操作'`。**禁止把 `CreateKbDialog` 或卡片「删除」改成假装成功的本地假创建/假删除**，也不得在未升级 MaxKB 授权/版本前绕过该报错；UI 上保留这两个入口只是承载明确报错指引。
- 本地分类注册表与 `meta.category` 同步约束：
  - 分类树只存在本地文件 `path.join(app.getPath('userData'), 'maxkb-kb-categories.json')`，结构 `{ kbCategories: Record<kbId, KbCategoryNode[]> }`；`saveRegistry` 写盘失败只 `console.warn('[maxkb-kb] 分类注册表写入失败：')`（UI 仍提示成功/正常关闭，刷新后分类可能回退）。节点关联键是**分类名 `name`**，不是 ID。
  - `createCategory`（L354–363）门禁：`分类名称不能为空` → `父分类不存在`（按 `name` 匹配父节点）→ `同名分类已存在`（**按 `name` 在本 kb 全深度查重**，因此不能在不同父分类下建同名子分类）。
  - `renameCategory`（L365–383）：先查 `同名分类已存在`，再调 `syncDocCategoryServer` 改服务端文档 `meta.category`，再改本地节点 `name` 及所有子节点 `parent`，最后 `saveRegistry`。
    - **关键坑**：`syncDocCategoryServer`（L174–187）把 `fetchRawDocs` 与所有 PUT 整体包在一个 `try/catch` 里**只 `console.warn` 吞错**。一旦 MaxKB 侧同步失败，本地注册表照样改名并落盘成功；而 `listDocs` 读的是服务端 `doc.meta.category`，下次 `load()` 时文档仍带旧分类名，旧分类名会作为孤儿节点重新出现在顶层分类栏（表现为「改名后旧分类复活/文档回到旧分类」）。修改分类逻辑不得隐瞒或加剧这一不一致。
  - `deleteCategory`（L385–406）：按 `parent` 名称链计算整个子树 `subtree`，对子树内分类下的文档调 `syncDocCategoryServer` 清除 `meta.category`（同样吞错），本地移除子树所有节点并落盘。**绝不删除 MaxKB 里的文档本身**，只把文档回落到未分类。
  - 弹窗交互约束：`CreateKbDialog`、`CreateCategoryDialog`、`ManageCategoryDialog`、`GuardianSkillDialog`、`GuardianLogsDialog` 全部是**内联渲染**（非 `PagePortal`）的 `.kb-dialog-backdrop`（`role="presentation"`，点击遮罩且 `!busy` 时关闭）+ 内部 `role="dialog" aria-modal="true"`。因为内联在保活的 `KnowledgeHub` 内，切页签/切路由隐藏时弹窗 state 保留、重新显示时会重新出现。它们带 `-backdrop` class，可见时会命中 `modalSuppression` 选择器（`[class*="-backdrop"]`）触发原生浏览器视图临时摘除；被隐藏时 `isVisibleInTree` 为 false 不触发抑制。
- 守卫技能安全与门禁：
  - `GuardianSkillDialog` 的源目录只能经原生目录选择器或已有值确定，文件类型限定 `['.md','.txt','.pdf','.docx']` 子集；保存前四项必填校验顺序不得打乱。删除守卫技能只删 `kb-guardian-skills.json` 中的技能与配置，不得擅自去 MaxKB 删除已入库文档。
  - 守卫「改动先删后传」与「定时/补跑在主进程后台执行」是既有设计；不得把守卫改成依赖本页 `PageFrame` 可见才跑，也不得把补跑改成强制只在 09:00 后执行（除非用户明确要求改规则）。

## 4. 错误文案与持久化边界

- 加载与列表错误（首页）：
  - `load()` 在挂载时（`useEffect(...,[load])`，L67）调 `window.desktop.kb.list()`（`kb:list` → `maxkbKnowledgeService.list()`）。失败把 `reason.message` 直接存入 `failure`（**不走 App 的 `readableError` 清洗，也不剥 Electron 前缀**），UI 渲染 `<div className="kb-hub-error"><span>{failure}</span><button>重试</button></div>`（有 `重试` 按钮重新调 `load`）。
  - 因此界面实际出现的错误文本常带 Electron IPC 原样包装前缀：`Error invoking remote method 'kb:list': Error: ...`。写测试匹配错误时应断言核心子串（如 `MAXKB_KNOWLEDGE_DATASETS`、`MaxKB admin`），不要对整串做全等。
  - `ensureAgentKb` 四类错误文案逐字：
    1. 未声明任何 ID：`` 未配置 MAXKB_KNOWLEDGE_DATASETS：请在 MaxKB Web Console（http://114.55.149.192:8080/admin）创建知识库后，把 KB ID 以英文逗号分隔填入 .env.local 的该变量，然后重启应用 ``
    2. 声明了但一个都没读到：`` `MAXKB_KNOWLEDGE_DATASETS 声明了 ${declaredCount} 个知识库，但一个都没能读取到。通常是 MAXKB_ADMIN_TOKEN 未配置或已失效，也可能是 MAXKB_BASE_URL 不可达。请在 .env.local 补齐后重启应用（主进程在启动时定格环境变量)` ``（注意右括号是中文全角 `）`，完整句末为 `）`）
    3. 其他库读到了但本槽位缺失：`` `MAXKB_KNOWLEDGE_DATASETS 已声明的知识库中没有「${name}」对应的库（库名需匹配 ${regex}）。请在 MaxKB Web Console 创建该知识库并把 KB ID 加入 .env.local 的 MAXKB_KNOWLEDGE_DATASETS，然后重启应用` ``
    4. 未知智能体 key：`` `未知的智能体键：${agentKey}` ``
- 各弹窗与操作的错误处理差异（极易写错，逐项对照）：
  - `CreateKbDialog`（L230–261，`role="dialog" aria-modal="true"`，标题 `<h3 id="kb-create-title">创建自定义知识库</h3>`）：字段 `名称 *`（maxLength 60，placeholder `例如：我的选品笔记`）、`描述`（maxLength 200，placeholder `用途说明（可选）`），提交按钮 `创建`/`创建中…`（`disabled={busy || !name.trim()}`）。空名前端报 `名称不能为空`；`createCustom` 抛出的 CE 不支持原文直接显示在 `<p className="kb-dialog-error">{error}</p>`（兜底 `创建失败`）。
  - 自定义卡删除 `CustomKbCard.remove`（L190–199）：两步内联 `删除` → `确认删除`/`删除中…` + `取消`，**不用 `window.confirm`**；失败 `catch { setBusy(false); setArmed(false) }` —— **完全吞掉 `ERR_KB_DELETE_UNSUPPORTED` 错误，UI 无任何提示地退回「删除」按钮**。这是当前代码事实，不得写成「删除失败会弹出提示」；若要改善须先与用户确认。
  - 守卫技能卡删除 `remove`（`KnowledgeHub.tsx` L704–715）：`try { ... } finally { setBusy('') }` **没有 `catch`**，失败会产生未处理 Promise rejection、界面静默无提示且 `armed` 保持 true。
  - 文件上传失败：`KbFilesView` catch 设置 `failure`（`reason.message` 或兜底 `上传失败`），展示在文件页错误条；文件页初始 `load` 失败也走 `failure` 展示（带重试）。
  - 分类弹窗错误：
    - `CreateCategoryDialog`（L526–555）：标题 `新建分类` 或 `在「${parent}」下新建子分类`，输入框 maxLength 40，placeholder `例如：平台规则 / 国家法规`（有父级时 `例如：Amazon / 美国`——**只是示例文案，输入 `a / b` 不会拆成两级路径**，仍按单个 `name` 保存），支持 Enter 提交；错误 `分类名称不能为空` / `父分类不存在` / `同名分类已存在`，兜底 `创建失败`。
    - `ManageCategoryDialog`（L558–622）：每行输入框 maxLength 40 + `保存`/`保存中…` + 两步 `删除`/`确认删除`/`删除中…` + `取消`（均 `disabled={busy !== ''}`）。提示文案逐字：`删除分类不会删除文件；删除父分类会连同其下所有子分类一起移除，相关文档回落到「未分类」。` 底部关闭按钮 `完成`。错误显示 `<p className="kb-dialog-error">`，兜底 `重命名失败` / `删除失败`。
  - 守卫运行/重试错误：`runNow` 未入队时把 `result.reason` 显示在守卫区 `.kb-hub-error`（无重试按钮，仅文字）；日志弹窗内重试失败显示在弹窗内 notice（`err` 样式），不影响主页 `failure`。
- `window.alert` / `confirm` / `prompt` / 全局 `error` 条边界：
  - `KnowledgeHub.tsx` 全文 **0 处 `window.alert`、0 处 `window.confirm`、0 处 `window.prompt`**，所有确认均为组件内两步按钮或表单弹窗。
  - 本页挂载在 L2747，**不渲染 App 级 `error` state**（App 的 `{error && <div className="error">…}` 在 L2845 采集浏览器 `<section>` 内部，本页不可见）。本页错误只通过本组件的 `failure`、`kb-hub-error`、`kb-dialog-error`、守卫 `error`、日志重试 notice 展示，均无 `role="alert"`（仅 `kb-dialog-backdrop`/`role="dialog"` 语义）。
- 持久化位置汇总（不得混淆存储介质）：
  - MaxKB 文档与解析状态：远端 MaxKB 服务（`MAXKB_BASE_URL` 指向实例，admin API `/workspace/default/knowledge/...`），不在本地 SQLite。
  - 文档分类归属：服务端 `document.meta.category`（`MaxkbKnowledgeService` 读写）+ 本地分类树定义 `userData/maxkb-kb-categories.json`。
  - 守卫技能、文件 sha256 哈希与最近 20 条运行日志：`userData/kb-guardian-skills.json`。
  - 渲染层本组件 **0 处直接读写 `localStorage`**（不写 localStorage 草稿）；`sessionStorage['yd:last-page']='ops-knowledge'` 由 App 外壳 L1509 写入；`sectionMemory` 的 `'ai-planet'→'ops-knowledge'` 只存内存 Map；顶部搜索词 `query`、当前 `tab`、`view`、弹窗开关只存 React state（随 `pageAllowed` false 卸载或刷新丢失）。
