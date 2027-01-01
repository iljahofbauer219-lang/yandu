# 开发规则：APP 总开发规则

> pageKey：`app-global`　对应文件：`docs/dev-rules/app-global.md`
> 本文件由主帐号在左侧栏底部「开发规则」固定入口（仅 `profile?.isOwner` 可见）维护，沉淀全 APP 通用硬约束与各栏目相互关联的跨栏目规则；AI 修改跨栏目共享逻辑前必须先读本篇，再读涉及栏目的单页规则。顶栏「开发规则」按钮继续用于维护当前栏目/子页规则，两者分工不互替。

## 1. 全局定位与读写边界

1. **定位与入口**：本篇约束全 APP 跨栏目共享规则，由左侧栏底部「开发规则」（`.sidebar-dev-rule-entry`）pinned 打开，key 固定 `app-global`（label「APP 总开发规则」）；`resolveDevRuleKey` 不返回本篇，各栏目默认仍解析自己的单页规则。
2. **规则层级仲裁**：平台独立规则（如 `docs/dev-rules/collect-platform-gigacloud.md`）只管本平台差异，单页规则管本页流程，专项总纲与本篇管跨栏目公共底线。用户新指令与既有规则冲突时，按 `AGENTS.md` 第 2 条给三选一（单卡替换 / 并存追加并注明例外 / 本次特例不改规则），确认后才写盘。
3. **读写权限硬门禁**：`dev-rules:read`、`save-section`、`append`、`optimize` 四个 IPC 全部强制经 `requireDevRuleOwner` 调 `/api/auth/me` 复核 `isOwner === true`；前端隐藏按钮只是交互层，后端校验不得移除或放宽。
4. **落盘与跨机分发**：规则保存在本机开发仓库 `docs/dev-rules/*.md`，经文件名白名单校验与原子写落盘；不在 git 环境时报「未找到仓库目录」。规则 `.md` **不随 `hot:sync` 分发**到其它电脑，跨机同步必须走 git 提交、推送、拉取，未经口令不得擅自提交或推送。
5. **AI 强制先读**：改任何已配置页代码前先读对应规则文件；eBay 9 个业务页（本地产品、AI优化 5 模式、优品仓库、线上发布、线上产品）必须同读 `docs/dev-rules/ebay-cloud-sync.md`；货盘平台专属逻辑必须同读子页公共规则与本平台 `collect-platform-*` 规则。

## 2. 核心业务主链路跨栏目衔接

```mermaid
flowchart LR
  A["AI采集与采集候选"] --> B["优选产品审核"]
  B -->|"APPROVED 写共享队列"| C["货盘仓库入库处理"]
  C -->|"人工确认入库"| D["正式仓全部产品"]
  D --> E["我的货盘个人入选"]
  E -->|"送eBay"| F["eBay本地产品"]
  F --> G["AI优化"]
  G --> H["优品仓库"]
  H --> I["线上发布与线上产品"]
```

1. **采集到仓库主链路**：栏目首页 → AI采集（`docs/dev-rules/collect-tasks.md`）→ 采集候选 → 优选产品 → （供应链商品经 AI比价）优选审核 `APPROVED` 后写入服务端共享入库队列（`origin='SELECTION'`、`status='PENDING'`）→ 货盘仓库「入库处理」人工确认入库 → 进入唯一正式仓（服务端 `ACTIVE`，货盘仓库「全部产品」与采集「正式入库」同读）。淘汰产品单独分流不混入正式仓；预采集确认后才写服务端共享候选，候选导入必须幂等防重。正式仓商品可经「抄送货盘」进入共享入库队列（`origin='WAREHOUSE'`、`PENDING`），仍须「入库处理」人工确认，抄送不等于直接送入 eBay。
2. **仓库到我的货盘到 eBay 衔接**：正式仓商品经「加入我的货盘」进入成员个人货盘，再由「送eBay」送入当前成员独享的 eBay「本地产品」（`activeTab='local'`），随后依次经 AI优化（标题 `docs/dev-rules/ebay-title.md`、描述、图片、视频、售价）、优品仓库到线上发布（线上产品）。其它 6 个跨境平台仅在规则层预留同一总框架，不硬接工作台。
3. **货盘来源标识防重**：送 eBay 生成的本地产品 `listingId` 新记录形如 `PALLET-<货盘编号>~<userId>`（无归属用户时兼容 `PALLET-<货盘编号>`），用于同店铺下按成员隔离唯一键；反查货盘编号统一走 `palletWarehouseIdFromListingId`（兼容 `~` 后缀），禁止各处裸 `slice('PALLET-'.length)`。读取「已送」状态失败时保留上次标记，不得当成「未送」重复推送。
4. **eBay 内部各段只写本段字段**：AI 优化各环节不得覆盖其它环节已确认成果；本地产品保存必须走「旧快照合并基线」而非全量覆盖；线上产品归属以本 APP 上架台账界定。
5. **平台口径不串用**：入口网址以 `PALLET_HOME_URLS` 为准；选择器、链接正则、价格口径只写在对应平台规则与适配器里，禁止把大健云仓逻辑套到赛盈，也不得把赛盈 6 个地区码拆成重复规则文件。

## 3. 跨机同步与服务端数据真值源

1. **服务端先写确认**：共享候选、优选决策、入库队列、正式仓状态、组织级 AI 配置、核心词与自动分类一律以服务端为唯一真值源，采用「服务端写成功 → 回写本地缓存」顺序；本机 SQLite/内存只是镜像，服务端失败时不得伪装成全局已生效，入库队列禁止回退本机主写。
2. **共享范围（人人看得一样）与共建共享原则**：「货盘采集」的共享候选/优选/正式仓记录与「货盘仓库」的入库队列、正式仓 ACTIVE 列表均为组织内共享，不按成员过滤列表；**同一平台下所有账号采集的产品由全员共建共享同一商品池，必须避免重复采集相同产品、重复送优选与重复入库**。主进程 `syncWarehousePalletFromServer` 以服务端 ACTIVE 全集对齐本机 `pallet_warehouse_items`（复位本机软删漂移、隐藏非 ACTIVE 残留），不得因某台电脑本机软删墓碑造成不同成员看到的正式仓不一致。共建共享落地细则按平台独立规则执行（当前大健云仓已落地「正式仓 `ACTIVE` ∪ 共享队列 `PENDING` 按 `sourceUrl` 去重合并展示 + 采集候选按共享池 `sourceUrl` 去重；入库处理驳回＝服务端真打回采集候选（删队列行＋删优选回联＋恢复/重建候选行＋intake 降回 `CANDIDATE`），不再滞留 `REJECTED`，被打回商品重新出现在候选页可再次送优选」，视图合并仍保留「入库处理」人工确认门禁，详见 `docs/dev-rules/collect-platform-gigacloud.md` 第 7 节）。
3. **独享范围（成员互相独立）**：「我的货盘」个人入选按 `orgId + userId` 独享（本机 `my_pallet_items` 关联服务端 `member_pallet_items`，仅同账号跨机同步、异账号严格隔离）；「AI跨境」eBay 本地产品按归属成员 `ownerUserId` 在成员间独享（云端存储仍按 `orgId + storeScope`，本地返回层过滤归属，同账号跨机可见），AI优化与优品仓库围绕各自本地行衔接。
4. **eBay 云同步四底线**：修改 eBay 9 页同步逻辑必须同读 `docs/dev-rules/ebay-cloud-sync.md`：①店铺跨机身份归并（不裸用本机自增 storeId）；②服务端真源 + 乐观锁版本校验；③媒体同步回填 `localPath`；④定时调度开关只留本机不上云。
5. **本机存储与热更边界**：`localStorage` 只放本机 UI 偏好与可回灌临时草稿，不作跨机/跨重启门禁真源。跨机拉取代码与热更必须 `git merge --ff-only` 成功后串联 `npm run hot:sync`（失败立即中止、不丢弃他人未提交改动）；热更后先在产物目录 grep 关键代码字面串，重启后核对加载路径与 `builtAt`。

## 4. 组织身份、权限与模型密钥关联

1. **身份真值源**：主帐号特权只认用户表 `isOwner` 布尔位，预置 OWNER 角色禁分配给成员；超级管理员/普通管理员/普通成员三级等级持久化在用户表 `admin_level` 列，不挂在自定义角色上；除主帐号外不得改删主帐号，授权不得超自身权限集防自我提权。
2. **后端强制优先**：权限、等级、模型分配、规则读写等敏感操作必须在服务端/主进程接口强制校验（非 OWNER 降级请求后端必须拒绝），UI 禁用只是辅助。菜单权限码变更须同步权限树、服务端白名单与存量回填。
3. **共享看得一样、写按权限码**：货盘仓库入库队列与正式仓列表对有栏目权限的成员全部可读，不得因缺少 `erp.warehouse.edit` 渲染无权限空态；确认入库、驳回、退回、编辑等写操作前端按 `caps?.canEdit` 禁用并拦截函数入口，主进程 `requireInboundEditPermission` 与服务端 `requirePermission('erp.warehouse.edit')` 必须原样强制校验，不得放宽。
4. **平台权限码独立**：赛盈 6 个 `menu.collect.saleyee*` 地区权限码独立保留，不因规则归一而合并，也不向无权限成员展示卡片。
5. **模型密钥继承与保密**：API Key 由主帐号在「大模型API Key」页统一配置组织共享，成员懒读继承免配；模型选择受 Linduo 白名单与档位分配约束。密钥禁止写进日志、git 仓库或规则正文。

## 5. 内嵌浏览器、会话隔离与运行边界

```mermaid
flowchart TB
  A[货盘页面导航 URL] --> B[解析可注册域]
  B --> C[大健云仓独立会话罐]
  B --> D[赛盈同注册域共享会话罐]
  B --> E[其它站点按注册域分罐]
  F[弹出开发规则等模态框] --> G[触发抑制收起原生内嵌视图]
  G --> H[关闭弹窗后恢复原生视图]
```

1. **会话分区按注册域**：大健云仓用 `persist:supply:GIGACLOUD:default`，赛盈 6 区共享 `persist:supply-site:saleyee.com`，其它站点按注册域 `persist:supply-site:<注册域>`；禁止跨平台共用登录态。站点 logo 查询对 `saleyee.com` 与 `www.saleyee.com` 等子域做同注册域回落防丢图。
2. **原生视图遮挡避让**：`WebContentsView` / `BrowserWorkspace` 渲染在 DOM 上层，普通 z-index 弹窗会被盖住；在含原生浏览器的页面弹模态框必须复用抑制机制（`installModalBrowserSuppression` / `setModalSuppressed`）收起并在关闭后恢复，不能只凭 DOM 存在判可见。
3. **单实例与调试边界**：47823 是单实例守卫与本地服务端口，不提供 CDP；活体验证走 `tools/restart-app.ps1 -CdpPort 9225`，核 47823 监听 + `main window revealed` + `builtAt` 与热更目录一致。热更目录优先取 `YANDU_HOT_DIR`（本机 `D:\dev-cache\yandu-hot`），他人刚写的 `disabled` 标记不得擅删。
4. **热更不含 preload**：`hot:sync` 只下发渲染器与主进程产物，preload 固定在安装包 asar；凡改 preload 桥接签名或 IPC 参数个数必须重新打包安装。Bash 里跑桌面二进制或测试注意清除 `ELECTRON_RUN_AS_NODE` 污染。

## 6. 开发规则体系维护与变更边界

1. **新增规则四件套同步**：同批完成 ①`DEV_RULE_REGISTRY` 注册 pageKey 与文件名（key 限小写字母/数字/连字符）；②默认路由映射 `resolveDevRuleKey`（平台独立规则走 `resolveCollectPlatformRuleKey`；本篇 `app-global` 只由侧栏 pinned 显式打开）；③`AGENTS.md` 映射表登记；④`docs/dev-rules/<pageKey>.md` 实质正文落盘，并同步守卫测试的注册 key 数组、AGENTS 行数与章节期望。
2. **章节格式与写作规范**：`parseDevRuleSections` 以 `^## ` 切卡，文件头作 preamble 固定保留；「保存本卡」只替换对应 `##` 节，「添加规则」在文末续编号追加新节。正文优先用有序短句/分级要点写清「适用场景 + 必须/不得/禁止」，可辅以 ```mermaid 流程图；未经用户确认不改既有章节标题，禁止写无实质条款的空占位句。
3. **预览与编辑切换约定**：规则卡默认渲染排版预览，点「编辑本卡」才显示原文输入框与「输入优化 / 保存本卡」，保存成功自动回到预览；切换预览/编辑不清除未保存草稿。
4. **弹窗入口分工**：侧栏底部入口仅 `profile?.isOwner` 渲染，只设 `pinnedDevRuleKey='app-global'` 并开弹窗，不调 `setPage`、不占 `nav-active`，pinned 期间 `devRuleScopeOptions` 为 `undefined`；顶栏「开发规则」仍开当前页规则，`onClose` 必须同时清空 `devRuleScopeChoice` 与 `pinnedDevRuleKey`。
5. **守卫与交付口令边界**：仓库守卫大量断言源码字面串与文档标题数组，改动前先检索同步期望、禁删断言蒙混；至少跑定向 vitest、全量 vitest 与双 `tsc`。git commit、push、`hot:sync` 与重启只在 `/et` 或明确口令后执行，只暂存本轮文件，绝不裹入并行会话 WIP。

## 7. 顶栏刷新只刷新本页内容

1. **原地重拉，禁止整窗 reload**：任何页面点顶栏右上角「刷新」，先走查新版本流，随后仅派发 `yd:page-refresh` 事件（`src/renderer/pageRefresh.ts` `dispatchPageRefresh`）原地重拉当前页数据；禁止 `window.location.reload()` 等整窗重载或跳页，禁止靠 `yd:last-page` 会话恢复链还原页面。
2. **页内状态原样保留**：刷新不得重置当前 page、子页签、平台/店铺 scope、筛选、搜索词、分页、滚动位置与详情选中；各页刷新函数只重拉数据（data-only），mount 取数语义与竞态守卫逐字保留。
3. **订阅门禁与数据归属**：组件经 `usePageRefresh` 订阅，隐藏保活实例（`PageVisibilityContext=false`）不订阅；App 持有 state 的采集族页由中央 `refreshAppOwnedData` 按当前 page 重拉服务端真源，组件自取数页各自订阅；纯静态/纯本地处理/AI 生成成果类页可不接（须有理由，不得消耗配额或覆盖成果）。
4. **守卫同步**：新增自取数页必须同批接入 `usePageRefresh` 并更新 `pageRefresh.test.ts` 覆盖清单；禁止以整窗 reload 兜底刷新。
