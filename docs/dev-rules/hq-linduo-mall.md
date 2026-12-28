# 开发规则：AI总部 → Linduo 模型广场

pageKey：`hq-linduo-mall`　对应文件：`docs/dev-rules/hq-linduo-mall.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：「AI总部 → Linduo 模型广场」（侧栏栏目属 AI总部下的模型广场入口），`location.page === 'linduo-mall'`，组件文件 `src/renderer/LinduoModelMallPage.tsx`（组件 `LinduoModelMallPage`）。
- 挂载与 props（App.tsx L2888）：`<LinduoModelMallPage onBack={() => setPage('ai-hq')} onOpenLlmKeys={() => setPage('llm-keys')} onOpenLinduo={mode => setLinduoModal(mode)} />`。注意 `onBack` 固定回 `page='ai-hq'`（而非侧栏记忆的其它页），`onOpenLinduo` 只把 `mode`（`'assignment'` 或 `'preference'`）写进 App 的 `linduoModal` state（L1549），由 App 在 L2892–2897 统一挂载弹窗组件，不在本组件内部渲染弹窗。
- 权限与保活事实：本页**不在 `PAGE_PERM` 中**，因此 `pageAllowed('linduo-mall')` 恒为 `true`；上游入口为 `ai-hq` 首页「模型广场」卡（也不包 `hasPermission`，但受 `ai-hq` 页 `canMenu('menu.hq')` 约束）。页面经 `src/renderer/pageKeepAlive.ts` 保活机制缓存。组件内管理员判定为 `linduoAdmin = hasPermission(profile, 'member.manage')`（L33；`hasPermission` 对 `isOwner` 或 `permissions === 'ALL'` 恒 true，见 `src/renderer/serverApi.ts:78-82`）。
- 规则解析：pageKey `hq-linduo-mall` 在 `DIRECT_PAGE_RULE_PAGES` 按 `'linduo-mall'` 映射，`label` 为 `'AI总部 → Linduo 模型广场'`。供应商筛选、能力多选、搜索词都是组件本地筛选状态，不拆 `subTab` 规则。

## 2. 流程框架与上下游衔接

- 目录真值源与数量口径（易混淆点）：页面静态目录为 `src/shared/linduoCatalog.ts` 的 `LINDUO_MODELS`（L28–61），共 **28 个模型**（OpenAI 5 / Google 10 / Anthropic 10 / Vidu 3）。其中包含特供白名单模型 `gpt-5.6-luna`、`gpt-5.6-sol`、`gpt-5.6-terra`（L30–32）。注意区分：**37** 是 `api000.com/pricing` 全站模型数口径，本页 `LINDUO_MODELS` 是精选的 **28 个**子集，AI总部卡片副标「零度API 旗下 28 个大模型浏览与筛选」与本目录一致；不要把「37 模型目录升级」旧记忆误套成本页数组长度，也不要反向把 `LINDUO_MODELS` 删成非 28 个。
- 双源一致性与服务端白名单同步：`linduoCatalog.ts` 要求与 `server/src/modules/linduo/linduoCatalog.ts` 的模型 id 集保持一致（由 `pnpm lint:catalog` 校验，见文件头 L6–10 注释）。含 `CHAT` 能力的模型由服务端启动时 `syncLinduoChatModels`（`server/src/modules/linduo/chat-models-sync.ts`）同步为聊天白名单。注意 `linduoCatalog.ts` L3 注释里写的旧路径 `src/main/services/linduoChatModelSync.ts` 已不存在，以 `server/src/modules/linduo/chat-models-sync.ts` 为准；文件头注释说能力 4 类也不准，`CAPABILITIES`（L64）实际为 **6 种**：`IMAGE / VIDEO / CHAT / VISION / EMBEDDING / AUDIO`。
- 筛选逻辑（L127–134、L35–36）：`vendor` 默认 4 家全选（`VENDORS`，L63）、`cap` 默认 6 种全选（`CAPABILITIES`）。vendor 为精确命中所选集合；cap 为模型任一能力命中选中集合（OR 关系，不是要求模型具备全部所选能力）；`keyword` 先 `trim().toLowerCase()` 再匹配 `id` / `name` / `description` 三个字段（不匹配备注或价格）。筛选面板折叠状态键为 `linduo-mall-filter`（`usePanelCollapse`）。
- Key 状态读取（L52–59）：挂载/刷新时调 `window.desktop.llmKeys.list()`（IPC `llm-keys:list`），在返回列表里找 `id === 'linduo'` 的项取 `configured` 布尔值，决定卡片显示 `可用` 还是 `需先配置 LINDUO_API_KEY`，以及顶部 chip `已配置 LINDUO_API_KEY` / `未配置 LINDUO_API_KEY`。
- 价格拉取链路（L46–80）：主进程**不直接抓网页**，而是转发服务端 Fastify `/api/linduo/pricing`（`LinduoLoginService.ts:60-68` → `linduoHttp.ts` → 服务端 `server/src/modules/linduo/pricing-routes.ts:58-65`）。渲染层只有 `linduoKeyConfigured` 为 true 才调 `callWithToken` 去拉 `linduoLogin.listPricing()` / `getStatus()`；`callWithToken` 从 localStorage `'sourcing.auth.tokens:v1'`（`src/shared/serverHttp.ts:50`）取 accessToken，无 token 直接抛 `'请先在登录页完成砚都认证'`。`listPricing` 失败被 catch **静默置空价**（L76–80），不弹错。服务端 DB 无价格时回退 `fallbackPricingList()`（`pricing-fallback.ts` 28 条兜底常量）。
- 价格展示口径（L285–323）：`billingType === 'TOKEN'` 时分别展示输入价、输出价、缓存读价（默认单位 `/1M tokens`）；非 TOKEN 计费展示 `pricePerUnit ?? inputPrice` 并标「单价」。有价格但上次抓取失败时打 `陈旧` 徽标（title 提示 `上次抓取失败，价为上次成功值`），无价显示 `— 暂无价格 —`。Linduo 的 `wiredToImageStudio` 为 true 的模型卡才显示「已接入 AI 美工」标签（L273）。
- 「立即抓取价格」链路（L170–172）：按钮在未配 LINDUO Key 或正在抓取时 `disabled`，点击调 IPC `linduo-pricing:refresh`（preload `linduo-pricing:refresh`）。服务端 `pricing-routes.ts:92-122` 要求权限 `ai.use`、上游抓取超时 180 秒；若抓取失败回退兜底数据会返回 `ok: false` 与 `error`，前端显示 `价格抓取失败：{refreshError}` 并保留陈旧价格提示。
- 两个管理弹窗与上下游（L173、`LinduoAssignmentModal.tsx`、`LinduoPreferenceModal.tsx`）：
  - `模型分配`（`linduoAdmin` 才可见/可用）：调 `onOpenLinduo('assignment')` → `<LinduoAssignmentModal>`，Tier 穿梭框默认选中 `advanced` 等级，`full` tier 只读；保存走服务端 HTTP `PUT /api/linduo/tiers/:id/models`，成功提示形如 `已保存「...」的 N 个模型`。
  - `个人偏好`：调 `onOpenLinduo('preference')` → `<LinduoPreferenceModal>`，单选默认模型走 `PUT /api/linduo/preferred-model`，可再打开例外弹窗 `LinduoExceptionModal`；若账号无任何已分配 Linduo 模型，空态文案为 `当前账号未分配任何 Linduo 模型,请联系管理员在「系统管理 → Linduo 等级」中配置。`
- 其余跳转：`配置 Key` 按钮调 `onOpenLlmKeys()` → `setPage('llm-keys')`（对应 `hq-llm-keys` 规则，LINDUO 零度登录也在该页完成）；「返回 AI总部」调 `onBack()` → `setPage('ai-hq')`。**模型卡片本身与 `<code>{id}</code>` 没有 onClick**：当前不支持点击卡片看详情、一键复制模型 ID 或单独「测试调用」某个模型。

## 3. 硬门禁与禁止事项

- 目录双源同步门禁：修改 `src/shared/linduoCatalog.ts` 的 `LINDUO_MODELS`（增删模型、改 id）必须同步修改 `server/src/modules/linduo/linduoCatalog.ts` 并通过 `pnpm lint:catalog`；涉及 `CHAT` 模型还要考虑服务端 `syncLinduoChatModels` 白名单同步影响。不得只在渲染层硬编码加模型而不改共享目录。
- 特供模型保障：不得删除或改名 `gpt-5.6-luna`、`gpt-5.6-sol`、`gpt-5.6-terra` 三个 Linduo 特供模型条目。
- Token 与密钥安全：`callWithToken` 无砚都 accessToken 时必须抛错中止（`请先在登录页完成砚都认证`），不得绕过登录态裸调服务端 `/api/linduo/*`；日志与 UI 严禁打印完整 accessToken 或用户的 LINDUO API Key 明文。`llmKeys.list()` 只消费 `configured` 状态，不在模型广场页展示 Key 明文。
- 抓取门禁与超时不可绕过：`linduo-pricing:refresh` 的未配 Key 禁用、抓取中防重入禁用必须保留；服务端 `ai.use` 权限校验与 180s 超时属于后端契约，前端不能把 `ok: false` 当成功清掉 `refreshError` 或谎报「价格已更新」（必须保留 `上次抓取失败，展示陈旧价` 警示）。
- 分配与偏好权限边界：`模型分配`（Tier 模型范围调整）必须维持 `linduoAdmin`（`member.manage`）门禁，普通成员只能做 `个人偏好`（在自己被分配的模型池里选默认模型与例外）。前端按钮显隐之外，服务端 `PUT /api/linduo/tiers/:id/models` 的权限校验不得削弱。
- 静态文案与交互真实性：未给卡片加真实功能前，不得把模型卡伪装成可点击测试或伪造「复制成功」「测试通过」提示；改 `LINDUO_MODELS` 数量时同步核对 `ai-hq` 卡片 `<small>` 里的 `28 个` 字样。

## 4. 错误文案与持久化边界

- 页面文案真值表：
  - Key chip：`正在读取 Key 状态…` → `已配置 LINDUO_API_KEY` / `未配置 LINDUO_API_KEY`。
  - 抓取按钮：`立即抓取价格` / 抓取中 `抓取中…`；失败条 `价格抓取失败：{refreshError}`（无具体 error 时兜底 `抓取失败`）。
  - 价格状态行：`价格更新于 ...`、`⚠️ 上次抓取失败，展示陈旧价 · ...`、` · 未登录零度API（先去大模型API Key 页登录）`；徽标 `陈旧`（title `上次抓取失败，价为上次成功值`）；缺价 `— 暂无价格 —`。
  - 筛选与卡片：搜索框 placeholder `按 id / 名称 / 描述搜索`，计数 `命中 {n} / 28 个模型`，空态 `没有匹配的模型，请调整筛选条件`；卡片底部状态 `可用` / `需先配置 LINDUO_API_KEY`。
- 静默失败边界：`listPricing()` 失败时前端只把价格列表置空（卡片落回 `— 暂无价格 —` 或兜底展示），不显示红色错误横幅；排障「为什么都没价格」时要区分「LINDUO Key 未配置」「未登录零度API」「服务端 `/api/linduo/pricing` 失败静默置空」三种情况。
- 持久化清单：
  - 本页自身**只写 localStorage 一个键空间**：`usePanelCollapse('linduo-mall-filter')` 落入 `'app-panel-collapse:v1'` 的 `linduo-mall-filter` 字段（存筛选面板折叠布尔态）。供应商勾选、能力勾选、搜索关键词均只在 React state 中（组件保活期间保留，刷新后恢复默认全选与空搜索）。
  - 不写 sessionStorage；不存任何模型目录到本地磁盘文件（目录来自打包进代码的 `LINDUO_MODELS` 常量）。
  - 跨组件共享的外部存储：登录 token 在 localStorage `'sourcing.auth.tokens:v1'`（由登录链路维护，本页只读）；模型分配与个人偏好的真值在**服务端数据库**（经 `/api/linduo/tiers/...` 与 `/api/linduo/preferred-model` 读写），不在本地 localStorage，切机或换浏览器后仍跟随账号/组织。

## 5. 模型分配弹窗等级授权隔离与保存门禁

- 适用场景：`LinduoAssignmentModal` 首载或切换等级拉取 `/api/linduo/tiers/:id/models` 的全过程及保存期间。
- 必须：以「当前 `activeTierId` 已完成本轮授权拉取且无在途请求」作为展示与保存前提；切换等级立即清空已分配集与穿梭勾选并忽略过期响应；保存中锁定等级切换与重复提交。
- 不得/禁止：授权未返回或拉取失败时展示上一等级已分配模型、开放保存或发送 PUT 覆盖目标等级；不得改动默认 `advanced`、`full` 只读及服务端权限校验。

## 6. 个人偏好弹窗写入互斥与特例刷新一致性

- 适用场景：`LinduoPreferenceModal` 默认模型单选写偏好、「修改我的特例」子弹窗保存后的 `refresh`、首载/保存/刷新错误提示（含模型广场「个人偏好」与在线参谋「个性化」两个入口）。
- 必须：以 `saving` state + 同步 ref 锁保证任一时刻至多一笔 `PUT /api/linduo/preferred-model` 在途并在函数入口早退；在途期间锁定全部 radio、`✕`、底部「关闭」「修改我的特例」并阻断关闭/开子弹窗回调；特例 `onSaved` 后 `refresh` 必须同时重拉 `me/tier-and-exceptions`、可用 `chat-models` 与 `preferred-model` 并 `setPreferred`（兼容服务端删例外自动清空偏好），起始清除旧错误红条，全部成功才调用 `onChanged`；错误统一走 `errorText`（`ApiError`→`message`、`TypeError`→`无法连接服务器`、其余→`加载失败/设置失败/刷新失败`）。
- 不得/禁止：不得在保存中关窗重开、并发乱序写偏好或在特例刷新成功后残留过期报错红条；不得把 Linduo 偏好写入 Codex `localStorage`（`deepseek-codex.preferred-model`）；不得裸显 `Failed to fetch` 等英文异常文本。

## 7. 模型分配权限收紧为 role.manage（并存例外节，优先于 L11/L24/L34 中模型分配门禁口径）

- 适用场景：模型广场工具栏「模型分配 / 个人偏好」入口显隐与分支、`LinduoAssignmentModal` 保存 `PUT /api/linduo/tiers/:id/models`，以及全局模型启停 `PATCH /api/linduo/chat-models/:id/enabled`。
- 例外声明：本节作为对旧条款的明确例外并存生效，取代第 1 节（`linduoAdmin = hasPermission(profile, 'member.manage')`）、第 2 节「`模型分配`（`linduoAdmin` 才可见/可用）」与第 3 节「`模型分配`…必须维持 `linduoAdmin`（`member.manage`）门禁」中的门禁码口径；除门禁码由 `member.manage` 改为 `role.manage` 外，其余事实（`full` tier 只读、默认 `advanced`、穿梭框加载门禁等）不变。
- 必须：`LinduoModelMallPage` 的 `linduoAdmin` 判定改为 `hasPermission(profile, 'role.manage')`（主帐号/超管为 true）；工具栏仅对持 `role.manage` 者显示「模型分配」，其余成员（含仅持 `member.manage` 的普通管理员）显示并进入「个人偏好」。服务端 `PUT /api/linduo/tiers/:id/models` 与 `PATCH /chat-models/:id/enabled` 必须校验 `role.manage`（属权限收紧加强而非削弱，原「权限校验不得削弱」要求继续满足）；所有 Linduo 管理 `GET` 接口保持 `member.manage` 门禁，成员管理页 Linduo 成员档位调整与单模型例外仍按 `member.manage` + 目标成员等级门禁执行。
- 不得/禁止：不得把模型分配入口或全局模型写接口回退为仅 `member.manage` 可用；不得给仅持 `member.manage` 的普通管理员暴露保存时必 403 的「模型分配」按钮。
