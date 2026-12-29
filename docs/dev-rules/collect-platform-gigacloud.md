# 开发规则：货盘采集 → 平台独立规则 → 大健云仓

> pageKey：`collect-platform-gigacloud`　对应文件：`docs/dev-rules/collect-platform-gigacloud.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本平台专属逻辑前必须先完整阅读本文件与对应子页公共规则（`collect-home`、`collect-tasks`、`collect-candidates`、`collect-selection`、`collect-comparison`、`collect-review`、`collect-eliminated`）并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：货盘采集「平台独立规则」中的大健云仓专属规则，供主帐号在顶栏「开发规则」弹窗顶部下拉「大健云仓」选项查看与编辑。本篇只约束大健云仓平台网站（`gigab2b.com`）的入口、登录会话、采集适配与商品提取差异，不是独立的运行时子页路由，也不是跨平台公共流程规则的替代品。
- 平台与分区码：货盘平台码固定为 `GIGACLOUD`（唯一码，不带地区后缀），对应 `src/renderer/App.tsx` 中 `aiCollectSites`（`code:'GIGACLOUD',name:'大健云仓'`）与权限码 `aiCollectPermMap.GIGACLOUD = 'menu.collect.gigacloud'`；栏目首页卡片激活状态由 `supplyGroup` / `activeWarehouse` 记为 `GIGACLOUD`。
- 规则注册与解析锚点：`src/shared/devRules.ts` 中 `DEV_RULE_REGISTRY['collect-platform-gigacloud']`，归一函数 `resolveCollectPlatformRuleKey('GIGACLOUD')` 返回 `'collect-platform-gigacloud'`；`resolveDevRuleKey` 在未显式传 `collectRuleScope: 'platform'` 时仍返回各子页对应的公共规则 key（如 `page='ai-collect'` 仍返回 `'collect-home'`，`page='tasks'` 仍返回 `'collect-tasks'`）。
- 关键代码锚点：`src/shared/supplyPlatformSessions.ts`（`EXTRA_PLATFORM_DOMAINS.GIGACLOUD = ['gigab2b.com']`、`supplySessionPartitionForUrl` 对 `gigab2b.com` 返回 `persist:supply:GIGACLOUD:default`）；`src/shared/supplyAutoEnter.ts`（`shouldAutoEnterGigaLogin`、`shouldActivateSupplyView`）；`src/main/main.ts`（`collectGigaList` 采集分支、`browser:supply:activate` / `browser:supply:open` IPC、凭据键 `supply:GIGACLOUD:default`、登录页 `https://www.gigab2b.com/index.php?route=account/login`）。

## 2. 流程框架与上下游衔接

- 上下游流程节点仍遵循对应子页的 7 篇公共规则：栏目首页（`collect-home`）→ AI采集（`collect-tasks`）→ 采集候选（`collect-candidates`）→ 优选产品（`collect-selection`）→ 正式入库（`collect-review`）。大健云仓在「AI比价」流程子页导航中不显示 `sourcing` 入口（公共规则约定 AI比价仅非 `GIGACLOUD` 显示），不得为大健云仓强行开放 AI比价导航或绕过该平台限制。
- 入口与打开方式：`GIGACLOUD` 不在 `PALLET_HOME_URLS` 中（`palletHomeUrls` 无其键值），栏目首页走无 `palletHomeUrls` 首页 URL 的分支——`candidateArea = 'SUPPLY'`、`selectionMode = 'FORWARD_SUPPLY'`，并走大健云仓专属激活/自动登录链路（`browser:supply:activate`，`shouldAutoEnterGigaLogin` 仅在 `page === 'tasks' && activeWarehouse === 'GIGACLOUD'` 时允许自动进入登录检查）；工作区默认落地页参考 `https://www.gigab2b.com/`。
- 会话罐与登录隔离：大健云仓统一使用专属会话罐 `persist:supply:GIGACLOUD:default`（不复用 `persist:supply-site:*` 通式），凭据存取键为 `supply:GIGACLOUD:default`，自动登录逻辑依赖该键查询保存的账号凭据；刷新或会话失效时沿用现有 `LOGIN_REQUIRED` / `OFFLINE` 恢复提示与自动刷新恢复流程，不得串用 1688（`persist:supply:1688:default`）或其它名录平台的 cookie 罐。
- 采集双路径与事实边界：渲染层 `createTask` 在 `selectionMode === 'FORWARD_SUPPLY'` 且平台为 `GIGACLOUD` 时优先走内置插件采集引导（`window.desktop.browser.startCollector()`），确认导入走 `window.desktop.browser.confirmCollector`（`confirmBuiltInCollector`）；主进程 `collectTaskItems` / `collectGigaList` 保留 `task.sourceUrl || 'https://www.gigab2b.com/index.php?route=common/home'` 的大健云仓列表采集分支。候选打分与质量维度涉及 `GIGA_INDEX` 徽章与 `gigaIndex`（见 `src/shared/candidateFactsGate.ts` 的 `inferCandidateGigaIndex`）以及大健云仓专属的海外仓库存、履约时效、物流成本、商品质量、供应稳定、破损退货风险评估维度。

## 3. 硬门禁与禁止事项

- 隔离硬门禁：改平台专属代码须同读公共规则+本平台规则；改规则只写本平台文件（`docs/dev-rules/collect-platform-gigacloud.md`），禁止把大健云仓专属规则写进 7 篇公共规则文件，禁止写入赛盈（`collect-platform-saleyee.md`）或未来其它平台的独立规则文件，也不得修改 `DEV_RULE_REGISTRY` 中其它平台的映射键。
- 禁止把大健云仓采集路径退化为普通名录适配器路径：大健云仓不使用 `COLLECTOR_ADAPTERS`（`adapterForCode('GIGACLOUD')` 返回 `null`），严禁给 `adapterForCode` 添加 `GIGACLOUD` 名录项使其误入 `collectRegistryList`，也不得移除 `createTask` 的 `startCollector` 插件引导分支或把 `confirmBuiltInCollector` 改成普通 `tasks.create`。
- 会话与凭据禁止跨罐：不得把 `gigab2b.com` 会话罐改为通用网页罐或按地区拆成多个互不通用的赛盈式 `supply-site` 罐；不得打印或落盘非安全位置的 Cookie、accessToken、账号密码；自动登录与 `browser:supply:activate` 必须保留并发版本号取消机制（过期请求返回 `已取消过期的大健云仓自动进入请求` 语义）。
- 数据事实门禁：大健云仓的库存、海外仓位置、尾程费用与履约时效只能取自页面真实解析或服务端返回事实；`gigaIndex` 只能来自真实 `GIGA_INDEX` 徽章或有效评分（不得把无徽章/0 分候选推断出非空 `gigaIndex`）；无权限 `menu.collect.gigacloud` 的成员不得看到或绕过大健云仓入口。
- 域名匹配必须精确：平台域名白名单为 `gigab2b.com`（含其子域 `hostAllowedForDomains`），严禁放行 `gigab2b.com.evil.com` 等后缀仿冒域名，也不得把 `saleyee.com` 链接当作大健云仓货源链接通过校验。

## 4. 错误文案与持久化边界

- 保留既有中文错误与提示文案及关键语义：插件确认成功提示必须含「新增 / 阻止重复 / 候选总数」三项计数且数字来自服务端 `confirmCollector` 返回值（不得本地编造）；`browser:supply:activate` 会话失效文案保留「大健云仓登录状态已失效，请重新登录后重试」「大健云仓页面会话已过期，正在自动刷新恢复，请重新登录后重试」「大健云仓会话已恢复，可继续采集」；未解析到卡片提示格式为 `大健云仓页面已打开，但没有解析到商品卡片。请确认商品列表已加载后重试`。
- 持久化边界：大健云仓采集确认入库后进入共享候选真值源（服务端共享候选池）与本地缓存镜像，规则与跨成员数据以服务端为先；凭据记录存储在本地凭据库 `supply:GIGACLOUD:default` 键下，与会话罐一一对应。
- 本文件读写边界：仅主帐号可经 `dev-rules:read` / `save-section` / `append` IPC 读写本篇 `.md`（主进程复核 token `isOwner` 并校验 `DEV_RULE_REGISTRY` 白名单与防路径穿越）；保存某张规则卡只替换对应 `##` 节，不得误写 `collect-tasks.md` 等公共规则文件或其它平台规则文件。AI 新增长期平台约束时按 `AGENTS.md` 第 4 条先给条款预览、经用户确认后再追加文末 `##` 节。

## 5. 重读报错、三卡事实合并、历史淘汰补迁与小批风控即停

- 适用场景：大健云仓候选卡「重读数据」、优选产品与正式入库（含下架产品）卡事实字段展示与「小批补齐」、本机历史淘汰迁移合并上云。平台专属规则仅写本篇，不写入 7 篇公共规则文件。
- 重读报错与风控判定：`BrowserWorkspace.extractGigaFacts` 探测脚本必须以 `challenge&&!productData`（页面无商品数据上下文且命中验证正则）判 `VERIFY`，避免正常详情页裸词误报；命中 LOGIN 必须抛 `大健云仓登录状态已失效，请先在 IE浏览 中登录大健云仓后重试`（`code='SUPPLY_LOGIN_REQUIRED'`），命中 VERIFY 必须抛 `大健云仓要求安全验证，请先在 IE浏览 中打开该商品页人工完成验证后重试`（`code='SUPPLY_VERIFY_REQUIRED'`）。禁止模板串引用未定义变量（如未定义的 `${name}`）造成 `ReferenceError` 掩盖真实原因；异常后必须清理 `rereadingCandidateKeys` 使按钮恢复，并按 `friendlySupplyError` 走 login/verify 模态而非阻塞式裸 alert。
- 采集时间/人与事实合并口径：重读回写（服务端 `rereadCandidateFacts` 与本地 `AppDatabase.updateSupplyWarehouseFacts`）必须保留已有非空原始 `collectedAt`/`collectedBy`，不得用重读时间或当前登录人覆盖；候选自身 `collectedAt` 缺失时由服务端 `getCandidateWorkspace` 从同 `candidateKey` 采集记录（records）回填最早真实采集时间，不改已有非空值。候选卡、优选卡、正式入库/下架卡事实展示必须用 `mergeSupplyDisplayFacts` 非空字段级合并（物流费、可售库存、GIGA Index 等互补回退，空串/null/undefined 不覆盖已有值，0 库存算有效值；入库卡自身非空快照优先、候选回联补缺），禁止 `||` 整对象短路；优选快照在服务端须同步落 `sourceFacts` 与 `collectedAt`/`collectedBy`，审批入仓 `upsertSupplyWarehouseProduct` 不得丢事实字段。采集人全部无据时恒显示「未记录」，禁止编造或回退成「—」。
- 历史淘汰幂等合并：本机 `eliminated_products` 经 `migrate-history`（`eliminations` 入参，`.strict()` schema）合并，仅按 `identityKey` 或 `sourceUrl` 幂等新增，保留原 `status`/`operator`/`eliminatedAt`/`reenabledAt`，不得调用 `updateSelectionDecision`/`setCandidatesDeleted`/`registerProductIntake` 连带改优选或候选状态，非 dryRun 写一次审计。
- 小批限速补采与风控即停：对「优选+正式入库」缺物流费或 GIGA Index 的商品补采必须走 `runPacedBatchReread`：URL 去重保序、严格串行、默认条间 4s、每 3 条批间 9s；遇 `SUPPLY_LOGIN_REQUIRED`/`SUPPLY_VERIFY_REQUIRED` 或「登录状态已失效/要求安全验证」文案立即停止剩余全部批次并在提示中引导去 IE浏览 处理（普通网络错误不中断剩余批次）。前置要求用户已在大健云仓会话完成登录与安全验证；地区货盘选择与抄送门禁不在补采中改动。

## 6. 重读匿名登录墙判定与大健云仓专属会话登录引导（修正 §5 中 IE浏览 引导口径）
- 适用场景：大健云仓候选卡/正式入库卡「重读数据」、优选与正式入库「小批补齐」的登录/安全验证判定与引导文案。本节对 §5 中「请先在 IE浏览 中登录大健云仓」「去 IE浏览 处理登录/安全验证」的引导口径作例外修正（IE浏览 页签固定使用独立会话罐 `persist:ie-browser:default`，与大健云仓重读/采集共用的 `persist:supply:GIGACLOUD:default` 不互通，去 IE浏览 登录无法让重读取到会话）；§5 其余约束（`code` 码、`challenge&&!productData` 判 VERIFY、保留「登录状态已失效」「要求安全验证」关键字供 `isSupplyRiskControlError` 风控即停识别、`collectedAt`/`collectedBy` 保留、历史淘汰合并与限速参数）继续有效。
- 匿名登录墙必须判 LOGIN：`BrowserWorkspace.extractGigaFacts` 探测在 `SUPPLY_FULL` 正则之外，须在 `!loggedIn`（无退出登录/个人中心/我的订单/logout/my orders 等已登录标识）且命中匿名遮挡特征（`Login To See Price`/`登录后查看`/`登录可见` 或 `Return Rate`/`First Arrival Date`/`退返品率` 值掩码 `**`）时判 LOGIN，抛 `大健云仓登录状态已失效，请先在大健云仓采集会话中完成登录后重试`（`code='SUPPLY_LOGIN_REQUIRED'`），禁止未登录壳页返回空字段造成「重读成功但无更新」的假成功；VERIFY 文案为 `大健云仓要求安全验证，请在大健云仓采集会话中打开该商品页人工完成验证后重试`（`code='SUPPLY_VERIFY_REQUIRED'`）。下载链路的既有登录闸口与 IE浏览 提示文案不在本条改动范围内。
- 登录与验证引导落点：重读相关 `friendlySupplyError`、`supplyRereadBatch` 风控即停 `stopReason` 与 `supplyErrorModal` 按钮统一引导到大健云仓采集会话（`browser.openSupply('GIGACLOUD', ...)` → `persist:supply:GIGACLOUD:default`），禁止再引导去 IE浏览；「去登录」跳 `page='tasks'` 时须同步 `platform='1688'`、`supplyGroup` 与 `activeWarehouse` 为该仓码，保证 `home-1688` 大健云仓视图在页签栏可见；`verify` 模态对大健云仓提供「去大健云仓会话处理」按钮打开该专属会话首页。前置人工登录/安全验证完成且重读单次验证真实取到字段后，方可执行 `runPacedBatchReread` 小批补采。
