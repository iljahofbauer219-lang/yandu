# 开发规则：AI员工 → 员工大全

pageKey：`employee-hub`　对应文件：`docs/dev-rules/employee-hub.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：侧栏栏目「AI员工」的员工大全首页，`location.page === 'ai-employee'`，组件文件 `src/renderer/AIEmployeeHub.tsx`（默认导出 `AIEmployeeHub`）。
- 挂载与**不保活**事实（App.tsx L2732 通用栏目 IIFE 内）：`if(page==='ai-employee') return <AIEmployeeHub onEnterAgent={navigateEmployeePosition} onOpenPage={target => setPage(target as AppPage)} agentAccess={agent => !agent.perm || hasPermission(profile, agent.perm)}/>`。注意它**没有包 `<PageFrame>`、不在 `alive(...)` 保活体系里**——只要切去其它 `page`（包括点进某个员工工作台），`AIEmployeeHub` 就会**卸载并重置全部 React state**（`query` 输入草稿、两个弹窗开关全部清空），回来时重新挂载初始态。
- 权限门禁：`aiModuleNav` 中 `{ page: 'ai-employee', label: 'AI员工', icon: 'ai-employee', perm: 'menu.employee' }`（L131，无 `hidden`）。L2732 IIFE 外层统一 `canMenu(current.perm)`（即 `canMenu('menu.employee')`，该权限 `cards: []`，对 `isOwner` 或 `permissions === 'ALL'` 直通，`src/renderer/serverApi.ts:78-82`）。`PAGE_PERM` 中无 `ai-employee` 项故 `pageAllowed('ai-employee')` 恒 true，但 `pageReachable` 会查 `aiModuleNav` 的 `canMenu('menu.employee')`。侧栏点击经 `sectionMemory`（`SECTION_HOME_PAGES['ai-employee'] = 'ai-employee'`，`SECTION_MEMBER_PAGES['ai-employee'] = ['ai-employee', 'ai-employee-workspace', 'ai-employee-listing', 'ai-employee-guardian']`）——**若用户上次停在三岗位工作台之一，点侧栏「AI员工」会直接回那个工作台而不是员工大全首页**！
- 规则解析：pageKey `employee-hub` 在 `DIRECT_PAGE_RULE_PAGES` 按 `'ai-employee'` 纯 page 映射，`label` 为 `'AI员工 → 员工大全'`。本篇只管 Hub 首页（卡片网格、顶部任务输入、场景入口、最佳实践、两个弹窗）；进入 `ai-employee-workspace`（选品调研员）、`ai-employee-listing`（Listing精造师）、`ai-employee-guardian`（知识库守卫）后分别由 `employee-researcher`、`employee-listing`、`employee-guardian` 三篇规则接管，职责互不重叠。

## 2. 流程框架与上下游衔接

- 组件结构与本地 state：`AIEmployeeHub` 的 `Props` 为 `onEnterAgent: (agentName: string, prefillQuery?: string) => void`（必传）、`onOpenPage?: (page: string) => void`（可选）、`agentAccess?: (agent: AgentProfile) => boolean`（可选；App.tsx 挂载时三者均传入）。组件内部只有 3 个 state：`query`（任务输入框文本）、`showSkillModal`（技能选择器弹窗）、`showProductModal`（商品库弹窗）。**没有**搜索筛选功能、**没有**空态占位组件、自身**不直接读写任何 localStorage/sessionStorage**。
- 顶部 Hero 与任务输入框（H1 `跨境电商AI员工`，外层 `<section className="ai-employee-hub" aria-label="AI 运营助手">`）：
  - `<textarea>` `aria-label="任务输入"`、`placeholder="💬 输入你的任务或选择下面的员工开始…"`、`rows={3}`，支持 **Cmd/Ctrl + Enter** 快捷键触发 `handleSubmit`（`onKeyDown` 里 `preventDefault()` 后调用）。
  - 工具栏 4 个按钮：
    1. `📎`（`title="附件"`、`aria-label="附件"`）：**原生 `disabled`**，附件功能未开放。
    2. `📦 商品库`：点击 `setShowProductModal(true)` 打开商品库弹窗。
    3. `🤖 AI智能体`（`title="AI智能体"`）：点击 `setShowSkillModal(true)` 打开技能选择器弹窗（按钮文字叫「AI智能体」，但打开的实际是 `SkillSelector` 技能选择器，不是智能体列表）。
    4. `发送`：`disabled={!query.trim()}`（输入纯空格也禁用）。
  - 页面下方三个分区标题依次是：`跨境智能体`、`场景入口`、`最佳实践`。

- 部门卡片网格（`src/renderer/CrossborderAgentGrid.tsx:27-72`，分组数据来自 `src/shared/agentCategories.ts:470-489`）：
  - 共 **3 个部门分组、8 张部门卡**（**注意：本页部门卡片网格里没有「知识库守卫」卡**，知识库守卫只出现在「最佳实践」条目里）：
    - **「一、跨境营运部」**（4 张卡）：`选品调研员`（`readiness: 'live'`，无 `perm`）、`竞品分析员`（`coming-soon`）、`产品定价员`（`coming-soon`）、`类目优选员`（`coming-soon`）。
    - **「二、产品优化部」**（1 张卡）：`Listing精造师`（`readiness: 'live'`，名称中间**无空格**）。注意工作台标题展示名与本卡名大小写/空格口径一致，不要写成 `Listing 精造师` 去比对。
    - **「三、视觉传媒部」**（3 张卡，均已上线 live 且各自带 `perm` 与 `targetPage`）：
      - `产品美图员`：`perm: 'menu.art.studio'`，`targetPage: 'image-studio'`（AI生图，对应 `art-image-studio` 规则）。
      - `设计洗图员`：`perm: 'menu.art.realshift'`，`targetPage: 'realshift'`（AI洗图，对应 `art-realshift` 规则）。
      - `AI视频`：`perm: 'menu.video'`，`targetPage: 'ai-video'`（落到 AI视频栏目入口页 `page='ai-video'`）。
  - 分组副标显示 `N 个智体`（用「智体」二字而非「个员工」）。
  - 数据源查找方式：`CROSSBORDER_DEPARTMENTS` 每项的 `agents` 存的是 **slug 字符串数组**，渲染时经 `findAgentById(slug)` 从 `AGENTS` 档案查出 `AgentProfile` 对象；找不到对应 profile 时该项 `return null` 不渲染。
  - **DOM 标签与卡片结构**（`CrossborderAgentGrid.tsx` L45–70）：卡片是 `<button type="button" role="listitem">`（外层容器 `<div className="crossborder-agent-grid" role="list" aria-label={dept.name}>`），className 为 `` `crossborder-agent-card${live ? '' : ' coming'}` ``；内部依次为徽标 `<span className={'crossborder-agent-badge ' + (live ? 'live' : 'soon')}>`、圆形图标 `<i className="crossborder-agent-icon" style={{ background: agent.color }} aria-hidden="true"><span>{agent.icon}</span></i>`、正文容器 `<span className="crossborder-agent-body">`（内含 `<b>{agent.name}</b>` + `<small>{agent.description}</small>`）。
  - **可点击判定与置灰方式**：`permitted = accessCheck ? accessCheck(agent) : true`（`accessCheck` 未传时默认 `true`；Hub 传 `accessCheck={agentAccess}`），`live = agent.readiness === 'live' && permitted`。不可点状态**不是原生 `disabled` 属性**，而是 `aria-disabled={!live}` + class `crossborder-agent-card coming` 置灰样式，真正拦截是在 `onClick` 回调里判断 `if (live) onSelect(agent)`——非 live 点击直接什么都不做（无障碍测试与自动化脚本若只查 `disabled` 属性会误判可点！）。
  - 卡片徽标三种状态与 `aria-label`（`CrossborderAgentGrid.tsx` L54–58）：徽标文案 `live ? '已上线' : permitted ? readinessLabel(agent.readiness) : '无权限'`（注意三元分支顺序：`live` 已同时包含 `permitted`，所以无权限时落到第三分支 `无权限`）；徽标 class 仅两态（`live` 时 `crossborder-agent-badge live`，其余统一 `crossborder-agent-badge soon`）；`aria-label` 为模板串 `` `${agent.name} - ${agent.description}${live ? '' : permitted ? '（即将上线）' : '（无权限）'}` ``（后缀直接拼在 description 末尾，无额外分隔符）。
  - **部门卡点击去向（`AIEmployeeHub.tsx` L144–151 `CrossborderAgentGrid` 的 `onSelect` 回调）**：
    - 若卡片配置了 `targetPage`（仅视觉传媒部 3 张卡有）→ 调 `onOpenPage?.(agent.targetPage)`（可选链调用） → App 直接 `setPage(targetPage)`（`onOpenPage` 里**不先调 `pageAllowed`**，而是靠目标页渲染处自己的 `pageAllowed` 兜底：`image-studio` 与 `realshift` 在 App.tsx L2879–2880 渲染处查 `pageAllowed` = `menu.art.studio`/`menu.art.realshift`；`ai-video` 落到 L2738 的 `page==='ai-video'` 入口页，要求 `canMenu('menu.video')`，进去后还要再点卡才进 `ai-video-watch`（Watch Skill 解析）或 `ai-video-resource`（Resource2Skill 蒸馏）——**不是**跳 `'ai-art'`（`ai-art` 是另一张视觉传媒汇总页），也**不是**直达 `ai-video-watch`）。
    - 若没有 `targetPage`（营运部、Listing精造师等智能体卡）→ 调 `onEnterAgent(agent.name)`（单参调用，第二个 `prefillQuery` 参数为 `undefined`）。

- `navigateEmployeePosition` 路由映射（App.tsx L1535–1542、挂载 L2742–2744，核心硬编码规则）：
  ```
  const navigateEmployeePosition = (name: string, prefillQuery?: string) => {
    if (prefillQuery) sessionStorage.setItem('aiEmployee.hubPrefill', prefillQuery)
    if (name === '知识库守卫') setPage('ai-employee-guardian')
    else if (name === 'Listing精造师') setPage('ai-employee-listing')
    else setPage('ai-employee-workspace')
  }
  ```
  - 落地页与 `position` prop 对应关系：
    - `page='ai-employee-guardian'`（L2744）→ `<AIEmployee position="知识库守卫" onBackToHub={() => setPage('ai-employee')} onNavigatePosition={navigateEmployeePosition}/>`（`PAGE_PERM` = `'menu.employee'`，保活）。
    - `page='ai-employee-listing'`（L2743）→ `<AIEmployee position="Listing精造师" initialTab="workbench" .../>`（`PAGE_PERM` = `'menu.employee'`，保活，默认落 `workbench` tab）。
    - `page='ai-employee-workspace'`（L2742）→ `<AIEmployee position="选品调研员" .../>`（`PAGE_PERM` = `'menu.employee'`，保活）。**这里 `position` 是硬编码字符串 `"选品调研员"`，根本不读传入的 `name`**！

- 顶部输入框发送与空提交提示（`handleSubmit`，L46–55）：
  - `text = query.trim()` 为空时弹原生 `alert('请输入任务描述，或从下方场景入口 / 最佳实践 / 商品库中选择一项开始')` 并 return（按钮本身 `disabled` 拦了鼠标，但 Cmd/Ctrl+Enter 键盘路径或程序调用会走到这里）。
  - 非空时固定调 `onEnterAgent(agentNameBySlug('researcher'), text)`——`agentNameBySlug('researcher')` 返回 `'选品调研员'`，因此**无论用户输入的是什么岗位的任务，从顶部输入框发送一律去 `ai-employee-workspace`（选品调研员）**，不做意图识别分流。

- 场景入口（6 项）与最佳实践（4 项）（数据在 `src/shared/agentCategories.ts:376-457`，组件 `SceneEntry` / `BestPracticeGrid`）：
  - **无 `readiness` / 权限门禁**：这两组条目**不查 `agentAccess` 也不过 `hasPermission`**（但仍受目标工作台页 `PAGE_PERM['ai-employee-workspace']` 等为 `'menu.employee'` 兜底——能进 Hub 的都有 `menu.employee`，所以实际都能点）。也**不显示**「即将上线」徽标，看起来像全都能用。
  - **全部未配 `prefillQuery`**（已核实 `agentCategories.ts` 里 `prefillQuery?: string` 只出现在类型定义中，6+4 条数据对象均没有 `prefillQuery` 字段值）！点击时 `handleSceneSelect` 传 `onEnterAgent(agentNameBySlug(scene.targetAgent), scene.prefillQuery)`（`prefillQuery` 为 `undefined`），所以点场景/最佳实践卡片**不会往目标员工输入框预填任何提示词，只是纯跳转**！
  - 场景入口 6 项映射：`选品分析` / `市场分析` → slug `researcher`（→ `选品调研员`）；`Listing 生成` → `listing`（→ `Listing精造师` → `ai-employee-listing`）；`图片生成` → `image-designer`（→ `图片设计师` → 落 `ai-employee-workspace` 选品调研员！）；`成本核算` → `pricing`（→ `产品定价员` → 落选品调研员！）；`FBA 计划` → `logistics`（→ `物流精算师` → 落选品调研员！）。
  - 最佳实践 4 项映射：`宠物美容刷选品分析` → `researcher`；`Listing 六段长文样例` → `listing`；`知识库增量更新` → `guardian`（→ `知识库守卫` → `ai-employee-guardian`）；`竞品差异化分析` → `competitor`（→ `竞品分析员` → 落 `ai-employee-workspace` 选品调研员！）。
  - 总结规律：凡 `agentNameBySlug(...)` 解析结果**不是**精确的 `'知识库守卫'` 或 `'Listing精造师'`（例如 `图片设计师`、`产品定价员`、`物流精算师`、`竞品分析员`）的全部落入 `else` 分支进 `ai-employee-workspace` 并显示「选品调研员」。

- 预填键 `aiEmployee.hubPrefill` 的生产与消费（**重要保活陷阱，已核实源码**）：
  - 生产端 `navigateEmployeePosition`（App.tsx L1536–1537）：只在 `prefillQuery` truthy（非空字符串）时写 `sessionStorage.setItem('aiEmployee.hubPrefill', prefillQuery)`；**当 `prefillQuery` 为 `undefined`/空时不清除旧值**！
  - 消费端 `src/renderer/AIEmployee.tsx:464-476` 的 `useEffect`（**依赖数组是 `[]`，只在组件首次 mount 时执行一次**）：读 `sessionStorage.getItem('aiEmployee.hubPrefill')` → 若 `pending && pending.trim()` 则 `setDraft(pending.trim())` 并 `setActiveTab('home')`（切回首页 tab，**不自动发送**，让用户确认后再发）→ 只要 `pending` 非空串（哪怕 trim 后为空）就 `sessionStorage.removeItem('aiEmployee.hubPrefill')`。
  - 两个叠加后果（改这块前必须理解）：
    1. 顶部输入框和选商品弹窗传的 prefill **首次进入未挂载的工作台**时会正常填进 `draft`；但因为三个 `AIEmployee` 工作台都是 `PageFrame` **保活挂载**的（去过一次后切回 Hub 再进来，组件不重新 mount，`useEffect([])` 不再跑），**第二次及以后从 Hub 发送任务/选商品跳回已挂载的工作台时，预填文本不会出现在输入框里，而是残留在 `sessionStorage['aiEmployee.hubPrefill']` 里**——直到下次整窗刷新/应用重启或工作台被卸载重挂时才突然被消费填进 `draft`（延迟串话！）。而且期间如果点了一个不带 prefill 的部门卡，由于生产端不清旧键，那条陈旧 prefill 还会继续留着等下次重挂时冒出来。
    2. 目标页三岗位已各有专属 `position`（`选品调研员`/`Listing精造师`/`知识库守卫`），把 `Listing精造师` 的 prefill 送到正确页没问题；但点「最佳实践 → 知识库增量更新」时 `prefillQuery` 是 `undefined` 所以只跳 `ai-employee-guardian` 不预填，行为自洽。

- 两个弹窗的构成与关闭行为：
  - 技能选择器弹窗（L167–172）：`{showSkillModal && <SkillSelector employeeName="选品调研员" onClose={() => setShowSkillModal(false)} />}`。**只传两个 props**：`employeeName` 硬编码为 `'选品调研员'` 和 `onClose`。它**不传 `onSelectSkill` 之类的回填回调给 Hub**——技能选择/查看逻辑完全封装在 `SkillSelector` 组件内部，选中技能不会写回 Hub 的 `query` 输入框，也不会触发 Hub 的 `onEnterAgent` 跳转（Skills 列表与详情由 `SkillSelector.tsx` 自己管理）。
  - 商品库弹窗（L175–193）：外层 `<div className="ai-employee-modal-backdrop" role="dialog" aria-modal="true" aria-label="商品库" onClick={() => setShowProductModal(false)}>`，内层 `<div className="ai-employee-modal ai-employee-modal-wide" onClick={e => e.stopPropagation()}>`（点内容区阻止冒泡，点遮罩或关闭按钮关闭）。内嵌 `<ProductLibrary onSelect={handleProductSelect} onClose={() => setShowProductModal(false)} />`。
  - 选中商品 `handleProductSelect(item)`（L68–71）：先 `setShowProductModal(false)` 关弹窗，再调 `` onEnterAgent(agentNameBySlug('researcher'), `请基于已选商品「${item.title}」分析跨境市场机会…`) ``——固定发给「选品调研员」，prefill 文案为 `` `请基于已选商品「${item.title}」分析跨境市场机会…` ``（结尾带省略号字符 `…`），同样受上述 `aiEmployee.hubPrefill` 保活消费限制。
  - 弹窗与原生浏览器视图的兼容性：商品库弹窗带了 `role="dialog"`、`aria-modal="true"` 和 `-backdrop` class，能被全局 `modalSuppression.ts` 正确识别并抑制底层原生 `WebContentsView`；`SkillSelector` 内部若也用了同类 backdrop/dialog 标记同理。

## 3. 硬门禁与禁止事项

- 栏目门禁与卡片权限门不可混同：
  - 进入 Hub 必须 `canMenu('menu.employee')`（`aiModuleNav` + IIFE 外层）。部门卡的 `agentAccess`（`!agent.perm || hasPermission(profile, agent.perm)`）只拦视觉传媒部三张带 `perm` 的卡（`menu.art.studio`、`menu.art.realshift`、`menu.video`）以及将来配了 `perm` 的智能体卡；**视觉传媒部 3 张卡的 `perm` 属性不能删**，删了无权限成员会看到「已上线」并点进去撞 `pageAllowed` 空页。
  - 不可点卡片必须用 `onClick` 内的 `live` 判断拦截，不能只靠 CSS `pointer-events: none` 或视觉置灰（键盘/读屏仍可能触发 click）；改 `coming` 样式或 `aria-disabled` 时保留无障碍属性一致性（徽标 `（无权限）`/`（即将上线）` 后缀同步）。
- 岗位中文名与 slug 映射精确性：`navigateEmployeePosition` 用**全等字符串**比对 `'知识库守卫'` 与 `'Listing精造师'`（`Listing` 与 `精造师` 之间无空格）。修改 `agentCategories.ts` 里 agent 的 `name` 字段（例如改成 `Listing 精造师`）会静默导致 `name === 'Listing精造师'` 失配，把 Listing精造师错误路由到 `ai-employee-workspace`（选品调研员）！改岗位名必须同步改 `navigateEmployeePosition`、三岗位 `PAGE_PERM` 挂载与对应规则文件。
- 未上线岗位的展示诚实性：`竞品分析员`、`产品定价员`、`类目优选员` 当前 `readiness: 'coming-soon'`，部门卡置灰不可点是产品刻意设计——不得为了让它们「能点」而在 Hub 里放开 `live` 限制跳 `ai-employee-workspace`（那样会把用户送进「选品调研员」岗位冒充竞品/定价/类目分析，严重误导）。同样，场景入口与最佳实践里指向这些岗位或 `图片设计师`/`物流精算师` 的条目当前会落到选品调研员，若要修「点了成本核算却进选品调研员」问题，正确方案是为目标岗位建独立 `AppPage`/路由（或带 `position` 参数导航）并配置对应权限与规则文件，**不能**在 `navigateEmployeePosition` 里简单把 slug 当 `position` 塞进 `AIEmployee`（`AIEmployee` 只支持白名单内已适配的岗位工作台，且权限 `PAGE_PERM` 与规则映射需同步）。
- `prefillQuery` 与 `sessionStorage` 使用纪律：
  - `aiEmployee.hubPrefill` 是跨页一次性传参通道，值不进入 URL、不持久到 localStorage。
  - 修改预填传递逻辑时**必须同时改生产端（`navigateEmployeePosition` 无 prefill 时清理旧键）和消费端（把 `[]` mount-only 改为能在保活重新激活时消费的机制，例如监听 `active`/`page` 或自定义事件，消费后立刻 `removeItem`）**，只改一端会造成「跳过去没填，下次刷新突然填出来」的延迟串话 bug。修改涉及 `AIEmployee.tsx` 前，必须先完整阅读对应目标岗位的规则文件（`employee-researcher.md` / `employee-listing.md` / `employee-guardian.md`）。
- 弹窗 props 契约不可乱接：`SkillSelector` 目前契约就是 `{ employeeName, onClose }`，不要给它传一个它根本不读的 `onSelectSkill` 就以为「在 Hub 选技能能填进输入框」——若要实现「选技能回填任务输入框」，需先改 `SkillSelector` 接口并同步 preload/类型/测试。商品库弹窗必须保留 `role="dialog"` 与 `ai-employee-modal-backdrop` class，否则原生浏览器视图遮挡弹窗；点遮罩关闭与内层 `stopPropagation` 都要保留。
- `onOpenPage` 直接 `setPage` 的边界：Hub 的 `onOpenPage` 是 App 内联 `target => setPage(target as AppPage)`，不经过 `pageAllowed`；因此 `CrossborderAgentGrid` / `agentCategories` 里给卡片配 `targetPage` 时只能填真实存在的 `AppPage`（如 `'image-studio'`、`'realshift'`、`'ai-video'`），禁止填未挂载的路由字符串导致主内容区空白。
- 规则粒度边界：本 Hub 内部没有子路由 tab（部门分组只是静态标题，不是 tab），统一对应 `employee-hub` 一篇规则；三个岗位工作台各有独立 `page` 与专属规则文件，不要把 Hub 规则与岗位工作台规则合并。

## 4. 错误文案与持久化边界

- 页面文案真值表：
  - 主标题 `<h1>`：`跨境电商AI员工`；`<section>` aria-label `AI 运营助手`；分区标题：`跨境智能体`、`场景入口`、`最佳实践`。
  - 输入框 placeholder：`💬 输入你的任务或选择下面的员工开始…`；`aria-label`：`任务输入`。
  - 工具栏按钮：附件（icon `📎`，title/aria-label `附件`，原生 disabled）、`📦 商品库`、`🤖 AI智能体`（title `AI智能体`）、`发送`。
  - 空提交 alert 原文：`请输入任务描述，或从下方场景入口 / 最佳实践 / 商品库中选择一项开始`。
  - 部门分组标题：`一、跨境营运部`、`二、产品优化部`、`三、视觉传媒部`；分组副标 `{N} 个智体`（如 `4 个智体`、`1 个智体`、`3 个智体`）。
  - 卡片徽标：`已上线` / `无权限` / `即将上线`（或数据上的 `Beta`，以 `readinessLabel` 为准）；`aria-label` 后缀规则：`live` 无后缀，`!live && permitted` 后缀 `（即将上线）`，`!permitted` 后缀 `（无权限）`（完整格式见上文 `` `${agent.name} - ${agent.description}...` ``）。
  - 部门卡名精确字符串：`选品调研员`、`竞品分析员`、`产品定价员`、`类目优选员`、`Listing精造师`（无空格）、`产品美图员`、`设计洗图员`、`AI视频`。
  - 商品库选中后预填模板：`` 请基于已选商品「${item.title}」分析跨境市场机会… ``（`「」` 中文直角引号包裹商品标题，结尾为中文省略号 `…`）。
  - 商品库弹窗 `aria-label="商品库"`；`SkillSelector` 固定接收 `employeeName="选品调研员"`。
- 错误与空态表现：Hub 自身不发业务 IPC/HTTP 请求（商品数据请求由子组件 `ProductLibrary` 内部发起并自行展示其加载/错误态；技能列表由 `SkillSelector` 内部加载并自行展示），Hub 本身没有 `[role="alert"]` 错误横幅、没有 loading spinner、没有全局空态组件——当某组卡片数组为空时只是少渲染几行卡片，不会显示「暂无数据」。除空提交 `window.alert` 外，页面操作失败（如 `sessionStorage` quota 满）被 `try { ... } catch { /* ignore quota */ }` 静默吞掉，不弹错。
- 持久化与存储键清单：
  - Hub 组件自身 state（`query`、`showSkillModal`、`showProductModal`）**只存在内存**：因 Hub 不在 `PageFrame` 内、不保活，切去任何其它 `page`（哪怕打开商品库选了商品跳转）再返回 Hub，输入框 `query` 必清空、弹窗必关闭。
  - Hub 唯一**间接**写入的 sessionStorage 键（通过 App 的 `navigateEmployeePosition`）：`sessionStorage['aiEmployee.hubPrefill']`（字符串，存非空 prefill 文本）。写入后由目标 `AIEmployee` 组件 mount 时消费并 `removeItem`；受保活 `useEffect([])` 影响，可能短暂残留直到下次工作台挂载（见第 2 节陷阱说明，禁止其它模块乱用这个键当长期存储）。
  - Hub 不读写 localStorage。跨页相关的 App 级 sessionStorage 键 `yd:last-page` 会记录 `'ai-employee'`（重启恢复时若 `pageReachable` 通过则回 Hub，否则回退首个可访问栏目）；侧栏栏目记忆 `sectionMemory` 记录 AI员工栏目上次所在的成员页（`ai-employee` 或三岗位 `page` 之一），决定下次点侧栏「AI员工」落点。
