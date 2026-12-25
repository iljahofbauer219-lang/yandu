# 开发规则：货盘采集 → AI采集

> pageKey：`collect-tasks`　对应文件：`docs/dev-rules/collect-tasks.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：货盘采集流程第二步「AI采集」，左侧为任务创建与预采集确认面板，右侧为内嵌采集浏览器，用于按关键词/链接/平台首页采集商品并产出「预采集产品」，确认后写入采集候选。顶层路由 `page='tasks'`，无业务二级 tab。
- 布局与代码锚点：页面渲染在 `src/renderer/App.tsx` 的 `tasks` 分支（`inSelectionModule` 成员），左侧 `.workspace` 采集面板（支持 `collectPanel.collapsed` 折叠）、右侧 `.browser-panel` 采集浏览器（原生 `WebContentsView` 工作区，与浏览器 tab 状态联动）；顶部流程子导航为 `warehouse-flow-nav`。
- 表单与运行状态锚点：`task` 草稿（含 `selectionMode`、`platform`、`marketplacePlatform`、`sourceUrl`、`keywords` 等）、`createTask` 提交函数、`running` 执行态、`taskSubmitRunning` ref（防重入锁）、`previewItems` 预采集结果、`activeTask` 当前预览任务、`previewSelectedUrls`/`previewSelectedCount` 勾选集合、`builtInCollectorConfirming` 插件确认中标志。
- 规则键：`src/shared/devRules.ts` 中 `COLLECT_PAGE_RULE_PAGES.tasks = 'collect-tasks'`；规则解析只看 `page === 'tasks'`，与 `activeWarehouse` 无关（同一规则覆盖 1688、GIGACLOUD、ALIEXPRESS、OZON 等不同激活仓）。

## 2. 流程框架与上下游衔接

- 上游入口：栏目首页 `activateProductWarehouse` 跳入 `tasks` 并预置 `selectionMode`（`FORWARD_SUPPLY` 或 `REVERSE_MARKET`）、`supplyPlatforms` 或 `marketplacePlatform`；比价页 `sourcing` 搜款与候选页 `ozon` 打开商品详情也会复用本页的采集浏览器打开外部页签。
- 任务模式差异：`FORWARD_SUPPLY`（正向供应链，如 1688、GIGACLOUD）面向货源采集，非关键词模式需校验来源链接域名属于当前供应链平台；`REVERSE_MARKET`（反向市场，如 `ALIEXPRESS`、`OZON`）面向目标市场选品，`marketplacePlatform` 决定市场站点与账号上下文。切换模式时必须同步重置不适用字段，不得把市场链接当供应链链接提交。
- GIGACLOUD（大健云仓）特殊路径：`selectionMode === 'FORWARD_SUPPLY'` 且平台为 `GIGACLOUD` 时，`createTask` 走内置插件采集引导分支——先 `await window.desktop.browser.startCollector()` 启动插件采集，给出插件操作引导提示后直接 `return`，不创建普通关键词/链接预采集任务。插件采集结果通过 `browser.confirmCollector` 确认导入。
- 普通任务链路：`createTask` 校验通过后调 `window.desktop.tasks.create(task)`（IPC `task:create`）创建任务，随后执行 `runPreview` 进行预采集，产出「预采集产品」列表。预采集卡片明确标注「预采集产品」「确认前不会进入采集候选」，此阶段数据未写入共享候选池。
- 预采集确认链路：操作员勾选预采集项后点确认（按钮 `disabled={running || builtInCollectorConfirming || previewSelectedCount === 0}`），`confirmPreview` 调 `window.desktop.tasks.confirmPreview({ taskId, selectedUrls })`（IPC `task:confirm-preview`），成功后刷新共享候选（`readSharedCandidates()`）与流程计数（`workflow.counts()`）。下游衔接：候选进入 `ozon`（采集候选，`collect-candidates`）；从本页 `openProduct` 打开商品详情会切回 `tasks` 并用 `browser.openTab` 打开对应详情页签。
- 采集浏览器与网络/保护参数：网络策略支持 `LOCAL_DIRECT`（本地直连）与 `SYSTEM`（跟随系统），`PROXY_PROFILE` 当前为禁用态不得放开为可选；采集保护支持 `collectionProtectionMode`（如 `STANDARD`）、分批大小（范围 1–50）以及最短/最长休息时间；正向供应链还支持 MOQ、供应商年限、认证等筛选，市场侧支持 GIGA Index、评分/评论数/价格区间等条件（以表单实际渲染条件为准，不得跨平台混用）。

## 3. 硬门禁与禁止事项

- 防重入门禁：`createTask` 必须使用 `taskSubmitRunning.current` 同步锁拦截并发重复提交，在 `try/finally` 中释放；不得只依赖 React state `running`（异步渲染间隙存在连点双提交窗口）。
- 采集保护参数门禁：`collectionRestMaxSeconds < collectionRestMinSeconds` 时必须抛错「采集保护的最长休息时间不能小于最短休息时间」并终止任务创建；分批大小越界（不在 1–50 内）按现有校验拒绝，不得静默改成默认 1 或 50 掩盖输入错误。
- 链接平台一致性门禁：`FORWARD_SUPPLY` 且非 `KEYWORD` 模式时，取 `new URL(task.sourceUrl).hostname` 与 `supplyPlatformDomains[platformCode]` 比对（含其子域匹配口径），不匹配抛「链接与当前选择的供应链平台不一致，请检查后重试」；URL 解析失败同样按非法链接拦截，不得跳过域名校验直接创建。
- 预采集未确认前严禁写入采集候选：预采集结果只存在于预览态；确认按钮在 `running`、`builtInCollectorConfirming` 或 `previewSelectedCount === 0` 时必须禁用，确认入参只能传用户勾选的 `selectedUrls` 与当前 `taskId`，不得把未勾选或已过滤掉的 URL 一并塞进确认请求。
- GIGACLOUD 插件分支不可退化：不得把 GIGACLOUD 正向采集改回普通 `tasks.create` 爬虫路径；`confirmBuiltInCollector` 必须走 `window.desktop.browser.confirmCollector` 并完整展示服务端返回的新增/去重计数，不得本地编造导入数量。
- 域名与平台白名单：`supplyPlatformDomains`、`selectMarketplace` 支持的平台集合是链接校验的事实源，新增供应链平台必须同步登记域名映射与权限码，禁止用 `hostname.includes` 之类的宽松子串判断放行仿冒域名（如 `1688.com.evil.com`）。
- 禁止在任务表单持久化或日志输出 accessToken、Cookie 等敏感凭证；打开外部详情页失败不得覆盖或清空已生成的预采集结果。

## 4. 错误文案与持久化边界

- 已固化的中文错误与提示文案（改动需同步更新守卫测试与相关规则）：「采集保护的最长休息时间不能小于最短休息时间」「链接与当前选择的供应链平台不一致，请检查后重试」「Ozon 详情标签打开失败」；插件确认成功提示格式为 `采集完成：新增 ${result.imported} 个，阻止重复 ${result.blocked} 个；候选总数 ${result.total} 个...`（保留新增/阻止重复/候选总数三项语义）。
- 任务创建/预采集阶段抛出的异常须经用户可读化后在任务面板展示，不得只写 console 导致面板无反馈；确认预览失败时保留 `activeTask` 与勾选状态供重试，不得失败即清空预览列表。
- 持久化边界：任务定义经 `task:create` 落主进程数据库；预采集结果在确认前属于临时预览，确认经 `task:confirm-preview` 写入候选后，候选真值源为服务端共享候选池（见 `collect-candidates` 规则），本地 SQLite 仅作缓存/镜像，不能作为跨成员共享事实源。
- 刷新候选与计数（`readSharedCandidates()`、`workflow.counts()`）属于确认成功后的收尾同步；刷新失败不得把已确认成功的结果回滚或谎报「确认失败」诱导重复提交。
