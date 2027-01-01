# 砚都跨境 AI 开发规范（AGENTS.md）

## 功能页「开发规则」强制先读约定

主帐号可在应用顶栏「设置」右侧的「开发规则」按钮查看与修改各功能页的流程框架规则。规则真值源保存在仓库 `docs/dev-rules/<pageKey>.md`（前端入口映射定义在 `src/shared/devRules.ts`）。

1. **修改任何已配置功能页相关代码前（含渲染层、主进程、共享规则模块），必须先完整读取该页对应的 `docs/dev-rules/*.md` 文件**，并在实现与自检中严格遵守其中的流程、事实源、门禁与禁止事项，不得凭通用习惯偏离本页既定规则。货盘采集平台专属逻辑（平台入口/域名会话/适配器提取差异）还须遵守对应平台独立规则（`collect-platform-*`）：改平台专属代码须同读公共规则+本平台规则；改规则只写本平台文件，不得把单平台规则写进 7 篇公共规则或其它平台规则文件。**eBay 跨机云同步总纲同读约定**：修改 AI跨境（eBay平台）本地产品（`ebay-local`）、AI优化 5 模式（`ebay-title`/`ebay-content`/`ebay-image`/`ebay-video`/`ebay-pricing`）、优品仓库（`ebay-premium`）、线上发布（`ebay-publish`）、线上产品（`ebay-library`）共 9 页相关代码（含渲染层、主进程、preload、共享模块与服务端 ebay 同步接口）时，除本页规则外必须同时完整阅读并遵守 `docs/dev-rules/ebay-cloud-sync.md`（店铺跨机身份归并、服务端真源与乐观锁、媒体同步回填 `localPath`、定时调度开关留本机等）；上述 9 页弹窗内可下拉切换「当前页规则 / 跨机云同步总纲」。
2. 若用户的新指令与本页开发规则冲突，先向用户列出「旧条款 vs 新条款」对照并给出三选一：①单卡替换旧条款 ②并存追加新节并注明对旧条的例外 ③本次特例不改规则文件（只改代码）；用户确认修改规则后必须同步写盘对应的 `docs/dev-rules/*.md`（不要只改代码不改规则文件）。
3. 新增页面规则时：在 `src/shared/devRules.ts` 的 `DEV_RULE_REGISTRY` 注册 pageKey 与 `.md` 文件名、补充 `resolveDevRuleKey` 映射（货盘平台独立规则另用 `resolveCollectPlatformRuleKey` 按 `supplyGroup` 归一，经弹窗内平台下拉切换编辑，`resolveDevRuleKey` 默认仍返回公共规则 key），并在下表登记；同时把规则真值文件 `docs/dev-rules/<pageKey>.md` 一并提交版本库（提交需用户口令）。
4. **新规则沉淀与冲突保存（AI 开发对话中主动提示）**：在帮用户开发或修复的过程中，一旦识别到可沉淀为长期约束的新规则（如用户纠正流程、强调门禁、明确禁止事项），或与现有规则文件冲突的口径，必须主动在对话中提示，不得默默只改代码或直接落盘：
   - **已配置规则文件的页面**（当前见下方映射表）：先给出按「适用场景 + 必须/不得/禁止」整理好的精简条款预览并询问是否保存；用户确认后才写入对应 `.md`。新增条款一律追加为文末新的 `##` 节并按序续编号，保持文件头说明、既有章节编号与其它章节正文逐字不动；冲突时按第 2 条三选一执行（选①只替换对应 `##` 节，选②追加新节并在其中注明对旧条的例外）。
   - **未配置规则文件的页面**：沉淀出可复用规则时，先询问用户是否为其建立规则文件；确认后按第 3 条创建 `docs/dev-rules/<pageKey>.md`、注册映射并更新下表（页面定位同时写清中文路径与代码取值，如 `page='ebay'`、`activeTab='optimize'`）。
   - **成本与提交边界**：预览与整理直接由当前 AI 助手完成，不为此额外调用 DeepSeek；规则写盘后可在应用「开发规则」弹窗中查看，git 提交、推送仍须等用户明确口令。

### 页面规则映射表

| pageKey | 页面定位 | 规则文件 |
| --- | --- | --- |
| `ebay-title` | AI跨境（eBay平台，`page='ebay'`）→ AI优化（`activeTab='optimize'`）→ 标题优化（`optimizeMode='title'`） | `docs/dev-rules/ebay-title.md` |
| `ebay-content` | AI跨境（eBay平台，`page='ebay'`）→ AI优化（`activeTab='optimize'`）→ 描述优化（`optimizeMode='content'`） | `docs/dev-rules/ebay-content.md` |
| `ebay-image` | AI跨境（eBay平台，`page='ebay'`）→ AI优化（`activeTab='optimize'`）→ 图片优化（`optimizeMode='image'`） | `docs/dev-rules/ebay-image.md` |
| `ebay-video` | AI跨境（eBay平台，`page='ebay'`）→ AI优化（`activeTab='optimize'`）→ 视频生成（`optimizeMode='video'`） | `docs/dev-rules/ebay-video.md` |
| `ebay-pricing` | AI跨境（eBay平台，`page='ebay'`）→ AI优化（`activeTab='optimize'`）→ 售价设定（`optimizeMode='pricing'`） | `docs/dev-rules/ebay-pricing.md` |
| `ebay-browser` | AI跨境（eBay平台，`page='ebay'`）→ 店铺浏览（`activeTab='browser'`） | `docs/dev-rules/ebay-browser.md` |
| `ebay-local` | AI跨境（eBay平台，`page='ebay'`）→ 本地产品（`activeTab='local'`） | `docs/dev-rules/ebay-local.md` |
| `ebay-premium` | AI跨境（eBay平台，`page='ebay'`）→ 优品仓库（`activeTab='premium'`） | `docs/dev-rules/ebay-premium.md` |
| `ebay-publish` | AI跨境（eBay平台，`page='ebay'`）→ 线上发布（`activeTab='publish'`） | `docs/dev-rules/ebay-publish.md` |
| `ebay-library` | AI跨境（eBay平台，`page='ebay'`）→ 线上产品（`activeTab='library'`） | `docs/dev-rules/ebay-library.md` |
| `collect-home` | 货盘采集 → 栏目首页（`page='ai-collect'`，平台/地区分区入口） | `docs/dev-rules/collect-home.md` |
| `collect-tasks` | 货盘采集 → AI采集（`page='tasks'`，流程子页签「AI采集」） | `docs/dev-rules/collect-tasks.md` |
| `collect-candidates` | 货盘采集 → 采集候选（`page='ozon'`，流程子页签「采集候选」） | `docs/dev-rules/collect-candidates.md` |
| `collect-selection` | 货盘采集 → 优选产品（`page='comparison'`，流程子页签「优选产品」） | `docs/dev-rules/collect-selection.md` |
| `collect-comparison` | 货盘采集 → AI比价（`page='sourcing'`，流程子页签「AI比价」，非 GIGACLOUD 显示） | `docs/dev-rules/collect-comparison.md` |
| `collect-review` | 货盘采集 → 正式入库（`page='review'`，流程子页签「正式入库」） | `docs/dev-rules/collect-review.md` |
| `my-pallet-all` | 我的货盘（`page='ai-hub-my-pallet'`）→ 全部产品（`subTab='全部产品'`，组件内 `hubTab`） | `docs/dev-rules/my-pallet-all.md` |
| `my-pallet-region` | 我的货盘（`page='ai-hub-my-pallet'`）→ 地区货盘（`subTab='地区货盘'`，组件内 `hubTab`） | `docs/dev-rules/my-pallet-region.md` |
| `my-pallet-arriving` | 我的货盘（`page='ai-hub-my-pallet'`）→ 即将到货（`subTab='即将到货'`，组件内 `hubTab`） | `docs/dev-rules/my-pallet-arriving.md` |
| `my-pallet-delisted` | 我的货盘（`page='ai-hub-my-pallet'`）→ 下架产品（`subTab='下架产品'`，组件内 `hubTab`） | `docs/dev-rules/my-pallet-delisted.md` |
| `online-advisor` | AI参谋 → 在线参谋工作台（`page='online-advisor'`，侧栏栏目键 `ai-advisor` 的落地首页） | `docs/dev-rules/online-advisor.md` |
| `system-admin-members` | 系统管理（`page='system-admin'`）→ 成员管理（`subTab='members'`，组件内 `AdminTab`） | `docs/dev-rules/system-admin-members.md` |
| `system-admin-review` | 系统管理（`page='system-admin'`）→ 注册审核（`subTab='review'`，组件内 `AdminTab`） | `docs/dev-rules/system-admin-review.md` |
| `system-admin-crawler` | 系统管理（`page='system-admin'`）→ 文章抓取（`subTab='crawler'`，组件内 `AdminTab`） | `docs/dev-rules/system-admin-crawler.md` |
| `system-admin-org` | 系统管理（`page='system-admin'`）→ 组织信息（`subTab='org'`，组件内 `AdminTab`） | `docs/dev-rules/system-admin-org.md` |
| `collect-eliminated` | 货盘采集 → 淘汰产品（`page='eliminated'`，优选产品/采集候选页入口） | `docs/dev-rules/collect-eliminated.md` |
| `collect-platform-gigacloud` | 货盘采集 → 平台独立规则 → 大健云仓（`page='ai-collect'` 等 7 个货盘页弹窗内下拉选择，`supplyGroup='GIGACLOUD'` 时默认选中；公共规则仍由当前子页决定） | `docs/dev-rules/collect-platform-gigacloud.md` |
| `collect-platform-saleyee` | 货盘采集 → 平台独立规则 → 赛盈（`page='ai-collect'` 等 7 个货盘页弹窗内下拉选择，`supplyGroup='SALEYEE_*'` 即 6 个赛盈地区码归一默认选中） | `docs/dev-rules/collect-platform-saleyee.md` |
| `warehouse-inbound` | 货盘仓库（`page='ai-hub-warehouse'`）→ 入库处理（`subTab='入库处理'`，组件内 `hubTab`） | `docs/dev-rules/warehouse-inbound.md` |
| `warehouse-all` | 货盘仓库（`page='ai-hub-warehouse'`）→ 全部产品（`subTab='全部产品'`，组件内 `hubTab`） | `docs/dev-rules/warehouse-all.md` |
| `warehouse-region` | 货盘仓库（`page='ai-hub-warehouse'`）→ 地区货盘（`subTab='地区货盘'`，组件内 `hubTab`） | `docs/dev-rules/warehouse-region.md` |
| `warehouse-new` | 货盘仓库（`page='ai-hub-warehouse'`）→ 新品速递（`subTab='新品速递'`，组件内 `hubTab`） | `docs/dev-rules/warehouse-new.md` |
| `warehouse-hot` | 货盘仓库（`page='ai-hub-warehouse'`）→ 热销产品（`subTab='热销产品'`，组件内 `hubTab`，未接数据源占位） | `docs/dev-rules/warehouse-hot.md` |
| `warehouse-seasonal` | 货盘仓库（`page='ai-hub-warehouse'`）→ 时节热品（`subTab='时节热品'`，组件内 `hubTab`，未接数据源占位） | `docs/dev-rules/warehouse-seasonal.md` |
| `warehouse-promo` | 货盘仓库（`page='ai-hub-warehouse'`）→ 限时促销（`subTab='限时促销'`，组件内 `hubTab`，未接数据源占位） | `docs/dev-rules/warehouse-promo.md` |
| `warehouse-arriving` | 货盘仓库（`page='ai-hub-warehouse'`）→ 即将到货（`subTab='即将到货'`，组件内 `hubTab`，未接数据源占位） | `docs/dev-rules/warehouse-arriving.md` |
| `warehouse-delisted` | 货盘仓库（`page='ai-hub-warehouse'`）→ 下架产品（`subTab='下架产品'`，组件内 `hubTab`） | `docs/dev-rules/warehouse-delisted.md` |
| `employee-researcher` | AI员工（`page='ai-employee-workspace'`）→ 选品调研员工作台（`position='选品调研员'`，默认内部 tab `home`，不按内部子页签拆规则） | `docs/dev-rules/employee-researcher.md` |
| `employee-listing` | AI员工（`page='ai-employee-listing'`）→ Listing精造师工作台（`position='Listing精造师'`、`initialTab='workbench'`，不按内部子页签拆规则） | `docs/dev-rules/employee-listing.md` |
| `employee-guardian` | AI员工（`page='ai-employee-guardian'`）→ 知识库守卫工作台（`position='知识库守卫'`，默认内部 tab `home`，不按内部子页签拆规则） | `docs/dev-rules/employee-guardian.md` |
| `art-image-studio` | AI美工 → AI生图（`page='image-studio'`，内联组件 `ImageStudio`，权限 `menu.art.studio`） | `docs/dev-rules/art-image-studio.md` |
| `art-realshift` | AI美工 → AI洗图（`page='realshift'`，内联组件 `RealShiftWorkbench`，权限 `menu.art.realshift`） | `docs/dev-rules/art-realshift.md` |
| `video-watch-skill` | AI视频 → Watch Skill 视频解析（`page='ai-video-watch'`，内联组件 `WatchSkillPage`，权限 `menu.video`） | `docs/dev-rules/video-watch-skill.md` |
| `video-resource2skill` | AI视频 → Resource2Skill Skill蒸馏（`page='ai-video-resource'`，内联组件 `Resource2SkillPage`，权限 `menu.video`） | `docs/dev-rules/video-resource2skill.md` |
| `ie-browser` | IE浏览 → 内嵌浏览器（`page='ie-browser'`，组件 `IEBrowserPanel`，侧栏权限 `menu.ie-browser`） | `docs/dev-rules/ie-browser.md` |
| `crossborder-nav-portal` | IE浏览（`page='ie-browser'`）→ 活动页签为砚都跨境导航站（活动网址位于 `http://114.55.149.192/nav` 下时 `IEBrowserPanel` 经 `onDevRuleTabChange` 上报 `subTab='nav-portal'`；独立门户 `crossborder-nav` / `crossborder-nav-server`，完整规则真值源 `crossborder-nav/RULES.md`） | `docs/dev-rules/crossborder-nav-portal.md` |
| `crossborder-home` | AI跨境 → 栏目首页（`page='ai-crossborder'`，7 平台入口卡片，侧栏权限 `menu.crossborder`，不按卡片拆规则） | `docs/dev-rules/crossborder-home.md` |
| `employee-hub` | AI员工 → 员工大全（`page='ai-employee'`，组件 `AIEmployeeHub`，侧栏权限 `menu.employee`，不按部门/内部 tab 拆规则） | `docs/dev-rules/employee-hub.md` |
| `search-collect-home` | 搜索采集 → 栏目首页（`page='ai-search-collect'`，ebay搜索入口卡片，侧栏权限 `menu.search-collect`） | `docs/dev-rules/search-collect-home.md` |
| `search-collect-ebay` | 搜索采集 → ebay搜索（`page='ebay-search-collect'`，`EbayPlatformWorkspace browserOnly workspace='search-collect'`，权限 `menu.search-collect.ebay`，6 个内部子页签共用本篇） | `docs/dev-rules/search-collect-ebay.md` |
| `ai-planet-home` | AI星球 → 栏目首页（`page='ai-planet'`，知识库/CB资讯入口卡片，侧栏权限 `menu.planet`） | `docs/dev-rules/ai-planet-home.md` |
| `ai-hq-home` | AI总部 → 栏目首页（`page='ai-hq'`，15 张管理与服务入口卡片，侧栏权限 `menu.hq`，不按卡片拆规则） | `docs/dev-rules/ai-hq-home.md` |
| `hq-llm-keys` | AI总部 → 大模型API Key（`page='llm-keys'`，组件 `LlmApiKeysPage`，从 `ai-hq` 卡片进入，不按供应商拆规则） | `docs/dev-rules/hq-llm-keys.md` |
| `hq-amazon-data-source` | AI总部 → Amazon 数据源（`page='amazon-data-source'`，组件 `AmazonDataSourcePage`，从 `llm-keys` 页进入） | `docs/dev-rules/hq-amazon-data-source.md` |
| `hq-linduo-mall` | AI总部 → Linduo 模型广场（`page='linduo-mall'`，组件 `LinduoModelMallPage`，28 模型目录与分配/偏好弹窗） | `docs/dev-rules/hq-linduo-mall.md` |
| `hq-bailian-mall` | AI总部 → 百炼模型广场（`page='bailian-mall'`，组件 `BailianModelMallPage`，24 模型静态目录浏览） | `docs/dev-rules/hq-bailian-mall.md` |
| `advisor-sample-library` | AI总部 → 报告样例库（`page='ai-sample-library'`，组件 `SampleLibrary`，权限 `menu.advisor`，A/B/C/D 样例经主进程 `ai-sample-library:list` 异步取正文与 MaxKB 入库守卫） | `docs/dev-rules/advisor-sample-library.md` |
| `ops-knowledge` | AI星球 → 知识库（`page='ops-knowledge'`，组件 `KnowledgeHub`，权限 `menu.planet.ops`） | `docs/dev-rules/ops-knowledge.md` |
| `compliance-knowledge` | AI总部 → 合规知识库（`page='compliance-knowledge'`，组件 `ComplianceKnowledgePage`，权限 `menu.planet.compliance`） | `docs/dev-rules/compliance-knowledge.md` |
| `cb-news` | AI星球 → CB资讯（`page='cb-news'`，当前落 L2732 通用栏目建设占位兜底，侧栏项 `hidden: true`，权限 `menu.cb-news`） | `docs/dev-rules/cb-news.md` |
| `ai-tasks` | AI总部 → AI任务（`page='ai-tasks'`，静态建设占位分支，权限 `menu.tasks`） | `docs/dev-rules/ai-tasks.md` |
| `finance` | AI总部 → AI财务（`page='finance'`，财务成本利润台账空态页，权限 `menu.hq.finance`） | `docs/dev-rules/finance.md` |
| `procurement` | AI财务 → 采购与履约数据库（`page='procurement'`，采购履约空态页，从 `finance` 页「查看采购发货」进入） | `docs/dev-rules/procurement.md` |
| `ai-support` | AI总部 → AI客服（`page='ai-support'`，组件 `AiSupportFramework`，权限 `menu.hq.support`） | `docs/dev-rules/ai-support.md` |
| `feishu` | AI总部 → AI飞书（`page='feishu'`，组件 `FeishuBotPage`，权限 `menu.hq.feishu`） | `docs/dev-rules/feishu.md` |
| `article-crawler` | AI总部 → 文章抓取（`page='article-crawler'`，组件 `ArticleCrawlerPanel`，卡片权限 `menu.hq.crawler`） | `docs/dev-rules/article-crawler.md` |
| `ai-video-home` | AI视频 → 栏目首页（`page='ai-video'`，Watch Skill / Resource2Skill 入口，外层权限 `menu.video`） | `docs/dev-rules/ai-video-home.md` |
| `catalog` | 货盘采集 → 目录管理（`page='catalog'`，组件 `CatalogManager`，从 1688/大健云仓货盘工作台「目录管理」进入） | `docs/dev-rules/catalog.md` |
| `publishing` | AI发布工作台（`page='publishing'`，组件 `PublishingWorkspace`，从入库/采购页「查看AI发布」等入口进入） | `docs/dev-rules/publishing.md` |
| `ebay-cloud-sync` | AI跨境（eBay平台）（`page='ebay'`）→ 跨机云同步总纲（9 个 eBay 业务页同读公共约束，弹窗内下拉切换或 `subTab='cloud-sync'` 映射） | `docs/dev-rules/ebay-cloud-sync.md` |
| `app-global` | APP 全局总规则（左侧栏底部固定「开发规则」入口，仅 `profile?.isOwner` 可见，弹窗 pinned 打开 `app-global`，含跨栏目主链路、云同步、组织权限与密钥、会话浏览器与规则维护关联约束；不绑定具体栏目 `page`） | `docs/dev-rules/app-global.md` |

## 常用校验命令

- 双类型检查：`npx tsc --noEmit && npx tsc -p tsconfig.main.json --noEmit`
- 测试：`npx vitest run`（守卫测试含源码字面串断言，改动 App.tsx 被守表达式时先查相关测试）
- 提交、推送、热更同步（`hot:sync`）与重启均须用户明确口令，不随「执行」自动执行。

## 跨机热更串联与产物校验约束

- **严格串联拉取与热更构建**：跨机同步代码并热更时，`git fetch origin main` 与 `git merge --ff-only origin/main`（或指定目标提交）必须与 `npm run hot:sync` 严格串联，ff-only 失败（分叉、本地未提交改动阻挡等）立即中止，**禁止**在 merge 失败后继续执行 `hot:sync` 把旧 checkout 打成新 `builtAt` 热更包；也不得擅自丢弃或覆盖本机未提交改动。
- **构建后 grep 校验再重启**：`hot:sync` 后必须先在热更目录（`$YANDU_HOT_DIR` 或 `~/yandu-hot`，主进程查 `main-dist/`、渲染层查 `renderer/`）grep 本次目标提交的关键代码字面串确认已进产物，再执行重启；重启后还须核对运行中页面加载路径与日志 `builtAt` 和 `dist/build-stamp.json` 一致，避免加载到另一盘旧热更目录。
