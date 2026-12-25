# 开发规则：AI参谋 → 在线参谋工作台

> pageKey：`online-advisor`　对应文件：`docs/dev-rules/online-advisor.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：AI参谋（在线参谋）单页聊天工作台，提供基于项目目录的多轮对话、模型与权限模式切换、附件、审批与补充执行要求（steer）、会话历史与个性化记忆设置。无业务二级 tab。
- 路由与栏目键事实：侧栏「AI参谋」栏目键是 `'ai-advisor'`（仅作栏目入口/分组键），经 `sectionMemory.ts` 的 `SECTION_HOME_PAGES['ai-advisor'] = 'online-advisor'` 落到实际页面 `page='online-advisor'`。因此 `resolveDevRuleKey` 只对 `page === 'online-advisor'` 返回 `'online-advisor'`，对 `page === 'ai-advisor'` 返回 `null`——不要为 `ai-advisor` 增加映射或把落地页改成 `ai-advisor`。
- 组件与 Shadow DOM 锚点：`src/renderer/OnlineAdvisor.tsx` 使用 `attachShadow({ mode: 'open' })` 创建 ShadowRoot，内联注入 `online-advisor-experience.css?inline`（`<style data-online-advisor="true">`），用 React portal 挂载 `OnlineAdvisorExperience`，并通过 `MutationObserver` 把根文档 `data-theme-mode` 同步到宿主 `host.dataset.theme`。
- 主进程与运行时锚点：聊天运行时与模型门禁在 `src/main/advisor/AdvisorRuntime.ts`；渲染层组件在 `src/renderer/OnlineAdvisorExperience.tsx`；IPC 通过 preload `window.desktop.advisor.*` 暴露（如 `advisor:chat:send`、`advisor:chat:steer`、`advisor:chat:stop` 等）。

## 2. 流程框架与上下游衔接

- 模型白名单与双通道分流（核心架构）：
  - 静态 Codex 模型 `STATIC_CODEX_PROFILES`（共 3 个）：
    - `deepseek/deepseek-v4-flash`（`providerId: 'deepseek_proxy'`，effort `'high'`，`supportsVision: false`）。
    - `deepseek/deepseek-v4-pro`（`providerId: 'deepseek_proxy'`，effort `'high'`，`supportsVision: false`）。
    - `chat-latest`（`providerId: 'openai_api'`，effort `'medium'`，`supportsVision: true`）。
  - Linduo 模型：`LINDUO_MODEL_PREFIX = 'linduo:'`，`LINDUO_PROVIDER_ID = 'linduo_proxy'`；`reloadLinduoChatModels()` 从服务端拉取 `enabled` 的 Linduo 模型合并进 `allowedModels`（条目 `supportsTools: false, supportsVision: false`），拉取失败时保留上次模型表并 `warn` 日志（`[advisor] reloadLinduoChatModels 失败,保持现有模型表：...`），不清空成只剩静态模型以外的异常态。
  - 分流逻辑：`runCodexTurn` 中若模型 profile 的 `providerId === 'linduo_proxy'`，直接 `executeLinduoTurn` 走 HTTP/SSE `streamLinduoChat` 连接 Linduo 服务，**跳过 Codex app-server thread/turn 与 Codex 审批流**，由 `linduoAbortControllers` 响应停止请求；其余模型走 Codex app-server（`deepseek_proxy` 模型先 `ensureProxyRunning()` 再 `appServer.start()`）。
- 权限模式白名单：`allowedPermissionModes` 仅允许 `'ask'`、`'agent'`、`'fullAccess'`。`fullAccess` 映射为 approvalPolicy `'never'`、sandbox `'danger-full-access'`；前端切到 `fullAccess` 弹确认提示「完全访问权限允许 DeepSeek 不经询问访问互联网和电脑上的任意文件。确定启用吗？」并写入 `preferredPermissionStorageKey`。
- 发送与补充要求（前端 `submit`）：
  - `draft.trim()` 为空或无 `workspacePath` 时直接 `return` 不发送。
  - `model.startsWith('linduo:')` 且 `attachments.length > 0` 时拦截：`setImageError('Linduo 模型暂不支持附件，请移除附件或切换 Codex 模型')`，不发请求。
  - 正在执行回合（`isBusy && activeRequestId`）时再次提交改走 `advisor.steerChat`（`advisor:chat:steer`）追加补充要求，不新建 turn。
  - 常规发送调 `advisor.sendChat({ requestId, conversationId: selectedTaskId ?? undefined, model, permissionMode, message, workspacePath })`（IPC `advisor:chat:send`）。
- 模型偏好持久化：Linduo 模型选择调 `setLinduoPreferredModel(opt.linduoDbId)` 写服务端偏好；Codex 静态模型写 `localStorage['deepseek-codex.preferred-model']`。
- 周边能力与导航边界：会话历史支持 `advisor:sessions:list/get/rename/delete/export` 与分支切换（`selectBranch`）；项目目录选择 `selectProject`/`getDefaultProject`/`getOrphanScratch`；个性化记忆 `getPersonalization`/`savePersonalization`/`resetMemory`（清记忆前确认「清除当前记忆基线？历史任务记录不会被删除。」）。侧栏切回其它栏目走各自 `page`，本工作台不嵌套 eBay/货盘页面路由。

## 3. 硬门禁与禁止事项

- `runCodexTurn` 入口硬校验顺序与错误文案（必须保留逐字语义，不得绕过）：
  1. 模型不在 `allowedModels` 白名单 → 抛「不支持的模型。」（禁止前端直接传任意模型 id 给运行时而不查白名单）。
  2. 权限模式不在 `allowedPermissionModes`（仅 `ask`/`agent`/`fullAccess`）→ 抛「不支持的权限模式。」。
  3. 空消息 → 抛「消息不能为空。」。
  4. `workspacePath` 非绝对路径 → 抛「项目目录无效。」。
  5. `requestId` 已存在于 `activeRequests` → 抛「请求编号重复。」。
- Codex 续聊与跨 provider 门禁：继续已有会话校验「要继续的对话不存在。」与「对话所属项目与当前项目不一致。」；当目标模型 provider 与已有 thread 的 provider 不一致时自动走 `thread/fork`（不直接在旧 provider 线程上强改模型）。工作区外路径访问（`findOutsideWorkspacePaths`）在非 `fullAccess` 时触发 `requestOutsidePathApproval`；用户拒绝时发「已按你的选择取消工作区外访问，本次任务未执行。」并停止（结果原因「工作区外访问未获批准」），不得绕过审批直接读工作区外文件。
- steer 门禁（主进程）：无正在执行的回合报「当前没有正在执行的回合。」；当前回合尚未生成 turnId 报「当前回合尚未开始，请稍后重试。」；空补充内容报「补充要求不能为空。」。前端不得在 `isBusy` 时强行另开并发新 turn 替代 steer。
- Linduo 通道约束：Linduo 不支持附件与工具（`supportsTools: false, supportsVision: false`），前端附件拦截不得删除；`executeLinduoTurn` 缺 `modelId` 时发 `linduo_error`（「Linduo 模型 id 格式异常,缺少服务端 modelId」），续聊不存在/目录不一致分别发 `linduo_error`（「要继续的对话不存在。」「对话所属项目与当前项目不一致。」）；停止必须走 `advisor:chat:stop` abort 对应 controller，不能对 Linduo 请求去调 Codex `turn/interrupt` 假装已停止。
- Shadow DOM 样式边界：在线参谋内部样式通过 `?inline` 注入 ShadowRoot；新增样式类名必须写进该内联 CSS 或使用组件内联样式，不能假设全局 CSS 类能穿透 Shadow DOM（主题色变量与 `data-theme-mode` 同步属性除外）。移除 `MutationObserver` 会导致深色/浅色切换失效。
- `reloadLinduoChatModels` 失败必须保留既有模型表，不得在接口抖动时把用户当前已选 Linduo 模型静默清空或改成未白名单 id 引发「不支持的模型。」。

## 4. 错误文案与持久化边界

- 固化错误与提示文案（均已在代码中定义，修改需同步测试与本规则）：「不支持的模型。」「不支持的权限模式。」「消息不能为空。」「项目目录无效。」「请求编号重复。」「要继续的对话不存在。」「对话所属项目与当前项目不一致。」「当前没有正在执行的回合。」「当前回合尚未开始，请稍后重试。」「补充要求不能为空。」「Linduo 模型暂不支持附件，请移除附件或切换 Codex 模型」「Linduo 模型 id 格式异常,缺少服务端 modelId」「已按你的选择取消工作区外访问，本次任务未执行。」「工作区外访问未获批准」、清记忆确认「清除当前记忆基线？历史任务记录不会被删除。」。
- 错误呈现方式：Codex 路径异常经流事件/`sendChat` reject 在对话流内渲染为失败提示；Linduo 路径错误统一封装为 `linduo_error` 事件/结果返回（文案见上），前端应展示该 message 并复位 `isBusy`/`activeRequestId`，不得让输入框永久卡在「正在执行」。
- 持久化边界：
  - 会话记录、分支与导出由主进程会话存储负责（`advisor:sessions:*`），`resetMemory` 只清当前记忆基线而**不删除历史任务记录**（文案与行为一致，不得顺手删会话表）。
  - 模型偏好双轨存储：Codex 静态模型存渲染层 `localStorage` 键 `deepseek-codex.preferred-model` 与权限键 `preferredPermissionStorageKey`；Linduo 偏好存服务端 `setLinduoPreferredModel(linduoDbId)`。两者不要混写（把 Linduo id 写进 Codex localStorage 会污染 Codex 恢复逻辑）。
  - 渲染层草稿 `draft` 与待发送附件列表为内存态，切会话时按现有逻辑重置或按草稿键保存（以 `OnlineAdvisorExperience` 现状为准）；服务端 API 密钥/token 只在主进程读取，禁止下发到渲染层日志或消息体。
