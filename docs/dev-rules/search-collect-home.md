# 开发规则：搜索采集 → 栏目首页

pageKey：`search-collect-home`　对应文件：`docs/dev-rules/search-collect-home.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：「搜索采集」栏目首页，`location.page === 'ai-search-collect'`，在 `src/renderer/App.tsx` L2732 通用栏目 IIFE 内通过 `if(page==='ai-search-collect') return (...)` 分支内联渲染，不在独立子组件文件中。
- 外层门禁链：L2732 IIFE 在最前独立的 `dashboard` 分支（仅匹配 `page==='dashboard'`）之后依次执行 `const current = aiModuleNav.find(item => item.page === page); if(!current) return null; if(!canMenu(current.perm)) return null;`。由于 `'ai-search-collect'` 在 `aiModuleNav` 中的定义是 `{ page: 'ai-search-collect', label: '搜索采集', icon: 'ai-search-collect', perm: 'menu.search-collect' }`（L125，无 `hidden`），进入本分支必须先过侧栏栏目权限 `canMenu('menu.search-collect')`。
- DOM 结构与卡片：外层 `<section className="ai-crossborder-page">`（复用 AI跨境卡片页的 CSS 类，属刻意复用而非路由混同），头部 `<h2>搜索采集</h2>` + `<p>在平台站内搜索商品，发现潜在货源</p>`，卡片容器 `<div className="ai-crossborder-entries">`（注意：这里用 `ai-crossborder-entries` 弹性容器，不是 `ai-crossborder-grid`）。
- 唯一卡片「ebay搜索」：被 `hasPermission(profile, 'menu.search-collect.ebay')` 条件包裹，`className="ai-crossborder-card clickable"`，`onClick={() => setPage('ebay-search-collect')}`，内部为四色 eBay 内联 SVG（`#E53238` e、`#0064D2` b、`#F5AF02` a、`#86B817 y`）+ `<b>ebay搜索</b>` + `<em className="ready">进入</em>`。
- 侧栏与栏目记忆：侧栏标签为「搜索采集」（权限 `menu.search-collect`）。`src/renderer/sectionMemory.ts` 中 `SECTION_HOME_PAGES['ai-search-collect'] = 'ai-search-collect'`，`SECTION_MEMBER_PAGES['ai-search-collect'] = ['ai-search-collect', 'ebay-search-collect']`：用户上次已进入 `ebay-search-collect` 且仍允许访问时，再点侧栏「搜索采集」会直接回到 `ebay-search-collect`，而非本首页。
- 规则解析：pageKey `search-collect-home` 在 `DIRECT_PAGE_RULE_PAGES` 映射 `'ai-search-collect'`，纯按 `page` 命中，不受残留 `subTab`、`ebayTab`、`optimizeMode` 影响；下游页 `ebay-search-collect` 对应另一篇 `search-collect-ebay`。

## 2. 流程框架与上下游衔接

- 标准进入流程：侧栏点击「搜索采集」→ `resolveSectionTarget('ai-search-collect', memory, pageAllowed)` 在无有效成员记忆时落到 `'ai-search-collect'` → L2732 IIFE 校验 `canMenu('menu.search-collect')` → 渲染标题与「ebay搜索」卡 → 用户点击卡片 `setPage('ebay-search-collect')`。
- 下游页挂载事实：目标页 `page='ebay-search-collect'` 在 App.tsx L2707 挂载 `<EbayPlatformWorkspace browserOnly workspace="search-collect" active={page==='ebay-search-collect'} browserFullscreen={browserFullscreen} onBrowserSurface={setBrowserSurface} initialTab="browser"/>`，外层包 `<PageFrame show={page==='ebay-search-collect'}>` 与 `pageAllowed('ebay-search-collect')`。
- 两级权限串联：首页可见需 `menu.search-collect`；卡片可见需 `menu.search-collect.ebay`；下游 `ebay-search-collect` 还在 `PAGE_PERM` 中登记了 `'ebay-search-collect': 'menu.search-collect.ebay'`，因此 `pageAllowed('ebay-search-collect')` 与 `pageReachable` 都会再核一次该子权限码。只给 `menu.search-collect` 而不给 `menu.search-collect.ebay` 的成员能看到本栏目首页，但看不到任何卡片。
- 顶部按钮文案注意：本卡片按钮文字是 `进入`（`<em className="ready">进入</em>`），而 `ai-crossborder` 首页 eBay 卡是 `进入平台`，二者不要混写。卡片 `<b>` 文字是小写开头的 `ebay搜索`（非 `eBay 搜索`）。
- 与「货盘采集」栏目边界：`ai-search-collect` 是「站内搜索选品」入口，`ai-collect` 是「货盘平台/地区采集」入口（`collect-home` 规则）；两者侧栏权限码不同（`menu.search-collect` vs `menu.collect`），不得互相替代或共用跳转目标。

## 3. 硬门禁与禁止事项

- 双权限码各司其职：不得把卡片上的 `hasPermission(profile, 'menu.search-collect.ebay')` 删掉（删了无子权限成员会看到卡片但点进去被 `pageAllowed` 拦住或空白），也不得把外层 `menu.search-collect` 改成 `menu.search-collect.ebay`（会导致仅有栏目权限的用户连首页标题都看不到）。
- 不虚构其它搜索引擎卡片：当前本页只有 eBay 一个已接通入口；禁止自行添加 Amazon、1688、Ozon 等卡片并指向未实现路由（如 `ozon-search`、`supply-search` 等未挂载 page 或空页）。若要扩平台，须先确认目标 `AppPage` 在 App.tsx 有真实渲染挂载分支并配置权限码。
- `aiModuleNav` 锚点保护：L2732 IIFE 依赖 `aiModuleNav.find(item => item.page === page)` 找到条目并读取 `item.perm`；不得从 `aiModuleNav` 删除 `ai-search-collect` 项（会导致 IIFE 首行 `!current` 直接 `return null`，整页空白）。`hidden: true` 会隐藏侧栏按钮但保留 IIFE 内 `current` 查找，改动 `hidden` 需评估侧栏入口可达性。
- 样式与图标边界：保留 `ai-crossborder-page` / `ai-crossborder-header` / `ai-crossborder-entries` 类名与 eBay 四色内联 SVG，不得换用外链图标或字母占位块。`ebay` 品牌色 `<tspan>` 顺序与颜色值保持现状。
- 规则映射边界：`search-collect-home` 只绑 `page='ai-search-collect'`，不绑 `ebay-search-collect`，也不因内部 `searchTab`（浏览器/关键词热销等）拆新规则文件。

## 4. 错误文案与持久化边界

- 页面文案真值表：标题 `搜索采集`、副标 `在平台站内搜索商品，发现潜在货源`、唯一卡片名 `ebay搜索`、按钮文案 `进入`。卡片无 `<small>` 副标行。
- 异常与空态表现：本分支为纯同步 JSX，不发请求、不调用 `window.desktop`，无 loading 文案、无错误提示条、无 alert。当 `menu.search-collect` 通过但 `menu.search-collect.ebay` 缺失时，页面表现为「只有标题和副标、卡片区域 `.ai-crossborder-entries` 为空」，这是权限裁剪的正常结果，不是加载失败——不要在 UI 上把空 `.ai-crossborder-entries` 当成 bug 去兜底显示未授权卡片。
- 持久化边界：本首页组件本身不读写 localStorage 或 sessionStorage。仅有的外部状态影响是：①`sectionMemory` 记录侧栏「搜索采集」栏目上次停留的 `page`（`ai-search-collect` 或 `ebay-search-collect`），决定下次点侧栏落点；②`App.tsx` 的 `page` 变化经 `sessionStorage` 键 `yd:last-page` 记录最后访问页（重启后 `!pageReachable` 检查通过才恢复）。
- 维护约定：本页规则文件与 `search-collect-ebay.md` 分工明确——首页卡片增删、栏目门禁、跳转目标改本文件；搜索工作台内 6 个子页签与内嵌浏览器行为改 `search-collect-ebay.md`。规则修改须用户确认，提交推送等口令。
