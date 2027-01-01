# 开发规则：我的货盘 → 全部产品

> pageKey：`my-pallet-all`　对应文件：`docs/dev-rules/my-pallet-all.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

1. **页面定位**：「我的货盘」默认落地子页签「全部产品」，展示当前成员个人入选的货盘商品（个人本地入选关系叠加货盘主数据），支持送 eBay、移出我的货盘、抄送筛选与批量移除。路由 `page='ai-hub-my-pallet'`（侧栏/导航权限键 `menu.warehouse.hub`），组件内 `hubTab = '全部产品'`。
2. **代码与可见 tab**：组件 `src/renderer/erp/PalletWarehousePage.tsx`（在 `App.tsx` 中以 `scope="mine"` 挂载）；顶部子 tab 由 `hubTabsForScope('mine')` 计算，先排除 `MINE_HIDDEN_TABS`（`['入库处理', '新品速递', '热销产品', '时节热品', '限时促销']`），得到 4 个可见 tab：`['全部产品', '地区货盘', '即将到货', '下架产品']`。
3. **规则映射与上报**：`PalletWarehousePage` 通过可选回调 `onDevRuleTabChange`（默认 `= () => undefined`）在 `useEffect` 中执行 `onDevRuleTabChange(hubTab)` 上报内部 tab；`App.tsx` 用 `myPalletRuleTab` state（初值 `'全部产品'`）接住并传 `onDevRuleTabChange={setMyPalletRuleTab}`。`resolveDevRuleKey` 按 `subTab` 查 `MY_PALLET_TAB_RULE_PAGES['全部产品']` 得 `'my-pallet-all'`；仓库页 `ai-hub-warehouse` 不传该回调不参与本映射。

## 2. 流程框架与上下游衔接

```mermaid
flowchart LR
  A["点击送eBay按钮"] --> B["发送锁防重入"]
  B --> C["主进程送Ebay"]
  C --> D{"主进程分支"}
  D -->|已有本地行| E["返回existing"]
  D -->|优品拦截| F["抛错透传原因"]
  D -->|可送入| G["记录已送并跳页"]
```

1. **入选关系来源**：成员从「货盘仓库」（总仓）把商品加入「我的货盘」，落本地 SQLite `addMyPalletItems`；`my-pallet:list`/`my-pallet:ids` 读取成员个人入选记录，与 `pallet:list`（货盘仓库主数据）合并渲染卡片。`main.ts` 有明确架构注释：我的货盘为成员个人本地入选关系、不涉及服务器写通道，故与 `pallet:list` 同口径不做服务端权限校验——这是既定设计（跨机同步例外见第 5 节），不得误当漏洞加服务端强制组织权限拦截导致成员机链路断裂。
2. **加载与可见集**：`reloadItems` 在 `scope === 'mine'` 拉取个人货盘项；`visible` 只对 `全部产品`（及 `新品速递`、mine 下的 `地区货盘`）返回数据，`全部产品` 无数据时空态「暂无我的货盘产品」并引导去「货盘仓库」加入。
3. **抄送与类目筛选**：仅 `isAllMine`（mine + `全部产品`）显示 `sentFilter` 筛选（`ALL` 全部产品 / `SENT` 已抄送产品 / `NOT_SENT` 未抄送产品），依据 `ebaySentIds`（App 层 `ebaySentPalletIds`）判定是否已送 eBay；左侧类目树/搜索关键词叠加过滤卡片。核心商品词 `coreTermsByWp` 按 `warehouseProductId` 关联展示。
4. **送 eBay 链路**：卡片按钮「送eBay / 发送中 / 已送eBay」（已送态类名 `pallet-ebay-sent`，title `已送入 eBay 工作台，点击仍可再次送入`）调 `sendToEbay(warehouseProductId)` → App 回调 `window.desktop.myPallet.sendToEbay(undefined, warehouseProductId)`（IPC `my-pallet:send-to-ebay` → 主进程解析当前登录 JWT `sub` 作为 `ownerUserId` 后进入 `sendMyPalletToEbay`）；主进程成功后 App 把 `sentId` 记入 `ebaySentPalletIds` 并执行 `setEbayEntryTab('local'); setPage('ebay')` 跳到 eBay「本地产品」。已送商品仍可再次点击送入（幂等复用同 listingId 已有行）。新送入的本地产品 `listingId` 为 `PALLET-<warehouseProductId>~<ownerUserId>`（owner 为空时 `PALLET-<warehouseProductId>`），落库 `owner_user_id` 实现成员间 eBay 本地产品独享、同账号跨机可见。
5. **移除链路**：单卡「移除」或批量栏「移除已选」（mine 下批量栏只有 `移除已选`）调 `removeFromMyPallet` → `window.desktop.myPallet.remove`（本地 `removeMyPalletItems`），成功提示 `已打回货盘仓库待选：${n} 个产品已移出我的货盘，可在货盘仓库·全部产品重新加入`——商品回到货盘仓库待选，不是物理删除商品。
6. **主进程分支事实**：`sendMyPalletToEbay(storeId, warehouseProductId, ownerUserId = '', allowedPalletIds?: string[])`（`src/main/main.ts`）各分支与门禁如下（IPC `my-pallet:send-to-ebay` 会先用 `myPalletAccountKeyFromToken` 解析 `sub`（非 `unknown` 作 `ownerUserId`），并在有 token 时经 `myPalletSyncOf().idsOrSync` 拉服务端本人 `member_pallet_items` 最新集合作为 `allowedPalletIds` 白名单，拉取失败回落 `undefined`）：
   - **无店铺报错**：抛「请先在 eBay 工作台添加店铺，再从我的货盘送入产品」。
   - **不在货盘报错**：抛「该产品已不在我的货盘，请重新选择后送入」。
   - **已有本地行**：本地已有对应 eBay 商品行直接返回 `existing`（不重复建行，已进 eBay 后台的不拉回本地覆盖）。
   - **准入复核**：本地 `listMyPalletItems()` 查无该 `warehouseProductId`，或传入的 `allowedPalletIds` 不含该编号时，均抛「该产品已不在我的货盘，请重新选择后送入」（防前端旧缓存把他机已移出或他人商品送入）。
   - **归属认领与落库**：`palletItemToEbayLocalInput` 按 `ownerUserId` 生成带 `~` 后缀的 `listingId` 并按新键查 `existing`；命中无主既有行时若 `ownerUserId` 非空调 `setEbayLocalProductOwner` 认领归属后返回 `existing`；新建行 `saveEbayLocalProductSnapshot` 后立即 `setEbayLocalProductOwner(saved.id, ownerUserId)`，后续云同步经 `extras.ownerUserId` 上云并在同账号他机恢复。
   - **优品草稿分支**：按 `planPalletSendDraft` 处理——`block` 时抛「该产品已在优品仓库并已存入 eBay 草稿，未重复送入本地产品；如需重新送入，请先在优品仓库点击「打回本地」」；未进 eBay 草稿的优品记录走 `mark-returned`（标 `returnedAt`）后转入本地产品草稿。

## 3. 硬门禁与禁止事项

1. **防重入与发送锁**：连续点击由 `sendingIdsRef` 按商品 id 去重拦截，发送中按钮显示「发送中」并禁用；`sendToEbay` 失败时展示带上下文「送入eBay工作台失败」的错误提示，不得把失败 id 加进 `ebaySentPalletIds`（否则未送成功却显示「已送eBay」）。
2. **已送态口径**：`已送eBay` 只由 App 传入的 `ebaySentIds` 决定；刷新/重启后已送集合恢复依赖 App 现有加载链路，不得在组件内伪造已送标记或用 `sentFilter` 过滤修改原始 `items`。
3. **移除边界**：「移除」只调 `myPallet.remove` 移出个人入选关系，绝不调用 `warehouses.deleteProduct` 或删货盘主数据；移除失败不得先从 UI 抹掉卡片造成「已移出」假象（除非失败时完整回滚）。
4. **批量与 tab 清理**：切换 `hubTab` 或点击「栏目首页」必须清空 `batchMode`、`checkedKeys`、`activeInboundId`、`manualPick`（沿用现有重置逻辑）；批量「移除已选」只处理 `checkedKeys` 中属于当前个人货盘的键。
5. **有数据分支隔离**：`DATA_READY_TABS = ['入库处理', '全部产品', '新品速递', '下架产品']` 控制有数据分支；`全部产品` 不得改走兜底占位分支，也不得把 `即将到货` 的占位文案带进本 tab。
6. **参数与回调默认**：保持 `my-pallet:list/ids/add/remove` 本地入选关系语义（同账号跨机放宽例外见第 5 节）；个人入选与送出的 eBay 本地产品在成员之间必须严格独享隔离（eBay 侧归属与云同步边界同读 `docs/dev-rules/ebay-cloud-sync.md`），不得把个人货盘改成全组织共享。`onDevRuleTabChange` 默认参数 `= () => undefined` 必须保留，确保货盘仓库不传回调时不抛错。

## 4. 错误文案与持久化边界

1. **固化文案清单**：无店铺「请先在 eBay 工作台添加店铺，再从我的货盘送入产品」、不在我的货盘「该产品已不在我的货盘，请重新选择后送入」、优品拦截「该产品已在优品仓库并已存入 eBay 草稿，未重复送入本地产品；如需重新送入，请先在优品仓库点击「打回本地」」、移出成功 `已打回货盘仓库待选：${n} 个产品已移出我的货盘，可在货盘仓库·全部产品重新加入`、失败上下文「送入eBay工作台失败」；空态标题「暂无我的货盘产品」。改动需同步守卫测试。
2. **成功与拦截透传**：主进程返回 `existing` 属成功幂等分支，前端应按成功处理并正常记录 `ebaySentPalletIds`、跳 eBay 本地产品，不得弹错误提示；`planPalletSendDraft === 'block'` 属明确业务拦截，须把原始中文原因完整透传给用户，不包成通用「操作失败」。
3. **本地持久化边界**：个人入选关系本机 SQLite `my_pallet_items` 为缓存，按第 5 节与服务端 `member_pallet_items` 做同账号跨机同步（组织共享的是上游正式货盘而非个人入选清单，异账号互不可见）；`ebaySentPalletIds` 是已送标记内存态，送入 eBay 真实结果以本地 eBay 产品行（`local` tab）是否存在及草稿状态为准。
4. **图片落盘边界**：图片与图文下载状态（`warehouses.download` 产物路径）来自本地落盘文件，未下载完成的商品图不保证可本地预览；不得把远程占位图硬编码写进卡片替代既有商品主图绑定。

## 5. 同账号跨机服务端同步（并存追加，对旧条的例外）

1. **并存放宽范围**：本节生效后，第 2 节「不涉及服务器写通道」、第 3 节「保持 `my-pallet:list/ids/add/remove` 本地入选关系语义；新增跨成员共享需求须另走服务端设计」与第 4 节「换机或重装不随账号云端同步」仅被放宽为「个人入选关系在同账号（同 `orgId` + `userId`）多机之间服务端同步」，其余条款全部保持原意；个人入选不是全组织共享，不同成员账号之间必须严格隔离互不串数据。
2. **本地表与链路不动**：本机 SQLite `my_pallet_items` 表结构不改，仅作本地缓存；前端 `sendToEbay` 调用签名与 `ebaySentIds` 登记链路保持不变（归属 `ownerUserId`、服务端准入白名单与 `~<userId>` 唯一键由主进程内部处理，见第 2 节）；移除仍只删个人入选不删货盘主数据，失败不得先从 UI 抹掉卡片。
3. **接口与数据隔离**：服务端接口挂在已登录成员鉴权（`app.authenticate`）的 `/api/collection/my-pallet`（GET）、`/my-pallet/merge`（POST）、`/my-pallet/remove`（POST），数据存 `member_pallet_items`（唯一键 `orgId + userId + warehouseProductId`）；merge 仅接受本组织 `ACTIVE` 货盘商品且不覆盖既有 `addedAt`；不新增 RBAC 权限码，也不改 `requireInboundEditPermission`。
4. **三方对账防复活**：客户端维护按 `orgId:userId` 隔离的已同步快照（`userData/my-pallet-sync-state.json`）；本地有、服务端无且不在上次快照的项才补传（首同步快照为空即本机存量并集合并；他机已删且在上次快照内的项不补传，并随服务端从本机移除）。
5. **写读失败处理**：写操作 `add/remove` 先写服务端成功再刷本机缓存，服务端失败直接抛错不改本地；读操作 `list/ids` 网络或 5xx 失败回落本机缓存，401 抛以 `SERVER_SESSION_EXPIRED` 结尾的错误交由前端 `runWithSessionRetry` 刷新会话重试；无 token 时纯本地行为不发起请求。

## 6. 商品列表分页栏与每页条数本机记忆

1. **公共分页组件**：我的货盘·全部产品卡片网格底部统一使用 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
2. **分页栏与条数**：仅过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页、「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
3. **独立本机记忆**：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表互不干扰、跨重启记忆；纯本机 UI 偏好不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。本列表存储键为 `my-pallet-all`。
4. **全集与切片**：过滤后的原列表数组保持完整全集供计数与空态判断，仅卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
5. **全选与批量口径**：「全选」只勾当前页切片、翻页保留已选、批量条显示已选总数并提供清空，按钮文案改为「全选当前页」（或保留原入口文案并配 `aria-label`/提示明确当前页口径）；切 tab、跨筛选、跨类目切换仍按各页既有清理逻辑收敛勾选，不得把其它筛选范围不可见项误提交批量操作。
   - **本页勾选落地**：全选当前页只把当前切片卡片的 `item.id` 加入 `checkedKeys`；「移除已选」仍只处理 `checkedKeys` 中属于当前个人货盘的键并走 `removeFromMyPallet`（打回货盘仓库待选而非物理删除）。切 `hubTab`、切目录/会员筛选或清空搜索时按既有或收敛逻辑清理 `checkedKeys`，分页切片不修改 `visible` 全集口径。
