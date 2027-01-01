# 开发规则：AI跨境 → 栏目首页

pageKey：`crossborder-home`　对应文件：`docs/dev-rules/crossborder-home.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

1. **页面入口与路由**：「AI跨境」栏目首页，`location.page === 'ai-crossborder'`，渲染 `src/renderer/App.tsx` 顶栏内容区内的内联区块（L2709–2731），DOM 根节点为 `<section className="ai-crossborder-page">`，标题 `<h2>AI跨境</h2>`、副标 `<p>7大跨境电商平台智能运营中心</p>`。
2. **挂载与防重复**：L2709 条件为 `page==='ai-crossborder'&&canMenu('menu.crossborder')`；L2732 通用栏目 IIFE 开头显式写了 `if(page==='ai-crossborder')return null`，防止兜底分支重复渲染本页。因此本页不渲染 IIFE 里的其它卡片组，也不显示通用兜底占位提示。
3. **侧栏入口与栏目记忆**：左侧导航 `aiModuleNav` 第 6 项 `{ page: 'ai-crossborder', label: 'AI跨境', perm: 'menu.crossborder' }`（L128，无 `hidden`，菜单权限 `menu.crossborder`）。`src/renderer/sectionMemory.ts` 中 `SECTION_HOME_PAGES['ai-crossborder'] = 'ai-crossborder'`、`SECTION_MEMBER_PAGES['ai-crossborder'] = ['ai-crossborder', 'ebay']`；点侧栏「AI跨境」走 `resolveSectionTarget`，若上次停留在 `ebay` 且仍过 `pageAllowed('ebay')`，直接回 `ebay` 而非本栏目首页。
4. **规则解析口径**：pageKey `crossborder-home` 在 `DIRECT_PAGE_RULE_PAGES` 中纯按 `location.page === 'ai-crossborder'` 映射，`label` 为 `'AI跨境 → 栏目首页'`；不拆卡片内部状态，不读 `subTab`、`ebayTab`、`optimizeMode`。切到 `page='ebay'` 后由 `ebay-*` 10 篇规则接管，与本篇互斥。

## 2. 流程框架与上下游衔接

```mermaid
flowchart LR
  A["点击侧栏AI跨境"] --> B{"栏目记忆判断"}
  B -->|上次停留ebay且过权限| C["直接进入ebay"]
  B -->|无有效记忆| D["落地栏目首页"]
  D --> E{"canMenu权限校验"}
  E -->|通过| F["展示7张平台卡片"]
  F -->|点击eBay卡| G["先设browser再跳转"]
  F -->|其余6卡| H["未接入即将上线"]
```

1. **平台卡片矩阵**：L2712–2719 固定 7 项，顺序不可随意调换：`Amazon`（`#FF9900`）、`eBay`（`#E53238`，四色字母内联 SVG）、`Ozon`（`#005BFF`）、`Temu`（`#FB7701`）、`TikTok`（`#010101` 配 `#25F4EE`/`#FE2C55` 重影）、`eMAG`（`#D91E2E`）、`Lazada`（`#0F146D`），容器为 `.ai-crossborder-grid`。
2. **唯一已接通跳转**：`.map` 内 `const target = platform.name === 'eBay' ? ('ebay' as AppPage) : undefined`（L2722）。仅 eBay 卡片带 `clickable` class、`onClick` 执行 `setEbayEntryTab('browser'); setPage(target)`（L2723），并把底部 `<em>` 渲染为 `<em className="ready">进入平台</em>`。
3. **eBay 落地页签语义**：`setEbayEntryTab('browser')` 使 `page='ebay'` 的 `EbayPlatformWorkspace` 以 `initialTab='browser'` 挂载或切到「店铺浏览」页签（对应规则 `ebay-browser`），不是 AI优化（`optimize`），也不会直接进入「线上产品」或「本地产品」。
4. **其余 6 平台未接入**：Amazon、Ozon、Temu、TikTok、eMAG、Lazada 当前 `target` 为 `undefined`、无 `clickable` class、无 `onClick`，底部 `<em>` 无 `ready` class 且文案为 `即将上线`（L2727）；`platform.sub` 均为空串，故不渲染 `<small>` 副标。
5. **权限双重判定**：外层区块已由 `canMenu('menu.crossborder')` 把关，L2721 内层还写了 `if(platform.name==='eBay'&&!canMenu('menu.crossborder'))return null`——这是针对单卡的历史冗余判断，不是 eBay 独立权限码；eBay 卡片本身不额外查 `menu.crossborder.ebay` 之类的子码，进入 `page='ebay'` 后才走 `EbayPlatformWorkspace` 内部各页签权限与登录门禁。
6. **与采集栏目并列**：本页是跨境销售平台运营入口（目前只通向 eBay 店铺运营工作台），与「货盘采集」（`ai-collect`）和「搜索采集」（`ai-search-collect`）是并列侧栏栏目，不要在本页卡片 `onClick` 里改跳采集页。
7. **跨平台主链路预留与本期范围**：全 APP 统一产品主链路「货盘采集 → 货盘仓库（入库处理人工确认入正式仓）→ 我的货盘（成员独享）→ 各跨境平台选品/本地产品 → AI优化 → 优品仓库 → 线上发布/线上产品」本期**先完整打通 eBay**（落点经我的货盘点「送eBay」直接进现有「本地产品」页签，不新增选品子页签）。Amazon、Ozon、Temu、TikTok、eMAG、Lazada 其余 6 个平台只在规则层预留同一总框架，本期不硬接工作台、不新增跳转分支，继续保持第 2、4 条的 `target=undefined` 与「即将上线」现状。

## 3. 硬门禁与禁止事项

1. **栏目权限门禁**：渲染条件必须保留 `canMenu('menu.crossborder')`。成员无 `menu.crossborder` 时本页区块与侧栏按钮均不显示；L2732 通用 IIFE 的 `canMenu(current.perm)` 也是同一权限码，不得绕过。
2. **未接入禁伪装可用**：不得在未实现 Amazon/Ozon/Temu/TikTok/eMAG/Lazada 真实工作台或明确落地路由的情况下，给它们补 `setPage` 跳转、去掉「即将上线」字样或加 `ready` class；尤其禁止跳到空白 `page`（主内容区无对应渲染分支即白屏）。新增平台入口必须由用户明确确认目标路由、权限码与承载组件后再改。
3. **eBay 入口落地顺序**：`onClick` 必须先 `setEbayEntryTab('browser')` 再 `setPage('ebay')`，保持落「店铺浏览」既定路径；不得擅自改成只写 `setPage('ebay')` 而不设 `ebayEntryTab`（那样会受上一次 `ebay` 会话页签残留影响，落到 `optimize` 等其它 tab）。
4. **图标与样式边界**：平台字标使用当前内联 SVG（eBay 四色 `<tspan>` 等），遵循品牌色 `logo` 背景 `${color}14`、边框 `${color}30`；不得换成外部失效图片链接或纯文字字母占位图（须符合仓库真实可辨图标素材规范）。样式复用 `ai-crossborder-page` / `ai-crossborder-grid` / `ai-crossborder-card` 体系，不另造全局类名污染其它栏目。
5. **规则映射边界**：不要把 `crossborder-home` 加进 `COLLECT_PAGE_RULE_PAGES` 或 `EBAY_TAB_RULE_PAGES`，也不要让 `location.page === 'ebay'` 分支返回本篇；`page='ebay'` 始终只映射 10 篇 `ebay-*` 规则。

## 4. 错误文案与持久化边界

1. **固定文案真值表**：标题 `AI跨境`、副标 `7大跨境电商平台智能运营中心`；已接入卡右下/底部标签为 `进入平台`（class `ready`），未接入卡标签为 `即将上线`。本页没有 `loading`、错误横幅、`[role="alert"]` 或异步请求态，因为 L2709–2731 不发任何网络/IPC 请求。
2. **权限不足表现**：无 `menu.crossborder` 用户直接访问或残留 `page='ai-crossborder'` 时，L2709 条件为假、L2732 IIFE 也返回 `null`，主内容区不渲染本页卡片且不显示报错弹窗；应用层另有 `pageAllowed`/路由回退逻辑处理越权页。
3. **本区块零存储写入**：本页区块本身**不写任何 localStorage / sessionStorage 键**，7 张卡片顺序与文案全部来自代码常量。相关存储有两处但都不在本区块代码内：①栏目记忆由 `sectionMemory` 维护（记住侧栏栏目最近所在成员页，如 `ai-crossborder` ↔ `ebay`）；②`setEbayEntryTab('browser')` 写入 App 的 `ebayEntryTab` state，`EbayPlatformWorkspace` 另用 `sessionStorage` 键 `ebay-workspace-tab:v1:ebay` 记忆工作台内部页签（`initialTab` 显式传入时优先于该缓存）。
4. **修改与提交边界**：修改本区块代码前必须先完整阅读本文件；若要把某个「即将上线」平台正式接通或调整 eBay 落地 tab，属于流程变更，需用户确认后同步更新本规则对应条款；git 提交、推送与 `hot:sync` 仍须等用户明确口令。
