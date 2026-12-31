# 开发规则：AI发布工作台

pageKey：`publishing`　对应文件：`docs/dev-rules/publishing.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：独立的「AI发布工作台」页面，`location.page === 'publishing'`，label 为 **`AI发布工作台`**（注意 label **没有** `AI总部 → ` 或 `货盘采集 → ` 前缀，`AGENTS.md` 映射表定位列与测试断言都逐字要求 `AI发布工作台`）。规则键 `publishing`（`src/shared/devRules.ts` `DIRECT_PAGE_RULE_PAGES.publishing = 'publishing'`，优先于 `subTab`/`ebayTab`/`optimizeMode`）。
- 当前性质：**本地安全测试模式的模拟发布工作台**（不是已接通 Ozon/Amazon/eBay 官方刊登 API 的正式上架器）。页面明确标注 `安全测试模式`，「模拟发布」只做 5 项本地字段非空检查并改写本地 SQLite 草稿状态，「生成草稿」只把本地 SQLite 状态改成 `SELLER_DRAFT`，「提交审核」按钮永久 `disabled`。全链路**不向任何外部电商平台发送商品数据**。
- 挂载锚点（`src/renderer/App.tsx` L2881 逐字）：
  `{alive('publishing')&&<PageFrame show={page==='publishing'}>{ <PublishingWorkspace products={warehouseProducts} onInventory={()=>setPage('review')} onCreateImage={(item,selection)=>{setImageMarketplaceSelection(selection);setImageProduct(item);setPage('image-studio')}} />}</PageFrame>}`
  - 组件定义：`PublishingWorkspace` **内联定义于 `App.tsx` L2947–2987**（不存在独立 `PublishingWorkspace.tsx` 文件），签名（L2947）：
    `{ products, onInventory, onCreateImage }: { products: SupplyWarehouseProduct[]; onInventory: () => void; onCreateImage:(product:SupplyWarehouseProduct,selection:MarketplaceSelectionProduct)=>void }`
  - 三个 props 实际用途（重要）：
    - `products`：直接传 App 的全局正式供应仓列表 **`warehouseProducts`**（不按 `activeWarehouse` 过滤、不分 1688/大健云仓子集，也不传采购单数据）。
    - `onInventory`：App 传了 `()=>setPage('review')`，但**在 `PublishingWorkspace` 函数体内从未被调用**（除 L2947 签名解构与类型声明外，函数体引用次数为 **0**）——这是一个**已接线但未使用的 prop**，本页**没有任何按钮触发 `onInventory` 回 `review` 页**。若日后要加「返回正式入库」按钮，可直接复用此 prop，勿重复传新回调。
    - `onCreateImage`：App 传 `(item, selection) => { setImageMarketplaceSelection(selection); setImageProduct(item); setPage('image-studio') }` —— 同步设置 App 根 state `imageMarketplaceSelection`（L1627 `useState<MarketplaceSelectionProduct | null>(null)`）与 `imageProduct` 后跳转 `image-studio` 页。
  - L2881 内层 **不包 `pageAllowed('publishing')`**（直接 `{ <PublishingWorkspace ... />}`）。本页不在 `aiModuleNav`（L122–136）→ L2732 通用栏目 IIFE `!current` 返回 `null`，不会重复渲染兜底段。
  - 内部子组件均内联在 `App.tsx` 紧邻位置：`PlatformSelectionLibrary`（L2989–2992）、`PlatformMediaQueue`（L2994–2996）、`PublishSimplePanel`（L2998）。
- 权限门禁精确口径：
  - `'publishing'` **不在 `PAGE_PERM`**（`App.tsx` L1383–1406）→ `pageAllowed('publishing')` **恒为 `true`**。
  - 不在 `aiModuleNav` → `pageReachable('publishing')` **也恒为 `true`**；L2881 无 `pageAllowed` 包裹，`PublishingWorkspace` 内部也不调 `useSession()` 或 `hasPermission` 检查权限。
  - 主进程相关 6 个 IPC handler（`src/main/main.ts` L3762–3770）**全部没有任何权限码 / session / 登录态 / 组织鉴权**，直接调 `database?.`。
  - **跳转目标 `image-studio` 的权限陷阱**：`PublishingWorkspace` 的「AI做图 / AI洗图 / 进入AI做图 / 进入AI洗图」按钮点击时**不检查** `menu.art.studio`，直接 `setPage('image-studio')`；而 `image-studio` 挂载点（L2879）内层包了 **`pageAllowed('image-studio')`**（`PAGE_PERM['image-studio'] = 'menu.art.studio'`）。所以**没有 `menu.art.studio` 权限的用户从本页点「AI做图」会跳进一个空白 `<PageFrame>`**（`alive('image-studio')` 为 true 但 `ImageStudio` 不渲染，`imageProduct` 和 `imageMarketplaceSelection` 已被改写，却看不到界面和返回按钮），只能点侧栏其它模块离开。
- 保活结构与状态保留（纠正直觉：本页是保活页！）：
  - `'publishing'` **在 `KEEP_ALIVE_PAGES` 中**（`src/renderer/pageKeepAlive.ts` L12：`'image-studio', 'realshift', 'publishing', ...`；受 `pageKeepAlive.test.ts` 字面守卫约束）。
  - `alive('publishing')`（`App.tsx` L1428–1430）一旦 true 恒 true；`<PageFrame show={page==='publishing'}>`（`PageFrame.tsx`）切走仅 `display:none` 隐藏并向下传 `PageVisibilityContext`。
  - **组件不卸载，因此本地 state 全部跨页保留**：`platform`（停在哪个平台 tab）、`section`（停在哪个子工作区 tab）、`query`、`status`（状态筛选，例如停在了 `FAILED`）、`platformSelections`、`items`、`audits`、`stores` 在切走再回来后**都保持原样**，不会重置回 `OZON`/`SELECTION`/`ALL`。
  - **保活带来的数据陈旧问题**：`PublishingWorkspace` 不接收 `active` prop，也不消费 `PageVisibilityContext`；拉取选品库和草稿/审计的 `useEffect` **依赖数组只有 `[platform]`（L2963）**——切到 `procurement`/`review` 再切回本页时 `platform` 没变，effect **不会重跑**。因此在外面新入库了商品、在别处改了平台选品或换了 `warehouseProducts` 时，`warehouseProducts` prop 虽是新的（左栏产品列表会更新），但右侧「已选商品」（`platformSelections`）、发布草稿列表（`items`）和审计记录（`audits`）仍是上次缓存的旧数组，除非切换一次平台 tab 再切回、或执行一次导入/校验/同步操作触发 `reloadPublishData` 才会刷新（`platformSelections` 只有切 `platform` 才会重拉，导入只增本地 prepend）。修改本页数据刷新逻辑时须把「保活切回刷新」纳入考量，且不得破坏 `[platform]` 切换隔离语义。
- 内部 state 完整清单（L2948–2955）：
  - `platform`（`MarketplacePlatformCode`，初值 `'OZON'`）、`section`（`PublishSection`，初值 `'SELECTION'`）、`platformSelections`（`MarketplaceSelectionProduct[]`，初值 `[]`）、`query`（`''`）、`status`（`'ALL' | MarketplacePublishStatus`，初值 `'ALL'`）。
  - `stores`（`LocalPublishStore[]`，惰性初始化 `() => { try { return JSON.parse(localStorage.getItem('ozon-publish-stores') || '[]') } catch { return [] } }` —— 只在组件首次挂载时读一次 `localStorage`）。
  - `items`（`MarketplacePublishDraft[]`，`[]`）、`audits`（`MarketplacePublishAudit[]`，`[]`）。

## 2. 流程框架与上下游衔接

- 上游入口（按当前源码事实精确列出，`AGENTS.md` 写「从入库/采购页『查看AI发布』等入口进入」，需注意实际源码分布）：
  1. **`procurement` 页（采购与履约数据库）的 `查看AI发布` 按钮**——**当前源码中唯一文案为「查看AI发布」的 UI 按钮**（全仓 `setPage('publishing')` 显式调用只有 L2882 这一处上游直达 + L2879 图片页回流 + L2881 本页内部回调跳转）：
     - 位置：`App.tsx` L2882 `<section className="content-page">` 里的 `<EmptyState title="暂无采购发货任务" ... action="查看AI发布" onAction={()=>setPage('publishing')} />`。
     - 链路：`finance`（`menu.hq.finance` 门禁）→「查看采购发货」→ `procurement`（无权限门禁）→「查看AI发布」→ `publishing`。交叉引用：`docs/dev-rules/procurement.md`（规则键 `procurement`）与 `docs/dev-rules/finance.md`（规则键 `finance`）。
  2. **`image-studio`（AI生图）页的库存/返回回调回流**：
     - `App.tsx` L2879：`<ImageStudio product={imageProduct} marketplaceSelection={imageMarketplaceSelection} onOpenInventory={()=>setPage(imageMarketplaceSelection?'publishing':'review')} />`（外层 `pageAllowed('image-studio')` 即 `menu.art.studio`）。
     - 只要 `imageMarketplaceSelection` 非 null（从本页点「AI做图/AI洗图」跳转前已被 `onCreateImage` 设为非空 selection 对象），在 `ImageStudio` 内触发 `onOpenInventory` 就回 **`publishing`**；若 `imageMarketplaceSelection` 为 null（例如从其它入口直接进 `image-studio`），同一回调去的是 **`review`** 而不是本页。
     - 交叉引用：`docs/dev-rules/art-image-studio.md`（规则键 `art-image-studio`）。注意 `ImageStudio` 内触发 `onOpenInventory` 的具体按钮文案属于 `art-image-studio` 规则范围，不在本页 DOM 内。
  3. **`review`（正式入库）页现状勘误**：当前源码中 `review` 页（L2865 `CatalogWorkspace` / `SupplyWarehouseWorkspace`）**没有 `setPage('publishing')` 的按钮，也没有文案为「查看AI发布」的入口按钮**——`review` 与本页的连接是单向的：本页内部回调 `onInventory`（虽未被调用）指向 `review`，以及 `onOpenInventory` 在 `imageMarketplaceSelection` 为空时去 `review`。不要在文档或测试中声称点击 `review` 页某个「查看AI发布」按钮能进入本页（那个按钮在 `procurement` 页）。
  4. **非按钮路径**：刷新恢复 `sessionStorage['yd:last-page'] = 'publishing'`（`pageAllowed` 恒 true 必恢复）、调试/代码直接 `setPage('publishing')`。
- 侧栏高亮、栏目记忆与全局联动：
  - `'publishing'` **不在任何 `SECTION_MEMBER_PAGES` 列表中**（`src/renderer/sectionMemory.ts`：既不在 `'ai-collect'`，也不在 `'ai-hq'` 或其它栏目）→ `sectionOfPage('publishing') === undefined`。
  - 后果：
    - 侧栏所有模块按钮的 `active={sectionOfPage(page)===item.page}` 全为 false → **本页没有任何侧栏按钮带 `nav-active` 高亮**。
    - `sectionMemory.record('publishing')` 因 `section` 为 undefined 而**跳过写入** → 不覆盖内存里已有的 `sectionMemory['ai-collect']` 或 `sectionMemory['ai-hq']`。
    - 从本页点侧栏「货盘采集」会回到 `sectionMemory['ai-collect']` 记忆页（未记录过则回 `ai-collect` 首页，前提是 `pageAllowed` 通过）；点侧栏「AI总部」同理回 `'ai-hq'` 栏目记忆页（未记录过则回 `'ai-hq'` 首页）。本页没有自己的「返回」按钮（`onInventory` 未接线到 UI）。
  - `selectionModulePages`（L2623）不含 `'publishing'` → 本页**不渲染** L2749 的货盘采集流程导航条 `.selection-module-nav`。
  - 进入本页时 App 全局浏览器 effect（L1897–1909）：不在 L1900 白名单且 `page !== 'tasks'` → 调 `window.desktop.browser.hide()` 隐藏内嵌原生浏览器。App 外壳写 `sessionStorage['yd:last-page'] = 'publishing'`（L1509）；`[profile]` effect（L1491–1506）因 `pageAllowed('publishing')` 与 `pageReachable('publishing')` 恒 true 不会把用户从本页踢走（即使权限被全部收回）。
- 平台切换与双层 tab 结构（所有平台视图共享的外层）：
  - `platformProfiles`（L2956–2958）5 项写死常量：
    - `{code:'OZON', name:'Ozon', market:'俄罗斯及独联体', ready:true}`
    - `{code:'AMAZON', name:'Amazon', market:'全球站点', ready:false}`
    - `{code:'EBAY', name:'eBay', market:'全球站点', ready:false}`
    - `{code:'ALIEXPRESS', name:'AliExpress', market:'跨境零售', ready:false}`
    - `{code:'TEMU', name:'Temu', market:'全托管与半托管', ready:false}`
    只有 `OZON` 的 `ready` 为 `true`（但注意非 OZON 页顶部徽标逻辑用的是 `activePlatform.ready?'已开通':'发布器待接入'`，`platformTabs` 徽标逻辑又不同，见下）。
  - 平台 tab 条 `platformTabs`（L2972）：`<div className="publishing-platform-tabs" role="tablist" aria-label="发布平台">`，5 个 `<button role="tab" aria-selected={platform===item.code} className={platform===item.code?'active':''}>`：
    - 内容 `<b>{item.name}</b><small>{item.market}</small><em>{item.ready ? (item.code==='OZON' && stores.length ? `${stores.length}店铺` : '已开通') : '待接入'}</em>`（Ozon 有店铺时徽标显示如 `2店铺`——**统计的是 `stores.length` 总数，不过滤 `store.enabled`**；无店铺时显示 `已开通`；其余四个平台恒 `待接入`）。
    - 点击行为：`onClick={() => { setPlatform(item.code); setSection('SELECTION') }}` —— **切平台强制把 `section` 重置为 `'SELECTION'`**，但**不重置** `query` 和 `status`（例如之前在 Ozon 选了 `FAILED` 状态筛选，切到 Amazon 再切回 Ozon 时 `status` 仍是 `FAILED`）。
    - 非 OZON 的 tab **不禁用、可自由点击切换**（`ready:false` 只是展示标签，不是禁用门禁）。
  - 业务子导航 `operationNav`（L2973）：`<div className="ozon-publish-subnav" role="tablist" aria-label="发布工作区">`，8 个 `<button role="tab" aria-selected={section===value} className={section===value?'active':''} onClick={()=>setSection(value)}>`，value 与文案依次为：
    `SELECTION` `平台选品库`、`IMAGES` `AI做图`、`WASH` `AI洗图`、`CENTER` `发布中心`、`PRODUCTS` `在线商品`、`STORES` `店铺管理`、`ISSUES` `审核与异常`、`AUDIT` `发布记录`。
    - 这 8 个 tab 是**组件内 state 切换（`section`），不改变 `location.page`**（URL/page 恒为 `'publishing'`），因此顶栏「开发规则」在本页内无论切到哪个 `section` 都解析为规则键 `publishing`（本篇即覆盖全部 8 个子页签，不按 `section` 拆规则文件）。
  - 数据加载 effect（L2963）：`useEffect(() => { void Promise.all([window.desktop.marketplaceSelections.list(platform).then(setPlatformSelections), reloadPublishData(platform)]) }, [platform])`：
    - 首次挂载及每次 `platform` 变化时并发拉取：平台选品列表 `marketplaceSelections.list(platform)`、发布草稿 `marketplacePublish.list(platform)`（`reloadPublishData` L2962 内与 `marketplacePublish.audits(platform)` 并发，随后 `setItems` + `setAudits`）。
    - 无 loading state、无 `.catch`（IPC reject 会变成未处理 Promise rejection，旧列表原样保留）。
- 非 OZON 平台分支（`if (platform !== 'OZON') return ...`，L2976）：
  - 页头 `.publishing-top`：`<small>MARKETPLACE OPERATIONS</small><h2>{activePlatform.name}运营工作台</h2><p>选品、素材和发布资料按平台独立保存</p>` + `<span><i/>{activePlatform.ready ? '已开通' : '发布器待接入'}</span>`（四个非 OZON 都显示 `发布器待接入`）。
  - 内容按 `section` 四分：
    - `SELECTION` → `selectionContent`（`PlatformSelectionLibrary`，结构与 OZON 共用，仅 `platform` 显示名不同）；
    - `IMAGES` → `<PlatformMediaQueue title={`${activePlatform.name} AI做图`} items={platformSelections} action="进入AI做图" onAction={openStudio} />`；
    - `WASH` → `<PlatformMediaQueue title={`${activePlatform.name} AI洗图`} items={platformSelections} action="进入AI洗图" onAction={openStudio} />`；
    - 其余 5 个 section（`CENTER`/`PRODUCTS`/`STORES`/`ISSUES`/`AUDIT`）**统一合并渲染一个占位 `EmptyState`**：
      `<EmptyState title={`${activePlatform.name}${section==='CENTER'?'发布器':'运营功能'}待接入`} description="当前已建立独立选品库和素材入口，正式发布需接入该平台官方API。" action="查看平台选品库" onAction={()=>setSection('SELECTION')} />`
      即 `CENTER` 标题为 `Amazon发布器待接入`（举例），其它四个为 `Amazon运营功能待接入`；按钮 `查看平台选品库` 点击回到 `SELECTION`。
    - 非 OZON 平台下**不会**渲染 `Ozon发布账号`、`店铺管理` 卡片或发布记录表——店铺的 `STORES` 管理在非 OZON 平台被占位 `EmptyState` 替代（但 `ozon-publish-stores` 中的数据不受影响）。
- OZON 平台分支（`platform === 'OZON'`，L2977–2986）：
  - 页头 `.publishing-top`：`<small>MARKETPLACE OPERATIONS</small><h2>Ozon运营工作台</h2><p>Ozon选品、素材、店铺和发布记录独立管理</p>` + `<span><i/>安全测试模式</span>`。
  - `{section === 'SELECTION' && selectionContent}` 与 `{section === 'IMAGES' && ...}` / `{section === 'WASH' && ...}`（标题分别为 `Ozon AI做图`/`Ozon AI洗图`，action 分别为 `进入AI做图`/`进入AI洗图`）见下方共享子组件说明。
  - **`SELECTION` 共享子组件 `PlatformSelectionLibrary`**（L2989–2992，props `{ platform: string（传的是 activePlatform.name 如 'Ozon'）, warehouseProducts: products, selections: platformSelections, onAdd, onCreateImage }`）：
    - 头部 `<small>PLATFORM SELECTION LIBRARY</small>`、`<h3>{platform}平台选品库</h3>`、`<p>只保存当前平台的选品、素材和发布状态，不会影响其他平台。</p>`、右侧 `<span>已选<b>{selections.length}</b> 个</span>`。
    - 左列 `产品供应仓库` / 副标 `1688仓 + 大健云仓`：
      - 遍历 **`warehouseProducts` prop（即全量 `products`，无前端二次过滤）**：每卡 `<img>` + `<small>{item.warehouseCode==='1688'?'1688仓':'大健云仓'} · {item.productId}</small>`（**任何非 `'1688'` 的 `warehouseCode` 都硬编码显示成 `大健云仓`**）+ `<b>{item.title}</b>` + `<span>{item.priceText||'价格待核验'}</span>`。
      - 加入按钮：`selectedIds = new Set(selections.map(item=>item.supplyProductId))` → `disabled={selectedIds.has(item.id)}`，文案 `{selectedIds.has(item.id) ? '已加入' : \`加入${platform}\`}`（如 `加入Ozon` / 非 OZON 下 `加入Amazon`）。已加入项按钮禁用，但**没有「从平台选品库移除/移出」按钮**（只能看，不能在本页移除已选条目）。
      - 点击 `onAdd(item)` → `addPlatformSelection(product)`（L2964）：`await window.desktop.marketplaceSelections.import(platform, product.id)`，成功后 `setPlatformSelections(current => [item, ...current.filter(entry => entry.id !== item.id)])`（按 `item.id` 去重后置顶；注意若并发点击同一商品前后返回不同 id 边界由主进程 `ON CONFLICT` 复用 `existing.id` 保证一致）。
      - 供应仓空态 `<EmptyState title="供应仓暂无商品" description="请先完成供应库的采集、候选、选品、比价和入库。"/>`（无 action 按钮）。
    - 右列 `{platform}已选商品` / 副标 `图文与发布资料独立`：
      - 遍历 `selections`：`<small>{item.warehouseCode==='1688'?'1688仓':'大健云仓'} · {item.mediaStatus==='READY'?'素材已完成':'素材待处理'}</small>`、`<b>{item.title}</b>`、`<span>{item.category} · {item.priceText}</span>`。
      - 两个按钮 **`AI做图`** 和 **`AI洗图` —— 两者 `onClick` 完全相同的都调 `onCreateImage(item)`**（即 `openStudio`），**没有传任何参数区分做图还是洗图**！跳过去都进同一个 `ImageStudio`（`imageProduct` + `imageMarketplaceSelection`），由 `ImageStudio` 自己的默认模式决定初始页签。`openStudio`（L2974）执行 `const source = products.find(product => product.id === selection.supplyProductId); if (source) onCreateImage(source, selection)` —— **若该选品对应的供应仓商品已不在当前 `products` 列表里（如已下架/归档），点击静默无反应**（不跳转、不报错）。
      - 选品库空态 `<EmptyState title={`${platform}选品库为空`} description="从左侧供应仓库选择适合当前平台的商品。"/>`（无 action 按钮）。
  - **共享素材队列 `PlatformMediaQueue`**（L2994–2996）：`<small>PLATFORM MEDIA WORKFLOW</small><h3>{title}</h3><p>素材处理结果仅归属当前平台选品库。</p>`；卡片显示 `<small>{item.warehouseCode==='1688'?'1688仓':'大健云仓'} · {item.mediaStatus}</small>`（**这里直接显示英文原始枚举 `item.mediaStatus` 如 `PENDING`，不像选品库翻译成中文**）、`<b>{item.title}</b>`、`<em>{item.priceText}</em>` 和 primary 按钮 `{action}`（`进入AI做图`/`进入AI洗图`，同样走 `openStudio` 不区分模式）。空态 `<EmptyState title="暂无待处理商品" description="请先将供应仓商品加入当前平台选品库。"/>`（无 action 按钮）。
  - **`CENTER`（发布中心，L2981）**：`<div className="publishing-layout">` 三栏布局：
    - **重要 DOM 结构事实**：中间列是 `<main className="publishing-workspace">` —— 它嵌套在 App 外壳最外层的 `<main>`（L2702）之内，形成**嵌套 `<main>` landmark**！自动化测试用 `getByRole('main')` 或 `document.querySelector('main')` 时需注意返回多个（外层 App main 在前）。
    - 左栏 `<aside className="publishing-control">`：
      - 卡片 1 `<b>Ozon发布账号</b>`：
        - `<label>发布站点<select><option>Ozon 俄罗斯站</option></select></label>`（只有 1 个静态 option，无 `value`/`onChange`）。
        - `<label>卖家账号<select value={stores[0]?.id||''} disabled={!stores.length}>`：**`value` 固定绑死 `stores[0]?.id` 且没有 `onChange` 属性** —— 这是一个**只读受控 `<select>`**，用户点开选别的店铺也**改不动选中值**（React 每次渲染强制回到 `stores[0]`）！首项 `<option value="">{stores.length?'选择店铺':'尚未配置账号'}</option>` 加上所有 `stores` 的 `<option value={store.id}>{store.name}</option>`（下拉选项能看到全部店铺，但实际永远选中 `stores[0]`）。且无 `stores` 时整个 select `disabled`。
        - `.publish-connect`：`<b>{stores.length?'店铺已配置 · API待授权':'平台API未连接'}</b><small>未配置官方授权时仅保存本地草稿。</small>`（`stores.length` 只看有没有店铺数组元素，不看 `enabled`）。
        - 按钮 `<button onClick={addStore}>＋ 新增Ozon店铺</button>`。
      - 卡片 2 `<b>安全发布规则</b>`：4 个 `<span>` 逐字：`✓ 发布前必须人工确认`、`✓ 默认库存0，不直接在线销售`、`✓ 模拟校验与草稿上传分开`、`✓ 保存操作记录与失败原因`（纯说明文字，不是可切换开关）。
    - 中栏 `<main className="publishing-workspace">`：
      - 标题 `<div className="publishing-heading">`：`<b>Ozon商品发布</b><small>从Ozon平台选品库生成发布草稿</small>` + `<button className="primary" onClick={()=>void importProducts()}>＋ 从Ozon选品库导入</button>`。
      - `importProducts`（L2965）精确行为：
        `if (!platformSelections.length) { setSection('SELECTION'); return }` —— 平台选品库为空时不报错、不弹窗，直接静默跳到 `SELECTION` tab；
        否则 `const storeId = stores[0]?.id || ''`（**固定取 `stores[0]`，与上方「卖家账号」下拉显示一致地忽略用户选择**）；
        `await Promise.all(platformSelections.map(product => window.desktop.marketplacePublish.create(product.id, storeId)))`（对当前平台全部 `platformSelections` 一次性 `Promise.all` 并发创建/更新草稿）→ `await reloadPublishData(platform)`。
        **无 `window.confirm`、无 loading/busy 状态、无成功 toast、无 try/catch**（并发中任意一条 reject 都会导致整个 Promise.all reject 变成未处理 rejection，且其它已完成的写入已落库、本地 `items` 不刷新——刷新靠切平台或重试）。
      - 统计卡 `.publishing-stats`：按 `['DRAFT','VALIDATED','SELLER_DRAFT','REVIEW','PUBLISHED','FAILED']` 顺序渲染 6 个 `<button onClick={()=>setStatus(value)}>`：`<b>{platformItems.filter(item=>item.status===value).length}</b><small>{statusLabel[value]}</small>`（`platformItems = items` 即草稿数组）。**点统计卡是单向设值 `setStatus(value)`，再点一次不会切回 `ALL`**（要恢复全部只能去下方 `<select>` 选「全部状态」）。
      - 筛选条 `.publishing-filters`：
        `<input value={query} onChange={...} placeholder="搜索商品标题、SKU或平台商品ID"/>` —— **placeholder 宣称可搜「平台商品ID」，但实际过滤函数（L2969）只搜 `${item.title} ${item.platformSku}`**（`toLocaleLowerCase()` 包含匹配），**根本不搜索 `item.platformProductId`**！
        `<select value={status} onChange={e=>setStatus(...)}>`：`<option value="ALL">全部状态</option>` + 6 个状态选项（`statusLabel` 文案见第 4 节）。
      - 列表或空态：过滤条件为 `(status==='ALL'||item.status===status) && (!query.trim() || `${item.title} ${item.platformSku}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))` 得到 `visible`：
        - `visible.length > 0` → `<div className="ozon-publish-list">` 每行 `<article>`：`<img src={item.imageUrl} alt=""/>`、`<small>{statusLabel[item.status]} · SKU {item.platformSku}</small>`、`<b>{item.title}</b>`、`<span>{item.priceText||'价格待配置'} · {stores.find(store=>store.id===item.storeId)?.name||'未分配店铺'}</span>`（**不检查店铺 `enabled`**，已停用店铺仍显示名字）、`{item.error && <em>{item.error}</em>}`，操作区 3 个按钮：
          1. `<button onClick={()=>void validate(item)}>{item.status==='FAILED'?'重新校验':'模拟发布'}</button>`（所有状态可点，包括已 `SELLER_DRAFT`/`PUBLISHED` 的草稿——重跑校验会把 `SELLER_DRAFT` 拉回 `VALIDATED`）。
          2. `<button disabled={item.status!=='VALIDATED'} onClick={()=>void updateItem(item.id,{id:item.id,status:'SELLER_DRAFT'},'生成Ozon本地草稿')}>生成草稿</button>`（**仅 `status === 'VALIDATED'` 时可点**；点击后状态变 `SELLER_DRAFT` 按钮自动禁用，只写本地 SQLite，不创建线上 Ozon 草稿）。
          3. `<button disabled>提交审核</button>`（**硬编码永久 `disabled`**，无任何 `onClick`，点击永远无效）。
          `validate(item)`（L2967）精确规则：`checks` 是**固定长度 5** 的字符串数组：
          - `item.title ? '标题已完成' : '缺少标题'`
          - `item.platformSku ? 'SKU已完成' : '缺少SKU'`
          - `item.imageUrl ? '主图已完成' : '缺少主图'`
          - `item.priceText ? '价格已完成' : '缺少价格'`
          - `item.storeId ? '已分配店铺' : '未分配店铺'`（注意只查 `storeId` 非空字符串，**不校验该 `storeId` 是否还存在于 `stores` 里或店铺是否被停用**——已删除/不存在的 storeId 也算「已分配店铺」，且 `addStore` 没有删除功能但 localStorage 被手改时会这样）。
          `passed = !checks.some(value => value.startsWith('缺少') || value.startsWith('未分配'))` → 通过：`status:'VALIDATED'`, `error:''`（经 DB 写为 null）, `action:'模拟发布通过'`；未通过：`status:'FAILED'`, `error:'发布资料不完整'`, `action:'模拟发布失败'`。结果经 `updateItem` 写回并把 `items` 对应行替换为最新返回、`audits` 重新拉取。
        - `visible.length === 0`（包括「草稿存在但被状态/搜索筛选光」的情况）→ `.publishing-empty`：`<span>◎</span><h3>暂无Ozon发布商品</h3><p>请先将供应仓商品加入Ozon平台选品库。</p><button className="primary" onClick={()=>setSection('SELECTION')}>进入Ozon选品库</button>`（文案不区分「真无草稿」与「筛选无结果」，也不提供一键清除筛选按钮）。
    - 右栏 `<aside className="publishing-checklist">`（发布资料检查）：
      - `current = visible[0]`（L2970）—— **始终检查当前筛选结果的第一条草稿，没有「点击某行选中该草稿」的交互**（列表行 `<article>` 没有 `onClick`）。若 `visible` 为空 `current` 为 `undefined`。
      - 头部 `<b>发布资料检查</b><small>{current ? current.title : 'Ozon平台要求'}</small>`。
      - `<ul>` 6 个固定标签 `['商品基础资料','平台属性映射','价格与库存','图片与详情','物流与退货','合规与风险']`，每行 `<li>`：`<span>{index+1}</span>`、`<p><b>{label}</b><small>{current?.checks[index]||'待校验'}</small></p>`、`<em>{current?.checks[index]?.startsWith('缺少') ? '阻断' : '待校验'}</em>`。
        - **两个展示怪癖（不要当成已通过）**：①第 5 项 `checks[4]` 失败文案是 `'未分配店铺'`，不以 `'缺少'` 开头 → 右侧 `<em>` 显示 `待校验` 而不是 `阻断`（即便该项导致校验失败）；②`checks` 数组只有 5 个元素（index 0–4），第 6 项（index 5，`物流与退货`）永远取不到 `checks[5]` → **恒显示 `待校验` / `待校验`**，且第 6 项标签叫「物流与退货」而 `checks` 按 index 0–4 硬塞的是「标题、SKU、主图、价格、店铺」五项语义——**label 与 checks 内容语义本身就不是一一对应的**（例如 label `商品基础资料` 配的是 `标题已完成`）。修改这块对齐映射属于功能逻辑变更，需用户确认。
      - 底部 `.publishing-note`：`<b>当前为安全测试模式</b><p>未配置Ozon官方授权，不会向平台发送商品数据。</p>`。
  - **`PRODUCTS`（在线商品，L2982）**：`<PublishSimplePanel title="Ozon商品管理" note="本系统发布商品、草稿、审核与已上线商品">` 内 `.publish-table` 直接遍历**未筛选的 `platformItems`**（忽略 `query`/`status`）输出 `<article>`（`<img>`、`<b>{item.title}</b>`、`<span>{item.platformSku}</span>`、`<span>{statusLabel[item.status]}</span>`、`<span>{item.updatedAt.slice(0,10)}</span>`）。**没有空态组件**（无数据时只有面板标题和空 `.publish-table`），也没有跳转 `ebay-library` 等线上产品页的按钮——这里展示的是本地 SQLite 草稿表，不是真实线上商品。
  - **`STORES`（店铺管理，L2983）**：`<PublishSimplePanel title="Ozon店铺管理" note="店铺配置本地保存，API凭据接入后应改用系统安全存储">` + `<button className="primary" onClick={addStore}>＋ 新增店铺</button>` + `.store-grid` 遍历 `stores`：
    - 每卡 `<article>`：`<b>{store.name}</b>`、`<span>Seller ID：{store.sellerId||'待配置'}</span>`、`<span>Ozon 俄罗斯站</span>`、`<em>API待授权 · 本地配置</em>`、按钮 `<button onClick={()=>saveStores(stores.map(item=>item.id===store.id?{...item,enabled:!item.enabled}:item))}>{store.enabled?'停用':'启用'}</button>`。
    - **无删除店铺按钮、无编辑 Seller ID 按钮**（只能新增、启用/停用）。
    - **`enabled` 标志在本页几乎所有地方都不生效**：除切换按钮自身文案在 `停用`/`启用` 间变化外，`stores.length` 计数（平台徽标 `N店铺`、账号卡片 `店铺已配置`）、`stores[0]` 默认店铺与默认导入 `storeId`、`stores.map` 下拉选项、草稿卡片店铺名查找**全部无视 `enabled`**。`enabled: false` 的店铺照样被 `importProducts` 作为 `stores[0]` 分配给新草稿。
  - **`ISSUES`（审核与异常，L2984）**：`<PublishSimplePanel title="审核与异常" note="集中处理资料阻断、草稿失败和平台审核问题">` 内 `.issue-list` 遍历 `platformItems.filter(item => item.status==='FAILED' || item.error)`（忽略 `query`/`status` 筛选）：`<b>{item.title}</b><span>{item.error||'未知异常'}</span><button onClick={()=>validate(item)}>修复后重试</button>`（注意这里 `onClick={() => validate(item)}` **没加 `void`**，返回 Promise，失败即未处理 rejection）。无匹配项时只渲染空 `.issue-list`（无 `EmptyState`）。
  - **`AUDIT`（发布记录，L2985）**：`<PublishSimplePanel title="发布记录与审计" note="保存店铺分配、校验、草稿和失败重试记录">` 内 `.audit-list` 遍历 `audits`（当前平台全部审计记录，按 `created_at DESC`，不随 `query`/`status` 筛选）：`<time>{new Date(entry.createdAt).toLocaleString('zh-CN')}</time><b>{entry.action}</b><span>{entry.detail}</span>`。空数组时渲染空 `.audit-list`（无 `EmptyState`）。
  - `PublishSimplePanel`（L2998）：`<section className="publish-simple-panel"><div><b>{title}</b><small>{note}</small></div>{children}</section>`。
- 持久化与主进程/数据库链路（真实落库行为）：
  - 主进程 IPC（`src/main/main.ts` L3762–3770，**无鉴权**）：
    - `marketplace-selection:list` → `database?.getMarketplaceSelections(code) ?? []`
    - `marketplace-selection:import` → `database?.importMarketplaceSelection(code, supplyProductId)`
    - `marketplace-publish:list` → `database?.getMarketplacePublishDrafts(code) ?? []`
    - `marketplace-publish:create` → `database?.createMarketplacePublishDraft(marketplaceSelectionId, storeId)`
    - `marketplace-publish:update` → `database?.updateMarketplacePublishDraft(request, action)`
    - `marketplace-publish:audits` → `database?.getMarketplacePublishAudits(code) ?? []`
    - **当 `database` 未初始化（空值）时**：查询类返回 `[]` 或 undefined，而写类 `marketplace-selection:import` / `create` / `update` 因可选链返回 `undefined` 而不抛错 → 前端 `addPlatformSelection` 会把 `undefined` 塞进 `platformSelections` 数组导致下次渲染访问 `entry.id` / `item.id` 抛 TypeError。正常启动路径 `database` 已就绪，但不要假设主进程写接口永远返回非空对象。
  - 本地 SQLite（`src/main/database/AppDatabase.ts`；DDL 位于 L931 `supply_warehouse_products`、L996 `marketplace_selection_products`、L1016 `marketplace_media_assets`、L1028 `marketplace_publish_drafts`、L1048 `marketplace_publish_audits`）：
    - 平台选品 `getMarketplaceSelections`（L4355–4358）：按 `marketplace_code` 过滤、`ORDER BY updated_at DESC`，读取字段含 `media_status`（列映射 `mediaStatus`）。
    - 导入选品 `importMarketplaceSelection`（L4360–4371）：从正式供应仓 `getSupplyWarehouseProducts()` 按 `supplyProductId` 找商品 → 找不到抛 **`'供应仓商品不存在或已归档'`**。查 `(marketplace_code, supply_product_id)` 是否已存在：`id` 复用 `existing.id || crypto.randomUUID()`，`status:'SELECTED'`；SQL `INSERT ... ON CONFLICT(marketplace_code, supply_product_id) DO UPDATE SET title, image_url, price_text, category, status='SELECTED', payload, updated_at`——**冲突更新不重置 `media_status`**（保留做图/洗图已就绪状态），并更新标题/主图/价格快照为供应仓最新值。不检查 `supplyProducts` 或组织权限。
    - 生成发布草稿 `createMarketplacePublishDraft`（L4405–4419）：
      - 选品记录不存在抛 **`'平台选品记录不存在'`**。
      - 主图取值优先 `marketplace_media_assets` 中该选品 `selected = 1 LIMIT 1` 的 `image_url || local_path`（这就是 AI 做图/洗图选定素材进入发布草稿主图的通道），无选定素材才回退选品原 `image_url`。
      - `platformSku` 生成规则：`` `${marketplaceCode}-${warehouse_code}-${skuPart}`.toUpperCase() ``，其中 `skuPart = String(product_id || selectionId.slice(0,8)).replace(/[^A-Za-z0-9_-]/g,'').slice(0,40) || selectionId.slice(0,8)`。
      - 按 `(marketplace_code, marketplace_selection_id)` 去重 upsert：**冲突已存在时 `ON CONFLICT DO UPDATE` 只更新 `title`/`image_url`/`price_text`/`updated_at` 与 `store_id`（且仅当新 `store_id !== ''` 才覆盖，空串保留旧 `store_id`）——绝不重置已有草稿的 `status`、`checks` 和 `error`**！所以对一个已 `SELLER_DRAFT` 或 `FAILED` 的草稿再点「＋ 从Ozon选品库导入」不会把它退回 `DRAFT`，只会刷新基础字段并追加一条审计。新插入草稿初始 `status='DRAFT'`、`checks='[]'`。
      - 每次调用都写入一条审计：`action='生成发布草稿'`，`detail = `${platformSku} · 本地安全模式``。
    - 更新草稿 `updateMarketplacePublishDraft`（L4421–4432）：草稿不存在抛 **`'发布草稿不存在'`**；SQL **只更新 `store_id`、`status`、`checks`、`error`、`updated_at` 五列**（即使调用方在 `request` 里塞了 `title` 等其它字段，这条 UPDATE 也不会写它们）；写审计行 `action` 为调用方传入字符串（`模拟发布通过`/`模拟发布失败`/`生成Ozon本地草稿`），`detail` 固定为更新后的 `String(status)`（如 `VALIDATED`、`FAILED`、`SELLER_DRAFT`）。
    - 审计读取 `getMarketplacePublishAudits`（L4438–4441）：按 `marketplace_code` 过滤 `ORDER BY created_at DESC`，**无条数上限 LIMIT**（随操作次数无限增长，全部加载进内存）。
  - `stores` 本地存储 `localStorage['ozon-publish-stores']`（不走 SQLite、不走 IPC）：
    - `saveStores(next)`（L2960）：`setStores(next); localStorage.setItem('ozon-publish-stores', JSON.stringify(next))` —— **`setStores` 在前、`setItem` 在后，且 `setItem` 没有包 try/catch**：若 `localStorage` 配额满/被禁用抛错，React state 已更新（界面看得到新店铺）但持久化失败并抛出未捕获同步异常。
    - 读取惰性初始化只捕获 `JSON.parse` 语法异常回 `[]`：**不校验解析结果是否为数组**——若有人把该 key 改成 `'{}'` 或 `'null'`，`stores` 变成非数组对象导致 `stores.map`/`stores.length` 行为异常（`{}` 会在 `.map` 处抛 `TypeError: stores.map is not a function`）。
    - `addStore`（L2961）：先 `window.prompt('请输入Ozon店铺名称')?.trim()`，`!name` 直接 return（取消第一个弹窗不会问第二个）；再 `window.prompt('请输入Seller ID（可稍后补充）')?.trim() || ''` —— **第二个 prompt 点「取消」不中止创建，而是写入 `sellerId: ''`**；最终 `saveStores([...stores, { id: crypto.randomUUID(), name, sellerId, enabled: true }])`。**不校验店铺重名**（可添加多个同名店铺）、不保存任何 API Key/Secret（页面上也没有 API Key 输入框；组件 note 明确写着「API凭据接入后应改用系统安全存储」）。

## 3. 硬门禁与禁止事项

- 安全测试模式与平台接口红线：
  - 在 Ozon 官方授权 API 正式接入并经用户确认前，**严禁把「模拟发布」「生成草稿」改成真实调用 Ozon 创建/上架接口，严禁移除页面上的安全测试提示**（`安全测试模式`、`当前为安全测试模式` / `未配置Ozon官方授权，不会向平台发送商品数据。`）。
  - `提交审核` 按钮当前永久 `disabled`（L2981 `<button disabled>提交审核</button>`），`REVIEW` 与 `PUBLISHED` 两个状态虽在 `statusLabel` 与统计卡中存在，但 UI 中没有任何操作能把草稿推进到这两个状态（统计数恒为 0）。不要为了「让统计卡有数字」伪造状态流转。
  - 店铺 API 凭据**禁止写入 `localStorage['ozon-publish-stores']`**（`store` 对象只有 `id/name/sellerId/enabled` 四字段）。未来接入凭证必须走主进程安全存储（如 safeStorage / `.env.local` 受控键），并同步把 note 文案中的提醒改掉。
- 权限与跳转陷阱红线：
  - 不要把 `publishing` 的 `pageAllowed` 恒 true 误写成「受 `menu.hq` 保护」；若要给本页补权限码，必须同步设计入口按钮显隐、`yd:last-page` 恢复、`pageReachable` 踢出逻辑并经用户确认。
  - 从本页 `openStudio` 跳 `image-studio` 时须牢记目标页有 `pageAllowed('image-studio')`（`menu.art.studio`）内层门禁。若要修「无 `menu.art.studio` 点 AI做图 进空白页」，正确方向是给按钮加权限判断/禁用提示或在目标页兜底，**不要**为图省事删掉 `image-studio` 的 `pageAllowed('image-studio')` 门禁（那会放宽整个 AI生图 页面权限）。
  - 修改 `imageMarketplaceSelection` / `imageProduct` 赋值时保持 L2881 先设 state 再 `setPage('image-studio')` 的顺序（`ImageStudio` 挂载即消费这两个 props），并注意 `image-studio` 也在 `KEEP_ALIVE_PAGES` 中（重进时已挂载的 `ImageStudio` 靠 props 更新响应新商品）。
- 保活与刷新纪律：
  - 保留 L2881 的 `{alive('publishing')&&<PageFrame show={page==='publishing'}>` 字面（`pageKeepAlive.test.ts` 断言）。
  - 不要误以为切走会卸载组件而在 `useEffect` 里假设每次回页面都会重拉数据；若要给本页加「切回自动刷新」，应订阅 `PageVisibilityContext`（`useContext(PageVisibilityContext)`）在由 false 变 true 时拉取，或正确声明依赖，**禁止在 `[platform]` effect 里无脑塞 `products` 等高频变化引用导致每次入库变动都重复并发打 3 个 IPC**。
- 数据写入与 `stores` 门禁：
  - `importProducts` 一次 `Promise.all` 导入全部平台选品且无确认框——不要在测试中不加 `window.desktop` mock 直接点它打真库；产品代码若要加并发上限或去重提示需保持本地安全模式语义。
  - `validate` 的通过判定 `startsWith('缺少') || startsWith('未分配')` 与 `checks` 的 5 项文案强耦合（右栏 `startsWith('缺少')` 判断也依赖同一字面串）：改 `缺少标题` 等文案时必须同步检查 `passed` 判定、右栏 `<em>` 阻断标签以及相关测试断言。
  - `platformSku` 生成与 `ON CONFLICT` upsert 规则保证同一平台同一选品只有一条发布草稿；改动 `marketplace_publish_drafts` 唯一键或 SKU 拼接规则需评估存量 SQLite 数据迁移，不得在渲染层绕过 `createMarketplacePublishDraft` 直接拼 SQL 或重复插草稿。

## 4. 错误文案与持久化边界

- 状态字典 `statusLabel`（L2971 逐字映射）：
  - `DRAFT` → `发布草稿`
  - `VALIDATED` → `待上传草稿`（注意：`VALIDATED` 显示的是 `待上传草稿` 而不是「校验通过」，尽管它是「模拟发布」通过后的状态）
  - `SELLER_DRAFT` → `Ozon草稿`（本地生成的草稿状态标签也叫 `Ozon草稿`，并非线上 Ozon 后台草稿）
  - `REVIEW` → `审核中`
  - `PUBLISHED` → `已发布`
  - `FAILED` → `失败`
- 本页固定文案汇总（按区域）：
  - 平台 tab（L2957、L2972）：`Ozon`（`俄罗斯及独联体`，徽标 `已开通` 或 `${stores.length}店铺`）、`Amazon`（`全球站点`，`待接入`）、`eBay`（`全球站点`，`待接入`）、`AliExpress`（`跨境零售`，`待接入`）、`Temu`（`全托管与半托管`，`待接入`）。tablist aria-label：`发布平台`。
  - 子导航 tablist aria-label：`发布工作区`，8 项：`平台选品库`、`AI做图`、`AI洗图`、`发布中心`、`在线商品`、`店铺管理`、`审核与异常`、`发布记录`。
  - Ozon 页头：`MARKETPLACE OPERATIONS` / `Ozon运营工作台` / `Ozon选品、素材和发布记录独立管理` / `安全测试模式`。
  - 非 OZON 页头：`<h2>{平台名}运营工作台</h2>` / `选品、素材和发布资料按平台独立保存` / 徽标 `发布器待接入`。
  - 选品库：标题 `{平台名}平台选品库`，左栏 `产品供应仓库` / `1688仓 + 大健云仓` / 按钮 `已加入` 或 `加入{平台名}`，空态 `供应仓暂无商品`（`请先完成供应库的采集、候选、选品、比价和入库。`）；右栏 `{平台名}已选商品` / `素材已完成` 或 `素材待处理`、按钮 `AI做图` 与 `AI洗图`，空态 `{平台名}选品库为空`（`从左侧供应仓库选择适合当前平台的商品。`）。
  - 素材队列：`进入AI做图` / `进入AI洗图` 按钮，空态 `暂无待处理商品`（`请先将供应仓商品加入当前平台选品库。`）。
  - 非 OZON 占位空态（`EmptyState`）：标题 `{平台名}发布器待接入`（仅 `CENTER`）或 `{平台名}运营功能待接入`，描述 `当前已建立独立选品库和素材入口，正式发布需接入该平台官方API。`，按钮 `查看平台选品库`。
  - 发布中心（Ozon）：`Ozon发布账号` / `发布站点` `Ozon 俄罗斯站` / `卖家账号`（`选择店铺` 或 `尚未配置账号`）/ `店铺已配置 · API待授权` 或 `平台API未连接`（副文 `未配置官方授权时仅保存本地草稿。`）/ `＋ 新增Ozon店铺`；规则卡 `安全发布规则` 4 条（`✓ 发布前必须人工确认`、`✓ 默认库存0，不直接在线销售`、`✓ 模拟校验与草稿上传分开`、`✓ 保存操作记录与失败原因`）；`Ozon商品发布` / `从Ozon选品库生成发布草稿` / `＋ 从Ozon选品库导入`；筛选 input placeholder `搜索商品标题、SKU或平台商品ID`、select 首项 `全部状态`；行按钮 `模拟发布` 或 `重新校验`、`生成草稿`、`提交审核`；列表空态 `◎` / `暂无Ozon发布商品` / `请先将供应仓商品加入Ozon平台选品库。` / `进入Ozon选品库`；右栏 `发布资料检查`、6 项标签 `商品基础资料` `平台属性映射` `价格与库存` `图片与详情` `物流与退货` `合规与风险`（右侧标签 `阻断` 或 `待校验`）、底部 `当前为安全测试模式` / `未配置Ozon官方授权，不会向平台发送商品数据。`。
  - 其它 4 个 Ozon 子页签面板标题与 note（`PublishSimplePanel`）：
    - `PRODUCTS`：`Ozon商品管理` / `本系统发布商品、草稿、审核与已上线商品`
    - `STORES`：`Ozon店铺管理` / `店铺配置本地保存，API凭据接入后应改用系统安全存储`，按钮 `＋ 新增店铺`、`停用`/`启用`，文本 `Seller ID：{store.sellerId||'待配置'}`、`Ozon 俄罗斯站`、`API待授权 · 本地配置`
    - `ISSUES`：`审核与异常` / `集中处理资料阻断、草稿失败和平台审核问题`，按钮 `修复后重试`，错误兜底文本 `未知异常`
    - `AUDIT`：`发布记录与审计` / `保存店铺分配、校验、草稿和失败重试记录`
- 本页全部 `window.prompt` / `confirm` / `alert` 清单：
  - `window.prompt`：**2 处**（都在 `addStore`，非 `STORES` tab 也可通过 `CENTER` 的 `＋ 新增Ozon店铺` 触发）：
    1. `请输入Ozon店铺名称`（无默认值；取消或空白 trim 后为空 → return 终止）
    2. `请输入Seller ID（可稍后补充）`（全角括号 `（）`；取消或空串 → `sellerId` 落为 `''`，仍继续创建店铺）
  - `window.confirm`：**0 处**（导入全部选品生成草稿、生成 Ozon 本地草稿、停用/启用店铺均无确认框）。
  - `window.alert`：**0 处**。
- 错误与失败表现（哪些地方能看到错误文字，哪些地方静默或无捕获）：
  - **草稿行内错误文本**：校验未通过时 `item.error` 被写为 `'发布资料不完整'`，在发布中心该行 `<em>{item.error}</em>` 中显示，并在 `审核与异常` tab（`ISSUES`）显示 `<span>{item.error||'未知异常'}</span>`。`审核与异常` 里的 `<button>修复后重试</button>` **不修复任何字段**，只是重新执行同一个 `validate`——如果用户没有先去做图/改资料，点了之后依旧失败（因为本页根本没有编辑标题/SKU/价格/图片的表单！草稿字段只能从平台选品导入快照或做图选素材得来，而本页也没有修改已导入草稿 `storeId` 的入口——`storeId` 只在 `create` 时用 `stores[0]?.id || ''` 写入，`updateMarketplacePublishDraft` 虽支持 `request.storeId` 但当前 `validate` 不传它）。**这是本页重要的闭环缺口**：若导入时 `stores` 为空导致草稿 `storeId=''`，之后再去「店铺管理」新增店铺，已有草稿的 `storeId` 仍是 `''`，在页面上没有任何按钮能把旧草稿分配到新店铺（只能再次点「＋ 从Ozon选品库导入」——而 `ON CONFLICT` 的 `store_id=CASE WHEN excluded.store_id='' THEN ... ELSE excluded.store_id END` 在新 `storeId` 非空时**会把 `stores[0].id` 刷进 `store_id` 实现补分配**！重新点一次导入按钮才是当前唯一能补 `storeId` 的 UI 路径）。
  - **无页面内错误横幅 / toast / `role="alert"`**：`PublishingWorkspace` 没有任何 error state、没有 `<div className="error">`、没有 `role="status"`/`role="alert"` 提示条（除 `EmptyState` 固定文案外）。
  - **IPC 抛错与 Promise rejection 边界**：
    - 主进程业务异常原文（经 Electron IPC 包装后 `err.message` 带前缀）：`'供应仓商品不存在或已归档'`、`'平台选品记录不存在'`、`'发布草稿不存在'`。
    - 但前端 `addPlatformSelection`、`importProducts`、`validate`、`updateItem` 的调用**全部没有 `.catch` / `try/catch` 把错误显示到页面**（分别用 `void` 或直接调用 async 函数）→ 一旦主进程抛错，结果是**控制台 Unhandled Promise Rejection + 页面无任何提示、列表保持旧值**（`validate` 抛错时草稿状态不变，`audits` 也不会刷新）。
    - `window.desktop.marketplaceSelections.list` / `list` / `audits` 轮询加载失败同样无 UI 错误提示。
  - App 级 `{error && <div className="error">…}` 在采集浏览器 `<section>` 内（L2845），本页不渲染；`MigrationBanner` 返回 `null`。`pageAllowed('publishing')` 恒 true → 无「无权限」提示分支。
- 持久化与存储位置总表：
  - `localStorage`（仅 1 个键）：
    - 键名 **`ozon-publish-stores`**，值为 JSON 数组 `[{ id: string, name: string, sellerId: string, enabled: boolean }]`；本机共享（不按平台 code 分键——非 OZON 平台不渲染店铺管理 UI 但共用这份数组作 `stores`；不按组织 `orgId` 或用户账号隔离）；不走 SQLite、不加密、不上传服务端。
  - 本地 SQLite（`src/main/database/AppDatabase.ts`，库文件 `userData/sourcing-data.sqlite`）4 张表（本页数据持久化核心）：
    - `marketplace_selection_products`（L996 建表，按 `marketplace_code` + `supply_product_id` 隔离平台选品）
    - `marketplace_media_assets`（L1016 建表，存平台选品的做图/洗图素材，`createMarketplacePublishDraft` 读 `selected = 1` 的图作为主图；本页不直接增删这张表的行，由 `ImageStudio` / 媒体链路写入）
    - `marketplace_publish_drafts`（L1028 建表，存发布草稿与 5 项 `checks` JSON、`status`、`error`、`store_id`、`platform_sku` 等）
    - `marketplace_publish_audits`（L1048 建表，只追加 INSERT 的审计流水，`action` + `detail` + `created_at`，**永不清理/无上限**，每次 `create`/`update` 都新增一条）
  - `sessionStorage`：`PublishingWorkspace` 自身 0 处直接读写；App 外壳写 **`sessionStorage['yd:last-page'] = 'publishing'`**（L1509）——刷新后必恢复到本页（`pageAllowed` 恒 true）。
  - 栏目记忆 `sectionMemory`：因 `sectionOfPage('publishing') === undefined`，本页**不写 `sectionMemory`**；本页的 `platform`/`section`/`query`/`status` 只活在保活组件 React state 中（**不持久化到 sessionStorage/localStorage**）——刷新浏览器或重启应用后回到 `platform='OZON'`、`section='SELECTION'`、`query=''`、`status='ALL'`（但 `stores` 从 localStorage 重新读回、`platformSelections`/`items`/`audits` 挂载时从 SQLite 重新查回）。栏目 `sectionMemory['...']` 不被本页覆盖，离开本页点侧栏栏目回各自记忆页。

## 5. 商品列表分页栏与每页条数本机记忆
- 适用场景：AI发布工作台各商品列表底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 无商品勾选列表：不新增勾选列或批量勾选框，仅做卡片/表格行分页切片。存储键：平台选品库左栏仓库商品 `publishing:warehouse-products`、右栏平台选品 `publishing:platform-selections`、AI 做图/洗图队列 `publishing:media-queue`、Ozon 发布中心 `publishing:ozon-publish`、Ozon 在线商品 `publishing:ozon-products`、Ozon 审核与异常 `publishing:ozon-issues` 各自独立键。未接数据占位页、栏目首页平台入口卡与未挂载组件不接入分页。
- 切平台 `platform` 或业务子页签 `section` 回第 1 页（左/右栏与队列各自按 `platform` 或 `section` 重置）；Ozon 在线商品（`PRODUCTS`）保持原「遍历未筛选 `platformItems`（忽略 `query`/`status`）」口径只做分页切片；Ozon 发布中心右侧详情 `current = visible[0]` 仍取过滤全集首条不随翻页漂移；`selectedIds` 禁用已加入按钮与左侧单卡 `onAdd` 交互不变。
