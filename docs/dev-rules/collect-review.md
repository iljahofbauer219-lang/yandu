# 开发规则：货盘采集 → 正式入库

> pageKey：`collect-review`　对应文件：`docs/dev-rules/collect-review.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

1. **页面定位**：货盘采集流程末段「正式入库」，承载已确认正式入库的商品库（含下架产品管理），支持图文下载、标记地区货盘、抄送我的货盘、打回优选、下架/恢复/删除与源信息重读，并与货盘仓库同读组织共享正式仓。顶层路由 `page='review'`，规则键 `collect-review`。
2. **工作区结构**：页面结构在 `src/renderer/App.tsx` 的 `review` 分支，外层包 `CatalogWorkspace`（类目目录树布局），内部按仓库类型二选一：
  - **供应链仓**：`activeWarehouseProfile.kind === 'SUPPLY'` 时渲染 `SupplyWarehouseWorkspace`；`1688` 与 `GIGACLOUD` 仓 `products` 均统一为 `warehouseProducts.filter(item => item.warehouseCode === activeWarehouse)` 的正式仓 `ACTIVE` 行（不再并入共享入库队列 `PENDING`），并统一经 `catalogSelectionMatches` 过滤当前类目。
  - **非供应链仓**：如 ALIEXPRESS、OZON 等市场仓渲染 `MarketOpportunityWarehouse`，`items` 取自 `warehouseSelectionItems` 中 `decision === 'APPROVED'` 且通过 `catalogSelectionMatches` 类目过滤的优选记录。
3. **数据与权限锚点**：正式入库产品来自 `window.desktop.warehouses.list`（IPC `warehouse:list` → 服务端 `GET /api/collection/warehouse/products`），共享入库队列来自 `window.desktop.inbound.list`（经 `runWithSessionRetry` 携带 `sharedOrgId` 与 `token`，供抄送/候选排除等联动，不作为本页展示数据源），下架产品来自 `warehouses.listDelisted`；候选排除纯函数 `collectSharedPoolSourceUrls` 位于 `src/shared/sharedPoolMerge.ts`；编辑权限开关 `canEdit={erpCanEdit}`。规则键映射见 `src/shared/devRules.ts` 的 `COLLECT_PAGE_RULE_PAGES.review`。
4. **平台规则隔离**：本篇只规定公共正式入库流程与门禁；平台专属的入口、域名、选择器、提取正则及平台差异细则不在本篇展开，统一引用并同读 `collect-platform-gigacloud.md` 或 `collect-platform-saleyee.md` 等对应平台独立规则。

## 2. 流程框架与上下游衔接

```mermaid
flowchart LR
  A["优选 APPROVED"] --> B["服务端直写正式仓 ACTIVE"]
  B --> C["正式入库页完整 6 键卡"]
  C --> D{"供应链仓或市场仓"}
  D -->|供应链仓| E["正式仓 ACTIVE 产品"]
  D -->|市场仓| F["APPROVED 优选记录"]
  E --> G["抄送货盘 → 入库处理队列"]
  E --> H["打回优选或下架"]
```

1. **上游来源与唯一真源**：优选 `APPROVED` 由服务端 `updateSelectionDecision` 直写正式仓 `ACTIVE`（`upsertSupplyWarehouseProduct`），不经「入库处理」人工确认即在本页出现；商品进入本页后从优选页消失。供应链仓「正式入库」分仓口径：`1688` 与 `GIGACLOUD` 统一读取正式仓 `warehouses.list` 中 `warehouseCode === activeWarehouse` 的组织共享产品（`warehouses.list` 只返回 `ACTIVE`），不再合并队列 `PENDING` 行。`CONFIRMED`/`PENDING`/`REJECTED` 队列行与 `DELISTED`/`ARCHIVED` 正式仓行均不得混入正常列表；「入库处理」驳回抄送＝服务端将对应队列行置 `REJECTED` 保留（不删除行、不打回采集候选，正式仓商品仍 `ACTIVE`），本页卡片仍来自正式仓 `ACTIVE` 集合并对该卡显示「重新抄送」与暖金外框，不渲染驳回队列卡。徽标 `warehouseCount(code)`（`1688`/`GIGACLOUD`）、类目 `paths` 与卡片 `products` 同源取该正式仓过滤集合实时计数（随优选通过、打回、下架、确认入库实时增减），**禁止把当前数量写死为固定常数**。进入本页（`page==='review'`）须刷新正式仓（并保持共享队列联动数据新鲜），避免操作后返回列表短暂丢项。非供应链市场仓（如 ALIEXPRESS、OZON 等）渲染 `MarketOpportunityWarehouse`，继续消费 `decision === 'APPROVED'` 且通过 `catalogSelectionMatches` 类目过滤的优选记录。大健云仓专属细则见 `collect-platform-gigacloud.md` 第 7 节。
2. **下载与源重读**：`handleWarehouseDownload` 调 `warehouses.download`（IPC `warehouse:download`），归档后供本地/eBay 素材链路使用；`openDownload`（IPC `warehouse:open-download`）打开下载目录；`rereadWarehouseSource` 重新读取源商品补充信息（如 GIGA Index、预估总额、物流费等事实字段）。平台专属重读字段口径引用对应平台规则。
3. **标记地区货盘**：`handleSetRegion` 调 `warehouses.setRegion`（`POST .../warehouse/products/:id/region`），成功提示 `已标记地区货盘：${region}`，失败提示「地区货盘标记失败」；标记后的地区字段供「我的货盘 → 地区货盘」分组使用。
4. **抄送货盘与加入个人货盘路径**：正式仓行提供「抄送货盘」按钮，`handleCopyPallet` 调 `warehouses.copyPallet`（IPC `warehouse:copy-pallet`），把该正式仓商品复制一份到共享入库队列（`origin='WAREHOUSE'`、`PENDING`）即货盘仓库「入库处理」；成功文案「已抄送货盘仓库「入库处理」」，失败文案「抄送货盘失败」。在「入库处理」点击「确认入库」（`inbound.confirm`）后，该商品写入/更新正式仓并进入货盘仓库「全部产品」，同时在本页继续保留（显示「已抄送」），两个仓库视图同读正式仓。抄送不等于直接送入 eBay；成员也可到货盘仓库「全部产品」点「加入我的货盘」，再从「我的货盘」点「送eBay」。页面顶部状态视图为 `FORMAL`（正式入库）、`NOT_COPIED`（未抄货盘）、`NOT_DOWNLOADED`（未下载）、`DELISTED`（下架）、`ALL`（全部）五态等分，均直接基于正式仓产品集合统计与过滤；正式仓行卡片操作按钮为抄送货盘、下架产品、打回优选、下载/更新产品、查看页面、原商品等 6 个操作按 3 列网格排布（受 `canEdit` 控制的按钮无权限时隐藏），「抄送货盘」须已选地区货盘且图文下载完成（`DOWNLOADED`）方可点击，已抄送行显示「已抄送」，再次点击更新队列快照；抄送在「入库处理」被驳回后（队列对应 `WAREHOUSE` 行为 `REJECTED` 且当前非已抄状态，由 `rejectedIds`/`rejectedWarehouseIds` 派生），按钮显示「重新抄送」，整卡外框改为暖金/棕金色（`.product-card.copy-rejected` + CSS 变量 `--yd-copy-rejected-border`），点「重新抄送」仍走 `handleCopyPallet` 重新抄送回队列并恢复「已抄送」与原边框，「未抄货盘」快筛计数同步包含被驳回未重抄商品。本页不渲染队列 `PENDING` 或 `REJECTED` 卡，无「待确认」标签与跳「入库处理确认」按钮；队列驳回在「入库处理」页执行并仅将队列行置 `REJECTED`，本页不设队列驳回卡或重开按钮，只经 `rejectedIds` 派生上述按钮与卡片外框变化。空态引导说明为「优选产品点击「通过」后直接进入本仓正式入库，无需经过「入库处理」确认。」。
5. **打回优选流程**：`handleReturnPreferred` 先弹 `window.confirm`（`确认将「...」打回优选？将离开正式入库并回到优选产品列表。`），确认后调 `warehouses.returnPreferred`（`POST .../warehouse/products/:id/return-preferred`）；成功提示「已打回优选，可在优选产品列表重新审核」，商品离开正式入库并回流优选产品（`comparison`）。
6. **下架恢复与重登**：`handleDelistWarehouse` 调 `warehouses.delist` 并携带 `reason` 下架原因，失败提示含「下架失败」，下架商品从正常列表移入 `listDelisted`；恢复与删除分别走 `handleRestoreProduct`（`warehouses.restore`）与 `handleDeleteProduct`（`warehouses.deleteProduct`）。`openSupplyLogin` 打开供应链平台登录窗口，供 Cookie/会话失效后重登。
7. **下游去向**：抄送后进入「我的货盘」（`ai-hub-my-pallet`）或货盘仓库入库处理，也可经货盘仓库「加入我的货盘」进入个人货盘；打回优选后回 `comparison`；本页不直接送入 eBay 也不执行上架发布，eBay「本地产品」须走我的货盘「送eBay」主进程链路。

## 3. 硬门禁与禁止事项

1. **打回先确认**：未经 `window.confirm` 且用户点击确认，不得调用 `warehouses.returnPreferred`；不得在确认弹窗出现前乐观移除本地列表行并事后不恢复。
2. **服务端先写与鉴权**：下载、地区标记、抄送、打回、下架、恢复、删除等写操作必须经 `warehouses.*` 桥接并携带 `sharedOrgId` 与 `accessToken`（`runWithSessionRetry` 会话续期包装），由 `SharedWorkflowCoordinator` 写服务端 `/api/collection/warehouse/products...`；禁止绕过服务端直接改本地 SQLite 后提示成功。
3. **编辑权限门禁**：工作区操作按钮受 `canEdit={erpCanEdit}` 控制，无编辑权限成员只能查看与执行只读允许的浏览动作；前端 `disabled` 只是第一层防护，主进程/服务端权限校验不得删减。
4. **仓与状态隔离**：`SupplyWarehouseWorkspace` 只显示当前激活仓 `warehouseCode === activeWarehouse` 的正式仓产品集合，切换仓不得串仓，不得混入 `1688`/`GIGACLOUD` 其它仓行或任何入库队列行；本页写操作（地区、抄送、打回、下架、下载等）只针对真实正式仓行并走服务端先写接口，不得在正式入库页直接执行 `inbound.confirm` 或伪造队列行状态；队列驳回只能经「入库处理」`inbound.reject` 服务端链路（服务端置 `REJECTED`），本页只读取队列派生 `rejectedIds`（`rejectedWarehouseIds`），禁止在本页私改队列状态；`MarketOpportunityWarehouse` 只能使用 `decision === 'APPROVED'` 的优选记录，不得混入 `PENDING` 记录。
5. **下架原因与通道**：`warehouses.delist` 必须携带 `reason`（持久化并在下架视图展示），不得传空对象丢弃原因；恢复与删除分开通道，删除是彻底移除正式入库记录，恢复是回到可售/正式状态，不得互换。
6. **地区标记语义**：`setRegion` 写入国家/地区货盘维度（与「地区货盘」tab 的 `item.region` 对齐），不得写成平台 code 或仓 code 导致地区分组无法归类；平台专属默认地区补充规则见对应平台规则及第 5 节既有约定。

## 4. 错误文案与持久化边界

1. **固化文案同步**：以下用户可见文案修改前须全局检索引用并同步测试/规则：`已标记地区货盘：${region}`、「地区货盘标记失败」、抄送成功「已抄送货盘仓库「入库处理」」、抄送失败「抄送货盘失败」、确认文案 `确认将「...」打回优选？将离开正式入库并回到优选产品列表。`、打回成功「已打回优选，可在优选产品列表重新审核」、「下架失败」、抄送按钮三态「已抄送」/「重新抄送」/「抄送货盘」及被驳回卡暖金外框修饰类 `.copy-rejected`（改动须同步 `selectionCardActions.test.ts` 等守卫）。
2. **会话异常处理**：401/会话过期优先经 `runWithSessionRetry` 刷新重试；仍失败时展示中文可读原因（优先服务端 `message`），不得把 Electron IPC 包装前缀或英文堆栈原样铺在卡片上。
3. **持久化真值源**：正式入库产品与下架状态真值源是服务端仓库产品接口（`/api/collection/warehouse/products`），本地缓存与 `warehouses.list` 内存结果仅作镜像；写成功后的列表刷新若失败，不得回滚已成功服务端写，也不得谎报操作未执行诱导重复点击（尤其 `copyPallet`、`returnPreferred` 与 `setRegion`）。
4. **本地文件边界**：下载文件与源信息重读持久化在本地磁盘目录与对应记录字段，下载目录路径通过 `warehouse:open-download` 获取；删除本地缓存文件不等于删除服务端正式入库记录，两者代码路径不得合并。

## 5. 大健云仓入正式仓自动带地区与手动标记并存（对第 2、3 节地区语义的补充）

1. **补充适用说明**：本节为既有大健云仓地区默认值补充条款（平台通用差异口径同时参照 `collect-platform-gigacloud.md`），不将选择器、域名或提取正则写入公共规则，其余公共地区标记门禁不变。
2. **自动带出地区**：大健云仓（`warehouseCode === 'GIGACLOUD'`）商品经优选 `APPROVED` 直写（`upsertSupplyWarehouseProduct`）或货盘仓库「入库处理」确认入库（`confirmInboundQueue`）进入正式仓时，服务端在无既有 `region` 时自动带出 `'美国货盘'`（`defaultWarehouseRegion` / `resolveWarehouseRegion`），不必依赖人工逐件点「标记地区货盘」；非大健云仓平台不自动写默认地区。
3. **手动标记优先**：`setRegion` 手动标记仍是合法覆盖入口，非空 `region` 存于仓库行 `payload.region`；`upsertSupplyWarehouseProduct` 重审 APPROVED 须展开保留既有 payload（含 `region`、`coreTermZh`、`coreTermEn`），`confirmInboundQueue` 按「既有仓 payload.region → 队列 row.region → snapshot.region → 平台默认」解析，禁止空值覆盖手动标记。
4. **退回与回源衔接**：正式仓退回入库处理再确认时地区不得丢失；退回新建队列行 `region` 继承仓库行已有地区（含默认 `'美国货盘'`）。页面展示地区值与服务端 `payload.region` 一致，写操作仍全部走服务端先写接口。

## 6. 商品列表分页栏与每页条数本机记忆

1. **公共分页组件**：正式入库各正式库视图与下架列表底部统一使用 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 类（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
2. **分页栏与条数**：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上下页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或跳页给完整中文提示（带「知道了」按钮）并保持当前生效值/页码、清空草稿输入。
3. **本机条数记忆**：每页条数写本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用 `ebay-library-page-size:v1`），各列表互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重读对应键值。
4. **全集与切片边界**：过滤后的原列表保持完整全集供计数与空态判断，仅卡片/表格行渲染切片数组；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
5. **无勾选分页存储键**：不新增勾选列或批量勾选框，仅做卡片/表格行分页切片。正式库按当前 `view`（FORMAL/NOT_COPIED/NOT_DOWNLOADED/DELISTED/ALL）分键 `collect-review:<view>`，`MarketOpportunityWarehouse` 用 `collect-review:market-opportunity`；未接数据占位页、栏目首页平台入口卡与未挂载组件不接入分页。
6. **渲染与门禁不变**：各 `view` 对对应完整过滤全集（含下架分支 `delistedProducts` 全集）切片渲染，不在切片后列表再做过滤；`handleSetRegion` 地区标记、正式入库「服务端先写」等门禁不受分页影响，操作成功后当前页超界自动收敛。
