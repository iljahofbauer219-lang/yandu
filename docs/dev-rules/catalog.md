# 开发规则：货盘采集 → 目录管理

pageKey：`catalog`　对应文件：`docs/dev-rules/catalog.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：货盘采集流程内的「目录管理」维护页，`location.page === 'catalog'`，label `货盘采集 → 目录管理`。规则键固定为 `catalog`（`src/shared/devRules.ts` `DIRECT_PAGE_RULE_PAGES.catalog = 'catalog'`，优先于 `subTab`/`ebayTab`/`optimizeMode` 命中）。
  - 注意与 `review`（`正式入库`）页区分：两者是不同 `AppPage`。`catalog` 页挂载的是纯目录树维护组件 `CatalogManager`；`review` 页挂载的是带左侧类目树 `ThreeLevelCatalog` 和商品网格的 `CatalogWorkspace`。
  - 本页**不属于** `aiModuleNav`（`App.tsx` L122–136）中的任何栏目项 → L2732 通用栏目 IIFE `!current` 返回 `null`，不会在页面上方渲染 `.ai-crossborder-header` 或通用兜底卡片。
- 挂载锚点（`src/renderer/App.tsx` L2878 逐字）：
  `{alive('catalog')&&<PageFrame show={page==='catalog'}>{ <CatalogManager usagePaths={[...selectionItems.map(item=>({id:item.id,category:item.category,subcategory:item.subcategory,tertiaryCategory:item.tertiaryCategory||'待细分'})),...supplyProducts.filter(item=>item.selected).map(stockCatalogPath)]} onChanged={()=>setCatalogRevision(value=>value+1)} />}</PageFrame>}`
  - 关键结构事实：
    - L2878 外层有 `{alive('catalog')&&<PageFrame show={page==='catalog'}>}`（**保活挂载**），内层 **不包 `pageAllowed('catalog')`**（大括号内直接 `{ <CatalogManager .../> }`）。
    - `CatalogManager` **内联定义在 `src/renderer/App.tsx` L3023**（不存在独立的 `CatalogManager.tsx` 文件），紧邻其辅助组件 `CatalogManageColumn`（L3046）、`CatalogManageRow`（L3048）以及只读类目树 `ThreeLevelCatalog`（L3050）。
    - `CatalogPath` 类型定义（L3021）：`{ id:string; category:string; subcategory:string; tertiaryCategory:string }`。
    - Props 签名：`{ usagePaths: CatalogPath[]; onChanged: () => void }` —— **没有 `onBack` prop**，组件内部也没有任何 `setPage` 或返回按钮。
    - `usagePaths` 就是传入的「关联商品路径数组」prop 名，用于统计每级目录的关联商品数及删除前占用检查。
- 权限门禁精确口径：
  - `'catalog'` **不在 `PAGE_PERM`**（`App.tsx` L1383–1406）→ `pageAllowed('catalog')` 因 `!code` **恒为 `true`**。
  - `'catalog'` 不在 `aiModuleNav` → `pageReachable('catalog')` 在 `pageAllowed` true 后因 `!nav` 同样**恒为 `true`**。
  - `CatalogManager` 内部不调用 `useSession()`、`hasPermission` 或 `erpCanEdit` 做任何编辑权限判断 —— **只要能进入本页（包括无 `menu.collect` 权限的账号通过刷新恢复进入），就能新增、改名、移动、删除目录**；删除守卫只看「关联商品数」和「有无子目录」，不看角色权限。
- 三层保活结构（本组件有状态，跨页保留）：
  - `'catalog'` 在 `KEEP_ALIVE_PAGES`（`src/renderer/pageKeepAlive.ts` L11，受 `pageKeepAlive.test.ts` 对 `{alive('catalog')` 与 `show={page==='catalog'}` 字面串守卫约束）。
  - `alive('catalog')`（`App.tsx` L1428–1430）：首次访问后加入 visited Set 永不移除；`<PageFrame show={page==='catalog'}>` 切走只把外层 div 改为 `display:none`（`yd-page-frame-hidden`）并提供 `PageVisibilityContext`（`CatalogManager` 未消费），**组件不卸载**。
  - 后果：切到别的页面再切回 `catalog`，组件本地 state（`level1`、`level2`、`revision`）**原样保留**（停留在上次选中的一级/二级目录）；只有完全退出 App 或组件所在根树重挂载才会重置回默认首项。

## 2. 流程框架与上下游衔接

- 上游入口（显式 UI 按钮入口）：`review`（正式入库）页的 `SupplyWarehouseWorkspace` 头部「目录管理」按钮：
  - `App.tsx` L2865：`review` 页渲染 `<CatalogWorkspace panel={catalogPanel} paths={...}>`，其 children 按 `activeWarehouseProfile.kind` 二选一：当 `activeWarehouseProfile.kind === 'SUPPLY'` 时渲染 `<SupplyWarehouseWorkspace ... warehouse={activeWarehouse as '1688'|'GIGACLOUD'} onOpenCatalog={()=>setPage('catalog')} ... />`；当 `kind` 为 `MARKET`（机会货盘 `MarketOpportunityWarehouse` 分支）时**不传 `onOpenCatalog`**，因此市场货盘工作台里**没有**「目录管理」按钮。
  - 按钮位置（`App.tsx` L3182，内联组件 `SupplyWarehouseWorkspace` 内）：`<div className="warehouse-heading warehouse-heading-compact">` 内的 `<div className="warehouse-heading-actions">` 第一个子元素 `<button onClick={onOpenCatalog}>目录管理</button>`，紧邻其后的 `<div className="candidate-view-switch">`（含 `正式入库`、`未抄货盘`、`未下图文`、`下架产品`、`全部产品` 切换按钮）。
  - **无编辑权限门禁**：该 `<button onClick={onOpenCatalog}>目录管理</button>` 没有 `disabled` 属性，**不受 `canEdit`（`erpCanEdit`）约束**（同一行的地区货盘选择、抄送等按钮才判 `canEdit`）。拥有进入 `review` 页权限即可点击。
  - 交叉引用：`docs/dev-rules/collect-review.md`（规则键 `collect-review`）与 `AGENTS.md` 本行「从 1688/大健云仓货盘工作台『目录管理』进入」一致。
  - 其它进入路径：刷新恢复 `sessionStorage['yd:last-page']='catalog'`（`pageAllowed` 恒 true 所以必恢复），或直接 `setPage('catalog')`（例如调试或其它代码路径）。
- 顶部流程导航条（离开本页的主要 UI 途径）：
  - 因 `'catalog'` 属于 `selectionModulePages`（`App.tsx` L2623 `['warehouse-dashboard','tasks','ozon','sourcing','comparison','eliminated','review','catalog']`），`inSelectionModule`（L2624）为 true，在 L2749 渲染在页面上方的 `<div className="selection-module-nav warehouse-flow-nav">`：
    - 第 1 个按钮 `栏目首页`：`<button type="button" className="section-home-entry" aria-label="回到货盘采集栏目首页" title="回到货盘采集栏目首页" onClick={()=>setPage('ai-collect')}>`（内含小房子 `<svg>` + `<span>栏目首页</span>`），**不随 `page` 加 `active` class**。
    - 后续按钮：`AI采集`（`tasks`）、`采集候选`（`ozon`）、`优选产品`（`comparison`，`activeSelectionItems.length>0` 时带 `<em>` 数量角标，其中 `activeSelectionItems` 为 `decision!=='APPROVED'&&decision!=='REJECTED'`）、`AI比价`（`sourcing`，**仅 `activeWarehouse!=='GIGACLOUD'` 时渲染**，带 `<em>` 比价数）、`淘汰产品`（**仅 `page==='eliminated'` 时才渲染** —— **在 `catalog` 页看不到「淘汰产品」按钮**）、`正式入库`（`review`，`warehouseCount(activeWarehouse)>0` 时带 `<em>` 数量）。
    - **本页在流程导航条中没有任何 `active` 高亮按钮**：所有 `className={page==='xxx'?'active':''}` 的 `page` 都是 `'catalog'`，全不匹配，`栏目首页` 也不带 `active` class —— 流程条可见但无一子页签点亮。
  - 点击上述任一按钮（`栏目首页` 回 `ai-collect`，或 `AI采集`/`采集候选`/`优选产品`/`AI比价`/`正式入库`）即离开 `catalog`；也可以点侧栏模块按钮离开（注意下一条的栏目记忆回跳）。
- 侧栏高亮、栏目记忆与刷新恢复：
  - `SECTION_MEMBER_PAGES['ai-collect']` 包含 `'catalog'`（`src/renderer/sectionMemory.ts` L10：`'ai-collect': ['ai-collect', 'tasks', 'ozon', 'sourcing', 'comparison', 'eliminated', 'review', 'catalog', 'warehouse-dashboard', 'erp-collect']`）→ `sectionOfPage('catalog') === 'ai-collect'`。
  - 因此侧栏「货盘采集」按钮（`aiModuleNav` 中 `page:'ai-collect'`，仅当侧栏按 `!item.hidden` + `canMenu(item.perm)` 过滤后实际渲染时）在本页带 `nav-active`（`NavButton` L6487）。
  - 访问本页写入内存 `sectionMemory['ai-collect'] = 'catalog'`（`App.tsx` L1426 `record`）。从本页点侧栏「货盘采集」时，`resolveSectionTarget` 解析到记忆页 `'catalog'`，传入的 `isAllowed` 是 `pageAllowed`（恒 true）→ **留在 `catalog` 本页，不会回 `ai-collect` 栏目首页**（回栏目首页请点流程导航条的「栏目首页」按钮，或先切其它栏目再点）。
  - 刷新恢复：`[page]` effect（L1508–1510）写 `sessionStorage['yd:last-page'] = 'catalog'`；刷新后 `[profile]` effect（L1491–1506，deps **仅 `[profile]`**）先通过首帧默认页 `'ie-browser'` 的 `pageReachable` 检查，再在 L1501 因 `pageAllowed('catalog')` 恒 true 直接 `setPage('catalog')` —— **不要求 `menu.collect` 权限**，且 `setPage` 不会再触发 `[profile]` 检查。权限收回时 `pageReachable('catalog')` 也恒 true → 不会被 L1493 权限纠偏踢走。
- `usagePaths` 商品计数来源与口径（重要事实，不是全量仓库商品计数）：
  - 传入 prop 是两端拼接（L2878）：
    1. `selectionItems.map(item => ({ id: item.id, category: item.category, subcategory: item.subcategory, tertiaryCategory: item.tertiaryCategory || '待细分' }))`：
       - `selectionItems` 是 App state `useState<SelectionCatalogItem[]>([])`（L1598，选品目录记录快照）。
       - **不按 `item.decision` 过滤**——`PENDING`/`APPROVED`/`REJECTED` 等所有状态的选品记录都计入 `usagePaths`；且 `tertiaryCategory` 为空时归到字符串 `'待细分'`。
    2. `supplyProducts.filter(item => item.selected).map(stockCatalogPath)`：
       - `supplyProducts` 是 App state `useState<CollectedSupplyProduct[]>([])`（L1580，**候选/供应采集池，不是正式仓库表 `warehouseProducts`**）。
       - 只取 `item.selected === true` 的勾选项；`stockCatalogPath`（L3119）返回 `{ id: product.url, ...supplyCatalog(product) }`（注意 `id` 用的是 `product.url`，且**不按 `warehouseCode` 过滤当前仓库**——只要 `supplyProducts` 里 `selected` 为 true 的条目都计入）。
       - `supplyCatalog(product)`（L1229）= `exactSupplyCatalog(product) || { category:'类目待核实', subcategory:'待核实', tertiaryCategory:'待核实' }`——无法精确归类目录的商品会落到固定兜底路径 `类目待核实 / 待核实 / 待核实`。
  - 口径后果：页面显示的 `<em>{count}</em>` 和删除前 `used` 检查**不是**正式仓库产品数的精确统计，而是上述「选品记录全状态 + 采集池勾选商品」的近似快照；当上游 state 未加载或切换仓库后未刷新时，计数可能为 0，从而放行删除其它业务实际仍在引用的目录。修改统计口径前必须先理解这两个数据源。
- 模块级目录真值源 `catalogStore`（`App.tsx` L1134–L1186，全仓共享，非本页私有 state）：
  - 设计背景（模块注释 L1133–1134）：修复 StrictMode/HMR 下共享可变对象原地 mutation 导致 React 不触发重渲染的问题，改为**不可变快照 + `useSyncExternalStore` 订阅**。
  - 类型与常量：`CatalogGroup = { name: string; children: string[] }`，`TertiaryItem = { name: string; icon: string }`，`CatalogSnapshot = { groups: CatalogGroup[]; tertiary: Record<string, TertiaryItem[]> }`；`tertiaryKey(category, subcategory)` = `` `${category}::${subcategory}` ``（L1144，**双冒号拼接键**）。
  - 版本与存储键（L1142–1143）：`catalogVersion = 'gigab2b-2026-07-13'`，`catalogDefinitionKey = 'product-catalog-definition'`。
  - 默认快照 `defaultCatalogSnapshot`（L1147–1157）：由静态文件 `src/renderer/gigaCatalog.json` 映射出 `groups`（大健云仓一级 + 二级 children），并额外追加一级 `{ name: '类目待核实', children: ['待核实'] }`；`tertiary` 以 `tertiaryKey(group.name, child.name)` 为键存三级 `{name, icon}`，外加 `tertiaryKey('类目待核实','待核实')` → `[{name:'待核实', icon:'❓'}]`。
  - 启动读取 `savedCatalogSnapshot`（L1159–1164）：模块加载时在 `try/catch` 内读 `localStorage.getItem('product-catalog-definition')`，只有 `parsed.version === catalogVersion && Array.isArray(parsed.groups) && parsed.tertiary` 三者同时满足才采用；**版本号不一致或 JSON 损坏静默回退默认快照，不弹窗、不报错**（也意味着改了 `catalogVersion` 常量会让用户本地自定义目录全部失效回默认）。
  - `catalogStore`（L1166–1180）：
    - 闭包私有 `snapshot = savedCatalogSnapshot ?? defaultCatalogSnapshot`（顶层 `Object.freeze`），`listeners` Set。
    - `subscribe(listener)` 返回取消订阅函数；`getSnapshot()` 返回当前快照引用（**每次 `commit` 必须生成新的顶层对象引用**，否则 `useSyncExternalStore` 不重渲染）。
    - `commit(groups, tertiary)`：替换 `snapshot = Object.freeze({ groups, tertiary })` → `try { localStorage.setItem(catalogDefinitionKey, JSON.stringify({ version: catalogVersion, groups, tertiary })) } catch {}` → `listeners.forEach(listener => listener())`。
  - `useCatalog = () => useSyncExternalStore(catalogStore.subscribe, catalogStore.getSnapshot)`（L1183）：全仓三处订阅方——`CatalogManager`（L3025）、`ThreeLevelCatalog`（L3051，`review`/`comparison` 等页的左侧只读类目树导航）、`SelectionWorkspace`（L3071，优选产品页按类目筛选）。**在本页改目录并 `commit` 后，`review`/`comparison` 等页面里的类目树立即通过 store 同步更新**（它们同样保活在后台）。
  - `tertiaryOptions(catalog, subcategory, category='')`（L1185）：
    `[...(catalog.tertiary[tertiaryKey(category, subcategory)] || catalog.tertiary[subcategory] || []), {name:'待细分', icon:'❓'}].filter((item,index,array)=>array.findIndex(other=>other.name===item.name)===index)`
    - 查找顺序：优先精确键 `category::subcategory`，其次兼容旧版裸 `subcategory` 键，再空数组兜底。
    - **永远追加一个 `{ name:'待细分', icon:'❓' }` 节点并按 `name` 去重**：因此即使某二级目录的 `tertiary` 数组为空，三级列也永远至少显示一张「待细分」卡片（`❓` 图标）。这个兜底节点**不存在于 `tertiaryCatalog` 数组里**时，对它点「改名」「图标」是 map 空命中（无实际效果，但仍会触发一次 `commit` 与 `localStorage` 写入）。
  - `CatalogIcon`（L1186）：`icon` 匹配 `/^https?:\/\//` 时渲染 `<img src={icon} alt=""/>`，否则原样输出文本（Emoji 或字符）。
- `CatalogManager` 内部状态与派生选择（L3024–3032）：
  - state：`catalog = useCatalog()`（派生 `productCatalog = catalog.groups`、`tertiaryCatalog = catalog.tertiary`）；`revision`（`useState(0)`）；`level1`（初值 `productCatalog[0]?.name || ''`）；`level2`（初值取初始 group 的 `children[0] || ''`）。
  - 派生：`group = productCatalog.find(item=>item.name===level1) || productCatalog[0]`；`level2Key = tertiaryKey(group?.name || '', level2)`；`third = tertiaryOptions(catalog, level2, group?.name)`。
  - 本地包装函数 `commit(groups = productCatalog, tertiary = tertiaryCatalog)`（L3032）：`catalogStore.commit(groups, tertiary); setRevision(value => value + 1); onChanged()` —— 一次本地修改触发三层更新：store 快照替换（所有订阅者刷新）+ 本地 `revision` 自增（作为 `<div className="catalog-manager-columns" key={revision}>` 的 key **强制卸载重建三列子树 DOM**，但 `level1`/`level2` state 在 `CatalogManager` 本体上不受影响）+ 父回调 `onChanged()`（App L2878 调 `setCatalogRevision(value => value + 1)`，App L1614 是 `const [,setCatalogRevision] = useState(0)` **只取 setter 丢弃 value**，唯一作用是强制 App 根组件多渲染一次）。
  - `promptName = (label, initial='') => window.prompt(label, initial)?.trim() || ''`（用户点「取消」返回 `undefined` → 归一化为 `''`）。
- 各操作处理函数精确逻辑与已知陷阱（`App.tsx` L3034–3043）：
  - `addLevel1`（L3034）：`promptName('请输入一级目录名称')` → `if (!name || productCatalog.some(item => item.name === name)) return`（**重名静默忽略，无任何提示**）→ `commit([...productCatalog, {name, children:[]}])`、`setLevel1(name)`、`setLevel2('')`（清空二级选择 → 三级列为空 `third` 因 `subcategory=''` 也会给兜底 `待细分`）。
  - `addLevel2`（L3035）：需存在 `group`；`promptName(\`在“${group.name}”下新增二级目录\`)`（中文弯引号 `“”`）→ `!name || group.children.includes(name)` 静默返回 → 在目标一级 `children` 末尾追加并在 `tertiaryCatalog` 写入 `[tertiaryKey(group.name, name)]: []` → `setLevel2(name)`。
  - `addLevel3`（L3036）：需 `level2` 非空 → `promptName(\`在“${level2}”下新增三级目录\`)`（`!name` 返回）→ **第二个 prompt**：`promptName('请输入图标（可使用Emoji或图片网址）', '📦') || '📦'`（默认值 `'📦'`；**点「取消」也返回 `'📦'` 继续创建，不会中止新增**）→ `values`（当前 `tertiaryCatalog[level2Key] || []`）内同名检查，重名静默返回 → `commit(productCatalog, {...tertiaryCatalog, [level2Key]: [...values, {name, icon}]})`（`groups` 不变）。
  - `renameLevel1`（L3037）：`promptName('修改一级目录名称', name)` → `!next || next === name` 返回 → 改 `productCatalog` 中该项 `name` 并 `setLevel1(next)`。
    - **陷阱 1：不查一级目录重名**（可以把两个一级目录改成同名，此时 `group = productCatalog.find(...)` 只匹配第一个，两列计数/选中状态混乱）。
    - **陷阱 2：不迁移 `tertiary` 字典键**！三级目录数据存在 `tertiaryKey(旧一级名, 二级名)` 键下；一级改名后 `level2Key` 变成 `新一级名::二级名` 查不到旧键（会回退裸 `二级名` 键或只剩兜底 `待细分`），**原三级目录在该分支下“消失”（孤立残留在旧键里）**，二级目录列表里的 `level2` 名称本身在 `groups.children` 里不变所以仍显示。
  - `renameLevel2`（L3039）：`promptName('修改二级目录名称', name)` → `!next || next === name || !group` 返回；计算 `oldKey = tertiaryKey(group.name, name)`、`newKey = tertiaryKey(group.name, next)`；把 `tertiaryCatalog[oldKey] || []` 复制到 `newKey` 并 `delete tertiary[oldKey]`，更新当前 group 的 `children` 映射，`setLevel2(next)`。**同样不检查是否与同级二级目录重名**（若 `newKey` 已存在会被直接覆盖丢失！）。
  - `renameLevel3`（L3040）：`promptName('修改三级目录名称', name)` → 对 `tertiaryCatalog[level2Key] || []` 做 `map` 替换 `item.name === name` 的 `name`。**不检查三级重名，也绝不更新任何商品/选品记录上的 `category`/`subcategory`/`tertiaryCategory` 字符串字段** —— 目录树改名不会自动改写商品归类字段（所以改名后商品仍挂在旧名字字符串上，显示计数 `count` 变 0、删除占用检查也查不到，但业务侧商品分类变成「目录树里不存在的名字」）。
  - 图标修改（在三级卡片 L3044 JSX 内联）：点 `.catalog-icon-edit` 图标按钮 → `promptName('修改图标', item.icon)` → 若 `icon` 非空则 `commit` 更新 `tertiaryCatalog[level2Key]` 对应节点的 `icon`（同样只更新已存在于 `tertiaryCatalog` 数组中的节点）。
  - `move(level, name, direction)`（L3041）：交换数组内 `index` 与 `target = index + direction` 的位置；越界 `target<0 || target>=list.length` 直接 return（**首行 `↑`、末行 `↓` 按钮不禁用，只是点击无效果**）。三级用 `level2Key` 对应的数组交换。
  - `moveParent(level, name)`（L3042）：
    - 二级跨一级移动：`promptName(\`移动“${name}”到哪个一级目录？\`, productCatalog.find(item=>item.name!==level1)?.name || '')`（默认填入**第一个其它一级目录名**）→ 校验目标非空且存在于 `productCatalog` → 从当前 `level1` 组的 `children` 移除并 **追加到目标组 `children` 末尾**；同时把 `tertiary[oldKey]` 迁移到 `tertiary[tertiaryKey(target, name)]` 并删 `oldKey`；最后 `setLevel1(target); setLevel2(name)`（选中状态跟随跳到新父级）。目标组已有同名二级子目录时**不查重**，会放进同名子项。
    - 三级跨二级移动：`targets` 为所有一级×二级拍平的 `{category: item.name, subcategory: child}` 列表；`promptName(\`移动“${name}”到哪个二级目录？\`, 第一个 subcategory!==level2 的二级名)` → 用 `targets.find(item => item.subcategory === targetName)` 查找目标 —— **只按二级名称 `subcategory` 匹配、忽略一级归属**：若不同一级目录下有同名二级目录，永远命中排在最前面的那个；把 `{name, icon}` 节点对象从 `tertiaryCatalog[level2Key]` 移到目标 `tertiaryKey(target.category, target.subcategory)` 并切换 `level1`/`level2` 选中到目标处。
  - `remove(level, name)`（L3043）——**严格按以下顺序判断，只用 `window.alert`，全程无 `window.confirm` 二次确认**：
    1. 先算 `used`（来自 `usagePaths` prop）：
       - 一级：`path.category === name`
       - 二级：`path.category === level1 && path.subcategory === name`
       - 三级：**`path.tertiaryCategory === name`（不带 `path.category === level1` 也不带 `path.subcategory === level2` 条件！）** → **跨分支全局同名三级目录会合并计入 `used`**，导致 A 分支下重名的三级目录因为 B 分支有商品而被误拦截删不掉。
    2. 若 `used > 0`：`window.alert(\`该目录关联 ${used} 个商品，请先迁移商品后再删除。\`)` 并 return（**删除被关联商品数拦截时，一级/二级/三级共用这一条文案**）。
    3. 一级：取 `target = productCatalog.find(item=>item.name===name)`；若 `target?.children.length` 非空 → `window.alert('该一级目录仍有子目录，无法删除。')` return。否则 `commit(productCatalog.filter(item => item.name !== name))` 并 `setLevel1(productCatalog.find(item => item.name !== name)?.name || '')`（注意：筛选依据是 `item.name !== name` 字符串比较，若存在同名一级目录会被一并过滤掉！）。
    4. 二级：`key = tertiaryKey(level1, name)`；若 `(tertiaryCatalog[key] || []).length` 非零 → `window.alert('该二级目录仍有三级目录，无法删除。')` return（注意：只要 `tertiaryCatalog[key]` 里显式存了三项就不让删，哪怕商品数 0；但若三级只来自 `tertiaryOptions` 的兜底 `'待细分'`，`tertiaryCatalog[key]` 是 `[]` 长度 0，可直接删）。通过后删除 `tertiary[key]`、从 `level1` 组移除该 `children` 项，`setLevel2('')`（**清空二级选中而不自动选中下一个兄弟**）。
    5. 三级：**只要第 1–2 步 `used === 0`，立即执行删除并 `commit`**（过滤 `tertiaryCatalog[level2Key]` 中 `item.name !== name`）——**零确认、零提示、单击即删**！若删的是 `tertiaryOptions` 兜底附加的「待细分」（不在 `tertiaryCatalog` 数组里），`commit` 写回的还是不含它的原数组，下一次渲染 `tertiaryOptions` 又会把兜底「待细分」加回来 → **视觉上「删不掉」但触发了持久化写入**。
- 完整渲染 DOM 结构（`App.tsx` L3044–L3048）：
  - 根 `<section className="catalog-manager">`：
    - `.catalog-manager-heading`：左侧 `<div><small>PRODUCT CATALOG MANAGEMENT</small><h2>产品目录</h2><p>统一管理AI选品、AI入库和后续业务使用的三级目录</p></div>`，右侧 `<span>大健云仓目录 · 本地修改自动保存</span>`（标题是 **产品目录**，不是「目录管理」三个字作 `<h2>`；「目录管理」文案出现在上游按钮与本规则 label 中）。
    - `<div className="catalog-manager-columns" key={revision}>` 内三个 `<CatalogManageColumn>`（结构 `<section className={wide?'catalog-manage-column wide':'catalog-manage-column'}><header><b>{title}</b><button onClick={onAdd}>＋ 新增</button></header><div>{children}</div></section>`，新增按钮文案 **`＋ 新增`** 全角加号+空格）：
      1. `title="一级目录"`：`productCatalog.map` → `<CatalogManageRow>`：`active={level1===item.name}`，`count` = `usagePaths.filter(path=>path.category===item.name).length`，`onSelect` 同时 `setLevel1(item.name)` 与 `setLevel2(item.children[0]||'')`，无 `onMove`（**一级行不渲染「移动」按钮**，跨一级移动一级目录本身不支持）。行尾按钮依次为 `改名`、`↑`、`↓`、`删`（注意一级/二级删除按钮文案是单字 **`删`**）。
      2. `title="二级目录"`：`(group?.children||[])` → `active={level2===name}`，`count` = `usagePaths.filter(path=>path.category===level1&&path.subcategory===name).length`，`onSelect` 仅 `setLevel2(name)`，有 `onMove` → 多渲染 **`移动`** 按钮；行尾按钮为 `改名`、`移动`、`↑`、`↓`、`删`。
      3. `title="三级目录与图标" wide`（额外 class `wide`）：内部 `<div className="catalog-manage-icons">` 遍历 `third.map(item => <article key={item.name}>...)`：
         - 图标按钮 `<button className="catalog-icon-edit" onClick={...}><i><CatalogIcon icon={item.icon}/></i></button>`；
         - `<b>{item.name}</b>`；
         - `<small>{usagePaths.filter(path=>path.category===level1&&path.subcategory===level2&&path.tertiaryCategory===item.name).length} 个商品</small>` —— **三级卡片上显示的 `<small>` 商品数严格限定了当前一、二、三级三级路径**，而上方删除守卫 `used` 只比 `tertiaryCategory`！所以会出现「卡片写 `0 个商品`，点删除却弹窗提示 `该目录关联 N 个商品`」的矛盾现象（根因就是两处过滤条件不一致）。
         - 5 个操作按钮依次为：`改名`、`移动`、`↑`、`↓`、`<button className="danger" onClick={()=>remove(3,item.name)}>删除</button>`（**三级删除按钮文案是 `删除` 两字且带 `className="danger"`，一/二级是 `删` 字**）。
  - `CatalogManageRow`（L3048）结构：`<article className={active?'active':''}><button className="catalog-row-main" aria-pressed={active} onClick={onSelect}><b>{name}</b><em>{count}</em></button><div><button onClick={onRename}>改名</button>{onMove&&<button onClick={onMove}>移动</button>}<button onClick={onUp}>↑</button><button onClick={onDown}>↓</button><button className="danger" onClick={onDelete}>删</button></div></article>` —— 行选中按钮带 `aria-pressed={active}`（写测试可用此属性定位选中态），计数在 `<em>` 中。

## 3. 硬门禁与禁止事项

- 挂载、保活与权限边界不得擅改：
  - 保持 L2878 的 `{alive('catalog')&&<PageFrame show={page==='catalog'}>` 与 `show={page==='catalog'}` 字面（`pageKeepAlive.test.ts` 硬断言）；改动 `'catalog'` 在 `KEEP_ALIVE_PAGES` 的成员资格须同步改守卫测试。
  - 当前 L2878 不包 `pageAllowed`、`PAGE_PERM` 不含 `'catalog'`，所以本页无权限门禁（纯本地目录配置）。若要新增权限码或 `pageAllowed` 包裹，属于权限口径变更，必须连同上游 `目录管理` 按钮显隐/禁用、`yd:last-page` 恢复、L1491 `pageReachable` 踢出逻辑一起设计与确认，不得只改一处。
- 目录数据模型与存储键红线：
  - `localStorage` 键名固定 `'product-catalog-definition'`，数据结构固定 `{ version: 'gigab2b-2026-07-13', groups, tertiary }`，三级键固定 `` `${category}::${subcategory}` ``。改键名或版本号会让所有存量用户的自定义目录静默回退 `gigaCatalog.json` 默认目录（`savedCatalogSnapshot` 校验失败不报错）——非用户明确要求不得改 `catalogVersion` 或键名。
  - `commit` 必须产生**新的 `groups`/`tertiary` 对象引用**再交给 `catalogStore.commit`（禁止 `groups.push(...)` 原地改后传原引用——`Object.freeze` 只冻顶层，`groups` 数组引用不变会导致 `useSyncExternalStore` 在部分订阅方不重渲染或快照不一致）。所有修改必须走 `catalogStore.commit` 统一广播，不能另起私有 localStorage 写入绕开 `useCatalog` 订阅者（否则 `review`/`comparison` 的 `ThreeLevelCatalog` 与 `SelectionWorkspace` 不会同步刷新）。
  - 默认目录基线来自 `src/renderer/gigaCatalog.json` 加固定兜底 `类目待核实 / 待核实` 与三级兜底 `待细分`（`❓`）。不要删掉 `'类目待核实'` 或 `tertiaryOptions` 的 `'待细分'` 追加逻辑——`supplyCatalog` 兜底和 `selectionItems` 的 `tertiaryCategory || '待细分'` 都依赖这两个名字存在，否则未归类商品会在目录树里彻底不可见。
- 删除安全门禁（当前仅有的防线）：
  - 现有三道 `window.alert` 拦截（关联 `used > 0`、一级有子目录、二级有三级子目录）**不得绕过或删除**；尤其不得在没有新增用户确认的情况下把 `used` 检查拿掉。
  - 三级目录删除目前**无 `window.confirm`**（`used===0` 单击即删）。如要补二次确认属交互变更，保持 `window.alert` 三条文案逐字不变（除非用户要求改文案），且禁止改成静默 `console.warn`。
  - 已知口径缺陷（修改须先向用户说明方案、不擅自动手改行为）：
    - 三级 `used` 未按一/二级过滤而卡片 `<small>` 按三级全路径过滤（两者数字可对不上）；
    - 一级改名不迁移 `tertiary` 键（会造成三级键孤立）、不查重；
    - 二/三级改名与跨父级移动不查目标同名、移动三级只按 `subcategory` 名匹配忽略一级；
    - 目录改名/删除**不回写**存量商品或选品记录上的分类字符串（本页是纯目录字典编辑器，不是商品批量重归类工具；不要未经确认加批量改写 `selectionItems`/`warehouseProducts` 分类字段的逻辑——那会触发服务端写库与共享同步，远超本地字典修改范围）。
- 测试与断言定位红线：
  - 页面上「目录管理」字样在本组件内**不存在 `<h2>目录管理</h2>`**（`<h2>` 是 `产品目录`）；「目录管理」按钮在上游 `review` 页的 `SupplyWarehouseWorkspace` 里。
  - 本页无 `role="dialog"`、`role="tablist"`、`role="alert"` 节点；一/二级行定位用 `.catalog-row-main`（带 `aria-pressed`）而非行内同名小按钮文本（避免与 `<b>` 或按钮内文字歧义）。
  - 原生 `window.prompt`/`window.alert` 在 Playwright/CDP 下会阻塞渲染线程（Electron 原生同步对话框），自动化测试必须提前挂 `dialog` 监听或用 stub（`window.prompt = ...` / `window.confirm = ...`）拦截，不能点了按钮再等着查 DOM。测试中验证 `addLevel3` 点取消图标 prompt 时要注意它**仍会以 `'📦'` 创建目录**。

## 4. 错误文案与持久化边界

- 本页可见固定文案清单（逐字）：
  - 流程导航条（L2749）：`栏目首页`（aria-label/title `回到货盘采集栏目首页`）、`AI采集`、`采集候选`、`优选产品`、`AI比价`（非 GIGACLOUD）、`正式入库`（`淘汰产品` 在本页不显示）。本页无按钮点亮 `active`。
  - 页头：`PRODUCT CATALOG MANAGEMENT` / `产品目录` / `统一管理AI选品、AI入库和后续业务使用的三级目录` / `大健云仓目录 · 本地修改自动保存`。
  - 三列标题：`一级目录`、`二级目录`、`三级目录与图标`；三列新增按钮均为 `＋ 新增`。
  - 行按钮：一级 `改名` `↑` `↓` `删`；二级 `改名` `移动` `↑` `↓` `删`；三级卡片 `改名` `移动` `↑` `↓` `删除`，计数 `<small>` 后缀 ` 个商品`（如 `3 个商品`），无三级子项时至少显示 `待细分`（图标 `❓`）。
  - 本页**没有 `EmptyState` 组件、没有 loading 占位、没有错误横幅 DOM**（`一级目录` 为空数组时列 body 只是空白，仍保留 `＋ 新增` 头部按钮）。
- `window.prompt` 全部文案（共 10 个调用表达式，全部经 `promptName` 返回 trim 后字符串）：
  - 新增一级：`请输入一级目录名称`（无初值）
  - 新增二级：`` 在“${group.name}”下新增二级目录 ``（无初值）
  - 新增三级：`` 在“${level2}”下新增三级目录 ``（无初值）；随后图标 `请输入图标（可使用Emoji或图片网址）`（初值 `'📦'`，取消或空串回退 `'📦'`）
  - 改名一级：`修改一级目录名称`（初值当前 `name`）
  - 改名二级：`修改二级目录名称`（初值当前 `name`）
  - 改名三级：`修改三级目录名称`（初值当前 `name`）
  - 改图标：`修改图标`（初值当前 `item.icon`）
  - 移动二级：`` 移动“${name}”到哪个一级目录？ ``（初值为第一个其它一级目录名，无其它一级时初值为 `''`）
  - 移动三级：`` 移动“${name}”到哪个二级目录？ ``（初值为第一个 `subcategory !== level2` 的二级目录名，无候选时 `''`）
- `window.alert` 全部错误/拦截文案（共 3 处，无其它错误提示机制）：
  1. `` 该目录关联 ${used} 个商品，请先迁移商品后再删除。 ``
  2. `该一级目录仍有子目录，无法删除。`
  3. `该二级目录仍有三级目录，无法删除。`
- `window.confirm` / `window.prompt` 统计与取消行为：
  - `window.confirm`：**0 处**（删除一级/二级/三级均无确认框，只弹上述 `alert` 拦截或直接删）。
  - `window.alert`：**3 处**（仅 `remove` 内上述三条）。
  - `window.prompt`：**10 处**（上文清单；取消一般归一为 `''` 直接 return，唯一例外是 `addLevel3` 的第二次图标 prompt 取消仍创建目录并使用默认 `'📦'`）。
  - 静默失败无反馈场景：所有新增/改名/移动遇到重名、目标不存在、空名称（除图标外）、越界排序时都是**静默 return**，不弹 alert、不设错误文本；自动化测试不能通过「弹窗未出现」误判为成功（也可能是重名被静默拦下，必须断言 DOM 行变化）。
- App 外壳级错误与提示：
  - App 级 `{error && <div className="error">…}` 在采集浏览器 `<section>` 内（L2845 附近），本页 `<CatalogManager>` 在 L2878 独立挂载不展示该 error；`MigrationBanner` 返回 `null`。
  - `pageAllowed('catalog')` 恒 true，不存在「无权限提示」分支。进入本页时 App 全局浏览器 effect（L1897–1909）因 `catalog` 不在 L1900 白名单且非 `tasks`，调用 `window.desktop.browser.hide()` 收起原生内嵌浏览器（不会触发任何本页错误 UI）。
- 持久化与存储位置总表：
  - **唯一持久化真值**：浏览器 `localStorage['product-catalog-definition']`，值 JSON 为 `{"version":"gigab2b-2026-07-13","groups":[...],"tertiary":{"一级::二级":[{"name":"...","icon":"..."}]}}`。
    - 仅在 `catalogStore.commit` 时写入（包在 `try {} catch {}` 中——**隐私模式/配额满等写入异常被静默吞掉**：此时内存 `snapshot` 已更新、当前会话所有 `useCatalog` 订阅页面立即看到新目录，但**刷新后回退旧值/默认值**，界面右上角却仍显示固定文案「本地修改自动保存」，不会提示保存失败）。
    - 读取只在模块首次加载时执行一次（`savedCatalogSnapshot`），之后运行期间外部改 `localStorage` 不会自动同步进内存（除非触发新的 `commit` 覆盖它）。
  - **不写 SQLite、不走任何 IPC/后端接口**：`CatalogManager` 对 `window.desktop.*` 调用为 **0**（除进入页面时 App 外壳统一调的 `browser.hide()`）；目录定义不同步到服务端 Postgres、不按组织 `orgId` 隔离——**同一台机器同一 Electron `userData` 下所有登录账号共享同一份 `product-catalog-definition`**（若成员 A 改目录，同机切换账号 B 看到的也是改后的本地目录）。多机成员之间也不会通过本页自动共享目录定义。
  - 商品自身的 `category` / `subcategory` / `tertiaryCategory` 字段**不因本页操作而修改**（商品归类变更属 `review`/`comparison` 等业务页的写库链路，见 `docs/dev-rules/collect-review.md`、`docs/dev-rules/collect-selection.md`）。
  - App 外壳写入项：
    1. `sessionStorage['yd:last-page'] = 'catalog'`（`App.tsx` L1509，`LAST_PAGE_KEY = 'yd:last-page'` L1307）——刷新恢复本页的依据（`pageAllowed` 恒 true 必恢复）；
    2. 内存 `sectionMemory['ai-collect'] = 'catalog'`（`src/renderer/sectionMemory.ts` 内存 `Map`，不持久化，App 重挂载即清空）。
  - `CatalogManager` 自身 state（`level1`、`level2`、`revision`）仅在保活组件存活期间保留在 React 内存中；完全重启应用后回到默认 `productCatalog[0]` 及其首个二级目录。
