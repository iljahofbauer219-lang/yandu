# 开发规则：货盘采集 → 栏目首页

> pageKey：`collect-home`　对应文件：`docs/dev-rules/collect-home.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：货盘采集模块的栏目首页，承载平台/地区货盘分区入口，让操作员按供应链货盘或目标市场进入后续采集与选品流程。渲染层路由取值为 `page='ai-collect'`（侧栏与栏目入口键同为 `ai-collect`），无二级子 tab（`subTab` 不参与本页规则解析）。
- 代码锚点：主容器与跳转逻辑位于 `src/renderer/App.tsx`（货盘分区卡片网格、`aiCollectSites`、`aiCollectPermMap`、`AI_COLLECT_REGIONS`、`palletHomeUrls`、`activateProductWarehouse(code, nextPage)`）；开发规则键解析位于 `src/shared/devRules.ts`（`COLLECT_PAGE_RULE_PAGES['ai-collect'] = 'collect-home'`）；栏目归属记忆位于 `src/renderer/sectionMemory.ts`（`SECTION_HOME_PAGES['ai-collect'] = 'ai-collect'`）。
- 筛选状态锚点：`collectRegion`（区域键，如 `CN` 中国盘货、`NA` 北美盘货、`EU` 欧洲盘货、`AU` 澳洲盘货、`LATAM` 拉美盘货、`ME` 中东盘货）、`collectCountry`（仓国家/地区，如「美国仓」）、`collectQuery`（搜索词）、`regionMenuOpen`（地区菜单展开态）。
- 规则解析边界：`resolveDevRuleKey` 对 `page='ai-collect'` 直接返回 `'collect-home'`，不读取 `ebayTab`、`optimizeMode` 或 `subTab`；侧栏栏目记忆键与 `page` 一致，不要把别的分区键误映射到本规则。

## 2. 流程框架与上下游衔接

- 栏目首页处于货盘采集链路最上游。货盘采集流程子导航（`warehouse-flow-nav`，归属 `inSelectionModule` 判断，覆盖 `warehouse-dashboard`、`tasks`、`ozon`、`sourcing`、`comparison`、`eliminated`、`review`、`catalog` 等流程页）在本页对应入口为「栏目首页」跳回 `page='ai-collect'`，下游依次为：AI采集（`tasks`）→ 采集候选（`ozon`）→ 优选产品（`comparison`）→ AI比价（`sourcing`，仅非 `GIGACLOUD` 仓显示）→ 正式入库（`review`）；「淘汰产品」（`eliminated`）仅在当前已处于该页时显示导航按钮，不是常规推进步骤。
- 卡片展示受平台权限映射 `aiCollectPermMap` 约束（如 `GIGACLOUD` 对应 `menu.collect.gigacloud`、`1688` 对应 `menu.collect.1688`、`OZON` 对应 `menu.collect.ozon` 等 `menu.collect.*` 权限码）。无对应菜单权限的分区入口不得向操作员展示或绕过门禁激活；调整平台清单或权限码时必须与权限树登记保持一致。
- 平台卡片点击统一走 `activateProductWarehouse(code, nextPage='tasks')`，分两条已固化的分支：
  - 有配置首页 URL 的货盘（`palletHomeUrls[code]` 非空）：先 `setPage('tasks')`、`setPlatform('web')`、`setSupplyGroup(code)`、`setActiveWarehouse(code)`；任务草稿设 `selectionMode: 'FORWARD_SUPPLY'`、`supplyPlatforms: [code]`；浏览器页签若已有 `group === code` 的同组页签则激活复用，否则调 `browser.openTab('web', homeUrl, homeName, code)` 打开该货盘首页。此分支的目标是带操作员直达目标货盘网页开始浏览采集，不经过预采集表单跳页。
  - 无首页 URL 的平台：`1688`、`GIGACLOUD` 走正向供应链（`candidateArea = 'SUPPLY'`、`selectionMode = 'FORWARD_SUPPLY'`）；`ALIEXPRESS`、`OZON` 等走反向市场（`candidateArea = 'MARKET'`、`selectionMode = 'REVERSE_MARKET'`）并 `await selectMarketplace(code)` 完成市场账号/上下文切换；最后 `setPage(nextPage)`（默认 `'tasks'`）。
- 下游页面与规则的对应关系：进入 `tasks` 后规则切为 `collect-tasks`；`ozon` 对应 `collect-candidates`；`comparison` 对应 `collect-selection`；`sourcing` 对应 `collect-comparison`；`review` 对应 `collect-review`。本页只负责分流入口与初始采集上下文，不在首页直接写候选或优选数据。

## 3. 硬门禁与禁止事项

- 必须保留 `activateProductWarehouse` 两条分支的差异：有 `palletHomeUrls` 首页的货盘必须先切到 `tasks` 并复用同组浏览器页签，不得强制新建重复页签或改走市场选择；无首页平台的市场类（`ALIEXPRESS`/`OZON`）必须先 `await selectMarketplace(code)` 再跳 `nextPage`，避免未切换市场上下文就建错采集任务。
- 禁止在栏目首页绕过 `aiCollectPermMap` 权限过滤直接渲染全部平台卡片，也不得把平台入口改成无权限也可点击的纯前端跳转；权限显隐只是第一层，真实采集写入门禁仍由下游任务与候选接口保证。
- 禁止改动 `candidateArea`（`SUPPLY` vs `MARKET`）与 `selectionMode`（`FORWARD_SUPPLY` vs `REVERSE_MARKET`）的配对语义：正向供应链进供应链候选区，反向市场进市场候选区；串换会导致采集候选页 `candidateArea` 过滤查不到刚采集的数据。
- 地区与仓国家筛选（`collectRegion`、`collectCountry`、`collectQuery`）只过滤首页展示的平台/仓卡片，属于纯视图状态；不得把筛选 state 当作服务端查询条件或写入共享工作流配置。切换地区时同步重置不匹配的国家选择（沿用现有联动逻辑），不得遗留已失效的 `collectCountry` 把卡片全部滤空。
- 禁止修改 `src/shared/devRules.ts` 中 `collect-home` 的注册 key 或 `AGENTS.md` 映射表而不同时迁移规则文件；`ebay-*` 参数传入非 eBay 页时必须被忽略（本页解析结果不受 `ebayTab`/`optimizeMode` 干扰）。

## 4. 错误文案与持久化边界

- 首页本身不发起采集写请求，持久化边界仅限视图筛选与栏目记忆：地区、国家、关键词筛选保存在 `App.tsx` 内存 state，刷新或重启后不承诺保留；栏目停留记忆由 `sectionMemory.ts` 按 `SECTION_HOME_PAGES`/`SECTION_MEMBER_PAGES` 规则落本地存储，改栏目成员清单时必须同步检查 `sectionMemory` 相关测试。
- 进入下游时触发的跨模块动作错误由下游页面承接：`selectMarketplace` 失败、浏览器 `openTab` 失败或预置任务参数异常应在目标页（`tasks`）或全局通知中给出中文可读原因，不得在 `activateProductWarehouse` 中静默吞掉异常后假装已切平台成功。
- `activateProductWarehouse` 中的 `await selectMarketplace(code)` 若抛错，后续 `setPage(nextPage)` 与状态设置不得进入半完成的不一致状态；新增异步步骤应保持「先完成平台/市场上下文就绪，再切页」的顺序，失败时保留在首页并暴露失败原因。
- 首页卡片图标、平台名称与仓覆盖国家文案来自既有配置与本地素材链路；不得用外链占位图替换已本地化的平台 logo，也不得为尚未接入采集适配器的地区仓编造「可直接采集」能力或伪造库存/报价数据。
