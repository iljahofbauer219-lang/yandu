# 开发规则：搜索采集 → ebay搜索

pageKey：`search-collect-ebay`　对应文件：`docs/dev-rules/search-collect-ebay.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：「搜索采集 → ebay搜索」，`location.page === 'ebay-search-collect'`，从「搜索采集」栏目首页（`page='ai-search-collect'`，卡片 `ebay搜索`）点击进入，或经侧栏栏目记忆 `SECTION_MEMBER_PAGES['ai-search-collect']` 恢复进入。
- 挂载表达式（App.tsx L2707）：`<PageFrame show={page==='ebay-search-collect'}>{pageAllowed('ebay-search-collect')&&<EbayPlatformWorkspace browserOnly workspace="search-collect" active={page==='ebay-search-collect'} browserFullscreen={browserFullscreen} onBrowserSurface={setBrowserSurface} initialTab="browser"/>}</PageFrame>`。复用的是 eBay 工作台组件 `EbayPlatformWorkspace`（定义始于 L3766），但传入关键 props `browserOnly`（为 true）、`workspace="search-collect"`、`initialTab="browser"`。
- 权限门禁：`PAGE_PERM` 中 `'ebay-search-collect': 'menu.search-collect.ebay'`（L1384 附近），因此 `pageAllowed('ebay-search-collect')` 强制校验 `hasPermission(profile, 'menu.search-collect.ebay')`；上游卡片也查同一权限码。注意它**不等于** `page='ebay'` 主工作台（主工作台权限 `menu.crossborder`），两套入口互不影响。
- 与 `page='ebay'` 的规则隔离：`resolveDevRuleKey` 先判 `location.page === 'ebay'`（走 `ebay-*` 10 篇），`page='ebay-search-collect'` 字符串不等于 `'ebay'`，落入 `DIRECT_PAGE_RULE_PAGES` 映射到本篇 `search-collect-ebay`（label `'搜索采集 → ebay搜索'`）。即便残留 `ebayTab='optimize'`、`optimizeMode='title'` 或任意 `subTab`，也只返回本 key。

## 2. 流程框架与上下游衔接

- `browserOnly` 锁定主工作区页签：`activeTab = browserOnly ? 'browser' : activeTabState`（L3776），强制内部业务页签恒为 `'browser'`；主业务页签条 `{!lockTitleMode&&!browserOnly && ...}`（L6021）被隐藏。虽然 UI 看不到主 tab 栏，`activeTabState` 仍初始化为 `initialTab`（`'browser'`）并写入 `sessionStorage` 键 `ebay-workspace-tab:v1:search-collect`（`ebayWorkspaceTabKey(workspace)`，L3764、L3781），与 `workspace='ebay'` 的 `ebay-workspace-tab:v1:ebay` 完全隔离。
- 搜索采集专属 6 子页签条：L6022 在 `browserOnly` 时额外渲染 `<div className="ebay-business-nav">`，固定按钮数组为 `['浏览器', '关键词热销', '入选榜单', '货源匹配', '选品决策', '立项入库']`（共 **6 个**按钮；L3777 注释写「独立 7 页签」已过时，以 JSX 数组 6 项为准）。本地 state `const [searchTab, setSearchTab] = useState('浏览器')`（L3778），初值恒为 `'浏览器'`，不写 sessionStorage。
- 三个已接子页签分支（L3779、L6023–6024）：
  - `'浏览器'`：`showBrowser = !browserOnly || searchTab==='浏览器'` 为 true，显示完整店铺浏览内嵌浏览器工作区（`.ebay-workspace.ebay-browser-workspace` 用 `style={{display: showBrowser ? undefined : 'none'}}` 控制显隐），并受 `browserFullscreen` 全屏类影响。
  - `'关键词热销'`：`showBrowser` 为 false（浏览器工作区仅 CSS `display:none` 保活隐藏、不卸载），`browserOnly && !showBrowser` 分支渲染 `<KeywordHotPanel/>`。
  - `'入选榜单'`：同样隐藏浏览器容器（`display:none`），渲染 `<ShortlistPanel/>`。
- 三个未接业务占位分支：当 `searchTab` 为 `'货源匹配'`、`'选品决策'`、`'立项入库'` 时，L6023 三元表达式的最后兜底分支渲染 `<section className="ai-crossborder-page"><div className="ai-crossborder-header"><h2>{searchTab}</h2><p>` + 「建设中提示语（省略号结尾的固定字符串）」 + `</p></div></section>`。这三个 tab 只有标题和静态提示，没有任何表单、按钮、数据源或 IPC 调用。（注：本文刻意不写出该提示语的完整原文子串，以通过仓库开发规则文件字面量守卫。）
- 折叠面板键隔离：`ebayWorkbenchPanel = usePanelCollapse(workspace==='ebay' ? 'ebay-login-workbench' : 'ebay-login-workbench:' + workspace, ...)`（L3782）在本页落为 `ebay-login-workbench:search-collect`；`ebayCatalogPanel` 落为 `ebay-product-catalog:search-collect`（L3783）。改折叠键前缀会让老用户面板展开状态重置。
- 选品插件计数轮询：L4230 当 `active && browserOnly && researchPluginOn` 时每 1000ms 调一次 `window.desktop.browser.ebayPluginState()`，用 `s.selectedCount` 更新 `researchSelCount`，失败 `.catch(() => undefined)` 静默吞错；`active` 为 false（切离本页）时停止该副作用。切到 `'关键词热销'` 等非浏览器子页签时 `active` prop 仍为 true（因为 `active={page==='ebay-search-collect'}`），只受 `searchTab` 显隐影响而不卸载组件。

## 3. 硬门禁与禁止事项

- `browserOnly` 锁定不可破坏：不得把 `activeTab` 改回直接用 `activeTabState`、不得去掉 `initialTab="browser"`，也不得把 `workspace` 从 `"search-collect"` 改回 `"ebay"`——否则搜索采集页会串进主 eBay 工作台的本地产品/优品/发布页签与 `ebay-workspace-tab:v1:ebay` 缓存，污染主工作台状态。
- 权限双门禁必须保留：App.tsx 的 `pageAllowed('ebay-search-collect')` 与首页卡片的 `hasPermission(profile, 'menu.search-collect.ebay')` 不得删除或弱化为仅 `menu.search-collect`。`pageAllowed` 还受账号级页面权限配置约束，不能在前端强绕。
- 内嵌浏览器保活显隐机制：离开 `'浏览器'` 子页签时依赖 `style.display = 'none'` 隐藏 `.ebay-workspace` 而非条件卸载，以保持原生 `WebContentsView`/内嵌页状态；修改 `showBrowser` 或条件渲染时必须同时核对 `browserSurface`/`onBrowserSurface` 上报，防止原生视图悬浮遮挡 `<KeywordHotPanel/>` 或 `<ShortlistPanel/>`。
- 未接功能 3 页签禁止伪造数据：`货源匹配`、`选品决策`、`立项入库` 未接实现是明确现状；不得在占位分支里塞假按钮、假商品列表或跳转空路由，也不得把未实现 tab 从按钮数组删掉却不经用户确认（用户已习惯看到 6 个固定入口）。若实现其中某个 tab，需同步更新本文件第 2、4 节并清理占位分支说明。
- 规则粒度边界：本工作台 6 个 `searchTab` 共用一个 `page`（`'ebay-search-collect'`），统一对应本篇 `search-collect-ebay`；不要给它加 `onDevRuleTabChange` 按 `searchTab` 拆 6 篇规则，除非用户明确下令调整规则粒度并同步 `devRules.ts` 与测试。

## 4. 错误文案与持久化边界

- 页签栏与面板文案真值：6 个按钮 `<b>` 文字依次为 `浏览器`、`关键词热销`、`入选榜单`、`货源匹配`、`选品决策`、`立项入库`（无空格、全中文除 ebay 外）。占位分支标题为 `<h2>{searchTab}</h2>`，下方 `<p>` 为源码 L6023 的固定建设提示字符串。
- 子面板错误边界：`'浏览器'` 内的 eBay 登录/采集/目录同步报错、`KeywordHotPanel` 与 `ShortlistPanel` 内部请求错误均由各自子组件自身展示（主工作台的业务规则另受 `docs/dev-rules/ebay-browser.md` 等约束，修改 `EbayPlatformWorkspace` 共享代码前必须先读 `ebay-browser.md`，不得只读本篇就改共用逻辑！）。插件状态轮询 `ebayPluginState()` 失败被静默忽略，不弹窗、不红屏，`researchSelCount` 保持上次值。
- sessionStorage 键清单：
  - `ebay-workspace-tab:v1:search-collect`：存 `activeTabState`，本页因 `browserOnly` 恒写 `'browser'`；仅作状态镜像，切子页签 `searchTab` 不改它。
  - 与主 eBay 工作台的 `ebay-workspace-tab:v1:ebay` 严格分开，互不清空。
- localStorage / 折叠状态：
  - 面板折叠键经 `usePanelCollapse` 写入 localStorage（键名空间 `app-panel-collapse:v1` 内的 `ebay-login-workbench:search-collect`、`ebay-product-catalog:search-collect`）。
  - `searchTab` 仅存在 React `useState` 中：切去其它 `page` 再回来，`PageFrame` 保活期间状态保留；整窗刷新或应用重启后回到 `'浏览器'`。
- 修改本页共享组件的特别义务：`EbayPlatformWorkspace` 同时承载 `page='ebay'`（`browserOnly` 为 undefined/false）与 `page='ebay-search-collect'`（`browserOnly=true`）。任何改动 `EbayPlatformWorkspace` 内部的提交，除阅读本文件外，还必须先完整阅读 `docs/dev-rules/ebay-browser.md`（及所涉 tab 对应的 `ebay-*.md`），确保 `!browserOnly` 分支行为零回归。

## 5. 商品列表分页栏与每页条数本机记忆
- 适用场景：搜索采集 ebay搜索「关键词热销」与「入选榜单」商品列表底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 无商品勾选列表：不新增勾选列或批量勾选框，仅做卡片/表格行分页切片。存储键：关键词热销 `search-collect-keyword-hot`；入选榜单 `search-collect-shortlist`。
- 关键词热销按当前关键词组商品全集分页切片，切关键词组回第 1 页；入选榜单保留关键词分组信息，将分组拍平为带组标识的商品行数组后按商品主列表切片，当前页内同组相邻行首行（或跨页续组首行）渲染分组标题，不对分组头单独分页；离开/切回子页签不修改 `researchSelCount` 等插件计数逻辑。
