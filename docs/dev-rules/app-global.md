# 开发规则：APP 总开发规则

> pageKey：`app-global`　对应文件：`docs/dev-rules/app-global.md`
> 本文件由主帐号在左侧栏底部「开发规则」固定入口（仅 `profile?.isOwner` 可见）维护，沉淀全 APP 通用硬约束与各栏目相互关联的跨栏目规则；AI 修改跨栏目共享逻辑前必须先读本篇，再读涉及栏目的单页规则。顶栏「开发规则」按钮继续用于维护当前栏目/子页规则，两者分工不互替。

## 1. 全局定位与读写边界

- 定位与适用面：本篇是砚都跨境桌面 APP 的总开发规则（`pageKey='app-global'`，注册于 `DEV_RULE_REGISTRY['app-global']`，label「APP 总开发规则」）。它约束跨栏目共享的数据真源、身份权限、浏览器与运行环境、规则维护机制本身，并通过侧栏 pinned 入口打开；`resolveDevRuleKey` 不返回 `app-global`，各栏目默认仍解析各自单页规则。
- 规则层级与冲突仲裁原则：①平台独立规则（`docs/dev-rules/collect-platform-gigacloud.md`、`collect-platform-saleyee.md` 等）只约束本平台入口/会话/选择器等专属差异；②单页规则约束本页流程、字段与门禁；③`docs/dev-rules/ebay-cloud-sync.md` 是 9 个 eBay 业务页同读的跨机云同步专项总纲；④本篇约束跨栏目公共底线，不替代具体单页的字段与按钮规格。单页局部优化不得突破跨栏目数据真源、权限安全与云同步底线；用户新指令与既有规则冲突时，必须按 `AGENTS.md` 第 2 条列出「旧条款 vs 新条款」并给三选一（单卡替换 / 并存追加并注明例外 / 本次特例不改规则文件），确认后同步写盘对应 `.md`。
- 读写权限门禁：`dev-rules:read`、`save-section`、`append`、`optimize` 四个 IPC（`src/main/ipc/devRulesIpc.ts`）全部强制经 `requireDevRuleOwner` 调 `/api/auth/me` 复核 `isOwner === true`，非主帐号一律拒绝「仅主帐号可查看或修改开发规则」；前端隐藏按钮只是第一层，主进程鉴权不得移除或放宽。
- 落盘与跨机分发边界：规则正文保存在本机开发仓库 `docs/dev-rules/*.md`，经文件名白名单 `devRuleFileName` 校验与原子写落盘；不在 git 仓库环境运行时报「未找到仓库目录，开发规则仅在本机开发仓库环境可用」。规则 `.md` 不随渲染层 `hot:sync` 自动分发到其它电脑，跨机同步必须经 git 提交、推送与拉取合并；未经用户明确口令不得擅自 commit 或 push。
- AI 开发强制先读：修改任何已配置页面的代码（含渲染层、主进程、preload、共享模块）前，必须先完整读取该页对应的 `docs/dev-rules/*.md`；eBay 9 个业务页（`ebay-local`/`ebay-title`/`ebay-content`/`ebay-image`/`ebay-video`/`ebay-pricing`/`ebay-premium`/`ebay-publish`/`ebay-library`）必须同读 `docs/dev-rules/ebay-cloud-sync.md`；货盘平台专属逻辑必须同读子页公共规则与本平台规则。

## 2. 核心业务主链路跨栏目衔接

- 货盘采集主流水线：栏目首页（`collect-home.md`）→ AI采集（`docs/dev-rules/collect-tasks.md`）→ 采集候选（`collect-candidates.md`）→ 优选产品（`collect-selection.md`）→ AI比价（`collect-comparison.md`，非 GIGACLOUD 显示）→ 正式入库（`collect-review.md`）；优选/采集候选可转入淘汰产品（`collect-eliminated.md`）。跨栏目硬约束：预采集必须经确认后才写入服务端共享候选；候选导入必须幂等回放，重复点击不得重复建候选；淘汰与入库互斥分流，不得把淘汰数据混入正式入库队列。
- 我的货盘与货盘仓库承接：正式入库写入货盘后供「货盘仓库」（`warehouse-inbound.md`、`warehouse-all.md` 等）与「我的货盘」（`my-pallet-all.md`、`my-pallet-region.md`、`my-pallet-arriving.md`、`my-pallet-delisted.md`）读取。仓库/我的货盘向 eBay 侧输送货源时，必须使用稳定的跨环节同源标识（如货盘产品同源 `PALLET-<货盘编号>` listingId）防重；同一货源已出现在 eBay 本地产品或优品草稿时，前端「已送」判定与后端去重不得互相矛盾，跨机/跨店铺读取失败只保留上次标记，不得把读取失败当成「未送」重复推送。
- eBay 运营主链路：本地产品（`ebay-local.md`）→ AI优化（标题 `docs/dev-rules/ebay-title.md`、描述 `ebay-content.md`、图片 `ebay-image.md`、视频 `ebay-video.md`、售价 `ebay-pricing.md`）→ 优品仓库（`ebay-premium.md`）→ 线上发布（`ebay-publish.md`）→ 线上产品（`ebay-library.md`）。跨段不变量：各优化模式只产出并写回本环节负责的字段，不得覆盖其它环节已确认成果（如图片环节不得回写标题/描述，标题环节不得篡改图集）；本地产品详情保存必须走「旧快照合并基线」而非全量覆盖；发布范围与线上产品归属以本 APP 上架台账界定，不同步/不冒充他人后台商品。
- 平台边界不泛化：平台入口网址以 `PALLET_HOME_URLS` 为真值源，选择器、链接正则、地区码归一与平台权限只写在对应 `collect-platform-*.md` 与适配器配置中；禁止把大健云仓（GIGACLOUD）的选择器/会话罐/价格口径套到赛盈或其它名录平台，也不得把赛盈 6 个地区码拆成 6 份重复规则文件。

## 3. 跨机同步与服务端数据真值源

- 组织共享数据服务端优先：共享候选、入库队列、组织级 AI 模型配置、核心词与自动分类等跨成员共享数据一律以服务端为唯一真值源，采用「服务端先写确认 + 本地缓存回写/刷新」顺序；本机 SQLite/内存缓存只是镜像，服务端请求失败时不得把本地缓存变更伪装成全局已生效。入库队列已服务端化（以服务端队列表为唯一真源），禁止回退为本机队列表主写。
- eBay 云同步总纲同读不变量：凡修改 `ebay-local`、AI 优化 5 模式、`ebay-premium`、`ebay-publish`、`ebay-library` 的同步读写逻辑（含主进程、preload、服务端同步接口），必须同时遵守 `docs/dev-rules/ebay-cloud-sync.md`：店铺跨机身份归并（不得裸用本机自增 storeId 跨机串店）、服务端数据真源与乐观锁版本校验、媒体跨机同步回填 `localPath`、定时调度开关仅留本机不上云。
- 本机存储与缓存边界：`localStorage` 只允许存本机 UI 偏好、草稿与可回灌的临时选择（如图片面板本地采纳草稿可回灌派生采纳态），不得把仅存在 `localStorage` 的值当成跨机或跨重启门禁真源；需要跨机/跨会话成立的状态必须落服务端字段或持久业务列。本机热更目录、缓存目录与用户数据目录（`%APPDATA%\cross-border-sourcing-desktop`）各司其职，禁止跨目录裸覆盖数据文件。
- 跨机代码与热更一致性：跨机同步代码并热更时，`git fetch` + `git merge --ff-only` 必须与 `npm run hot:sync` 严格串联，ff-only 失败立即中止且不得丢弃他人未提交改动；热更后必须先在热更产物目录 grep 本次关键代码字面串确认已进产物，再重启核对运行实例加载路径与 `builtAt`。

## 4. 组织身份、权限与模型密钥关联

- 主帐号与三级管理等级真值源：主帐号特权由服务端用户表 `isOwner` 布尔位承载而非角色码，权限校验对 `isOwner` 直通，预置 OWNER 角色禁止分配给成员；超级管理员 / 普通管理员 / 普通成员等级持久化在用户表 `admin_level` 列（不得挂在成员自定义角色上，否则下次权限保存会被洗掉）。除主帐号外不得通过成员编辑接口改删主帐号；管理员授权范围不得超过操作者自身权限集，防自我提权。
- 服务端强制门禁优先于 UI：前端按钮禁用、菜单隐藏、下拉隐藏均属第二层交互提示，凡涉及权限、等级、模型分配、规则读写等敏感操作必须在服务端/主进程接口端点做强制校验（例如非 OWNER 降级请求后端必须拒绝，而非只在 UI 禁用）。菜单权限码变更须同步权限树、服务端白名单与存量回填机制，防保存权限时白名单把新码丢弃。
- 平台与栏目权限按登记边界生效：侧栏各栏目显隐走 `aiModuleNav` 权限码与 `hasPermission`；货盘平台地区入口按平台规则独立权限码过滤（如赛盈 6 个 `menu.collect.saleyee*` 地区权限码不得因规则归一而合并为一个码，也不得向无权限成员展示卡片）。本篇全局规则不合并、不放宽任何单页或平台权限码。
- 组织级模型配置与密钥继承：大模型 API Key 在组织级共享时由主帐号统一配置（「AI总部 → 大模型API Key」），成员端经组织配置懒读继承免配密钥；模型选择白名单与 Linduo 档位分配以模型目录真值源和管理员分配为准，不得写死绕过档位白名单。密钥属于敏感凭据：禁止打印到日志、提交进 git 仓库或写进规则正文示例。

## 5. 内嵌浏览器、会话隔离与运行边界

- 货盘会话罐按注册域隔离与共享：会话分区由 URL 可注册域（`registrableDomain`）决定——大健云仓独立罐 `persist:supply:GIGACLOUD:default`、赛盈 6 个地区码同属 `saleyee.com` 共享 `persist:supply-site:saleyee.com`、其它站点按注册域 `persist:supply-site:<注册域>`，1688 与 eBay 各有独立会话罐。禁止把某平台导航 URL 指到另一平台注册域下共用登录态；修改子域名（如 `saleyee.com` 与 `www.saleyee.com`）时站点 logo 查询必须做同注册域回落，防止精确 hostname 未命中丢图。
- 原生内嵌视图遮挡避让：`BrowserWorkspace` / `WebContentsView` 属于原生层视图，渲染在 DOM 之上，普通 CSS z-index 弹窗会被其盖住。任何在含原生浏览器工作区页面上弹出的模态框（含开发规则弹窗）必须复用弹窗抑制机制（`installModalBrowserSuppression` / `setModalSuppressed`）临时收起原生视图，并在关闭后恢复；不得只凭 DOM 存在断言弹窗对用户可见。
- 单实例与调试/重启边界：端口 47823 是单实例守卫与本地服务端口，不提供 CDP 调试协议；活体复验统一用 `tools/restart-app.ps1 -CdpPort 9225` 重启并校验 `47823` 监听 + `main window revealed` + `external build loaded builtAt` 与 `build-source.json` 一致。热更目录按进程/用户环境变量 `YANDU_HOT_DIR` 优先解析（Windows 开发机指向 `D:\dev-cache\yandu-hot`），`disabled` 标记若由他人刚写入不得擅自删除抢占。
- 热更与安装包能力边界：`hot:sync` 只更新渲染器与主进程产物（`renderer/`、`main-dist/`），preload 固定在安装包 `app.asar` 内不随热更下发；凡新增或修改 preload 桥接方法签名 / IPC 参数个数，必须重新打包安装，不能指望热更生效。Bash 环境执行桌面二进制或测试脚本前须注意 `ELECTRON_RUN_AS_NODE` 环境变量污染（必要时 `env -u ELECTRON_RUN_AS_NODE`）。

## 6. 开发规则体系维护与变更边界

- 新增规则四件套同步：新增页面或全局规则时必须同批完成：①在 `src/shared/devRules.ts` 的 `DEV_RULE_REGISTRY` 注册 pageKey 与 `<pageKey>.md`（key 只允许小写字母/数字/连字符）；②补默认路由映射 `resolveDevRuleKey`（平台独立规则走 `resolveCollectPlatformRuleKey` 且不得改变公共规则默认返回；本篇 `app-global` 为例外，由侧栏 pinned 入口显式打开）；③在 `AGENTS.md` 映射表追加一行并在需要时补「同读约定」说明；④创建 `docs/dev-rules/<pageKey>.md` 实质正文，并同步更新 `devRules.test.ts` 注册 key 排序数组、`devRuleButton.test.tsx` 的 AGENTS 映射表行数（及涉及分组的节数期望）。
- 文件头与章节格式契约：`DevRuleModal` 与 `devRuleSections.ts` 以 `^## ` 切卡、文件头（`# 开发规则：<label>` 与 `> pageKey：\`<key>\`　对应文件：\`docs/dev-rules/<key>.md\`` 说明）作为 preamble 固定保留；每节正文非空。用户或 AI 后续「保存本卡」只替换该 `##` 节，「添加规则」在文末续编号追加新 `## N.` 节；既有章节正文未经用户确认不得顺手改写。正文条款须用「适用场景 + 必须/不得/禁止」写清可检查行为，禁止写无实质条款的纯占位句。
- 弹窗入口分工与状态隔离：左侧栏底部固定入口（`.sidebar-dev-rule-entry`）仅 `profile?.isOwner` 渲染，只设置 `pinnedDevRuleKey='app-global'` 并打开弹窗，不调用 `setPage`、不占 `nav-active`；pinned 期间 `activeDevRuleKey` 固定为 `app-global` 且 `devRuleScopeOptions` 为 `undefined`（不显示页内/平台下拉）。顶栏「开发规则」按钮保持原 `onClick` 打开当前页规则，弹窗 `onClose` 必须同时清空 `devRuleScopeChoice` 与 `pinnedDevRuleKey`，保证下次从顶栏打开回到当前页规则。
- 守卫测试与交付口令边界：仓库守卫测试大量直接断言源码字面串（如 `开发规则</button>`、`ruleOptions={devRuleScopeOptions}`、AGENTS 行数与各文件 `##` 节数数组），改动接线前先检索相关断言并同步收紧/更新期望，禁止靠删除断言蒙混过关；代码变更后至少跑相关 vitest 文件与双 `tsc`（`tsc --noEmit` 与 `tsc -p tsconfig.main.json --noEmit`）。git commit、push、`hot:sync` 与重启只在用户给出 `/et` 或明确口令后执行，提交只暂存本轮文件，绝不裹入并行会话 WIP。
