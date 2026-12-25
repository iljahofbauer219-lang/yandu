# 开发规则：我的货盘 → 下架产品

> pageKey：`my-pallet-delisted`　对应文件：`docs/dev-rules/my-pallet-delisted.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：「我的货盘」二级子页签「下架产品」，展示货盘仓库中已被下架的商品（含下架原因与下架时间追溯），提供更新图文、重新上架（恢复到正式入库）与永久删除操作。注意：数据源是**货盘仓库下架产品**而非个人 `my-pallet` 入选表。路由 `page='ai-hub-my-pallet'`，组件内 `hubTab = '下架产品'`。
- 代码锚点：组件 `src/renderer/erp/PalletWarehousePage.tsx`（`scope="mine"`）；`'下架产品'` 在 `DATA_READY_TABS = ['入库处理', '全部产品', '新品速递', '下架产品']` 内；下架数据来自 `window.desktop.warehouses.delistedPallet()`（返回项含下架原因与下架时间字段）。
- 规则接线：`hubTab` 经 `onDevRuleTabChange(hubTab)` 上报 App 的 `setMyPalletRuleTab`，`resolveDevRuleKey` 用 `subTab='下架产品'` 查 `MY_PALLET_TAB_RULE_PAGES` 返回 `'my-pallet-delisted'`。

## 2. 流程框架与上下游衔接

- 上游来源：商品在正式入库（`review`）或货盘仓库执行下架（`warehouses.delist`，携带 `reason`）后进入下架产品列表；本页通过 `warehouses.delistedPallet()` 拉取这些下架记录，与 `myPallet.list` 的个人入选集合相互独立（即使某商品不在成员个人「全部产品」里，只要货盘仓库下架了也会出现在这里）。
- 卡片展示差异：下架产品卡片在标准商品信息之外，额外展示「下架原因」与「下架时间」字段（取自下架记录对应属性），空列表空态标题为「暂无下架产品」；页面工具栏摘要/计数围绕下架项统计（与在架 `visible` 口径不同）。
- 三个卡片动作与主进程/接口衔接（按钮统一 `disabled={!canEdit}`）：
  - 「更新产品」：调 `warehouses.download` 重新拉取该商品图文素材，成功提示 `「${title}」图文已更新`（按代码模板字面量 `「title」图文已更新` 语义）。只更新图文档案，不改变下架状态。
  - 「重新上架」：调 `warehouses.restore` 恢复商品，成功提示「已恢复到正式入库」，并刷新下架列表/商品数据——商品回到**正式入库**（上游货盘），不自动加入当前成员个人「我的货盘」。
  - 「删除产品」：先弹 `window.confirm`（文案 `确认永久删除「...」？删除后不可恢复。`），用户确认后调 `warehouses.deleteProduct` 永久删除，成功提示「产品已永久删除」。
- 与相邻环节的关系：上游下架动作在正式入库页（规则 `collect-review`）；恢复后去向是正式入库列表（`page='review'`）；本页不直接提供「送 eBay」或「加入我的货盘」按钮（卡片分支与在架 `renderStoredCard` 非 delisted 分支区分开）。

## 3. 硬门禁与禁止事项

- 编辑权限门禁：「更新产品」「重新上架」「删除产品」三个按钮都必须绑定 `disabled={!canEdit}`（`canEdit` 来自权限口径传入），不得为了让无权限成员「也能刷新」而移除 `!canEdit`；前端禁用同时后端接口自身权限校验必须保留。
- 永久删除必须先确认：未弹 `window.confirm` 或用户取消（返回 false）时，严禁调用 `warehouses.deleteProduct`；确认文案中的商品标题与「删除后不可恢复。」提示不得删改成普通提示语。彻底删除（`deleteProduct`）与重新上架（`restore`）通道严禁互换。
- 重新上架目标边界：「重新上架」调的是 `warehouses.restore`（恢复到正式入库），不要误改成 `myPallet.add`（只加个人入选不解除下架状态）或 `myPallet.sendToEbay`（跳到 eBay 是另一条链路）。成功后必须重新拉取下架列表使已恢复项从本 tab 消失，不能只弹成功提示不移除卡片。
- 数据源隔离：下架列表数据必须来自 `warehouses.delistedPallet()`，不得拿 `items`（个人在架入选商品）按某个本地标志位伪造下架列表，也不得把 `visible`（对在架 tab 计算）直接套用到下架卡片区。
- 更新产品语义边界：`warehouses.download` 只重下图文素材，不得顺带调用 `restore` 改变上下架状态；提示文案使用商品 `title` 原值（若含特殊字符保持模板插值即可），失败时透传下载/接口错误原因，不得显示「图文已更新」假成功。
- tab 切换清理：`hubTab` 切入或切出「下架产品」仍走统一的 `batchMode`/`checkedKeys`/`activeInboundId`/`manualPick` 清理，避免批量选中键污染下架视图。

## 4. 错误文案与持久化边界

- 已固化文案清单（修改须同步相关测试与守卫断言）：空态「暂无下架产品」；「更新产品」成功提示 `「...」图文已更新`；「重新上架」成功提示「已恢复到正式入库」；删除确认 `确认永久删除「...」？删除后不可恢复。`；删除成功「产品已永久删除」。
- 错误透传原则：三个动作失败时展示主进程/服务端返回的具体中文原因（如商品已不存在、无编辑权限、会话过期、下载源失败），不得捕获后仅 `console.error` 而无界面反馈；失败时不得执行对应的成功提示或本地移除。
- 持久化边界：下架状态、下架原因、下架时间均持久化在服务端/货盘仓库产品记录（`warehouses.delistedPallet` 数据源），本地组件 state 只是查询快照；`warehouses.restore` 与 `warehouses.deleteProduct` 为破坏性/状态迁移写操作，成功后以重新拉取服务端结果为准，不依赖本地内存长期保留已删记录。
- 下架原因与时间字段若上游为空需有兜底展示（不渲染 `undefined`/`null` 字样），格式化时间遵循组件既有的本地化日期格式，不得输出原始毫秒时间戳给用户。
