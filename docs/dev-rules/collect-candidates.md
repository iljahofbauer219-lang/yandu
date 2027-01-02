# 开发规则：货盘采集 → 采集候选

> pageKey：`collect-candidates`　对应文件：`docs/dev-rules/collect-candidates.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

1. **页面定位**：货盘采集流程第三步「采集候选」，承载已确认进入候选池的商品，按供应链/跨境市场分区、三级类目、批次等维度筛选，支持软删/恢复/彻底删除、搜同款与送优选。顶层路由 `page='ozon'`（历史命名沿用至今，页面同时服务供应链候选与跨境候选，不只服务 OZON）。
2. **代码锚点**：主渲染位于 `src/renderer/App.tsx` 的 `ozon` 分支；左侧三级类目树组件 `ThreeLevelCatalog`（受控状态 `candidateCategory`、`candidateCatalogPaths`）；区域切换状态 `candidateArea`（`'SUPPLY'` 供应链候选 / `'MARKET'` 跨境市场候选）；批次视图状态 `candidateView`（`'BATCH'` 等）与批量模式 `candidateBatchMode`。
3. **同步与共享锚点**：`SharedCandidateSyncBar`（供应链区域展示，props `sync={supplySync}`、`onSync={() => void syncSharedCandidates()}`）；共享候选读取 `window.desktop.candidates.list(sharedOrgId, token)`（IPC `candidate:list`），共享同步 `candidates.sync`（IPC `candidate:sync`）。
4. **规则键**：`COLLECT_PAGE_RULE_PAGES.ozon = 'collect-candidates'`；`subTab` 传入与否不影响映射结果，但 `eliminated`、`catalog` 等邻近流程页不在本规则覆盖范围。

## 2. 流程框架与上下游衔接

```mermaid
flowchart LR
  A["AI采集预采集或插件确认"] --> B["写入组织共享候选池"]
  B --> C["按区域类目批次筛选"]
  C --> D{"同步与排除过滤"}
  D --> E["送优选进入优选产品"]
  D --> F["软删或跳转淘汰产品"]
  E --> G["审核后进入正式入库"]
```

1. **上游来源**：AI采集页（`tasks`）预采集确认或插件采集确认后写入共享候选池；本页只展示尚未进入优选或正式入库的候选，卡片/列表数据须与 `candidateArea`（`SUPPLY` 对应 `FORWARD_SUPPLY` 来源，`MARKET` 对应 `REVERSE_MARKET` 来源）及当前激活货盘/平台筛选口径一致。
2. **类目与批次组织**：左侧 `ThreeLevelCatalog` 按候选商品类目路径筛选；批次视图（`candidateView === 'BATCH'`）按采集批次聚合展示，无批次时展示 `EmptyState`「暂无采集批次」，动作按钮「去采集」点击 `setPage('tasks')` 回到 AI采集创建任务。
3. **供应链共享同步**：`candidateArea === 'SUPPLY'` 时通过 `SharedCandidateSyncBar` 暴露服务端共享候选同步状态与手动同步入口（`syncSharedCandidates` → `candidate:sync`），保证多成员看到的候选列表来自同一组织共享池；同步失败须展示同步组件的错误/重试态，不得静默退回只显示本机数据。
4. **排除与空态口径**：已优选、已入正式仓的商品由排除键过滤移出候选列表（候选与优选/入库不重复占位）；大健云仓（`platformCode === 'GIGACLOUD'`）还须额外排除已进入该平台共享商品池的商品——即正式仓 `ACTIVE` ∪ 共享入库队列全部 origin 的 `PENDING` 项（经 `collectSharedPoolSourceUrls('GIGACLOUD', warehouseProducts, inboundQueueItems)` 收集并按 `sourceUrl` trim 归一匹配），避免同组织成员已入正式仓或队列中仍待确认的商品在本成员候选页重复出现（优选通过已直写正式仓 `ACTIVE`，自动落入正式仓排除集合）；`CONFIRMED` 队列项不计入该排除集；`REJECTED` 队列项本身不计入 `PENDING` 排除键——入库处理驳回＝服务端将队列行置 `REJECTED` 保留（不删行、不恢复/重建共享候选行、不打回采集候选）；被驳回抄送的商品因正式仓仍 `ACTIVE` 继续被正式仓排除键过滤而不出现在候选页（在正式入库显示「重新抄送」），人工退回被驳回的仓品恢复原仓 `ACTIVE` 同样不回流候选页。对应空态文案明确为「已优选、已入正式仓或待入库确认商品已纳入共享商品池，不再重复显示在采集候选。」。来源追踪字段 `candidateProvenance` 用于标识候选来源链路，不得丢弃。
5. **下游衔接**：候选加入优选/导入优选后进入 `comparison`（优选产品，规则 `collect-selection`）；「淘汰产品 →」按钮跳转 `eliminated`（淘汰产品页，当前未单独配置规则文件）；「搜同款」在 1688 等货源侧检索同款（跳采集浏览器链路，平台入口与选择器差异见 `collect-platform-gigacloud.md` / `collect-platform-saleyee.md` 对应平台独立规则）；跨境候选「打开 Ozon 原商品详情」走采集浏览器打开原商品 URL。

## 3. 硬门禁与禁止事项

1. **软删「从AI候选删除」**：写 `candidateDeletedAt`，走 `candidate:delete`，商品进入已删除候选态，可恢复；跨境候选卡据此切换按钮。
2. **恢复「恢复商品」**：仅对已软删项开放（title `恢复商品`），走 `candidate:restore` 清除删除标记，恢复后回到正常候选列表。
3. **「彻底删除」物理删除**：走 `candidate:purge` 物理删除候选记录，不可通过 `restore` 恢复；三种删除语义严禁混用，不得把软删接口当彻底删除调用，也不得让软删项继续出现在默认候选挑选集合中。
4. **软删态操作门禁**：处于已删状态（`candidateDeletedAt` 非空）的候选卡，「搜同款」按钮必须禁用（沿用 `disabled` 绑定 `candidateDeletedAt`），打开原详情与恢复/彻底删除入口保持代码既定可用性；恢复后须刷新列表与计数，不能只改本地数组不重拉服务端真值。
5. **写操作通道约束**：读取走 `window.desktop.candidates.list(sharedOrgId, token)`（带 `sharedOrgId` 与 `token` 会话参数），删除/恢复/彻底删除分别走 `candidate:delete` / `candidate:restore` / `candidate:purge`；不得绕过 preload 桥直接读写本地 SQLite 或伪造 `sharedOrgId`。
6. **批量模式门禁**：`candidateBatchMode` 下批量选择只作用于当前可见/筛选后的候选集合，跨类目或跨筛选残留的不可见勾选不得被误提交批量删除；切换 `candidateArea` 或批次视图时按现有逻辑清理失效选择。
7. **排除逻辑不可删**：禁止把「已优选/已正式入库/队列待确认排除」逻辑删掉而让同一商品在候选与优选/入库队列/正式仓中重复出现并可被重复导入；排除判断须以共享优选、正式仓与共享 `PENDING` 入库队列服务端数据为依据，不能只按当前页内存数组过滤。
8. **禁止直接正式入库**：不得在本页直接实现正式入库写库：候选→优选/入库必须经优选决策与正式入库链路，保持流程单向可追溯。

## 4. 错误文案与持久化边界

1. **候选真值源**：候选数据真值源为服务端共享候选池（`SharedCandidateCoordinator` 协调的服务端 REST 数据），经 IPC `candidate:list` 拉取并落本地缓存；网络或服务端读失败按现有回退策略处理时，界面须让用户感知当前非实时共享态，不得把本地缓存冒充最新组织共享结果。
2. **失败文案透传**：软删、恢复、彻底删除与共享同步的失败文案由 IPC 抛错或业务结果透传（经统一的错误消息剥离/中文提示函数处理），保留服务端返回的具体冲突/权限原因（如记录已被他人处理、无权限、会话过期需重登），不得统一吞成「操作失败」四个字掩盖根因。
3. **持久化与 UI 态**：软删标记 `candidateDeletedAt` 随候选记录持久化在服务端与本地缓存中；重启或切换成员后，已软删项仍须按服务端状态呈现（本地 UI 勾选态 `candidateBatchMode`/选中集合不持久化，切页或重进重置属正常行为）。
4. **空态指引结构**：空态文案「暂无采集批次」（配「去采集」按钮）与「已优选、已入正式仓或待入库确认商品已纳入共享商品池，不再重复显示在采集候选」是业务解释文案，修改时须保持「为什么没有数据 + 下一步去哪」的指引结构，禁止改回模糊的「暂无数据」误导操作员以为采集丢失。

## 5. 商品列表分页栏与每页条数本机记忆

1. **适用组件与样式**：采集候选供应链候选与跨境市场候选卡片列表底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
2. **分页栏组成与条数口径**：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
3. **独立本机记忆**：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
4. **全集与切片边界**：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
5. **勾选与全选并存口径**：「全选」只勾当前页切片、翻页保留已选、批量条显示已选总数并提供清空，全选按钮文案改为「全选当前页」（或保留原入口文案并配 `aria-label`/提示明确当前页口径）；切 tab、跨筛选、跨类目切换仍按各页既有清理逻辑收敛勾选，不得把其它筛选范围的不可见项误提交批量操作。存储键各自独立：供应链候选 `collect-candidates:SUPPLY`、跨境市场候选 `collect-candidates:MARKET`。
6. **跨页保留边界**：与第 3 节批量模式门禁并存——翻页保留仅限同一 `candidateArea`、同一批次视图与同一类目/筛选条件内；切换 `candidateArea`、批次视图、左侧类目或改变筛选使已选键超出当前可见全集时，沿用/补强既有清理逻辑清掉失效勾选，确保批量删除等操作只作用于用户预期集合。

## 6. 计数口径统一与页签徽标

1. **适用场景**：采集候选页头部计数条与货盘采集流程页签行的计数展示。必须：页头总数、「候选商品」chip、「当前显示」chip 与「采集候选」页签徽标同取 `visibleCandidateCount`（`candidateArea==='SUPPLY'?visibleSupplyCandidates.length:visibleMarketCandidates.length`，即筛选后可见候选实时长度）；页签徽标零值隐藏，与优选产品/正式入库的 `<em>` 徽标同范式。
2. **禁止事项**：禁止「候选商品」chip 回退 `candidatePlatformOptions` 的按平台原始计数——该口径缺采集来源记录匹配（`provenanceMatches`）与搜索/类目筛选条件，会把无本地来源记录的共享/迁移候选计入而虚高（曾出现 96 vs 79）；禁止写死具体商品数量常数；计数随同步、送优选、淘汰与筛选实时变化。守卫 `candidateCountParity.test.ts` 锁定上述字面串与零值隐藏范式。
