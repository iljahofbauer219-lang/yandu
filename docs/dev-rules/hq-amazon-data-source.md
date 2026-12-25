# 开发规则：AI总部 → Amazon 数据源

pageKey：`hq-amazon-data-source`　对应文件：`docs/dev-rules/hq-amazon-data-source.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：「AI总部 → Amazon 数据源」，代码内页面标题为 Amazon 数据源配置，`location.page === 'amazon-data-source'`，组件是 **`src/renderer/App.tsx` 中的内联组件 `AmazonDataSourcePage`（L6529–6556）**，不是独立 `.tsx` 文件。
- 挂载（App.tsx L2886）：`alive('amazon-data-source')` + `<PageFrame show={page==='amazon-data-source'}>` 挂载 `<AmazonDataSourcePage onBack={() => setPage('llm-keys')}/>`，外层同样**没有包 `pageAllowed`**；`PAGE_PERM` 中没有 `amazon-data-source`，故 `pageAllowed` / `pageReachable` 恒放行。
- 上游与返回路径：
  - 常规入口：`page='llm-keys'`（大模型API Key 页）的「Amazon 数据源配置」卡片，调 `onOpenAmazonDataSource` → `setPage('amazon-data-source')`。
  - 业务联动入口：`EbayPlatformWorkspace` 在报错信息匹配 `/401|403|invalid_api_key|.../i` 等鉴权类错误时，会显示「去 Amazon 数据源配置重存 Key」类引导入口（App.tsx L5511、L2706 的 `onOpenAmazonDataSource` 回调），点击也跳到本页。
  - 返回按钮 `onBack` **恒跳 `setPage('llm-keys')`**（不是回 `ai-hq`，因为正常链路从 `llm-keys` 进来；但从 eBay 报错引导跳进来时点返回也是去 `llm-keys`，属既定行为，不要随意改成 history 回退）。
- 规则解析：pageKey `hq-amazon-data-source` 在 `DIRECT_PAGE_RULE_PAGES` 按 `'amazon-data-source'` 纯 page 映射，`label` 为 `'AI总部 → Amazon 数据源'`。页面无内部 tab，不拆 `subTab`。

## 2. 流程框架与上下游衔接

- 三张卡片结构（L6555，无 tab）：①「数据源与凭据」、②「抓取参数」、③「当前状态」。
- 「数据源与凭据」卡：
  - 数据源提供方固定为 `omkarcloud`（下拉/选项里只有 `omkarcloud Amazon Scraper API` 可选；`browser`、`auto` 两个选项为 `disabled` 禁用态，属预留未开放选项）。
  - API Key 输入框为 `type="password"`，placeholder 为 `已配置，留空表示不修改`。成员（非 `canEditOrg`）该输入框 `disabled`。
- 「抓取参数」卡（参数控件未对成员禁用，但见下方保存门禁）：
  - 站点：仅 `US`（Amazon 美国站）可选/硬编码 `site: 'US'`（保存时固定传 `'US'`）。
  - 页数 `pages`：范围 1–2，默认 1。
  - 最大样本数 `maxSamples`：范围 1–48，默认 24。
  - 缓存小时 `cacheHours`：范围 1–168，默认 24。
  - 主进程侧有完全相同的 clamp 夹取边界（`src/main/main.ts:156-158, 2839-2841`），前端传超界数值也会被主进程夹回合法区间。
- 「当前状态」卡：只读展示三行状态——`凭据状态：已配置` / `凭据状态：未配置`、`站点：Amazon美国站（US）`、`当前策略：omkarcloud API`。
- 权限判定 `canEditOrg`（A:6531）：`hasPermission(profile, 'role.manage')`（`isOwner` 或 `permissions === 'ALL'` 恒 true）。**本页主进程 4 个 IPC handler 自身没有角色门禁**，权限控制完全靠前端按钮 disabled + 组织 PUT 的服务端门禁两层（详见下文）。
- 按钮 `disabled` 精确条件（L6555，存在一处文案与逻辑矛盾）：
  - 保存按钮：`disabled = busy || !canEditOrg || !apiKey.trim()`——**当 Key 输入框留空时保存按钮是禁用的！** 这与输入框 placeholder 写的「已配置，留空表示不修改」存在矛盾：虽然主进程 `save` 本身支持空 apiKey 保留旧密文（只改参数），但前端按钮 `!apiKey.trim()` 把「留空只改抓取参数」的路堵死了。成员（`!canEditOrg`）虽然能改参数控件的数字，却永远点不了保存（纯只读预览交互），改这块交互前要先看清这个现状。
  - 测试按钮：`disabled = busy || !settings.configured`——**不要求 `canEditOrg`**，只要当前已有已保存/生效的 Key（`settings.configured` 为真），普通成员也能点「测试连接」。
  - 清除按钮：`disabled = busy || !canEditOrg || !settings.configured`——仅 `canEditOrg` 且已配置时可用。
- 主进程桥接与存储（`window.desktop.aiEmployee.amazonDataSource.get / save / clear / test` → IPC `amazon-data-source:{get,save,clear,test}`，`preload.ts:200-204`、`main.ts:2831-2866`）：
  - API Key 读取优先级：先读 `process.env.OMKAR_API_KEY`（环境变量优先，含组织继承写入 env 的值），没有再读 `<userData>/amazon-data-source.json`（`M:145`）里的 `encryptedApiKey` 字段，用 Electron `safeStorage` 解密（base64 密文，`secureVault.ts:18`，`M:162-171`）。
  - `save`（`M:2837-2845` 一带）：若传了非空 `apiKey` 则经 `safeStorage` 加密写进 `amazon-data-source.json`（文件权限 `0o600`；`apiKey` 为空时保留文件里旧密文），同时设置 `process.env.OMKAR_API_KEY`，并把 `pages` / `maxSamples` / `cacheHours` clamp 后一并存进该 json。若系统 `safeStorage.isEncryptionAvailable()` 为假，直接抛 `当前系统安全存储不可用，不能保存 Amazon API Key`（拒绝退化成明文落盘）。
  - 前端 `save` 后续组织同步（A:6541–6543）：先 `await amazonDataSource.save(...)` 写本机，随后若 `canEditOrg && key`（`key = apiKey.trim()` 非空）再执行 `runWithSessionRetry(token => updateOrgAiSettings({ OMKAR_API_KEY: key }).then(() => window.desktop.org.refreshAiSettings(token)))` 把 Key 推到组织共享设置，并按 `canEditOrg` 显示 `配置已安全保存，全成员自动继承` 或 `配置已安全保存`。
  - `clear` 的连带影响（`M:2849-2853` + A:6548 起）：主进程 `clear` 会**直接删除整个 `amazon-data-source.json` 文件**（不只是清 Key——连同 json 里保存的 `pages`/`maxSamples`/`cacheHours` 参数文件配置一起删掉，下次 `get` 回落默认值）并 `delete process.env.OMKAR_API_KEY`；前端随后若 `canEditOrg` 还会调组织设置接口清除组织键 `OMKAR_API_KEY`。**两个连带边界**：①若组织 `OMKAR_API_KEY` 之前刚被拉取合并过，受 `applyOrgAiSettings` 60s 缓存与「空值不覆盖旧 env」限制（`src/shared/aiSettingsEnv.ts:36` 只在非空时覆写），本机或其它成员机的 `process.env.OMKAR_API_KEY` 旧值可能不会被空串抹掉，重启前仍显示已配置；②非 `canEditOrg` 成员本机若曾有 `process.env` 继承值，前端不给他们清除入口。
- 连接测试 `test`（`M:2858-2861`）：向 `https://amazon-scraper-api.omkar.cloud/amazon/search` 发起 GET 请求，请求头带 `API-Key`，query 固定写死 `dog grooming brush`（狗美容梳）与 `country_code=US`（**不是用用户自定义关键词测，固定样本词**），超时 20 秒（`M:148`）。无 Key 时抛 `请先保存 API Key`；成功时按返回样本条数给前端报 `连接成功 · 返回 N 条样本`。
- 与业务页的联动消费（不在本页触发）：真正的 Amazon 商品搜索走另一条通道 `amazon-data-source:search`（由 `src/renderer/AIEmployee.tsx:1075` 调用，超时 30s），本配置页**没有「同步商品」或「搜索测试关键词」按钮**——本页的「测试」只验证 Key 能不能调通 OmkarCloud 固定词接口。OmkarCloud 业务侧读取的 Key 同样优先 `process.env.OMKAR_API_KEY` 其次本地加密 json，所以本页 `save`/`clear` 直接影响 AI员工等下游 Amazon 选品抓取。

## 3. 硬门禁与禁止事项

- 禁改 `safeStorage` 明文回退：保存 Key 时必须保持 `safeStorage` 加密且不可用时抛错 `当前系统安全存储不可用，不能保存 Amazon API Key`；严禁在加密不可用的 Linux/Win 环境下 fallback 把明文 `apiKey` 写进 `amazon-data-source.json`。文件权限保持 `0o600`。
- Key 读取优先级不可颠倒：必须维持 `process.env.OMKAR_API_KEY` 优先于本地 json 密文的顺序（组织共享密钥通过 `process.env` 下发到成员机才能覆盖成员旧本地文件）；改动顺序会导致成员机本地旧 Key 盖掉主帐号新下发的组织 Key。
- 权限门禁边界（前端薄、后端无角色校验的现状）：`amazon-data-source:{get,save,clear,test}` 主进程 handler 不校验角色。前端保存/清除按钮的 `canEditOrg` disabled 与组织 `PUT /api/org/settings/ai` 的服务端 `role.manage` 校验是保护组织密钥的关键，不得删除。尤其注意：`save` 前端是**先写本机文件再 PUT 组织**——如果未来把本页开放给非 `canEditOrg` 角色点保存，会先污染本机文件再在 PUT 时报 403，造成半成功状态；改流程时应先过权限/组织写成功再落本地（或失败回滚），并同步更新本节。
- 参数范围双端一致：页数 1–2、样本 1–48、缓存 1–168 小时、`site: 'US'` 在前端输入约束与主进程 clamp 中保持一致；`omkarcloud` 以外选项（`browser`/`auto`）未接通前保持 `disabled`，禁止放开后传非法 provider 给主进程。
- 测试接口成本与限频意识：`test` 每次真实请求 OmkarCloud 付费额度（固定词 `dog grooming brush`），`busy` 期间禁用按钮防重复点击；不得把 `test` 放进 `useEffect` 自动轮询（会白白烧掉每月 API 额度并触发限频）。
- 已知交互矛盾改动纪律：placeholder `已配置，留空表示不修改` 与保存按钮 `!apiKey.trim()` 禁用、成员可编辑参数却不能保存这三处不一致是现状事实。若用户要求修「成员只读」或「留空只存参数」，修改时必须同步调整按钮 disabled、成员参数控件 disabled 与本文件第 2、4 节描述，保持三处口径一致。

## 4. 错误文案与持久化边界

- 页面按钮与状态文案真值表：
  - 凭据 placeholder：`已配置，留空表示不修改`。
  - 状态行：`凭据状态：已配置` / `凭据状态：未配置`、`站点：Amazon美国站（US）`、`当前策略：omkarcloud API`；数据源下拉文案 `omkarcloud Amazon Scraper API`（`browser`/`auto` 禁用）。
  - 测试进行态：`正在测试连接…`；测试成功：`连接成功 · 返回 N 条样本`；无 Key 测试抛错：`请先保存 API Key`。
  - 保存成功提示：有 `canEditOrg` 时 `配置已安全保存，全成员自动继承`（A:6543，注意受 env 空值/缓存边界影响见第 2 节），无 `canEditOrg` 分支文案为 `配置已安全保存`（正常流程成员保存按钮禁用走不到）。
  - 清除成功提示：`API Key 已清除`。
  - 失败兜底 catch 文案（当 `error` 非 `Error` 实例时的 fallback 字符串）：`读取配置失败`、`保存失败`、`清除失败`、`测试失败`；正常 `Error` 实例直接显示 `error.message`。
  - 主进程安全存储报错：`当前系统安全存储不可用，不能保存 Amazon API Key`。
- OmkarCloud 上游错误文案（`src/shared/omkarCloud.ts:7-15`，在 `test` 或下游搜索失败时透出）：
  - 鉴权失败：`OmkarCloud API Key 无效或无权限；请在 AI总部的 Amazon 数据源配置中重新保存并测试连接。`（这也是 `EbayPlatformWorkspace` 等页面识别 401/403 后弹出「去重存 Key」引导的依据之一，改这段文案时检查上游匹配正则 `/401|403|invalid_api_key|.../i` 是否仍能命中）。
  - 额度耗尽：`OmkarCloud 当月请求额度已用尽…`（完整句以 `omkarCloud.ts` 为准，含续费/下月重置提示）。
  - 触发限频：`OmkarCloud 请求过于频繁…`。
- 持久化清单：
  - 本页 React state（`settings`、`apiKey` 输入草稿、`busy`、`status` 提示文字）不写 localStorage / sessionStorage；保存成功后会 `setApiKey('')` 清空输入框并 `setSettings(next)` 刷新状态。
  - 本地唯一落盘文件：`path.join(app.getPath('userData'), 'amazon-data-source.json')`（`M:145`），字段包含 `encryptedApiKey`（safeStorage 加密的 base64 密文，不是明文）以及 `site`/`pages`/`maxSamples`/`cacheHours`。`clear` 是 `unlink` 删掉整个文件，因此清除 Key 后参数也回默认值。
  - 进程内环境变量：`process.env.OMKAR_API_KEY`（保存/组织合并时写入内存，不写 `.env.local`——本页不走 `llm-keys:save` 的 `.env.local` 落盘通道！重启后本地进程若 `.env.local` 没有 `OMKAR_API_KEY`，`process.env` 靠启动登录后 `applyOrgAiSettings` 从组织拉取回填，或从本地 json 解密回填）。
  - 组织共享存储：服务端 DB `org_settings(key='ai')` 中的 `OMKAR_API_KEY`（AES-256-GCM 加密），组织键白名单 `src/shared/aiSettingsEnv.ts` 包含 `OMKAR_API_KEY`（本文件落盘前已核实）。localStorage/sessionStorage 仅共享登录 token（`sourcing.auth.tokens:v1`）与 `yd:last-page`。
