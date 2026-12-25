# 开发规则：AI总部 → 大模型API Key

pageKey：`hq-llm-keys`　对应文件：`docs/dev-rules/hq-llm-keys.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：「AI总部 → 大模型API Key」，`location.page === 'llm-keys'`，组件文件 `src/renderer/LlmApiKeysPage.tsx`（组件 `LlmApiKeysPage`）。
- 挂载与保活（App.tsx L2887）：`alive('llm-keys')` + `<PageFrame show={page==='llm-keys'}>` 保活挂载 `<LlmApiKeysPage onBack={() => setPage('ai-hq')} onOpenAmazonDataSource={() => setPage('amazon-data-source')}/>`。注意外层**没有包 `pageAllowed`**（`PAGE_PERM` 里也没有 `llm-keys` 项，因此 `pageAllowed('llm-keys')` 与 `pageReachable('llm-keys')` 恒放行）。
- 上游入口（多处跳入）：
  - AI总部首页卡片 `大模型API Key`（L2732，无 `hasPermission` 包裹，只需 `canMenu('menu.hq')` 就能看见并点击）`setPage('llm-keys')`。
  - `EbayPlatformWorkspace` 的 `onOpenLlmKeys`（L2706、L5518）以及 App 内「去配置 →」入口（L2845）也会跳 `llm-keys`。
  - 因此**普通成员（非主帐号）也能进入本页**——本页对成员展示组织继承状态与只读信息，写权限由内部 `canEditOrg` 与服务端门禁拦截，不是靠隐藏页面。
- 规则解析：pageKey `hq-llm-keys` 在 `DIRECT_PAGE_RULE_PAGES` 按 `'llm-keys'` 纯 page 映射，`label` 为 `'AI总部 → 大模型API Key'`。本页**没有顶部业务 tab**，不按供应商或弹窗拆 `subTab` 规则。

## 2. 流程框架与上下游衔接

- 5 个 AI 供应商卡 + 1 个 Amazon 入口卡（L:19–55、L:464–467）：
  - 5 张供应商卡依次为：`bailian`（阿里百炼（通义千问））、`deepseek`（DeepSeek）、`ark`（火山方舟（豆包））、`openai`（OpenAI（GPT-Image））、`linduo`（零度API（28 个大模型聚合））。**没有 MaxKB 卡片**。
  - 外加一张「Amazon 数据源配置」入口卡（L:467），点击调 `onOpenAmazonDataSource()` → `setPage('amazon-data-source')`（对应 `hq-amazon-data-source.md` 规则）。
  - `linduo` 卡片区域内嵌 `LinduoLoginPanel`（L:464、L:77–304），负责零度API 账号密码登录与登录态清除（用于解锁价格抓取），不只是 Key 输入框。
- 5 家全部走组织级密钥映射（L:58–64）：`bailian → BAILIAN_API_KEY`、`deepseek → DEEPSEEK_API_KEY`、`ark → ARK_API_KEY`、`openai → OPENAI_IMAGE_API_KEY`、`linduo → LINDUO_API_KEY`（环境变量键名映射表 `ORG_KEY_MAP` 共 5 项全命中）。因此本页保存按钮走的是**组织设置分支**（`saveEdit` → `updateOrgAiSettings`），不走本地 `llmKeys.save` 写 `.env.local` 分支——所以源码里给本地保存准备的「重启后生效」横幅（L:361、L:403）在本页正常流程下不会触发。
- `configured` 判定（L:413）：某供应商显示「已配置」的条件是「组织设置里该 Key 非空 **或** 主进程本机 `process.env` 对应环境变量有值」二者任一满足。`llmKeys.list()`（IPC `llm-keys:list`，主进程 M:2868–2880）只返回本机 env 的掩码与 configured 状态，不返回组织值；组织值由 `GET /api/org/settings/ai` 拉到后放在组件 `orgSettings` state 里。
- 权限双层模型（`canEditOrg`）：
  - 前端 `canEditOrg = hasPermission(profile, 'role.manage')`（L:308；`hasPermission` 对 `isOwner` 或 `permissions === 'ALL'` 恒放行，`src/renderer/serverApi.ts:78-82`）。
  - 非 `canEditOrg` 成员：不渲染编辑/保存按钮，显示提示 `组织级密钥由主帐号配置，成员自动继承`；`canEditOrg` 用户看到 `组织级：保存后全成员继承`（L:415、L:428、L:457）。
  - 明文可见性边界（重要安全事实）：服务端 `GET /api/org/settings/ai`（`server/src/modules/org-settings/routes.ts:78-86`）向**所有登录成员**返回解密后的组织 Key 明文（这样成员机主进程才能继承使用）。前端 `orgSettings` 内存里持有明文但 UI 只用 `maskKey`（前 4 位 + `…` + 后 4 位，L:66–70）掩码展示；页面**没有复制 Key 按钮**，眼睛图标（👁）只切换「新输入框 `editValue`」的显隐（L:433、L:443），不会把已保存的组织明文填进输入框。
- 保存写入链路（`saveEdit`，L:357）：
  1. 调 `updateOrgAiSettings({ [orgKey]: value })` → 服务端 `PUT /api/org/settings/ai`（`org-settings/routes.ts:89`）。
  2. 服务端强制 `requirePermission('role.manage')`（`server/src/plugins/auth.ts:70-75`，无权限返回 403 `没有该操作的权限`），**不是只靠 UI 隐藏按钮**。
  3. 服务端只接受 18 个白名单键（`org-settings/merge.ts`），空串表示删除该键；密文用 AES-256-GCM 加密后存 DB `org_settings` 表 `key = 'ai'` 单行（加密密钥派生 `scrypt(JWT_SECRET, 'yandu-org-settings-v1')`，`routes.ts:14-30, 42-61, 99`）。
  4. 保存成功后调 `window.desktop.org.refreshAiSettings(token)`（IPC `org:refresh-ai-settings`）尝试把最新组织值合入主进程内存 `process.env`。
- 主进程本地保存/测试/重启 IPC（preload `window.desktop.llmKeys`，`P:84-87` → `M:2872, 2921, 2992, 3001`）：
  - `llm-keys:list`：读本机 env 掩码与 `configured`。
  - `llm-keys:save`：把明文写进 `.env.local`（打包态 `<userData>/.env.local`、开发态优先 cwd 下 `.env.local`，文件权限 `mode 0o600`）并热重建对应服务（`M:287-292, 2897-2928`），同时 `process.env` 生效；本 handler 自身不查用户角色。本页 5 张卡因全映射组织键而不走它，但其它调用方（如本地迁移流程）仍在用，改 handler 时不可删。
  - `llm-keys:test`：测的是**主进程当前 `process.env`**（不是尚未保存的输入框草稿！）里的 Key——超时 10 秒，默认请求 `GET {baseUrl}/models`（特例：`ark` 退化为 `/chat/completions`；`openai` 必须依赖 `IMAGE_PROXY_URL`；`linduo` 默认 `https://api000.com/v1`），失败抛 `未配置 Key`、`请求超时（10秒）`、`未知的提供商` 等（`M:2934-2990`）。因为测的是 `process.env` 而非 `editValue` 草稿，**修改 Key 后必须先保存并确保 `process.env` 已更新再点测试**，否则测到的是旧 Key。
  - `llm-keys:restart`：重启应用使本地 `.env.local` 完全重载。
- 组织值合入 `process.env` 的两个已知陷阱（`src/main/main.ts:3579-3599`、`src/shared/aiSettingsEnv.ts:32-39`）：
  1. **60 秒缓存且 refresh 不清缓存**：`applyOrgAiSettings` 用 `orgAiSettingsCache`（按 `accessToken.slice(-24)` 指纹作 key）缓存 60 秒；`org:refresh-ai-settings` 只是直接调 `applyOrgAiSettings`（M:3597），**不会清掉缓存**。如果 60 秒内刚拉过一次组织设置，保存后紧接着调 `refreshAiSettings` 会命中缓存直接 `return`，`process.env` 不会立刻更新（要等缓存过期或下次触发）——这与页面文案「保存后立即生效无需重启」（L:476）存在口径偏差。
  2. **空值不覆盖本机旧 env**：`mergeOrgAiSettingsIntoEnv`（`aiSettingsEnv.ts:36`）只在 `typeof value === 'string' && value.trim()` 非空时才覆写 `next[key]`。因此主帐号在组织端把某个 Key **清空（空串/删键）**后，成员机或本机 `process.env` 里此前继承到的旧 Key 值**不会被抹掉**（仍会继续用旧 Key 直到重启进程且组织端仍为空/本机 `.env.local` 也没有）。
- 零度登录面板（`LinduoLoginPanel`，L:77–304）：
  - 桥接：`linduoLogin.getStatus / login / logout` → IPC `linduo-login:{status,login,logout}` → 服务端 `GET /api/linduo/login/status`、`POST /api/linduo/{login,logout}`；`listPricing / refreshPricing` → `linduo-pricing:{list,refresh}` → `GET /api/linduo/pricing`、`POST /api/linduo/pricing/refresh`（`preload.ts:89-107`、`main.ts:3006-3031`）。
  - 超时：status / list / logout 30s、login 60s、refresh 180s（`src/main/services/LinduoLoginService.ts:25-89`）。服务端权限：3 个 POST 要求 `ai.use`，2 个 GET 只需登录 `authenticate`（`pricing-routes.ts:55-91`）。
  - 会话存储：用户输入的零度**密码不落本地**；服务端用 Playwright 登录零度后把会话 Cookie/凭据用 AES-256-GCM（密钥取环境变量 `LINDUO_PRICING_AES_KEY`）加密存 DB `LinduoLoginSession` 表单行 `'singleton'`（**全组织共享同一份零度登录态**），登出删除该行（`pricing-login.ts:59-77, 118`）。
  - `autoReLogin`（自动重登勾选，L:83、L:159）目前**只存在前端本地 state**，没有传给后端，也不会持久化——重开页面恢复默认，不要对用户声称后端已记住自动重登。
  - 请求包装与重试：`apiFetch`（`src/shared/serverHttp.ts:200-253`）15s 超时抛 `服务器无响应，请检查网络或稍后重试`，401 时自动刷新 token 并重放 1 次；`runWithSessionRetry`（`src/renderer/serverApi.ts:247`）刷新失败抛 `登录会话已过期，请重新登录后重试`；零度面板内 `callWithToken` 无 accessToken 抛 `请先在顶部登录页完成砚都认证`，过期重试失败抛 `砚都登录会话已过期：请重新登录砚都后再操作零度API`（L:91–104）。IPC 错误统一经 `unwrapIpcError` 剥掉 `Error invoking remote method ...` 前缀再展示（L:122、L:167）。

## 3. 硬门禁与禁止事项

- 组织写权限必须前后端双保险：前端 `canEditOrg = hasPermission(profile, 'role.manage')` 隐藏编辑按钮只是第一层；服务端 `PUT /api/org/settings/ai` 的 `requirePermission('role.manage')` 绝不可删或放宽（例如改成只查 `authenticate` 会让任意成员篡改全组织的 API Key）。`llm-keys:save`（写本地 `.env.local`）主进程 handler 本身无角色校验，任何新增调用方都必须先确认调用者有权限，不能把它开放给普通成员绕过组织门禁。
- Key 掩码与明文输入框纪律：列表/已保存状态只准展示 `maskKey` 掩码（前 4 后 4），不得把 `orgSettings` 里的解密明文直接渲染到页面文本或填进 `editValue`；不得新增「一键复制完整 Key」按钮（仓库安全基线禁止明文外泄，需要换 Key 时重新输入完整值覆盖保存）。日志、`console.log` 与报错文案中严禁拼接完整 Key 明文（测试连接报错来自上游响应，转发前注意不夹带请求头 Authorization）。
- 「留空保存 = 清除」语义与 trim：Key 输入只 `trim()`，不做格式正则硬校验（L:454），保持与 `org-settings/merge.ts` 空串删键契约一致。注意 `llm-keys:test` 测的是 `process.env` 而不是输入框草稿——不要改成拿 `editValue` 明文绕过主进程直接在前端 `fetch` 第三方 API（会触发 CORS 且泄露 Key 到渲染层网络栈）。
- 零度登录入口解锁与互斥门禁：未配置 `LINDUO_API_KEY` 时零度登录区显示提示 `先在上方保存 LINDUO_API_KEY 即可解锁价格抓取登录态入口`（L:208）——登录按钮的禁用条件必须保持 `busy !== '' || !username.trim()` 并校验密码非空（L:296），清除登录态按钮在未登录（`!loggedIn`）时禁用（L:288），`busy` 非空时所有零度操作互斥。
- 会话与密文边界：零度密码绝不写 localStorage、`.env.local` 或日志；DB `LinduoLoginSession` 必须保持 AES-256-GCM 加密落盘（依赖 `LINDUO_PRICING_AES_KEY`），不得为了「方便排查」改成明文存 Cookie。`ai.use` 服务端权限门（3 个 POST）不可去。
- 修改即时生效文案的诚实性：鉴于 `applyOrgAiSettings` 有 60s 缓存且空值不覆盖旧 env，**不要**把页面文案/提示写成绝对的「清空后所有成员立即停用」或「100% 立即生效」。若要真正修复「保存后立即生效」，正确做法是改 `org:refresh-ai-settings` 支持 `force` 跳过缓存并在合并时允许显式清除本进程继承来的旧键（同时区分本机 `.env.local` 自有值与组织继承值），属于行为变更，须先经用户确认并同步本节。

## 4. 错误文案与持久化边界

- 页面状态与提示文案真值表：
  - 非主帐号/无 `role.manage` 提示：`组织级密钥由主帐号配置，成员自动继承`；有权限提示：`组织级：保存后全成员继承`。
  - Key 留空说明：`留空保存 = 清除该 Key`；页脚/保存后说明含 `保存后立即生效无需重启`（L:476，实际受 60s env 缓存约束，见第 2 节）。
  - 读取失败：`读取失败：{msg}` 并附「重试」按钮（L:408）。保存期间 `savingId`、测试期间 `testingId` 非空时禁用对应输入框与按钮（L:439、L:450、L:457），防并发交叉提交。
  - 测试连接结果：`✓ 连接成功 · {ms}ms` / `连接失败：{原因}`（L:462）；主进程测试抛错典型文案：`未配置 Key`、`请求超时（10秒）`、`未知的提供商`（`M:2934-2990`）。
  - 网络与会话公共错误：`服务器无响应，请检查网络或稍后重试`（15s 超时）、`登录会话已过期，请重新登录后重试`、服务端 403 `没有该操作的权限`。
- 零度登录面板文案真值表：
  - 未配 Key 解锁提示：`先在上方保存 LINDUO_API_KEY 即可解锁价格抓取登录态入口`。
  - 输入校验：`请输入零度API 用户名和密码`。
  - 成功反馈：登录成功 `已登录零度API，凭据已使用 AES-256-GCM 安全保存`；登出/清除成功 `已清除零度API 登录态`。
  - 砚都会话错误：`请先在顶部登录页完成砚都认证`、`砚都登录会话已过期：请重新登录砚都后再操作零度API`。
  - 零度登录失败：服务端返回 400 `LOGIN_FAILED`，典型 message 如 `登录失败：仍在登录页（用户名/密码错误，或页面需要二次验证）`（`server/src/modules/linduo/pricing-scraper.ts:114`）——遇到「需要二次验证」说明零度触发了滑块/验证码，Playwright 自动登录过不了，不是本页代码卡死。
- 持久化与存储键清单：
  - 本页组件**不新增自己的业务 localStorage/sessionStorage 键**；`editValue`（输入草稿）、`orgSettings`（内存明文）、`savingId`/`testingId`、`autoReLogin` 都在 React 内存 state，`PageFrame` 保活期间切页保留，整窗刷新后重读。注意：切页再回来若 `editValue` 没清空会保留未保存草稿（实现上保存在成功后清 `editValue`），改 state 初始化时别丢草稿也别在保存成功后留旧草稿造成误覆盖。
  - 跨模块共享的认证与服务地址 localStorage 键（`src/shared/serverHttp.ts:50-53`，本页只读/间接受益，绝不手改结构）：`sourcing.auth.tokens:v1`（accessToken/refreshToken）、`sourcing.auth.profile:v1`、`sourcing.auth.refresh-lock:v1`（刷新锁）、`sourcing.server-url:v1`（自建服务端地址）。
  - App 全局 sessionStorage 键 `yd:last-page`（记录最后停留页 `'llm-keys'`，重启后若仍在白名单可达范围内会恢复本页）。
  - 本地与远端落盘位置汇总：组织密钥密文在服务端 DB `org_settings(key='ai')`（AES-256-GCM）；本地 Key 备份在 `.env.local`（权限 `0o600`，仅本地保存分支写）；零度登录态密文在服务端 DB `LinduoLoginSession('singleton')`（全组织共享，一人登录全员可用，一人登出全员失效——修改登出逻辑时须提醒这一点）。
