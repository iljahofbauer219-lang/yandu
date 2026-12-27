# 开发规则：货盘采集 → 平台独立规则 → 赛盈

> pageKey：`collect-platform-saleyee`　对应文件：`docs/dev-rules/collect-platform-saleyee.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本平台专属逻辑前必须先完整阅读本文件与对应子页公共规则（`collect-home`、`collect-tasks`、`collect-candidates`、`collect-selection`、`collect-comparison`、`collect-review`、`collect-eliminated`）并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：货盘采集「平台独立规则」中的赛盈（SaleYee）专属规则，供主帐号在顶栏「开发规则」弹窗顶部下拉「赛盈」选项查看与编辑。本篇统一覆盖赛盈全网站的 6 个地区分区码，地区之间的入口名称与权限码差异写在本文件内，不再按地区码拆成 6 份规则文件，也不是运行时独立路由。
- 平台与地区码归一：赛盈地区码集合为 `SALEYEE_NA`（北美）、`SALEYEE_EU`（欧洲）、`SALEYEE_AS`（亚洲）、`SALEYEE_OCE`（澳洲）、`SALEYEE_LATAM`（拉美）、`SALEYEE_ME`（中东），6 个码的 `PALLET_HOME_URLS` 首页均为 `https://global.saleyee.com/`，可注册域名 `saleyee.com` 相同。`resolveCollectPlatformRuleKey` 将上述 6 个码全部归一为 `'collect-platform-saleyee'`；非赛盈码（含裸 `'SALEYEE'` 或 `'SALEYEE_UNKNOWN'`）返回 `null` 并回落当前子页公共规则。
- 规则注册与解析锚点：`src/shared/devRules.ts` 中 `DEV_RULE_REGISTRY['collect-platform-saleyee']`（label `货盘采集 → 平台独立规则 → 赛盈`）；`resolveDevRuleKey` 在未显式传 `collectRuleScope: 'platform'` 时保持返回公共规则 key（如 `page='tasks'` 仍返回 `'collect-tasks'`），保证公共规则旧映射不漂移。
- 权限与代码锚点：权限码按地区拆分登记在 `aiCollectPermMap` 与 `src/shared/menuPermissionTree.ts`：`menu.collect.saleyeena`（赛盈北美）、`menu.collect.saleyeeeu`（赛盈欧洲）、`menu.collect.saleyeeas`（赛盈亚洲）、`menu.collect.saleyeeoce`（赛盈澳洲）、`menu.collect.saleyeelatam`（赛盈拉美）、`menu.collect.saleyeeme`（赛盈中东）；采集适配器在 `src/shared/collectorAdapters.ts` 的 `COLLECTOR_ADAPTERS` 首项（`family: 'SALEYEE'`，`domains: ['saleyee.com']`，经 `adapterForCode('SALEYEE_*')` 命中），主进程采集分发在 `src/main/main.ts` 的 `prepareTask` 与 `collectTaskItems`（`collectRegistryList` 分支）。

## 2. 流程框架与上下游衔接

- 上下游流程节点遵循对应子页的公共规则：栏目首页（`collect-home`）→ AI采集（`collect-tasks`）→ 采集候选（`collect-candidates`）→ 优选产品（`collect-selection`）→ AI比价（`sourcing`，赛盈非 GIGACLOUD，正常显示）→ 正式入库（`review`）；公共流程的防重入、预采集确认后才入候选、服务端共享候选真值源等门禁不因平台切换而放宽。
- 入口激活流程：赛盈在 `PALLET_HOME_URLS` 中有首页 URL（`https://global.saleyee.com/`），点击栏目首页赛盈卡片走 `activateProductWarehouse` 的「有配置首页 URL」分支：`setPage('tasks')`、`setPlatform('web')`、`setSupplyGroup(code)`、`setActiveWarehouse(code)`，任务草稿预置 `selectionMode: 'FORWARD_SUPPLY'`、`supplyPlatforms: [code]`，浏览器复用同 `group === code` 页签或 `browser.openTab('web', homeUrl, homeName, code)` 打开首页；赛盈不同地区码的 `group` 页签各自归属对应 `code`，切换地区分区时按现有 `supplyGroup` 过滤页签。
- 会话罐共享与隔离：赛盈走 `supplySessionPartitionForUrl` 的按注册域独立罐规则，6 个 `SALEYEE_*` 码因为同属 `saleyee.com` 而共享会话罐 `persist:supply-site:saleyee.com`（`supplyPartitionForGroup` 同样归一到该罐），登录态跨地区码互通，但与大健云仓罐 `persist:supply:GIGACLOUD:default`、1688 罐及其它平台 `persist:supply-site:<其它域名>` 完全隔离。
- 列表提取适配器规格：`COLLECTOR_ADAPTERS` 中 `family: 'SALEYEE'` 的选择器以存档 HTML 取证为准——`cardSelector: '.goods_box'`、`linkSelector: 'a[href*="-p"][href$=".html"]'`、`productUrlPattern: '-p\\d+\\.html$'`（`productIdPattern: '-p(\\d+)\\.html$'`）、`titleSelector: '.goods_infor a'`、`imageSelector: '.goods_img img'`、`priceSelector: ''`（当前列表价格选择器为空，不编造列表价格字段）。链接域名校验以 `platformDomainsForCode` 返回 `['saleyee.com']` 与 `hostAllowedForDomains`（精确域或子域后缀匹配）为准。
- 主进程任务链路：赛盈属于「非 1688 且非 GIGACLOUD 但已配置 `adapterForCode`」的正向供应链平台，通过 `prepareTask` 的适配器检查（未接入适配器的名录平台会报 `当前供应链平台（${...}）仅完成浏览器接入，商品采集器尚未接入`），在 `collectTaskItems` 中调用 `workspace.collectRegistryList(task, onProgress)` 采集，产出 `supplyProducts`，经预览确认后写入共享候选；空结果提示沿用 `${supplyPlatform}页面已打开，但没有解析到商品卡片。请确认商品列表已加载后重试`。

## 3. 硬门禁与禁止事项

- 隔离硬门禁：改平台专属代码须同读公共规则+本平台规则；改规则只写本平台文件（`docs/dev-rules/collect-platform-saleyee.md`），禁止把赛盈的选择器、地区权限或域名规则写进 7 篇公共规则文件，禁止写入大健云仓规则 `collect-platform-gigacloud.md` 或其它平台独立规则文件；修改 `SALEYEE_NA` 专属流程时也不得顺手篡改其它平台（如 `KJDS`、`HAIBEI`）的适配器或规则。
- 赛盈规则改动只允许影响赛盈链路：调整 `COLLECTOR_ADAPTERS` 中 `family: 'SALEYEE'` 的选择器、正则或 `domains` 时，不得改动相邻 `KJDS`、`CJDROP`、`XIZHIYUE`、`HAIBEI` 等适配器条目，不得修改全局 `adapterForCode` / `adapterForHost` 匹配优先级从而抢占其它平台域名（防 `saleyee.com.evil.com` 仿冒匹配测试须保持通过）。
- 会话罐边界不可串换：不得把 `saleyee.com` 改为使用大健云仓罐或 1688 罐；若未来需要 6 个地区码拆罐，必须先由用户明确确认并同步更新 `supplyPlatformSessions.test.ts` 中「赛盈各地区码同罐」断言与本篇规则（涉及冲突时按 `AGENTS.md` 第 2 条三选一确认）。
- 权限与地区码边界：首页卡片显隐仍按各自地区权限码（`menu.collect.saleyeena` 等 6 个码）过滤，不得因为「规则归一为赛盈」就把 6 个地区的卡片权限合并成单一权限码或向无权限地区成员展示卡片；未识别地区码不得回退冒充 `SALEYEE_NA` 采集。
- 提取事实禁止编造：价格选择器当前为空时不得用随便抓到的文本充当赛盈商品价格；商品 ID 与链接必须满足 `-p\d+\.html` 规格，商品 URL 归一与去重不得跨平台串用 GIGACLOUD 的货号或 `gigaIndex` 字段。

## 4. 错误文案与持久化边界

- 错误文案边界：未接入适配器平台的拦截文案「当前供应链平台（${platform}）仅完成浏览器接入，商品采集器尚未接入」与空结果文案「页面已打开，但没有解析到商品卡片。请确认商品列表已加载后重试」属主进程共享模板，赛盈若需平台专属提示应走赛盈专属分支文案，不得直接篡改公共模板导致 1688、大健云仓或其它名录平台报错文案改变。
- 域名与链接拦截文案遵循公共规则「链接与当前选择的供应链平台不一致，请检查后重试」；赛盈会话过期、未登录时由页面真实登录态提示承接，不得伪造「采集成功」或在匿名无权限页面把空列表静默当作 0 条成功任务。
- 持久化边界：赛盈采集产出的候选经预览确认后写入服务端共享候选真值源，`platformCode` 保留具体地区码（如 `SALEYEE_NA`）以便按地区分区归属，不因开发规则归一为 `collect-platform-saleyee` 就把业务数据 `platformCode` 改成 `'SALEYEE'`。
- 本文件读写边界：仅主帐号可经 `dev-rules:read` / `save-section` / `append` IPC 读写本篇 `.md`（主进程校验 `DEV_RULE_REGISTRY` 白名单、目录防穿越并复核 token `isOwner`）；「保存本卡」只更新对应 `##` 节，「添加规则」追加文末新 `##` 节；严禁越界写公共规则或其它平台规则文件。
