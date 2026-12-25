# 开发规则：AI总部 → AI飞书

pageKey：`feishu`　对应文件：`docs/dev-rules/feishu.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：AI总部下的「AI飞书」，label `AI总部 → AI飞书`，`location.page === 'feishu'`。规则键固定为 `feishu`（`src/shared/devRules.ts` `DIRECT_PAGE_RULE_PAGES.feishu = 'feishu'`，优先于 `subTab`/`ebayTab`/`optimizeMode` 命中）。
- 页面性质：**纯展示型说明面板**。`FeishuBotPage` 组件本身不发 IPC、没有按钮或输入框、没有交互分支；真正的飞书长连接机器人在主进程独立运行（详见第 2、3 节）。页面上写的「机器人代码已启用」是写死的文案，**不代表飞书机器人真的连上了**。
- 挂载锚点（`src/renderer/App.tsx` L2885 逐字）：
  `{alive('feishu')&&<PageFrame show={page==='feishu'}>{ pageAllowed('feishu') && <FeishuBotPage activeTask={activeTask} />}</PageFrame>}`
  - 组件 `FeishuBotPage` 定义于 `App.tsx` L6490–6509，签名 `function FeishuBotPage({ activeTask }: { activeTask: SelectionTask | null })`。只接收一个 prop：`activeTask`（下面详述其来源与滞后性），**无 `onBack` 回调**。
  - 不在 `aiModuleNav`（L122–136）中 → L2732 通用栏目 IIFE `!current` 返回 `null`，不重复渲染。
- 权限门禁精确口径：
  - `PAGE_PERM.feishu = 'menu.hq.feishu'`（`App.tsx` L1394）。
  - `menu.hq.feishu` 是 `src/shared/menuPermissionTree.ts` 中 `menu.hq.cards` 的二级卡，**不是**顶级树节点 code → `canMenu('menu.feishu')`（无此项）或 `canMenu('menu.hq.feishu')` 都退化为 `hasPermission(profile, 'menu.hq.feishu')`。
  - `pageAllowed('feishu')` = `hasPermission(profile, 'menu.hq.feishu')`（owner 或 `permissions==='ALL'` 恒 true，否则 `permissions.includes('menu.hq.feishu')`）。
  - 本页不在 `aiModuleNav` → `pageReachable('feishu')` = `pageAllowed('feishu')` = `hasPermission('menu.hq.feishu')`。
  - 一级码与子卡码关系：只持 `menu.hq` 一级码（如预设角色 `OPERATOR`，`server/src/modules/rbac/permissions.ts`）`canMenu('menu.hq')` 为 true 能看到侧栏「AI总部」并进入 `ai-hq`，但因没有 `menu.hq.feishu` 看不到「AI飞书」卡、也 `pageAllowed('feishu')` 为 false；只持 `menu.hq.feishu` 卡码的用户 `canMenu('menu.hq')` 因 `hasMenuAccess` 认二级卡为 true，能正常从侧栏 → `ai-hq` → 卡片进入本页。
- 三层保活与权限联动：
  - `'feishu'` 在 `KEEP_ALIVE_PAGES`（`src/renderer/pageKeepAlive.ts` L12；受 `pageKeepAlive.test.ts` 对 `{alive('feishu')` 与 `show={page==='feishu'}` 字面守卫约束）。
  - `alive('feishu')`（`App.tsx` L1428–1430）：visited Set 只增不减，首次访问后恒 true。
  - `<PageFrame show={page==='feishu'}>`（`src/renderer/PageFrame.tsx`）：切走仅外层 `div` 变 `display:none`（`yd-page-frame-hidden`），子树不卸载，`PageVisibilityContext` 传 `false`（`FeishuBotPage` 未消费该 context）。页面隐藏的 `activeTask` 仍随 App 层 props 更新重渲染（只是 DOM 不可见）。
  - 内层 `pageAllowed('feishu')` 变 false 时真正卸载 `<FeishuBotPage/>`，外层 `<PageFrame>` 留空（**不渲染「无权限」提示文案**）；重新授权后重挂（本组件无内部 state，视觉无差异）。

## 2. 流程框架与上下游衔接

- 上游入口（唯一 UI 卡片入口）：`ai-hq` 栏目首页（L2732 `page==='ai-hq'` 分支，外层 `canMenu('menu.hq')`）第 3 张卡「AI飞书」：
  - 权限：`hasPermission(profile, 'menu.hq.feishu')` 包裹。
  - 点击：`<div className="ai-crossborder-card clickable" onClick={()=>setPage('feishu')}>`。
  - 文案：logo 色 `#7c3aed`（方框加号 SVG `<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 12h8M12 8v8"/>`），`<b>AI飞书</b><em className="ready">进入</em>`，**无 `<small>` 副标**。
  - 上游规则见 `docs/dev-rules/ai-hq-home.md`（规则键 `ai-hq-home`）。
  - 非卡片路径：`sessionStorage['yd:last-page']='feishu'` 刷新恢复（需 `pageAllowed` 即 `menu.hq.feishu`）或直接 `setPage('feishu')`。
- 下游与离开路径：
  - 本页内部**没有任何按钮、链接、`setPage` 或跳转**（无「返回 AI总部」按钮，也不跳 `llm-keys`/`online-advisor`/`system-admin`）。
  - 侧栏高亮与栏目记忆：`SECTION_MEMBER_PAGES['ai-hq']` 含 `'feishu'`（`src/renderer/sectionMemory.ts`）→ `sectionOfPage('feishu') === 'ai-hq'` → 侧栏「AI总部」按钮（若 `canMenu('menu.hq')` 渲染）带 `nav-active`（`App.tsx` L6487）。
    - 访问本页写入内存 `sectionMemory['ai-hq'] = 'feishu'`。从本页点侧栏「AI总部」时，只要 `pageAllowed('feishu')` 为 true，`resolveSectionTarget` 就会因记忆页解析回本页 → **留在 `feishu` 回不到 `ai-hq` 卡片首页**（除非先点其它侧栏栏目或刷新清掉内存记忆）。`sectionMemory` 不持久化。
- 刷新恢复与权限收回：
  - App 的 `[page]` effect 写 `sessionStorage['yd:last-page']='feishu'`。`[profile]` effect（deps **仅 `[profile]`**）调 `src/renderer/pageLanding.ts` 的 `resolveProfileLandingTarget` 并按 `canRenderPageContent` 校验 `saved` 真实可渲染 → 有 `menu.hq.feishu` 即恢复本页（不再要求首帧 `'ie-browser'` 先过 `pageReachable`）。
  - 停留时 `menu.hq.feishu` 被收回（`profile` 引用变化，如 `SessionGate.tsx` 60s 轮询或节流 focus/visibilitychange 且 JSON 变化）：`canRenderPageContent('feishu')` 变 false → 自动纠偏到 `resolveLandingFallback`：首个非 `hidden` 且 `canMenu` 通过的栏目首页（取 `SECTION_HOME_PAGES[item.page] ?? item.page` 且可渲染者优先）→ 无可见栏目但有 `dashboard.view` 则落 `'dashboard'`（IIFE 前置分支真实渲染 `<Dashboard/>`）→ 否则落全员可达的 `'system-admin'` 个人自助页。
- `activeTask` 真值来源与滞后陷阱（本页仅有的 2 个动态字段的数据源）：
  - 传给 `<FeishuBotPage activeTask={activeTask} />` 的是 **App 根组件作用域 L1569 的 state**：`const [activeTask, setActiveTask] = useState<SelectionTask | null>(null)`（`activeTask` 初值 `null`）。
  - 切勿与 `App.tsx` L1317 `WatchSkillPage` 内部的局部 `activeTask`（`useState<Task | null>(null)`）混淆——两者毫无关系。
  - 全仓对 L1569 `setActiveTask` 的赋值**只有两处**：
    1. **L1712 `setActiveTask(saved.task)`**：App 挂载只跑一次的 effect（L1704–1765，deps `[]`）中 `window.desktop.tasks.latest()`（preload `tasks.latest` → IPC `task:latest` `main.ts` L3452 → `database?.getLatestWorkspace()` → `AppDatabase.ts` L3078–3088 SQL `SELECT payload, stage FROM selection_tasks ORDER BY created_at DESC LIMIT 1`）。若本地库有任何历史任务，App 启动后 `activeTask` 就会恢复为 `created_at` 最新一条任务；全新空库才是 `null`。
       - 时序：刷新直达 `feishu` 页首帧 `activeTask` 先为 `null`（显示 `暂无任务` / `-`），异步 `task:latest` resolve 后才刷新显示。
    2. **L1962 `setActiveTask(nextTask)`**：手工创建任务流程中 `window.desktop.tasks.create(task)`（IPC `task:create`，`main.ts` L3439–3450，生成 `id: crypto.randomUUID()`、`stage: 'OZON_LIST_PENDING'`、`createdAt` 当前 ISO 时间，`tasks.set` + `database?.saveTask`）成功后调用，随后 L1964 `runPreview(nextTask)`。
  - **关键滞后（stale）特性**：
    - `App.tsx` L1689 订阅 `task:progress` 时**只调 `setProgress(next)`，从不调 `setActiveTask`**。所以手工创建任务后即使预采集/正式采集已推进到 `CONFIRM_RUNNING`/`OZON_LIST_COMPLETED`，本页 `任务状态` 仍停留在创建时的 `OZON_LIST_PENDING`，直到 App 重挂载重新拉 `task:latest`。
    - 飞书机器人指令创建并执行的任务也**不会实时更新本页 `activeTask`**（主进程 `createAndRunTask` 只写 `tasks` Map 和 SQLite、跑 `executeTask`，不向渲染层发更新 `activeTask` 的事件）；本页只有下次 App 重挂载时通过 `task:latest` 才能看到飞书任务，而飞书里发「状态」指令查的是 `getLatestTask()` 实时读 SQLite，**与本页显示可能不一致**。
  - `activeTask` 渲染规则（`App.tsx` L6504 `<dl className="feishu-details">` 内）：
    - `<dt>最近任务</dt><dd>{activeTask?.name || '暂无任务'}</dd>`：`null` 时显示 `暂无任务`，否则 `activeTask.name`。
    - `<dt>任务状态</dt><dd>{activeTask?.stage || '-'}</dd>`：`null` 时显示 `-`，否则**直接显示英文枚举原文**（`TaskStage` 联合类型见 `packages/candidate-domain/src/types.ts` L11：`CREATED` / `PREVIEW_RUNNING` / `PREVIEW_READY` / `CONFIRM_RUNNING` / `OZON_LIST_PENDING` / `OZON_LIST_RUNNING` / `OZON_LIST_COMPLETED` / `SUPPLY_LIST_RUNNING` / `SUPPLY_LIST_COMPLETED` / `PAUSED` / `FAILED`），**没有中文翻译**。
- 页面固定 DOM（`App.tsx` L6490–6509，零条件分支、恒渲染 4 张卡）：
  - `commands` 常量（L6491–6496）4 项逐字：
    1. `采集 Ozon 无线吸尘器 30` / `在 Ozon 按关键词采集，最后的数字是目标数量`
    2. `采集 1688 无线吸尘器 30` / `在 1688 采集并返回 AI 优选数量`
    3. `状态` / `查询最近一个任务的状态和任务 ID`
    4. `帮助` / `在飞书中查看机器人可用指令`
  - 根 `<section className="feishu-page">`：
    - `.feishu-overview`：`<small>FEISHU BOT</small>`、`<h2>用一条飞书指令驱动选品工作台</h2>`、`<p>机器人通过长连接接收指令，复用当前桌面应用的浏览器、采集器和本地数据库。</p>`、`.feishu-flow`（`飞书指令` `<i>→</i>` `本地执行` `<i>→</i>` `结果回传`）。
    - `.feishu-grid` 4 个 `<article>`：
      1. `<article className="feishu-card command-card">`：`指令中心` / `在机器人单聊或群聊 @ 机器人后发送` / `<span>4 条指令</span>`，`.command-list` 内 4 个 `<code>` + `<p>`（不可点击复制）。
      2. `<article className="feishu-card">`：`运行状态` / `机器人与桌面端共用同一个任务执行器`；`.bot-status-row` 硬编码 `✓` 图标 + `<b>机器人代码已启用</b>` + `<small>启动桌面应用后自动建立飞书长连接</small>`（**即使未配 Key、长连接启动失败，这里照样显示绿勾与「已启用」**）；`.feishu-details` 5 行：`当前机制 → 单任务互斥`、`消息安全 → 消息 ID 去重`、`凭证保存 → 本地环境文件`、`最近任务 → …`、`任务状态 → …`。
      3. `<article className="feishu-card setup-card">`：`飞书后台检查清单` / `完成并发布后，机器人才能正式收发消息`，`<ol>` 4 步：
         1. `开启机器人能力` / `在飞书开放平台的应用能力中启用机器人`
         2. `选择长连接订阅` / `订阅 im.message.receive_v1，无需配置公网回调地址`
         3. `申请消息权限` / `读取单聊或群聊 @ 消息，并允许应用身份发消息`
         4. `设置可用范围并发布` / `将使用人加入可用范围，创建并发布应用版本`
      4. `<article className="feishu-card feedback-card">`：`反馈规则` / `任务执行过程中的飞书回复`；3 条 `.feedback-step`：`→ 已接收`（回复平台、关键词和目标数量）、`✓ 任务完成`（`.success`，回复采集数量、AI 优选数量和任务 ID）、`! 任务失败`（`.failed`，回复可读的失败原因，便于重试或处理登录问题）；底部 `<p className="feishu-note">注意：采集依赖本机浏览器会话，电脑和桌面应用需保持运行。</p>`。
- 主进程飞书机器人真实运行机制（页面不查它，但它真实在跑）：
  - 启动链：`startFeishuBot()` 在 `createWindow()`（`src/main/main.ts` L2388，`workspace = new BrowserWorkspace(...)` 之后）被调用；`createWindow` 在 `whenReady`（L5176）、`second-instance`（L5023）、`activate`（L5329）中调用。
  - `.env.local` 加载 `loadLocalEnvironment()`（L294–303，模块加载期 L303 早于 `whenReady` 执行）：
    - 候选路径顺序：打包态 `[userData/.env.local, appPath/.env.local, cwd/.env.local]`；开发态 `[cwd/.env.local, appPath/.env.local, userData/.env.local]`，**只取第一个 `existsSync` 存在的文件**（不合并多个文件）。
    - 逐行匹配 `/^([A-Z0-9_]+)=(.*)$/` 且 **`if (match && !process.env[match[1]])`**（已存在于环境变量的键不被覆盖），值剥首尾单/双引号。
  - `startFeishuBot` 主体（L2484–2499）：
    - 守卫 `if (feishuBot || !workspace || !database) return`。
    - 只读 `process.env.FEISHU_APP_ID` / `process.env.FEISHU_APP_SECRET`，缺任一 → 仅 `console.info('飞书机器人未启用：未配置 FEISHU_APP_ID / FEISHU_APP_SECRET')` 后 return。**不读 safeStorage、不读服务端/组织 DB 加密凭证**。
    - 实例化 `FeishuBotService(appId, appSecret, { getLatestTask: () => database?.getLatestWorkspace()?.task ?? null, createAndRunTask })`：`createAndRunTask` 建任务（`stage:'OZON_LIST_PENDING'`）入 `tasks` Map + `database?.saveTask` 后 `executeTask(task, () => undefined)`（**进度回调传空函数，不发 `task:progress` 到渲染层**）。
    - `void feishuBot.start().catch(error => { console.error('飞书机器人长连接启动失败', error); feishuBot = null })`：启动失败只打主进程日志并把单例置 null（下次 `createWindow` 且守卫通过时重试），**不通知渲染层**。
    - 生命周期关闭：仅在 `app.on('window-all-closed')`（L5324）调 `feishuBot?.close()` 后退出；`mainWindow.on('closed')`（L2389–2393）只把 `workspace = null` 而不关 `feishuBot` → macOS 关窗未退出时机器人仍在跑，此时收到采集指令会因 `prepareTask` 检查 `!workspace` 抛 `'浏览器尚未初始化'`。
  - `FeishuBotService`（`src/main/services/FeishuBotService.ts`）内部事实：
    - 用 `@larksuiteoapi/node-sdk`（`Lark.Client` + `Lark.WSClient` 长连接，logger `warn`），订阅 `im.message.receive_v1`，无需公网回调。
    - `allowedOpenIds` 来自 `process.env.FEISHU_ALLOWED_OPEN_IDS`（逗号分隔 trim）——**构造时快照，改 `.env.local` 需重启应用才生效**。
    - DeepSeek 实例：`DeepSeekCommandService(process.env.DEEPSEEK_API_KEY || '', DEEPSEEK_BASE_URL || 'https://api.deepseek.com', DEEPSEEK_MODEL || 'deepseek-v4-flash')`——DeepSeek 每次请求时从 `process.env.DEEPSEEK_*` 动态读取，因此组织 AI 设置（`src/shared/aiSettingsEnv.ts` 的 `ORG_AI_SETTING_KEYS` 含 `DEEPSEEK_*` 但**不含 `FEISHU_*`**，合并进内存 `process.env` 不落盘）对飞书机器人的 DeepSeek 理解**实时生效**，而 `FEISHU_*` 三个变量都必须重启应用。
    - 静默忽略：非 `sender_type === 'user'` 或 `message_type !== 'text'` 的消息不回任何内容。`processedMessages` 内存 `Set` 去重上限 1000 条 FIFO（重启清空）。
    - **白名单安全门禁（重点）**：`if (allowedOpenIds.size > 0 && !allowedOpenIds.has(openId))` → 回复 `你没有这个机器人的任务执行权限。`；**若 `FEISHU_ALLOWED_OPEN_IDS` 为空（未配置），任何能单聊/@ 到这个机器人的飞书用户都能下达采集指令**——机器人不检查 `menu.hq.feishu`、不检查 `isOwner`、不检查桌面端是否登录（机器人在 `createWindow` 就启动，在 `SessionGate` 登录页背后已在跑）。
    - 文本预处理：`JSON.parse(content).text` → 去掉所有 `@` mention 占位符（`mention.key`）→ trim → 去掉开头一个 `/`（支持 `/帮助`）。
    - 指令解析优先级 5 级：
      1. `/^(帮助|help|\?)$/i` → 直接回帮助文本；
      2. `/^状态$/` → 回 `getLatestTask()` 实时状态；
      3. `/^采集\s+(Ozon|1688)\s+(.+?)(?:\s+(\d+))?$/i` → 平台 `OZON`/`1688`，数量默认 50，夹紧 `[1,500]`（Ozon）/`[1,300]`（1688）；
      4. 本地正则 `parseNaturalCollectionCommand`（触发词 `采集|搜索|找|搜|抓取|帮我|去`；平台词 `ozon|欧众|俄罗斯平台` **先于** `1688|阿里巴巴批发|国内货源` 匹配——一句话同时含两者时判 `OZON`；数量首个 `\d{1,3}` 默认 50、上限 500/300；关键词去填充词/数字/标点、上限 120 字符）；
      5. DeepSeek `understand`：`POST ${baseUrl}/chat/completions`（Bearer key，`AbortSignal.timeout(15_000)`，`temperature:0`，`max_tokens:220`，`response_format:{type:'json_object'}`）；未配 key 返回 `{action:'unknown', clarification:'智能指令理解未配置。'}`；HTTP 非 ok 抛 `` `DeepSeek 请求失败：${status}` `` 或上游 error；校验 NFKC 关键词与默认追问文案（`请告诉我采集平台（Ozon 或 1688）和商品关键词。` / `请告诉我要从 Ozon 还是 1688 采集、商品关键词和数量。`，截 200 字）。`understand` 抛错 → `console.error('DeepSeek 指令理解失败', ...)` + 回复 **`智能指令理解暂时不可用，请稍后重试或使用下面的标准指令。\n\n` + HELP**。
    - `HELP` 原文（`[数量]` 后两个空格再接 `例：`）：
      `可用指令：\n采集 Ozon <关键词> [数量]  例：采集 Ozon 无线吸尘器 30\n采集 1688 <关键词> [数量]  例：采集 1688 无线吸尘器 30\n状态\n帮助`
    - 回复通道：`client.im.v1.message.reply`（`msg_type:'text'`，每次新 `crypto.randomUUID()` 作 `uuid` 幂等键，`response.code !== 0` 抛 `` `飞书回复失败：${response.msg || response.code}` ``）：
      - `状态`：`最近任务：${task.name}\n状态：${task.stage}\n关键词：${task.keyword || '-'}\n任务ID：${task.id}`；无任务回 **`暂无历史任务。`**（注意和页面上的 `暂无任务` 文案不同）。
      - `unknown`：回 `clarification`。
      - `collect` 先回「已接收」：`已接收：${platform} 采集“${keyword}”，目标 ${maxProducts} 个。完成后会在本会话反馈。`（`platform` 是英文 `OZON` 或 `1688`，中文弯引号 `“”`），随后 `executeTask` 后台跑。
      - `createDraft` 写死参数（飞书指令生成的任务草稿）：`selectionMode` 为 `FORWARD_SUPPLY`（1688）或 `REVERSE_MARKET`（OZON），**`marketplacePlatform` 恒为 `'OZON'`（连 1688 任务也是！）**，`marketplaceAccountId:'ozon-default'`，`networkStrategy:'LOCAL_DIRECT'`，`selectionRulePreset:'BALANCED'`，`minimumSelectionScore:65`，`collectionMethod:'KEYWORD'`，`maxPages:5`，**`supplyPlatforms:['1688']`（OZON 任务也带）**，`maxMoq:100`，`minSupplierYears:2`，`name: \`${platform} 机器人采集：${keyword}\``，`ozonUrl:'https://www.ozon.ru/'`，`targetQuantity:100`，`exchangeRate:0.09`，`targetMargin:25`。
      - 成功回：`✅ 任务完成\n平台：${platform}\n关键词：${keyword}\n采集：${result.collected} 个${selected}\n任务ID：${result.task.id}`（`${selected}` 仅 1688 有 `\nAI优选：${result.selected} 个`，OZON 为空串）；失败回：`❌ 任务失败\n${error.message || '未知错误'}`。
  - 任务执行门禁与互斥（`main.ts` `prepareTask`/`executeTask` L2396–2482）：
    - 全局互斥锁 `runningTaskId`（L202）：`if (runningTaskId) throw new Error(\`已有任务正在执行：${runningTaskId}\`)`，`finally` 释放。
    - **「已接收」先于互斥检查发送**：所以任务冲突时用户会先收到 `已接收：...`，紧接着收到 `❌ 任务失败\n已有任务正在执行：<taskId>`。
    - 其余守卫：`marketplacePlatform !== 'OZON'` 抛 `'当前平台浏览器和账号隔离已接入，自动采集器正在接入中'`（飞书任务恒 `OZON` 可过）、供应适配器校验、`'请先填写搜索关键词'`、`'浏览器尚未初始化'`。
    - 飞书任务跳过预览确认直接执行（`FORWARD_SUPPLY` 直走路径），执行中各阶段写 SQLite；成功终态 `SUPPLY_LIST_COMPLETED`（1688）/`OZON_LIST_COMPLETED`（OZON，`selected:0`），暂停（消息以 `采集保护已暂停` 开头）置 `PAUSED`、异常置 `FAILED` 后重抛。
  - 凭证写入通道事实：`.env.local` 明文 `KEY=VALUE`；`writeEnvLocalKey`（`0o600` 权限写文件）只服务于 `LLM_KEY_ENV_NAME`（`bailian`/`deepseek`/`ark`/`openai`/`linduo`，经 `llm-keys:save` IPC）。**没有任何 UI 或 IPC 能配置 `FEISHU_APP_ID` / `FEISHU_APP_SECRET` / `FEISHU_ALLOWED_OPEN_IDS`**，只能手工编辑 `.env.local` 并重启应用。

## 3. 硬门禁与禁止事项

- 页面状态真实性红线：
  - 不要把页面上的 `机器人代码已启用` / `✓` 当成运行时真实状态去写断言「已连接飞书」或「机器人在线」；它是硬编码文案。若要改为真实状态展示，必须新增 IPC 查询/事件通道、preload 桥接、服务状态跟踪，并明确属功能变更。
  - 不得给 `FeishuBotPage` 加「重启机器人」「测试连接」「保存 Key」等按钮却不接后端（空 `onClick` 假按钮禁止）；如新增配置界面，凭证必须安全存储并处理重启生效语义。
- 权限域隔离（桌面权限 ≠ 机器人权限）：
  - 页面可见性门禁 `menu.hq.feishu` 与飞书机器人能否收指令完全无关：不要在规则或测试中声称「无 `menu.hq.feishu` 的成员发飞书消息也会被拦」——机器人根本不查桌面 RBAC，它只查 `FEISHU_ALLOWED_OPEN_IDS`（为空则全员放行）。
  - 若修改白名单逻辑或收紧默认放行行为，属于主进程机器人安全策略变更，需先经用户确认（避免误把已依赖默认放行的群聊全部锁死）。
- 保活与权限门禁结构：
  - 保持 L2885 的 `{alive('feishu')&&<PageFrame show={page==='feishu'}>{ pageAllowed('feishu') && <FeishuBotPage activeTask={activeTask} />}</PageFrame>}` 与 `PAGE_PERM.feishu = 'menu.hq.feishu'`；改动 `alive`/`PageFrame` 字面会触发 `pageKeepAlive.test.ts` 失败。
  - 不得把 `activeTask` 错换成 `WatchSkillPage` 的局部 `activeTask`（`task` vs `SelectionTask` 类型不同）。
- `activeTask` 状态同步（若修改需一并知悉的坑）：
  - 不要未经确认在 `task:progress` 回调里顺手 `setActiveTask(...)`：虽然能修复 `任务状态` 不刷新，但 `progress` 的类型是进度事件而非完整 `SelectionTask`（缺 `name` 等 draft 字段时直接覆盖会丢 `name` 导致「最近任务」变 `暂无任务`）。如要修复滞后问题，应按 `progress.taskId` 精确匹配合并或重查任务对象，且属代码行为改动。
  - 飞书 `createDraft` 中 `marketplacePlatform:'OZON'` 与 `supplyPlatforms:['1688']` 是既有硬编码；调整这些字段会改变飞书任务在 `executeTask` 里走的分支（1688 采集 vs Ozon 采集），非用户明确要求不得乱改。

## 4. 错误文案与持久化边界

- 页面自身错误、弹窗与提示表现：
  - `FeishuBotPage` **没有 error state、没有 loading 态、没有 `role="alert"`/`role="status"`、没有 `EmptyState`**，对渲染层 IPC 抛错零感知（它根本不发 IPC）。
  - `window.alert` / `window.confirm` / `window.prompt`：**0 处**。无任何 `<button>`/`<input>`/`<a>`/`onClick`。
  - `pageAllowed('feishu')` 为 false 且未触发 L1491 纠偏时显示空白 `<PageFrame>`，无「无权限」文字。App 级 `{error && <div className="error">…}`（L2845）在采集浏览器 `<section>` 内，本页不显示；`MigrationBanner` 返回 `null`。
- 页面可展示的错误/状态文本只有两类（均来自 `activeTask`）：
  - `最近任务`：`暂无任务`（`activeTask` 为 null 或 `name` 空）或任务名。
  - `任务状态`：`-`（`activeTask` 为 null 或 `stage` 空）或原始英文 `TaskStage` 枚举串（如 `FAILED`、`PAUSED`、`OZON_LIST_PENDING`），不转成中文。
- 主进程机器人错误日志与飞书回复边界（区分「用户能在飞书里看到的」与「只在主进程 console 的」）：
  - 只在主进程日志、飞书用户无感知的情况：
    - 缺凭证：`console.info('飞书机器人未启用：未配置 FEISHU_APP_ID / FEISHU_APP_SECRET')`；
    - 长连接启动失败：`console.error('飞书机器人长连接启动失败', error)`；
    - 非文本消息/非用户发送者、超过 1000 条去重队列：静默忽略；
    - `handleMessage` 顶层未捕获异常：`console.error('飞书指令处理失败', error)`（若是在 `reply` 本身失败如 `飞书回复失败：...`，只会进这条 catch，用户收不到失败回执）。
  - DeepSeek 理解异常（`understand` 抛错被单独 catch）：用户会收到降级文案 `智能指令理解暂时不可用，请稍后重试或使用下面的标准指令。\n\n` + `HELP`；而未配置 DeepSeek Key 时 `understand` 不抛错而是返回 `unknown` → 用户收到 `智能指令理解未配置。`（**两种情况回复文案不同，不要混写**）。
  - 其它常见飞书回复错误原文：`你没有这个机器人的任务执行权限。`、`暂无历史任务。`、`已有任务正在执行：<runningTaskId>`（包在 `❌ 任务失败\n...` 中）、`浏览器尚未初始化`、`请先填写搜索关键词`（同样包在 `❌ 任务失败\n...` 中）。
- 持久化与存储位置：
  - `FeishuBotPage` **0 处 `localStorage` 读写、0 处 `sessionStorage` 直接读写**。
  - 凭证与配置：`process.env`（启动时从首个存在的 `.env.local` 合并 + 进程环境变量）与组织 AI 运行时设置（只写内存 `process.env` 的 `DEEPSEEK_*`）；不落 SQLite、不走 safeStorage。
  - 任务持久化：`selection_tasks` 表（本地 SQLite `AppDatabase.saveTask` / `getLatestWorkspace`），页面读取来自 App 内存 `activeTask` state（启动时从 SQLite 拉一次快照）。
  - 机器人去重与队列状态：`processedMessages` 内存 `Set`、`runningTaskId` 模块变量——全在内存，重启即重置。
  - App 外壳写入：`sessionStorage['yd:last-page'] = 'feishu'`（L1509）与内存 `sectionMemory['ai-hq'] = 'feishu'`。进入本页时 App 全局 effect 还会调 `window.desktop.browser.hide()`（本页不在 L1900 白名单且非 `tasks`）。
