# 开发规则：系统管理 → 文章抓取

> pageKey：`system-admin-crawler`　对应文件：`docs/dev-rules/system-admin-crawler.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：系统管理（`page='system-admin'`）下管理员后台的「文章抓取」子 tab，用于配置本机文章抓取器（Docker/Compose 相关本地服务）的安装目录、WebUI 地址与开机自启，并查看运行状态、启动、停止与打开 WebUI。组件内部 `AdminTab` 值为 `'crawler'`。
- 代码锚点：`src/renderer/SystemAdmin.tsx` 内的 `CrawlerConfigTab` 组件（在 `AdminConsole` 中 `tab === 'crawler'` 时渲染）；外层 `SystemAdmin` 仍以 `hasPermission(profile, 'menu.hq.admin')` 控制 `AdminConsole` 访问，非管理员走 `PersonalSelfService`。
- preload 桥与 IPC 通道锚点：渲染层调用 `window.desktop.articleCrawler.*`（定义在 `src/preload/preload.ts` 的 `articleCrawler` 桥）：
  - `status()` → IPC `article-crawler:status`
  - `saveConfig(config)` → IPC `article-crawler:config:save`
  - `pickInstallPath()` → IPC `article-crawler:pick-install-path`
  - `start()` → IPC `article-crawler:start`
  - `stop()` → IPC `article-crawler:stop`
- 配置与状态结构：`config` 形如 `{ installPath, webUiUrl, autoStart }`；状态对象包含 `state`（`'STOPPED'`、`'STARTING'`、`'RUNNING'`、`'START_FAILED'` 等）、`dockerAvailable`、`dockerComposeAvailable`、`installPathValid`、`dataDirValid`、`webUiReachable`、`message`。
- 规则映射：本地 `tab` 经 `onDevRuleTabChange(tab)` 上报 `App.tsx` 的 `setSystemAdminRuleTab`，`resolveDevRuleKey` 在 `subTab === 'crawler'` 时返回 `'system-admin-crawler'`。

## 2. 流程框架与上下游衔接

- 生命周期数据流：`CrawlerConfigTab` 挂载后拉取 `status()` 同步当前配置（`installPath`、`webUiUrl`、`autoStart`）与服务状态，并用状态对象中的 `dockerAvailable`/`dockerComposeAvailable` 与目录校验布尔值向管理员展示运行前置环境是否就绪；主进程返回的 `message` 用于展示状态说明或启动失败详情。
- 保存配置流程：用户编辑安装路径（`installPath`）、WebUI 地址（`webUiUrl`）或自动启动开关（`autoStart`）后点保存 → `articleCrawler.saveConfig({ installPath, webUiUrl, autoStart })` → 主进程校验并落盘配置 → 成功后展示「已保存配置」并刷新 `status()`（使目录有效性等校验字段同步更新）。
- 选择安装目录流程：点「选择目录/浏览」类按钮 → `articleCrawler.pickInstallPath()` 弹出系统目录选择框 → 若返回有效路径字符串则更新本地 `installPath` 并提示 `已选择安装目录：...`（具体模板以代码字符串拼接为准）→ 取消选择（返回空/null）时保留原路径不变，不报错。
- 启动与停止流程：
  - 启动：调用 `articleCrawler.start()`，执行期间组件维护 `busy` 为 `'start'`，状态经 `state`（`STARTING` → `RUNNING` 或 `START_FAILED`）流转；主进程完成检查后展示返回的 `message` 与 WebUI 可达性。
  - 停止：调用 `articleCrawler.stop()`，`busy` 为 `'stop'`，完成后状态回落到 `STOPPED` 并刷新状态。
  - WebUI 打开：通过 `webUiUrl` 提供访问入口（可达性参考 `webUiReachable`）；`webUiUrl` 属本机服务地址配置，修改时以管理员填写值为准。
- 上下游与外部边界：文章抓取器是独立于电商选品工作流的本地工具服务（面向文章素材抓取），不读写货盘采集的候选/优选/正式入库接口；启动/停止只影响本机抓取器进程或容器，不改动系统全局代理或其它模块配置。

## 3. 硬门禁与禁止事项

- `busy` 状态互斥门禁：组件用 `busy` 联合类型 `'start' | 'stop' | 'save' | 'pick' | null` 追踪当前进行中的操作，按钮按 `busy` 禁用防并发；启动、停止、保存期间不得并发触发另一破坏性动作（如在 `STARTING` 中连续点启动或点保存清空路径）。异步 `try/finally` 中必须恢复 `busy = null`，避免一次异常后界面永久卡死全部按钮。
- 目录选择取消保护：`pickInstallPath()` 返回空/`null`（用户取消系统对话框）时严禁把 `installPath` 覆盖成空字符串，必须保留原输入；只有拿到非空路径才更新 state 并给出「已选择安装目录」提示。
- 配置字段完整性：调 `saveConfig` 必须传完整 `{ installPath, webUiUrl, autoStart }` 三字段（不要漏掉布尔 `autoStart` 导致主进程把自启重置）；保存成功后提示「已保存配置」基于真实 IPC 成功返回，失败时不得显示成功文案。
- 环境/状态如实呈现：状态展示必须使用 `status()` 返回的 `state`（区分 `STARTING`、`RUNNING`、`START_FAILED`、`STOPPED`）与 `webUiReachable`、`message`，不得本地伪造 `RUNNING` 状态或在 `START_FAILED` 时隐藏失败原因；`dockerAvailable` 或 `dockerComposeAvailable` 为 false 时的环境缺失提示不得删除或伪装成已就绪。
- 权限与通道边界：本 tab 只在 `AdminConsole`（`menu.hq.admin`）下渲染；所有系统级操作必须走 `window.desktop.articleCrawler` 桥，禁止在渲染进程直接 `child_process.exec` 执行 Docker 命令或拼 shell 命令（命令拼接会有注入风险且绕过主进程统一校验）。
- 地址安全：操作 `webUiUrl` 时按文本输入处理（React 文本插值自动转义），禁止用 `dangerouslySetInnerHTML` 渲染配置字段或 `message`；跳外部 WebUI 用应用既定的安全打开方式（主进程 shell openExternal 或受控窗口）。

## 4. 错误文案与持久化边界

- 已固化提示与错误文案：保存成功「已保存配置」；保存失败前缀 `保存失败：...`（拼接具体错误消息）；选择目录成功 `已选择安装目录：...`；启动/停止结果说明以主进程返回的 `message` 为准（保留 `state` 为 `START_FAILED` 时的失败说明，不吞掉 `message`）。
- 错误捕获与展示：`CrawlerConfigTab` 对 `saveConfig`/`start`/`stop`/`status` 抛出的异常用 `try/catch` 捕获并展示中文前缀 + 原始 message（如 `保存失败：${...}`），避免未捕获 Promise rejection 让渲染进程控制台报错而页面无提示；展示消息前剥离 Electron IPC 调用包装前缀，保留核心原因。
- 持久化真值源：抓取器配置 `{ installPath, webUiUrl, autoStart }` 持久化在**主进程侧的配置文件/存储**（由 `article-crawler:config:save` 写入，重启应用后由 `article-crawler:status` 重新读出）；React 组件内的 `installPath`/`webUiUrl`/`autoStart` state 只是编辑草稿，未点保存关闭/切走 tab 的改动不应自动生效（切回 tab 重新拉 `status()` 后以服务端/主进程配置回填）。
- 运行态与持久化区分：`state`（运行中/启动中等）是瞬时运行状态，重启应用后是否自动拉起取决于持久化的 `autoStart` 配置与主进程启动逻辑；不要把瞬时 `RUNNING` 当作已持久化配置写回配置文件。
- 开发规则页映射边界：`system-admin-crawler` 只管本 tab；`onDevRuleTabChange` 保持 `useEffect` 同步，确保切到「成员管理/注册审核/组织信息」后规则键随之切换，不残留 `crawler`。

## 5. 安装路径选择持久化与未保存草稿隔离

- 适用场景：`CrawlerConfigTab` 点击「📁 选择目录」与手动修改安装路径输入框的不同持久化时机。
- 必须：区分「目录选择器选目录」与「手动编辑输入框」——前者由主进程 `pickInstallPath` 选定即持久化 `installPath`/`dataDir`（保留主进程已存的 `webUiUrl`/`autoStart`），后者仅改本地草稿、点「保存配置」才落盘（切走页签丢弃未保存草稿，切回后按 `status()` 已存配置回填）。
- 不得：选目录返回有效路径后在渲染层追加全量 `refresh()` 覆盖用户尚未保存的 `webUiUrl`/`autoStart` 输入草稿；手动编辑安装路径输入框也不得绕过「保存配置」提前落盘。
