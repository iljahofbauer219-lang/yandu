# 开发规则：货盘采集 → 正式入库

> pageKey：`collect-review`　对应文件：`docs/dev-rules/collect-review.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：货盘采集流程末段「正式入库」，承载已确认正式入库的商品库（含下架产品管理），支持图文下载、标记地区货盘、抄送我的货盘、打回优选、下架/恢复/删除与源信息重读。顶层路由 `page='review'`，对应规则键 `collect-review`。
- 代码锚点：页面结构在 `src/renderer/App.tsx` 的 `review` 分支，外层包 `CatalogWorkspace`（类目目录树布局），内部按仓库类型二选一渲染：
  - 供应链仓（`activeWarehouseProfile.kind === 'SUPPLY'`）：渲染 `SupplyWarehouseWorkspace`，`products` 为过滤了当前 `warehouseCode === activeWarehouse` 的正式入库产品。
  - 非供应链仓（如 ALIEXPRESS、OZON 等市场仓）：渲染 `MarketOpportunityWarehouse`，`items` 取自 `warehouseSelectionItems` 中 `decision === 'APPROVED'` 且通过 `catalogSelectionMatches` 类目过滤的优选记录。
- 数据与权限锚点：正式入库产品来自 `window.desktop.warehouses.list`（IPC `warehouse:list` → 服务端 `GET /api/collection/warehouse/products`），下架产品来自 `warehouses.listDelisted`；编辑权限开关 `canEdit={erpCanEdit}`。规则键映射见 `src/shared/devRules.ts` `COLLECT_PAGE_RULE_PAGES.review`。

## 2. 流程框架与上下游衔接

- 上游来源：供应链仓正式入库商品来自优选审核通过的货盘入库链路；市场仓工作区直接消费优选阶段 `decision === 'APPROVED'` 的记录（并非都对应 `warehouseProducts` 行），因此市场仓与供应链仓的数据源差异是设计使然，不得强行统一成同一数组而不区分操作语义。
- 主要业务动作与接口（均经 preload `warehouses` 桥 → 主进程 `SharedWorkflowCoordinator` / 服务端接口）：
  - 下载图文 `handleWarehouseDownload`：`warehouses.download`（IPC `warehouse:download`），下载归档后供本地/eBay 素材链路使用；`openDownload`（IPC `warehouse:open-download`）打开下载目录；`rereadWarehouseSource` 重新读取源商品补充信息（如 GIGA Index、预估总额、物流费等事实字段）。
  - 标记地区货盘 `handleSetRegion`：`warehouses.setRegion`（`POST .../warehouse/products/:id/region`），成功后提示 `已标记地区货盘：${region}`，失败提示「地区货盘标记失败」；标记后的地区字段供「我的货盘 → 地区货盘」分组使用。
  - 抄送货盘 `handleCopyPallet`：`warehouses.copyPallet`（IPC `warehouse:copy-pallet`），把正式入库商品抄送进我的货盘/入库处理链路；成功文案「已抄送货盘仓库「入库处理」」（按代码实际引号样式），失败文案「抄送货盘失败」。抄送是共享货盘→成员可领取关系的衔接动作，不等于直接送入 eBay。
  - 打回优选 `handleReturnPreferred`：先弹 `window.confirm`（`确认将「...」打回优选？将离开正式入库并回到优选产品列表。`），确认后调 `warehouses.returnPreferred`（`POST .../warehouse/products/:id/return-preferred`）；成功提示「已打回优选，可在优选产品列表重新审核」，商品离开正式入库并回流到优选产品（`comparison`）。
  - 下架与恢复：`handleDelistWarehouse` 调 `warehouses.delist` 并携带 `reason` 下架原因，失败提示含「下架失败」；下架商品从正常列表移入下架列表（`listDelisted`），下架页/恢复走 `handleRestoreProduct`（`warehouses.restore`）与 `handleDeleteProduct`（`warehouses.deleteProduct`）。
  - 登录与源站：`openSupplyLogin` 打开供应链平台登录窗口，供 Cookie/会话失效后重登。
- 下游去向：抄送后进入「我的货盘」（`ai-hub-my-pallet`）或货盘仓库入库处理；打回优选后回 `comparison`；下载图文后可到 eBay AI优化/本地产品链路继续处理。本页不直接执行 eBay 上架发布。

## 3. 硬门禁与禁止事项

- 打回优选必须先确认：未经过 `window.confirm` 且用户点击确认，不得调用 `warehouses.returnPreferred`；不得在确认弹窗出现前乐观移除本地列表行并事后不恢复。
- 服务端先写与权限参数：下载、地区标记、抄送、打回、下架、恢复、删除等写操作必须经 `warehouses.*` 桥接并携带 `sharedOrgId` 与 `accessToken`（`runWithSessionRetry` 会话续期包装），由 `SharedWorkflowCoordinator` 写服务端 `/api/collection/warehouse/products...`；禁止绕过服务端直接改本地 SQLite 后提示成功。
- 编辑权限门禁：工作区操作按钮受 `canEdit={erpCanEdit}` 控制，无编辑权限的成员只能查看与执行只读允许的浏览动作；前端 `disabled` 只是第一层防护，主进程/服务端权限校验不得删减。
- 数据隔离边界：`SupplyWarehouseWorkspace` 只显示当前 `warehouseCode === activeWarehouse` 的产品，切换仓时不得串仓显示其它仓商品；`MarketOpportunityWarehouse` 只能使用 `decision === 'APPROVED'` 的优选记录，不得把 `PENDING` 记录混入正式入库列表。
- 下架原因与追溯：执行下架 `warehouses.delist` 必须携带 `reason` 字段（下架原因随记录持久化并在下架产品视图展示），不得传空对象丢弃原因参数；恢复与删除分开通道，删除是彻底移除正式入库记录，恢复是回到可售/正式状态，不得互换实现。
- 地区标记语义：`setRegion` 写入的是国家/地区货盘维度（与「地区货盘」tab 的 `item.region` 对齐），不得写成平台 code 或仓 code 导致地区分组无法归类。

## 4. 错误文案与持久化边界

- 已固化的用户可见文案（修改前须全局检索引用并同步测试/规则）：`已标记地区货盘：${region}`、「地区货盘标记失败」、抄送成功「已抄送货盘仓库…入库处理…」、抄送失败「抄送货盘失败」、确认文案 `确认将「...」打回优选？将离开正式入库并回到优选产品列表。`、打回成功「已打回优选，可在优选产品列表重新审核」、「下架失败」。
- 会话与网络异常处理：401/会话过期优先经 `runWithSessionRetry` 刷新重试；仍失败时向用户展示中文可读原因（优先服务端 `message`），不得把 Electron IPC 包装前缀或英文堆栈原样铺在卡片上。
- 持久化真值源：正式入库产品与下架状态的真值源是服务端仓库产品接口（`/api/collection/warehouse/products`），本地缓存与 `warehouses.list` 内存结果仅作镜像；写成功后的列表刷新若失败，不得回滚已成功服务端写，也不得谎报操作未执行诱导重复点击（尤其是 `copyPallet` 与 `returnPreferred`）。
- 下载文件与源信息重读持久化在本地磁盘目录与对应记录字段中，下载目录路径通过 `warehouse:open-download` 获取；删除本地缓存文件不等于删除服务端正式入库记录，两者代码路径不得合并。

## 5. 大健云仓入正式仓自动带地区与手动标记并存（对第 2、3 节地区语义的补充）

- 自动带出与手动标记并存：大健云仓（`warehouseCode === 'GIGACLOUD'`）商品无论经优选 APPROVED 直落正式仓还是入库队列确认入库，服务端在无既有 `region` 时自动带出 `'美国货盘'`（`defaultWarehouseRegion` / `resolveWarehouseRegion`），不必依赖人工逐件点击「标记地区货盘」；非大健云仓平台不自动写默认地区。
- 手动标记优先且不可被重审抹掉：`setRegion` 手动标记仍是合法覆盖入口，其写入的非空 `region` 存于仓库行 `payload.region`；`upsertSupplyWarehouseProduct` 重审 APPROVED 须展开保留既有 payload（含 `region`、`coreTermZh`、`coreTermEn`），`confirmInboundQueue` 合并地区时按「既有仓 payload.region → 队列 row.region → snapshot.region → 平台默认」解析，禁止空值覆盖手动标记。
- 退回重确认与抄送衔接：正式仓退回入库处理再确认时地区不得丢失；退回新建队列行时 `region` 继承仓库行已有地区（含默认 `'美国货盘'`）。正式入库页展示的地区值与服务端 `payload.region` 一致，写操作仍全部走服务端先写接口。
