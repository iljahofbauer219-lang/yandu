# 开发规则：货盘仓库 → 入库处理

> pageKey：`warehouse-inbound`　对应文件：`docs/dev-rules/warehouse-inbound.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

1. **页面定位**：「货盘仓库」（`page='ai-hub-warehouse'`，组件 `scope='warehouse'` 默认值）顶部 9 个 tab 中的第 1 个「入库处理」，是正式货盘存放前的组织共享待确认队列（服务端 `inbound_queue_items` 为真源，本机 `inbound_processing_items` 为缓存），只承接两类来源：①「正式入库」页点击「抄送货盘」复制的商品（`origin='WAREHOUSE'`、`PENDING`）；②货盘仓库「全部产品」点击「退回入库处理」（`inbound.return`）退回的行。优选审核 `APPROVED` 直写正式仓 `ACTIVE` 不再入本队列，服务器采集池 `COLLECTED` 自动 intake（`origin='ERP'`）也已取消。人工确认后商品进入唯一正式仓（服务端 `ACTIVE`，货盘仓库「全部产品」与采集「正式入库」同读，抄送场景原「正式入库」行保留并显示「已抄送」）。组件内 `hubTab = '入库处理'`，规则 `subTab` 同为 `'入库处理'`。
2. **代码锚点**：`src/renderer/erp/PalletWarehousePage.tsx` 中 `HUB_TABS[0]`（`'入库处理'`）与 `DATA_READY_TABS` 成员；渲染主体在 `hubTab === '入库处理'` 分支（含状态切换 `INBOUND_FILTERS` 与 `inboundVisible` 卡片流，无权限成员也看同一列表，不渲染独立无权限空态），数据逻辑在同文件 `reloadInbound`、进入页签只读加载共享队列的 `useEffect`、`confirmInbound`、`rejectInbound`、`saveInboundEdit`、`patchSnapshot`、`assignCatalog`、`runAutoClassify` 及手动分类 `manualPick` 系列函数。
3. **权限与读写分离锚点**：外层菜单权限由 `App.tsx` 的 `pageAllowed('ai-hub-warehouse')` 控制（`menu.warehouse.hub`，兼容 `menu.warehouse`）；`fetchErpCapabilities()` 返回的 `caps.canEdit`（对应 `erp.warehouse.edit`）只决定**写操作可用性**，不再决定队列列表可见性；卡片上的「退回入库处理」等存放卡按钮另看 props `canEdit`（来自 App 的 `erpCanEdit`），两者来源不同不可混为一谈。
4. **规则接线**：组件 `useEffect(() => { onDevRuleTabChange(hubTab) }, [hubTab, onDevRuleTabChange])`（prop 默认 `= () => undefined`）上报到 `App.tsx` 独立的 `warehouseRuleTab` state（`setWarehouseRuleTab` 只传给 `ai-hub-warehouse` 实例，与 `myPalletRuleTab` 分离），`resolveDevRuleKey` 经 `WAREHOUSE_TAB_RULE_PAGES['入库处理']` 解析为 `warehouse-inbound`。

## 2. 流程框架与上下游衔接

```mermaid
flowchart LR
  A["正式入库抄送货盘 / 全部产品退回入库处理"] --> B["写入共享队列 PENDING"]
  B --> C["进入入库处理加载能力摘要并只读拉取队列"]
  C --> D["内存筛选队列（全员可读）"]
  D --> E{"具备 erp.warehouse.edit 权限"}
  E -->|无权限| F["只读查看"]
  E -->|有权限确认入库| G["服务端确认并写入正式仓 ACTIVE"]
  E -->|有权限驳回| H["确认后队列置 REJECTED 并保留"]
```

1. **能力加载与只读队列拉取（取消自动入队）**：进入 `入库处理` 且 `!capsLoaded` 时调 `fetchErpCapabilities()`（`finally` 置 `capsLoaded=true`）仅用于判定写权限；进入 tab 的 `useEffect` 统一只调 `reloadInbound()` 拉取共享队列（不再调 `fetchErpProducts` 与 `window.desktop.inbound.erpIntake` 同步 `COLLECTED` 采集池，有/无权限均只读拉队列）。服务端 `intakeInboundQueue` 同样只放行 `row.origin === 'WAREHOUSE'` 的行写入队列，对 `SELECTION`/`ERP` 行直接跳过且不抛错（兜底拦截旧客户端误调 `/inbound/intake`）；正式入库「抄送货盘」写 `WAREHOUSE` 行走此入口，全部产品人工退回 `returnInboundQueue` 走内部 `upsertInboundQueueRow` 直写不受该过滤限制。`PalletWarehousePage` 处于保活隐藏后再次可见（`PageVisibilityContext` 由 false 变 true）且 `hubTab === '入库处理'` 时须调 `reloadInbound()` 重拉队列（只读 `inbound.list`，不触发 `erpIntake`），保证在「正式入库」点「重新抄送」后直接切回即可见 `PENDING`。
2. **共享队列全员可读**：`reloadInbound`（经 `window.desktop.inbound.list(orgId, token)` 拉服务端共享队列并物化本机缓存）对所有具备本栏目权限的成员执行；有/无编辑权限看到的队列列表一致。`inboundFilter`（`PENDING` 待确认 / `CONFIRMED` 已确认 / `REJECTED` 已驳回，初值 `PENDING`）切换只在内存 `inboundItems` 上按 `item.status` 过滤并叠加 `query`（匹配 `snapshot.title` 与 `snapshot.itemCode`），不触发重新请求。
3. **确认入库链路**：`confirmInbound(id)` 调 `window.desktop.inbound.confirm(orgId, id, token)`（服务端先写：队列行置 `CONFIRMED` 并写入/更新正式仓 `ACTIVE` 产品，主进程同步本机缓存）成功后 `reloadItems()` 与队列刷新 → 清空 `inboundNotice` 并设 `inboundOk = '已确认转入正式入库与货盘仓库'`；**当前无 window.confirm 弹窗**。确认后商品进入货盘仓库「全部产品」与采集「正式入库」（抄送前已在正式仓的行保持 `ACTIVE` 不重复建卡），存量 `PENDING` 记录不自动批量确认。
4. **驳回链路（驳回＝解除本次队列待确认，不打回采集候选）**：`rejectInbound(id)` 先按目标行 `origin` 弹确认框——抄送行（`item.origin === 'WAREHOUSE'`）文案 `'确认驳回该次抄送？商品仍保留在正式入库，可稍后重新抄送。'`，人工退回行（`origin` 为 `'SELECTION'`/`'ERP'`）文案 `'确认驳回该次退回？商品将恢复原仓保留，不回采集候选。'`（取消即返回）→ `window.desktop.inbound.reject(orgId, id, token)` → 服务端 `rejectInboundQueue` 事务内将队列行 `status` 置 `'REJECTED'`、`confirmedAt` 置 `null` 保留在队列：**不删除队列行、不删除优选回联（`SelectionRecord`）、不恢复/重建共享候选行、不改 `productIntakeRegistry`**；其中 `origin !== 'WAREHOUSE'` 的人工退回行须把处于 `ARCHIVED` 的关联仓品恢复为 `ACTIVE` 回原仓（`WAREHOUSE` 抄送行的正式仓 `ACTIVE` 商品原样保留不动）。成功后更新队列并按类型提示：抄送行 `'已驳回该次抄送，商品保留在正式入库，可点击重新抄送'`，人工退回行 `'已驳回该次退回，商品已恢复原仓保留，未打回采集候选'`。门禁与展示：`CONFIRMED` 行驳回返回 409 `INBOUND_REJECT_GATE`（须先从正式入库退回后再驳回），行不存在返回 404 `INBOUND_NOT_FOUND`，不再因关联仓品仍 `ACTIVE` 报 409；`REJECTED` 行在默认「待确认」筛选立即消失，在「已驳回」（`inboundFilter === 'REJECTED'`）筛选可见（含驳回时间），并以服务端队列真源跨页联动。抄送被驳回后，「正式入库」对应正式仓 `ACTIVE` 卡按钮显示「重新抄送」且整卡加暖金外框（由 `rejectedWarehouseIds` 派生，见 `collect-review.md`）；点「重新抄送」走原 `copyPallet`（`resetConfirmed: true`）将同一队列行重置回 `PENDING`。历史批量端点 `POST /api/collection/inbound/rejected/return-to-candidates`（`erp.warehouse.edit` 权限＋`collection.inbound.returnRejected` 审计，单行失败跳过）仅供人工运维清理遗留数据（新驳回行仓品均 `ACTIVE` 会被原语门禁跳过），新驳回链路与前端禁止调用。优选审核改判非 `APPROVED` 或「候选」打回时，服务端 `updateSelectionDecision`/`returnSelectionToCandidates` 物理删除该优选残留的 `PENDING` `SELECTION` 队列行（不置 `REJECTED` 滞留），「已驳回」筛选 chip 同时展示本页新驳回保留行。
5. **类目归位三条支路**：①库外/非基线类目按 `recommendCatalogPath` 显示「推荐：…」与「采纳推荐」（基线范围见第 5–7 节）；②「自动分类」调 `window.desktop.pallet.autoClassify`（需 `warehouseProductId`，缺编号时报 `'该入库商品缺少货盘编号，无法自动分类'`），建议只存内存 `autoSuggestions[item.id]`，**不自动写库**，用户点「采纳建议」才走 `assignCatalog` → `inbound.reedit`；③「手动分类」（或点卡片非按钮空白区，均须 `caps?.canEdit`）进入 `manualPick` 草稿态，左侧目录树点击改写草稿而非筛选列表，`manualReady` 要求一/二级必填且存在三级类目时必须选三级，「确定」按钮 `disabled={!manualReady}`。

## 3. 硬门禁与禁止事项

1. **共享可读、写按权限码硬门禁**：有栏目权限的成员必须都能读取并看到同一共享队列，禁止因 `caps !== null && !caps.canEdit` 渲染「无入库处理权限」空态或阻断队列加载。写操作双闸：①渲染层所有写函数入口（`confirmInbound`、`rejectInbound`、`patchSnapshot`、`openInboundEdit`、`saveInboundEdit`、`enterManualPick`、`confirmManualPick`、`runAutoClassify` 等）首行保留 `if (!caps?.canEdit) return`，对应写按钮加 `disabled={!caps?.canEdit ...}`；②主进程 `requireInboundEditPermission` 与服务端路由 `requirePermission('erp.warehouse.edit')` 权限码强校验不放宽，禁止绕过 `runWithSessionRetry` 改成裸 `fetch`。
2. **确认与驳回边界**：`rejectInbound` 按 `origin` 区分的两类 confirm 文案与确认分支必须保留，不得恢复旧「打回采集候选」确认框或不经确认直调 `inbound.reject`；`confirmInbound` 成功后必须同时刷新队列与货盘存放列表（`reloadItems`），禁止只改本地某行 status 冒充入库完成。本页队列只承接「抄送货盘」与「退回入库处理」两类行；优选 `APPROVED` 直写正式仓 `ACTIVE` 不经本队列，禁止恢复优选自动入队或采集池自动入队。
3. **编辑保存防覆盖铁律**：`saveInboundEdit` 写回快照时只能传 `{ ...item.snapshot, title: draft.title }`（以**当前最新** `item.snapshot` 为底，仅覆盖编辑框里的标题），绝不能把打开编辑框时缓存的旧 `inboundEdit.draft` 整体传给 `inbound.reedit`（会把编辑期间手动/自动分类改过的类目冲掉）。
4. **核心商品词保存顺序与双写完整**：`saveInboundEdit` 先执行 `saveTerms()`（仅当存在 `warehouseProductId` 且中/英文核心词有变化时调 `window.desktop.pallet.saveCoreTerms`）成功后再 `patchSnapshot` 保存标题；两步都成功才提示 `'已保存编辑：标题与中文产品'`。英文输入框必须保持 `readOnly`（由中文自动翻译），中文清空时英文一并清空，翻译失败保留上一版英文并展示 `reason` 或 `'英文翻译未完成'`，500ms 防抖与 `enFrom === zh` 短路判断不得删掉。
5. **手动分类与自动建议状态隔离**：`manualPick` 未点「确定」前不得写库或改动左侧目录的筛选 `selected` 语义（手动态高亮走 `treeActiveClass` 读 `manualPick.path`）；`manualNeedsTertiary` 为真时未选三级禁止启用「确定」。切换 tab 或点「栏目首页」时必须清空 `activeInboundId` 与 `manualPick`，`autoClassifyBusy` 在成功/失败回调中都必须复位为空串。
6. **批量栏与入库卡互不替代**：入库卡自身不读 `checkedKeys`、只按 `item.status === 'PENDING'` 提供单卡确认/驳回；不得把存放列表批量「删除已选」（走 `inbound.return` 服务端退回，见 `warehouse-all` 规则）当成批量确认入库或批量驳回来用。

## 4. 错误文案与持久化边界

1. **统一错误格式化**：所有本 tab 异步失败经 `describeDesktopError(reason, context)` 生成中文文案（格式 `${context}失败：…` 并附重试/重启建议，自动剥离 IPC 包装前缀、区分通道未注册/会话过期/超时/网络异常/数据库约束），入库流程写入 `inboundNotice`（`failInbound`）并清空 `inboundOk`；禁止直接 `String(err)` 裸露英文堆栈或把失败写成成功横幅。
2. **既有上下文与成功文案**：（改动需同步守卫） 上下文前缀 `'ERP 能力摘要获取'`、`'入库队列加载'`、`'确认入库'`、`'驳回'`、`'保存'`、`'保存编辑'`、`'自动分类'`、`'打开下载图文页'`；成功/建议文案 `'已确认转入正式入库与货盘仓库'`、抄送驳回 `'已驳回该次抄送，商品保留在正式入库，可点击重新抄送'`、人工退回驳回 `'已驳回该次退回，商品已恢复原仓保留，未打回采集候选'`、`'已保存编辑：标题与中文产品'`、``已按手动选择归位类目：${catalogPathText(path)}``、``已采纳自动分类建议：${catalogPathText(suggestion)}``、``已采纳推荐类目：${catalogPathText(rec)}``、`自动分类建议：...，点「采纳建议」归位`，无建议时回落 `result.reason || '千问未匹配到目录库类目，请手动选择'`。
3. **空态与按钮文案**：无 `erp.warehouse.edit` 权限成员不再显示独立权限提示页，而是与有权限成员一样看到共享列表或常规空列表。空列表标题 ``暂无${INBOUND_FILTERS...label}产品``（即暂无待确认产品/暂无已确认产品/暂无已驳回产品），说明 `'这里只显示「正式入库」页抄送过来的商品与从「全部产品」退回的商品，确认入库后进入货盘仓库「全部产品」。'`；`自动分类` busy 时显示 `'类目检索中…'` 并禁用该卡按钮，手动分类提示 `manualHint` 四段文案按选择进度切换。
4. **持久化真值源**：`inbound_processing_items` 快照、状态、确认/驳回时间、核心商品词与类目均持久化在入库存储（主进程/服务端，经 `window.desktop.inbound.*` 与 `pallet.saveCoreTerms` 写入）；`autoSuggestions`、`inboundEdit` 草稿、`manualPick` 路径只是内存草稿，刷新/重启后丢弃。已采纳判断 `isSuggestionAdopted` 按快照一/二/三级比对，因此重启后不会重复显示未采纳。
5. **卡片展示事实口径**：「查看页面」与主图点击仅在 `warehouseDownloads[wp]?.status === 'DOWNLOADED'` 时可点（`openDownload`），预估总额在 `downloadId` 存在时才取 `warehouseDownloads[downloadId]?.estimatedTotal` 并附 `(含物流费)`，否则 `'待补采'`；`inbound` 行本身不存核心商品词，卡片中/英文产品只认 `coreTermsByWp[item.warehouseProductId]`（由补跑 effect 填充），不要把 `inbound` 行字段臆造出 `coreTermZh` 直接读取。

## 5. 基线目录与待分目录归类口径（对第 2 节「库外类目」判定的例外与补充）

1. **适用场景**：入库处理页卡片 `assignedInCatalog` 归类判定、`recommendCatalogPath` 推荐范围与手动分类目录树交互。
2. **判定新口径**：（对「库外类目（不在 `MOCK_CATEGORIES`）」的替换性例外） 已归类判据为 `isCatalogBaselineCategory(snapshot.category)`——`五金、工具`/`办公、文化` 经 `canonicalCatalogCategory` 归一后算基线内；被删 8 类、未知类目与空类目均判为非基线（`assignedInCatalog === false`），走 `recommendCatalogPath` 推荐或手动分类，与「待分目录」虚拟桶对应。
3. **推荐与手动分类约束**：（必须/禁止） `recommendCatalogPath` 只在 5 个基线一级类目内匹配，不得再推荐家具、花园与户外等已删分类；手动分类 `manualPick` 时一级草稿 `category` 取 `canonicalCatalogCategory` 归一值，且点「待分目录」不得进入草稿路径（虚拟桶名禁止写库）；自动分类 `catalogTree` 传给主进程后「待分目录」因 `children` 为空天然不进千问候选，无需为其补造子类目。

## 6. 基线一级扩至 10 项后的归类与推荐范围（对第 5 节「5 个基线」的例外与补充）

1. **适用场景**：入库处理页 `assignedInCatalog` 判定、`recommendCatalogPath` 推荐范围、手动/自动分类目录树，与货盘仓库·全部产品共用 `warehouseCatalogData.ts` 单源。
2. **范围例外**：（对第 5 节「只在 5 个基线一级类目内匹配」的替换性例外） 基线一级为 10 项（原 5 项 + `服饰配件、饰品`、`运动户外`、`日用餐厨饮具`、`收纳清洁用具`、`家装建材`，序见 `warehouse-all.md` 第 8 节）；`isCatalogBaselineCategory` 与 `recommendCatalogPath` 随 `MOCK_CATEGORIES` 动态生效，新增 5 类商品不再落「待分目录」，可被推荐与手动归位；被删 8 类、未知与空类目仍判非基线。
3. **不变条款**：第 5 节别名归一、待分目录禁写库、自动分类不自动写库、手动分类三级必选等门禁逐字保留；新增二三级名称与图标真源以 `warehouse-all.md` 第 8 节为准，本页不另维护副本。

## 7. 基线一级扩至 22 项（批2 接入）后的归类与推荐范围（对第 6 节「10 项基线」的例外与补充）

1. **适用场景**：入库处理页 `assignedInCatalog` 判定、`recommendCatalogPath` 推荐范围、手动/自动分类目录树，与货盘仓库·全部产品共用 `warehouseCatalogData.ts` 单源；本节为对第 6 节「基线一级为 10 项」的替换性扩容。
2. **范围例外**：（对第 6 节「基线一级为 10 项」的替换性补充） 基线一级扩为 22 项＝第 6 节 10 项保持原序在前，其后按 1688 权威快照序追加 `家用电器`、`数码、电脑`、`家纺家饰`、`箱包皮具`、`个护/家清`、`美容护肤/彩妆`、`玩具`、`宠物及园艺`、`灯饰照明`、`电工电气`、`安全、防护`、`新能源`（登记序、层级与二三级名称逐字见 `warehouse-all.md` 第 10 节）；`isCatalogBaselineCategory` 与 `recommendCatalogPath` 随 `MOCK_CATEGORIES` 动态生效，上述 12 类商品不再落「待分目录」，可被推荐与手动归位；被删旧名（照明、宠物用品、家居用品与装饰等）仍不在基线、判非基线。
3. **不变条款**：第 5、6 节别名归一、待分目录禁写库、自动分类不自动写库、手动分类三级必选、推荐路径只在基线一级内匹配等门禁逐字保留；新增二三级名称与三级图标（`cate-<cateId>.png` 96×96 白底 PNG，无图/下载失败以 `📦` 兜底）真源以 `warehouse-all.md` 第 10 节为准，本页不另维护副本。

## 8. 商品列表分页栏与每页条数本机记忆

1. **适用场景**：货盘仓库·入库处理商品卡片网格底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
2. **分页栏组成与条数口径**：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
3. **独立本机记忆**：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
4. **全集与切片边界**：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
5. **无商品勾选列表**：不新增勾选列或批量勾选框，仅做卡片/表格行分页切片。存储键：`warehouse-inbound`。
6. **并存更新第**：3 节 L28「批量栏与入库卡互不替代」的实现边界 入库处理 tab 卡片自身无勾选框且通用批量条按空 `visible` 计算，本页不再渲染该无卡勾选的空通用批量条（也不提供勾不中卡片的空全选入口）；单卡仅对 `item.status === 'PENDING'` 提供确认/驳回的口径不变，严禁把存放列表「删除已选」（`inbound.return` 退回）伪装成批量确认入库/批量驳回。
