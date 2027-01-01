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
  A[AI采集] --> B[采集候选]
  B --> C[优选产品]
  C --> D[AI比价]
  D --> E[正式入库]
  E --> F[货盘仓库与我的货盘]
  F --> G[eBay本地产品]
  G --> H[AI优化与优品仓库]
  H --> I[线上发布与线上产品]
  C -. 淘汰分流 .-> J[淘汰产品]
```

1. **采集到入库**：栏目首页 → AI采集（`docs/dev-rules/collect-tasks.md`）→ 采集候选 → 优选产品 → AI比价 → 正式入库；淘汰产品单独分流不混入正式入库。预采集确认后才写入服务端共享候选，候选导入必须幂等防重。
2. **仓库到 eBay 输送**：仓库/我的货盘送往 eBay 侧时必须使用同源标识（`PALLET-<货盘编号>` listingId）防重；读取「已送」状态失败时保留上次标记，不得当成「未送」重复推送。
3. **eBay 内部各段只写本段字段**：AI 优化各环节（如标题 `docs/dev-rules/ebay-title.md`、图片、售价等）不得覆盖其它环节已确认成果；本地产品保存必须走「旧快照合并基线」而非全量覆盖；线上产品归属以本 APP 上架台账界定。
4. **平台口径不串用**：入口网址以 `PALLET_HOME_URLS` 为准；选择器、链接正则、价格口径只写在对应平台规则与适配器里，禁止把大健云仓逻辑套到赛盈，也不得把赛盈 6 个地区码拆成重复规则文件。

## 3. 跨机同步与服务端数据真值源

1. **服务端先写确认**：共享候选、入库队列、组织级 AI 配置、核心词与自动分类一律以服务端为唯一真值源，采用「服务端写成功 → 回写本地缓存」顺序；本机 SQLite/内存只是镜像，服务端失败时不得伪装成全局已生效，入库队列禁止回退本机主写。
2. **eBay 云同步四底线**：修改 eBay 9 页同步逻辑必须同读 `docs/dev-rules/ebay-cloud-sync.md`：①店铺跨机身份归并（不裸用本机自增 storeId）；②服务端真源 + 乐观锁版本校验；③媒体同步回填 `localPath`；④定时调度开关只留本机不上云。
3. **本机存储边界**：`localStorage` 只放本机 UI 偏好与可回灌临时草稿，不作跨机/跨重启门禁真源；热更目录、缓存目录与用户数据目录各司其职，不跨目录裸覆盖数据文件。
4. **跨机热更一致性**：跨机拉取代码与热更必须 `git merge --ff-only` 成功后串联 `npm run hot:sync`（失败立即中止、不丢弃他人未提交改动）；热更后先在产物目录 grep 关键代码字面串，重启后核对加载路径与 `builtAt`。

## 4. 组织身份、权限与模型密钥关联

```mermaid
flowchart TB
  A[成员发起操作] --> B[服务端端点强制校验]
  B --> C{isOwner 或 admin_level 等级}
  C -->|主帐号| D[直通权限但禁改删主帐号]
  C -->|普通成员| E[按权限码与授权范围校验]
  E --> F[前端按钮显隐仅作第二层提示]
  G[主帐号统一配置组织 API Key] --> H[服务端组织配置共享]
  H --> I[成员端懒读继承免配密钥]
  I --> J[模型白名单与档位门禁复核]
```

1. **身份真值源**：主帐号特权只认用户表 `isOwner` 布尔位，预置 OWNER 角色禁分配给成员；超级管理员/普通管理员/普通成员三级等级持久化在用户表 `admin_level` 列，不挂在自定义角色上；除主帐号外不得改删主帐号，授权不得超自身权限集防自我提权。
2. **后端强制优先**：权限、等级、模型分配、规则读写等敏感操作必须在服务端/主进程接口强制校验（非 OWNER 降级请求后端必须拒绝），UI 禁用只是辅助。菜单权限码变更须同步权限树、服务端白名单与存量回填。
3. **平台权限码独立**：赛盈 6 个 `menu.collect.saleyee*` 地区权限码独立保留，不因规则归一而合并，也不向无权限成员展示卡片。
4. **模型密钥继承与保密**：API Key 由主帐号在「大模型API Key」页统一配置组织共享，成员懒读继承免配；模型选择受 Linduo 白名单与档位分配约束。密钥禁止写进日志、git 仓库或规则正文。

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
