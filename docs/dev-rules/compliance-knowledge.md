# 开发规则：AI总部 → 合规知识库

pageKey：`compliance-knowledge`　对应文件：`docs/dev-rules/compliance-knowledge.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位与路由：规则键与 label 为「AI总部 → 合规知识库」（卡片确实挂在 `ai-hq` 页），但 `location.page === 'compliance-knowledge'`，且侧栏归属属于 `'ai-planet'` 栏目（见第 2 节），名字带「AI总部」不代表侧栏高亮 AI总部。
- 挂载锚点（`src/renderer/App.tsx` L2746）：
  `{alive('compliance-knowledge')&&<PageFrame show={page==='compliance-knowledge'}>{pageAllowed('compliance-knowledge')&&<ComplianceKnowledgePage/>}</PageFrame>}`
  - `ComplianceKnowledgePage` 内联定义于 `App.tsx` L6386–6446，零 props，**没有 `onBack` 也没有返回按钮**；子组件 `ComplianceDocumentReview` 定义于 L6448–6454。
  - 不在 `aiModuleNav`（L122–136）中 → L2732 通用栏目 IIFE `!current` 返回 `null`，不与本分支重复。
  - 开发规则键：`DIRECT_PAGE_RULE_PAGES['compliance-knowledge'] = 'compliance-knowledge'`，`resolveDevRuleKey` 优先命中，忽略 `subTab`/`ebayTab`/`optimizeMode`。
- 权限门禁精确口径：
  - `PAGE_PERM['compliance-knowledge'] = 'menu.planet.compliance'`（L1390）。`menu.planet.compliance` 在 `src/shared/menuPermissionTree.ts` 中是 **`menu.hq.cards` 的成员**（不在 `menu.planet.cards`，也不是顶级树节点 code）！
  - 因此 `canMenu('menu.planet.compliance')` 找不到同名顶级节点而退化为 `hasPermission(profile, 'menu.planet.compliance')`；`pageAllowed('compliance-knowledge')` = `hasPermission(profile, 'menu.planet.compliance')`（owner/`'ALL'` 放行）；不在 `aiModuleNav` 故 `pageReachable` 与 `pageAllowed` 相等。
  - 侧栏「AI总部」按钮显示看 `canMenu('menu.hq')`（`menu.hq` 或 `menu.hq` 任一二级卡——包含 `menu.planet.compliance`！）；侧栏「AI星球」按钮显示看 `canMenu('menu.planet')`（`menu.planet` 或 `menu.planet.ops` 或 `menu.cb-news`——**不含 `menu.planet.compliance`**）。
  - 预设角色落点（`server/src/modules/rbac/permissions.ts` `PRESET_ROLES`）：`OPERATOR` 同时有 `menu.hq` 与 `menu.planet.compliance`，入口正常；`VIEWER` 有 `menu.planet.compliance` 但**没有 `menu.hq` 及任何 `menu.hq` 二级卡**（`canMenu('menu.hq')` 为 false，看不到侧栏 AI总部、进不了 `ai-hq` 卡片页），同时 `canMenu('menu.planet')` 也为 false（除非另有 `menu.planet`/`ops`/`cb-news`）→ **正常 UI 无任何卡片能点到本页**，只能靠刷新恢复 `yd:last-page='compliance-knowledge'`（`pageAllowed` 放行）或直接 `setPage` 进入。
  - 渲染层与主进程均**不检查 `compliance.manage` 权限码、不检查 `profile.isOwner`**：`menu.planet.compliance` 持有者（含 VIEWER）进入页面后即可执行全部新增/编辑/审核/启停/导出操作。主进程 `compliance:*` handler（`src/main/main.ts` L4742–4823）同样不做权限/session/org 校验；除 `compliance:workspace`（`database?.getComplianceKnowledgeWorkspace() ?? 空兜底`）外，其余 handler 在 `database` 未初始化时抛 `'数据库尚未初始化'`。
- 数据真值源：本机 Electron `userData/sourcing-data.sqlite`（`AppDatabase` 本地 SQLite 表 `compliance_*`），**按机器隔离、不按组织 `org_id` 隔离**（同一台电脑切换组织/账号看到的是同一份本地合规库）；与 MaxKB 远端知识库不是同一存储。
- 保活语义：
  - `'compliance-knowledge'` 在 `KEEP_ALIVE_PAGES` 中（受 `pageKeepAlive.test.ts` 守卫）。`alive` 一旦 true 永不回 false；`PageFrame` 切走仅 `display:none` 隐藏并传 `PageVisibilityContext=false`。
  - 内层 `pageAllowed('compliance-knowledge')` 为 false 时真正卸载 `<ComplianceKnowledgePage/>`（丢失全部 state）。
  - 正常保活隐藏时保留的 state：`tab`、`selectedRuleId`、`selectedProfileId`、`profileDraft`、`draft`、`documentDraft`、`templateDraft`、`message`、`failure`、`busy`。
  - 三个编辑弹窗用 `<PagePortal>` 渲染到 body：**页面隐藏时 Portal DOM 被卸载（`PagePortal` 行为），但 draft 与 `editing` 布尔 state 仍在父组件里保留** → 切回本页时未关的弹窗会原样重新弹出（含未保存草稿）。弹窗 class `compliance-editor-backdrop` 含 `-backdrop`，可见时命中 `modalSuppression` 抑制原生浏览器视图（本页本身也调 `browser.hide()`）。

## 2. 流程框架与上下游衔接

- 上游入口（唯一 UI 卡片入口）：`ai-hq` 栏目首页（L2732 `page==='ai-hq'` 分支，外层门禁 `canMenu('menu.hq')`）第 12 张卡：
  `hasPermission(profile,'menu.planet.compliance')` 包裹，`<div className="ai-crossborder-card clickable" onClick={()=>setPage('compliance-knowledge')}>`，logo 色 `#0d9488`，`<b>合规知识库</b>`（**无 `<small>` 副标**），`<em className="ready">进入</em>`。
  - 上游规则见 `docs/dev-rules/ai-hq-home.md`（规则键 `ai-hq-home`）。`ai-planet` 首页（`docs/dev-rules/ai-planet-home.md`）**没有**合规知识库卡片。
- 侧栏高亮与栏目记忆的「入口与归属错位」（核心事实，测试与验收不得写反）：
  - `src/renderer/sectionMemory.ts` 的 `SECTION_MEMBER_PAGES['ai-planet'] = ['ai-planet', 'compliance-knowledge', 'ops-knowledge', 'cb-news']` 包含本页，而 `SECTION_MEMBER_PAGES['ai-hq']` **不含**本页。
  - 故 `sectionOfPage('compliance-knowledge') === 'ai-planet'`：在本页时若侧栏「AI星球」按钮被渲染（`canMenu('menu.planet')` 为 true），高亮的是**「AI星球」**而不是「AI总部」（若 `menu.planet.compliance` 单独持有而无 `menu.planet`/`ops`/`cb-news`，「AI星球」按钮不渲染，侧栏无高亮）。
  - 访问本页 `record('compliance-knowledge')` 写入内存栏目记忆 `ai-planet → compliance-knowledge`。
    - 点击侧栏「AI星球」（若可见）：`resolveSectionTarget` 用 `pageAllowed` 判定记忆页，`pageAllowed('compliance-knowledge')` 为 true（有 `menu.planet.compliance`）→ **留在本页，回不到 `ai-planet` 首页**。
    - 点击侧栏「AI总部」（若可见）：`'ai-hq'` 栏目记忆未被本页污染，按 `ai-hq` 自身记忆或 `SECTION_HOME_PAGES['ai-hq']='ai-hq'` 跳转（目标要求 `pageAllowed`，`ai-hq` 在 `PAGE_PERM` 吗？不在 `aiModuleNav` 之外——`ai-hq` 在 `aiModuleNav`，`PAGE_PERM` 无 `'ai-hq'` → `pageAllowed('ai-hq')` 恒 true，能落到 `ai-hq`，但 `ai-hq` 外层 L2732 要求 `canMenu('menu.hq')`，仅持有 `menu.planet.compliance` 时 `canMenu('menu.hq')` 为 true 故可见）。
- 刷新恢复与权限收回：
  - `sessionStorage['yd:last-page']` 由 App 在 `[page]` effect 写为 `'compliance-knowledge'`；刷新时 `[profile]` effect 调 `src/renderer/pageLanding.ts` 的 `resolveProfileLandingTarget` 并经 `canRenderPageContent` 校验真实渲染门禁（有 `menu.planet.compliance` 即可恢复本页，不要求 `menu.hq`；不要求首帧 `ie-browser` `pageReachable` 通过）。
  - `profile` 引用变化导致 `menu.planet.compliance` 被收回 → `canRenderPageContent('compliance-knowledge')` 为 false → 自动纠偏到 `resolveLandingFallback`：首个非 `hidden` 且 `canMenu` 通过的栏目首页（取 `SECTION_HOME_PAGES[item.page] ?? item.page` 且可渲染者优先）→ 无可见栏目但有 `dashboard.view` 则落 `'dashboard'`（IIFE 前置分支真实渲染 `<Dashboard/>`）→ 否则落全员可达的 `'system-admin'` 个人自助页。
  - 若 `profile` 引用未变但 `pageAllowed` 变 false（如直接改 state），`PageFrame` 内只剩 `false`，不渲染「无权限」提示也不自动跳走。
- 全局联动：本页不在 `App.tsx` L1900 白名单内且 `page !== 'tasks'` → 进入本页 App 调 `window.desktop.browser.hide()` 隐藏原生浏览器视图。`selectionModulePages`（L2623）不含本页 → 不渲染货盘采集流程导航条。
- 工作区加载与全局错误/成功条（L6401–6428）：
  - `load()`（L6401）调 `window.desktop.compliance.workspace()`（IPC `compliance:workspace` → `database.getComplianceKnowledgeWorkspace()`），成功 `setWorkspace` 并清空 `failure`；失败 `setFailure(readableError(reason, '合规知识库加载失败'))`（此处用了 `readableError` 剥前缀，与 `ops-knowledge` 不同）。
  - 触发时机：仅**挂载时 `useEffect(..., [])`（L6402）跑一次**、各变更操作成功后 `await load()`、以及 `ComplianceDocumentReview` 的 `onChanged={load}`。保活隐藏再切回**不会重跑 `load()`**。
  - **首载失败死锁坑（L6423）**：`if(!workspace) return <section className="compliance-page"><div className="compliance-loading">{failure||'正在读取合规知识库…'}</div></section>`——首次加载失败且 `workspace` 为 null 时，页面只显示 `.compliance-loading` 纯文本错误（**无 `role="alert"`、无重试按钮、无 12 个栏目页签**）；切走再切回因保活不重挂载也不重跑 `load()`，会**一直卡在错误文本上**直到刷新应用或权限先失后得触发卸载重挂。
  - `workspace` 非空后：L6428 失败条 `{failure && <div className="compliance-alert error" role="alert">{failure}</div>}`；成功条 `{message && <div className="compliance-alert success" role="status" aria-live="polite">{message}<button aria-label="关闭提示" onClick={()=>setMessage('')}>×</button></div>}`。`message` **从不自动消失**，只能点 `×` 或下一次成功覆盖；多数操作开头 `setFailure('')` 但**不清 `message`**（旧成功文案会留到新成功覆盖），而 `saveProfile`（L6411）与 `saveDocument`（L6414）catch 前**连 `setFailure('')` 都不做**。
  - `getComplianceKnowledgeWorkspace()` 在 `AppDatabase.ts` L4681 开头调用 `expireComplianceReleasePermits()`——**读取工作区有写库副作用**（把过期许可置为过期态）。
- 12 个栏目页签（`type Tab` L6387，容器 `.compliance-tabs` `role` 无、`aria-label="合规中心栏目"` L6427，按钮带 `aria-current` 与 `active` class；带计数徽标 `<em>` 的仅以下 4 个）：
  1. `overview` 运营总览（无 `<em>`）
  2. `profiles` 商品档案（无 `<em>`）
  3. `templates` 类目模板（无 `<em>`）
  4. `reviews` 复核任务（无 `<em>`）
  5. `monitoring` 持续监测（无 `<em>`）
  6. `approvals` 变更审批（`sourceChanges` 中 `status==='PENDING_REVIEW'` 计数 >0 时显示 `<em>`）
  7. `permits` 发布许可（`metrics.validPermits` 真值时显示 `<em>{metrics.validPermits}</em>`）
  8. `enforcement` 在售监管（`metrics.openEnforcementCases` 真值时显示 `<em>`）
  9. `alerts` 告警审计（`alerts` 中 `status==='OPEN'` 计数 >0 时显示 `<em>`）
  10. `platform` 平台规则（无 `<em>`）
  11. `regulations` 国家法规（无 `<em>`）
  12. `recalls` 风险召回（无 `<em>`）
- 各栏目内容与后端门禁细节：
  - `overview`（L6432 + L6441）：两组 `.compliance-metrics` 共 8 张指标卡：
    - 上组：`商品合规档案`（`metrics.profiles`，副标 `已进入持续监测`）、`待处理任务`（`openTasks`，`规则、资料与复核`）、`过期/将过期文件`（`expiringDocuments`，`需及时更新`）、`P0 阻断商品`（`blockedProducts`，`不允许进入发布`）。
    - 下组：`已启用规则`（`activeRules`，`进入检查引擎`）、`待人工审核`（`pendingReview`，`未生效规则`）、`官方召回`（`recalls`，`本地可检索`）、`待同步来源`（`staleSources`，`超过 7 天或未配置`）。
    - `.compliance-overview-grid` 两块：`权威数据源`（副标 `未配置的来源不会伪装成已同步`；状态映射 `READY`→`可用`、`ERROR`→`同步异常`、其他→`待配置`）与 `发布前门禁`（副标 `检查结果不只是参考分数`；4 个级别说明：`P0 禁止发布` 禁售、确认侵权或命中召回 / `P1 待人工复核` 关键证书或安全信息不足 / `P2 整改后重检` 图片、文案或属性需修复 / `已通过` 才能进入线上发布）。
  - `profiles`（L6433）：左 `<aside>` 标题 `商品合规档案`（`{profiles.length} 个商品`），商品按钮文案 `{title||productId}` 与 `{marketplaceSite} · {categoryName||'未设类目'} · {N}份资料`，点击 `openProfile`（在 `workspace.profiles` 找不到时静默 return；找到则 `setSelectedProfileId` 并 `setProfileDraft({...profile})`）。右侧是**嵌套 `<main>`**（位于 App `<main>` L2702 内），未选商品时 `.compliance-v2-empty` 文案 `选择商品后维护制造商、责任人、型号、批次、标签和证书资料。`。
    - **没有「新建商品档案」按钮**：档案只能由合规检查 `runComplianceCheck` 内部 `saveComplianceProfile`（`AppDatabase.ts` L4928）或批量重检链路创建。
    - 11 个文本字段：`brand` 品牌、`manufacturer` 制造商、`importer` 进口商、`euResponsiblePerson` 欧盟负责人、`model` 型号、`batchNumber` 批次、`barcode` 条码、`originCountry` 原产地、`materials` 材料、`ageGrade` 适用年龄、`batteryType` 电池类型。按钮 `保存档案`/`保存中…` → `compliance:profile:save` → 成功 `message='商品合规档案已保存。'`（兜底失败文案见 `saveProfile`）。
    - 下方 `.compliance-document-section`（提示 `文件审核状态直接参与发布门禁`）：`＋ 添加文件`（`startDocument` 要求 `selectedProfileId` 非空，否则不动作；默认 `documentType:'SAFETY_DOCUMENT'`、`status:'PENDING_REVIEW'`）。列表显示原始状态 class `document-status ${status.toLowerCase()}` 与 `{documentType} · {fileName||'未上传文件'}` + 可选 ` · 有效至 ...`；审核通过/驳回按钮只在 `reviews` 页签提供。
    - 文件弹窗（L6430 `<PagePortal>` + `.compliance-editor-backdrop` + `<form className="compliance-editor">`，标题 `<b>添加合规文件</b>`）：`文件类型`（必填纯文本，自由输入字符串）、`文件名称`（必填）、`证书/文件编号`、`签发机构`、`适用型号`、`适用国家`、`签发日期`（date）、`有效期`（date）；`.compliance-file-picker` 内 `选择文件` 按钮调 `compliance:chooseDocument`（`main.ts` L4765–4770，`dialog.showOpenDialog` title `选择合规资料`，扩展名 `['pdf','png','jpg','jpeg','doc','docx','xls','xlsx']`，**选中当下立即 `fs.copyFileSync` 复制到 `userData/compliance-files/${Date.now()}-${清理后文件名}`** → 随后取消弹窗会在磁盘留下孤儿文件）。提示文案 `上传后默认待审核，不会直接解除发布门禁`；提交 `保存并提交审核`（`disabled={busy==='document'}`）→ `saveComplianceDocument` → `message='合规文件已存档，当前状态为待审核。'`，关闭 `documentDraft(null)`。
  - `templates`（L6434）：`类目合规模板` + `＋ 新建模板`（默认草稿 `platform:'EBAY'`，`marketplaceSite`/`country`/`category` 为 `'ALL'`，`requiresManualReview:true`，`active:true`）。模板卡显示 `{platform} · {marketplaceSite} · {country} · {category}`、`已启用`/`已停用`、`必填字段：` 与 `必需文件：`（`join('、')||'无'`）、`发布前需人工复核`/`资料齐全可自动通过` 和 `编辑` 按钮（**列表里没有启用/停用开关按钮**，只能编辑保存）。弹窗（L6431 `<b>{templateDraft.id?'编辑类目模板':'新建类目模板'}</b>`）含 `.editor-grid` 输入与 checkbox `发布前需人工复核`；4 个逗号分隔字段只按英文逗号 `,` split（**中文全角逗号 `，` 不拆分**）。提交 `保存模板`（`disabled={busy==='template'}`）→ `compliance:template:save` → `message='类目合规模板已保存。'`。
    - 模板引擎规则（`AppDatabase.ts`）：仅 `template.active && complianceScopeMatches` 生效；必需文件缺失（认可的状态只有 `status==='APPROVED' || status==='EXPIRING'`，L4940）→ 生成 `P1` `CATEGORY-DOCUMENTS-REQUIRED`（`requiresReview:true`）；`requiresManualReview && !missingDocuments.length` → `P1` `CATEGORY-MANUAL-REVIEW`。
  - `reviews`（L6429 + L6435）：上半 `<ComplianceDocumentReview documents={workspace.documents} onChanged={load}/>` 只筛 `status==='PENDING_REVIEW'`：
    - 空态 `<section className="compliance-document-review">`：`<b>证书与文件待审核</b><small>当前没有待审核文件</small>` + `<span>0</span>`；非空副标 `只有人工核验通过后才参与发布门禁`，计数 `<span>{pending.length}</span>`，每条显示 `{document.name}` 与 `{document.documentType} · {document.fileName||'未上传文件'} · 商品 {document.productId}`，按钮 `驳回` / `核验通过`（`disabled={busy===document.id}`）。
    - `decide`（L6451）：`window.prompt('请输入核验依据' | '请输入驳回原因', '已核对型号、签发机构和适用市场' | '文件与当前商品或销售市场不匹配')`，`!note`（空串或取消）直接 return；`try { await saveDocument(...); await onChanged() } finally { setBusy('') }` **没有 `catch`** → `saveDocument` 内部抛错或 `onChanged` 失败会变成未处理 rejection，页面静默无错误条。
    - 下半 `合规复核与整改任务`（`{metrics.openTasks} 项待处理`，统计 `OPEN`/`IN_REVIEW`）：任务卡显示 `riskLevel`、标题、`{taskType} · 商品 {productId}`、详情、`期限 ... · assignee · resolution`、原始英文 `task.status`。按钮 `接收复核`（`OPEN`→`'IN_REVIEW'`，prompt `请输入复核负责人` 默认 `合规专员`，成功 `任务已进入复核。`）与 `完成处理`（`status!=='RESOLVED' && status!=='DISMISSED'`→`'RESOLVED'`，prompt `请输入处理结论` 默认 `已核验并完成整改`，成功 `合规任务已留痕并完成。`；注意传参里 `resolution` 填的是该输入值、`assignee` 传空串 `''`）。
  - `monitoring`（L6440）：
    - 头部 `规则与商品持续监测`（说明 `三个官方召回库和三个平台政策来源每 24 小时检测；来源变化生成待审核规则版本，并重新执行相关商品门禁。`）+ `全部商品重检`（`disabled={busy==='recheck'}`）+ `.monitoring-platforms` 三张平台卡 `eBay`/`Ozon`/`AliExpress`，按钮分别为 `重检 eBay`/`重检 Ozon`/`重检 AliExpress` → `recheckProfiles`（`compliance:profiles:recheck` → `database.recheckComplianceProfiles`，`country` 默认 `'ALL'`）。成功 `message`：`` `持续重检完成：检查 ${result.checked}/${result.total} 个，阻断 ${result.blocked} 个，待复核 ${result.reviewRequired} 个，跳过 ${result.skipped} 个。` ``，兜底 `商品批量重检失败`。DB 循环（`AppDatabase.ts` L4991–5000）中 `runComplianceCheck` 成功才 `checked+=1` 并累计 passed/blocked/reviewRequired/recheckRequired，抛错 `catch { skipped+=1 }`（即 `skipped` 实为异常跳过数）。
    - `权威来源状态` 面板（说明 `检测失败会保留错误，不会把登录页、验证码或空页面当成政策正文。`）：遍历 `workspace.sources` 渲染 `.monitoring-source`——圆点 class `source-dot ${syncStatus.toLowerCase()}`，主文案 `{authority} · {syncMode} · {lastCheckedAt ? '最近检测 '+... : '尚未检测'}{changeCount ? ' · 已发现 N 次变化' : ''}`，有 `lastError` 时 `<small className="source-error">`；按钮 `disabled={busy.startsWith('sync:')}`，文案 `{busy===`sync:${id}` ? '检测中…' : source.sourceType==='PLATFORM' ? '立即检测' : '立即同步'}`；尾部 `<em>` 状态文案为 `READY`→`可用`、`ERROR`→`检测异常`（**注意总览页写 `同步异常`，这里写 `检测异常`，两处不同**）、其他 `待配置`。
    - `syncSource(sourceId)`（L6408）：`busy='sync:'+sourceId`、`setFailure('')` → `compliance:source:sync`（`main.ts` L4820–4823 → `syncComplianceSource` L2178–2182）。三档成功文案：`result.imported !== undefined` → `` `${label} 官方数据同步完成：${result.imported} 条；对应市场商品已重新检查。` ``；否则 `result.changed` → `` `${label} 检测到变化，已生成 ${result.versionsCreated||0} 个待审核规则版本。` ``（虽然平台政策变化也会触发重检，此文案未提重检数）；否则 `` `${label} 检测完成，官方内容没有变化。` ``。catch 兜底 `` `${label} 自动检测失败` ``。
    - `syncComplianceSource` 分发：`source-cpsc`→`syncCpscRecalls`、`source-uk-opss`→`syncUkOpssRecalls`、`source-eu-safety-gate`→`syncEuSafetyGateRecalls`、`source-ebay`/`source-ozon`/`source-aliexpress`→`syncPlatformPolicySource`，未知来源抛 `'当前合规来源不支持自动检测'`。
    - `syncPlatformPolicySource`（`main.ts` L2156–2173）：非 `PLATFORM` 来源抛 `'平台政策来源不存在'`；带 Chrome UA 请求；`!response.ok` 抛 `` `${source.name} 返回 ${response.status}` ``；`normalizedPolicyText` 剥离 script/style/svg/注释/标签及 session/nonce id；清洗后 `text.length < 500` 或命中 `/(captcha|access denied|verify you are human|unusual traffic)/i` 抛 `` `${source.name} 未返回可验证的政策正文` ``；对正文算 sha256 调 `recordCompliancePolicySnapshot`；任何异常先 `database.markComplianceSourceError(sourceId, message)` 记录 `last_error` 再 rethrow。
    - `recordCompliancePolicySnapshot`（`AppDatabase.ts` L4816–4832+）：来源不存在抛 `'合规来源不存在'`；首次无旧 hash 只记基线 hash + `READY` + 时间戳，返回 `{changed:false, versionsCreated:0}`（**首次同步不算政策变化，不生成待审版本**）；hash 相同只更新检测时间与 `READY`；hash 变化需 `platformBySource`（`source-ebay`→EBAY、`source-ozon`→OZON、`source-aliexpress`→ALIEXPRESS，其余抛 `'当前来源不支持政策变化检测'`），在 `BEGIN IMMEDIATE` 事务里对该平台 `review_status IN ('ACTIVE','PENDING_REVIEW')` 的规则生成待审新版本与来源变化记录。
    - 后台定时器 `scheduleComplianceSourceSync()`（`main.ts` L2185–2196）在 `createWindow()`（L2284）启动，用模块级 `complianceSyncScheduled` 防重入，**不依赖本页是否挂载**。每次同步并发对 6 个固定 sourceId 发起异步 `void syncComplianceSource(...).catch(error => console.warn(...))`；触发条件里的 `stale` 按 **`lastCheckedAt`** 判断（`!lastCheckedAt || Date.now()-Date.parse(lastCheckedAt) > 24h`）→ 启动后 `setTimeout(sync, 2000)` 先跑一次，之后 `setInterval(sync, 24h).unref()`。
    - **双时钟口径不一致（已知事实）**：`getComplianceKnowledgeWorkspace`（`AppDatabase.ts` L4711）算 `staleSources`（总览「待同步来源」指标与文案「超过 7 天」）用的是 **`lastSyncedAt`** 超过 7 天（或空）；而来源状态列表显示的是 **`lastCheckedAt`**、后台 24h 调度也按 `lastCheckedAt` 判断。召回源天天检测成功但若未走 `lastSyncedAt` 更新或反之，两个数字口径会不一致，不得强行在规则里写成同一个时间字段。
    - `官方政策变化记录` 面板（`sourceChanges.length > 0` 时显示）：徽标 `change.status==='REVIEWED' ? '已审核' : '待审核'` —— **`REJECTED` 在这里也被显示成 `'待审核'`**（与 `approvals` 页签把 `REJECTED` 映射成 `已驳回` 不同），展示 `{change.summary}`、`影响 {affectedRuleIds.length} 条规则`，纯只读（审批按钮在 `approvals`）。
  - `approvals`（L6436）：`官方政策变化审批`（说明 `只有批准后的规则版本才进入检查引擎；驳回会恢复上一有效版本。`），`{N} 项待审批`。空态 `.compliance-audit-empty` 文案 `尚未检测到官方政策变化。`。卡片 class 分 `pending`/`rejected`/`approved`（文案 `待审批`/`已驳回`/`已批准`），含来源名、`detectedAt`、摘要、规则 chips `<b>{code}</b><em>v{currentVersion} · {PENDING_REVIEW?'待生效':ACTIVE?'已生效':'未启用'}</em>` 与历史审批信息；`pending` 时按钮 `驳回变化` / `批准并重检`（busy 文案 `处理中…`）。
    - `reviewSourceChange`（L6418）：连续两个 `window.prompt`——先 `请输入审批人`（默认 `合规负责人`，`!reviewedBy.trim()` return），再 `请输入批准依据`（默认 `已核对官方原文、适用范围和生效日期`）或 `请输入驳回原因`（默认 `变化内容不适用或证据不足`）（`!note.trim()` return）；`setBusy('change:'+id); setFailure('')` → `compliance:source-change:review`；成功后直接 `setWorkspace(result.workspace)`（**不调 `load()`**），`message` = `` `政策变化已${decision==='APPROVED'?'批准':'驳回'}；自动重检 ${result.recheck.checked}/${result.recheck.total} 个商品，阻断 ${result.recheck.blocked} 个。` ``，catch `政策变化审批失败`。
    - DB `reviewComplianceSourceChange`（`AppDatabase.ts` L4741–4775）硬校验顺序：`政策变化记录不存在` → `该政策变化已经完成审批`（`status!=='PENDING_REVIEW'`）→ `请输入审批人` → `请输入审批意见` → 时序门禁 `该来源存在更新的待审批变化，请先处理最新变化`（同 `source_id` 存在 `detected_at` 更晚的 `PENDING_REVIEW` 记录时拦截旧记录）。
      - 批准 `APPROVED`：把所有 `affectedRuleIds` 的 `compliance_rules.review_status` 改为 `'ACTIVE'`，并执行 `UPDATE compliance_source_changes SET status='REVIEWED' ... WHERE source_id=? AND status='PENDING_REVIEW'` —— **会把该来源当前所有待审变化一次性全部标成 `REVIEWED`**（所以才必须用上面的「先处理最新变化」门禁）。
      - 驳回 `REJECTED`：对每条受影响规则把 `current_version = max(1, current_version-1)` 并置 `review_status='ACTIVE'`，变化记录置 `REJECTED`。
  - `permits`（L6437）：`发布合规许可`（说明 `许可绑定商品内容指纹、规则版本和检查记录；有效期默认 7 天，任何关键变化都会自动吊销。`），`{metrics.validPermits} 张有效许可`。空态 `商品通过最新合规检查后，将自动签发发布许可。`。状态文案 `VALID`→`有效`、`REVOKED`→`已吊销`、其他→`已过期`。按钮 `导出许可凭证`/`导出中…` → `compliance:permit:export`（`main.ts` L4796–4803：保存对话框 title `导出发布合规许可`，默认文件名 `compliance-permit-${productId}-${id.slice(0,8)}.json`；用户取消返回 `{canceled:true}` → **不显示任何 message**；成功 `` `发布合规许可已导出：${result.filePath}` ``，失败兜底 `发布合规许可导出失败`）。
  - `enforcement`（L6438）：`在售商品合规监管`（说明 `仅对实际在线商品生成处置单；系统不会擅自操作平台下架，需人工在平台完成后回填结论。`），汇总 4 卡 `紧急下架`/`暂停并复核`/`整改后重检`/`已完成`（前三个统计非 `RESOLVED` 且按 action 类型分组）。空态 `当前没有在售商品合规处置单。`。状态文案 `OPEN`→`待接收`、`IN_PROGRESS`→`处置中`、其他→`已完成`；建议文案三选一：`建议：立即下架并核验召回或禁售范围` / `建议：暂停销售，补充资料并重新检查` / `建议：修正线上内容后重新执行合规检查`；有 `viewUrl` 时渲染 `<a href={item.viewUrl} target="_blank" rel="noreferrer">查看线上商品 ↗</a>`。按钮 `接收处置`（`OPEN`→`IN_PROGRESS`，prompt `请输入处置负责人` 默认 `合规专员`，msg `在售风险已接收处理。`）与 `完成并留痕`（`!=RESOLVED`→`RESOLVED`，prompt `请输入实际处理结论` 默认 `已在平台核验并完成下架或整改`，msg `在售处置已完成并留痕。`）。**不调任何 eBay/Ozon 平台下架 API**，纯本地台账留痕。
  - `alerts`（L6439）：`合规告警与审计` + `导出证据报告`/`导出中…`（`disabled={busy==='export'}`）→ `compliance:evidence:export`（`main.ts` L4804–4811，保存对话框 `导出合规证据报告`，默认文件名 `合规证据报告-${YYYY-MM-DD}.json`，取消无 message，成功 `` `合规证据报告已导出：${result.filePath}` ``，失败兜底 `合规证据报告导出失败`）。汇总 4 卡 `未接收`/`处理中`/`已关闭`/`审计记录`（`auditEvents.length`）。双栏：
    - `告警中心`（副标 `按风险和状态排序`；SQL `CASE status... LIMIT 300`；空态 `当前没有合规告警。`；中文状态文案；按钮 `接收`：`OPEN`→`'ACKNOWLEDGED'`，prompt `请输入接收人或处理说明` 默认 `合规专员已接收`，msg `告警已接收。`；`关闭告警`：`!=RESOLVED`→`'RESOLVED'`，prompt `请输入关闭结论` 默认 `问题已核验并处理`，msg `告警已关闭并留痕。`）。
    - `审计轨迹`（副标 `最近 500 条关键操作`；SQL `ORDER BY created_at DESC LIMIT 500`；空态 `完成同步、检查或复核后，这里会形成审计记录。`；行首 `✓`，含 action/entityType/entityId/detail/createdAt；**无清空或删除审计的 UI**）。
  - `platform` / `regulations`（L6424 + L6442）：
    - 过滤口径：`platform` 页签 `visibleRules` = `workspace.rules.filter(rule => rule.platform !== 'ALL')`；`regulations` 页签 `visibleRules` = `rule.country !== 'ALL' || rule.ruleType === 'PRODUCT_SAFETY'`。
    - 左 `<aside>` 标题 `平台规则`/`国家法规`，`{visibleRules.length} 条结构化规则` + `＋ 新增`（`editRule()` 以 `blankRule()` 打开新规则弹窗）。规则按钮含 `<span className={\`risk ${rule.riskLevel.toLowerCase()}\`}>{rule.riskLevel}</span>`、`<b>{rule.version.title}</b>`、`<small>{rule.code} · v{rule.currentVersion}</small>`、`<em>` 状态（`ACTIVE`→`已启用`、`PENDING_REVIEW`→`待审核`、`INACTIVE`→`已停用`、其他→`草稿`）。
    - 选中兜底陷阱：`selectedRule = workspace?.rules.find(id===selectedRuleId) || workspace?.rules[0]`——**fallback 搜的是未过滤的 `workspace.rules`**，所以切换页签或当前选中规则不在本页签 `visibleRules` 内时，右侧详情可能显示一条左侧列表里根本不存在的规则（`useEffect` L6404 只在 `selectedRuleId` 为空且 `workspace?.rules.length` 变化时填第一个）。
    - 右侧嵌套 `<main>`：无选中时 `<p>暂无规则</p>`。详情含 `<header>` 元信息 `{platform} · {marketplaceSite} · {country}`、`<h2>` 标题、`编辑新版本` 按钮；`.compliance-rule-detail` 4 项 `风险等级`/`规则类型`/`生效日期`/`当前版本`；`判定说明`（`version.summary`）、`整改路径`（`version.remediation`）、`官方依据` 链接 `<a href={selectedRule.version.sourceUrl}>{selectedRule.version.sourceUrl}</a>` —— **裸 `<a href>`，无 `target="_blank"`、无 `rel`、无 `onClick` 拦截**（与 `recalls`/`enforcement` 的 `target="_blank" rel="noreferrer"` 不同；主窗口未挂 `will-navigate` 拦截，点击存在把主窗口渲染层导航去外部网站的危险）。`版本历史` 列出 `v{version}` + `{effectiveFrom} · {createdAt 本地化}`。
    - 底部按钮：`selectedRule.reviewStatus==='ACTIVE'` 显示 `停用规则`（目标 `INACTIVE`），否则显示 `审核并启用`（目标直接 `'ACTIVE'`）→ `changeStatus`；`reviewStatus==='DRAFT'` 额外显示 `提交审核`（目标 `'PENDING_REVIEW'`）。`停用规则`/`审核并启用` 按钮 `disabled={busy===\`status:${selectedRule.id}\`}`。消息：`ACTIVE` → `规则已启用，将进入后续合规检查。`，其他 → `规则状态已更新。`，失败 `规则状态更新失败`。
    - **「审核并启用」无任何弹窗或审批意见输入**，能把 `DRAFT`/`PENDING_REVIEW`/`INACTIVE` 直接置为 `ACTIVE`；DB `setComplianceRuleStatus`（`AppDatabase.ts` L4725–4740）也**不校验状态迁移合法性**（找不到行抛 `合规规则不存在`）。当目标为 `ACTIVE` 时还会：若某 `PENDING_REVIEW` 来源变化的所有受影响规则均已 `ACTIVE`，自动把该来源变化关单为 `REVIEWED`（`reviewed_by='逐条规则审核'`，`review_note='全部受影响规则已逐条启用'`），并对匹配范围的商品档案（按 `platform`、`marketplaceSite`、`country`——`EU` 特殊展开为 `['DE','FR','IT','ES','NL','BE','PL','SE','IE','AT']` 再加 `profile.country`——及 `category` 匹配 `categoryId`/`categoryName`）创建 `RULE_UPDATE` 任务；写审计 `RULE_STATUS_UPDATED`。
  - `recalls`（L6443 逐字核实）：
    - `<div className="compliance-recall-panel">` 头部 `<b>风险召回库</b>`，说明 `美国 CPSC、英国 OPSS 与 EU Safety Gate 均使用官方机器数据自动同步并参与发布门禁。`；`.compliance-recall-actions` 三个 `className="primary"` 按钮均 `disabled={busy.startsWith('sync:')}`：
      - `同步 CPSC`（busy `同步中…`）→ `syncSource('source-cpsc')`
      - `同步 UK OPSS`（busy `同步中…`）→ `syncSource('source-uk-opss')`
      - `同步 Safety Gate`（busy `同步中…`）→ `syncSource('source-eu-safety-gate')`
    - `.compliance-recall-table` 表头 4 列 `召回商品 | 风险 | 日期 | 来源`；有数据时逐行显示 `<b>{item.title}</b><small>{item.products||item.description}</small>`、`{item.hazards||'待核对'}`、`{item.recallDate||'-'}`、来源链接 `<a href={item.sourceUrl} target="_blank" rel="noreferrer">{source?.name||item.sourceId} ↗</a>`（`source` 为 `workspace.sources.find(entry=>entry.id===item.sourceId)`）；无数据时 `<p>尚未同步官方召回数据。点击右上角同步后，数据才会进入本地检查引擎。</p>`。此页签本身无重检按钮（重检在 `monitoring`）。
  - 新增/编辑规则弹窗（L6444 `<PagePortal>` + `<form className="compliance-editor" onSubmit={saveRule}>`）：
    - 标题 `<b>{draft.id?'编辑规则新版本':'新增合规规则'}</b>`，副标 `<small>保存时生成新版本，不覆盖历史依据</small>`，右上 `×`（`type="button"` → `setEditing(false)`）。
    - `.editor-grid` 7 字段：`规则编码`（`input required`）、`风险等级`（`select` 选项 `P0`/`P1`/`P2`/`P3`）、`平台`（text）、`站点`（text）、`国家/地区`（text）、`适用类目`（placeholder `ALL 或具体类目 ID`）、`规则类型`（text）。
    - 其后表单项：`规则标题`（required input）、`判定说明`（required textarea）、`命中关键词（逗号分隔）`（input，`draft.keywords.join(', ')` 显示，onChange 按 `.split(',')` 英文逗号拆分、逐项 `trim()`、`filter(Boolean)`，**不拆中文逗号**）、`必填字段（逗号分隔）`（同样按英文 `,` split）、`整改建议`（required textarea）、`官方来源`（required `type="url"`）、`生效日期`（required `type="date"`）。
    - footer：`取消`（`type="button"`）与主提交 `保存新版本`/`保存中…`（`disabled={busy==='save'}`，submit 触发 `saveRule` 内 `e.preventDefault()`）。所有弹窗的 `×`/`取消` **均不受 `busy` 禁用**，且无 Esc 键监听。

## 3. 硬门禁与禁止事项

- 权限码与挂载门禁不可擅改：
  - 保持 `PAGE_PERM['compliance-knowledge'] = 'menu.planet.compliance'` 与 L2746 的 `alive` + `PageFrame` + `pageAllowed('compliance-knowledge')` 三层结构。不要因 label 叫「AI总部 → 合规知识库」就把它改成 `menu.hq` 或 `canMenu('menu.hq')`——那会改变 `VIEWER` 等只有 `menu.planet.compliance` 卡码角色的现有可达性。
  - 若要补主进程 `compliance:*` 接口权限或收紧 `compliance.manage`/`isOwner` 门禁，属于跨角色行为变更，必须先列「旧条款 vs 新条款」并经用户确认；不得顺手把 VIEWER 可写改成只读而不告知。
- 规则版本与检查引擎联动的核心不变量（改动规则编辑器前必读）：
  - `editRule(selectedRule)`（L6405）把 `id` 与 `reviewStatus` 放进 `draft`；`saveRule`（L6406）`busy='save'`、`setFailure('')` → IPC `compliance:rule:save` → `saveComplianceRule`（`AppDatabase.ts` L4713–4724）：
    - 新版本号 `version = existing ? current_version + 1 : 1`；**已有规则强制 `reviewStatus = 'PENDING_REVIEW'`**（忽略传入的 `draft.reviewStatus`），并**立刻更新主表 `compliance_rules` 的 `review_status='PENDING_REVIEW'` 与 `current_version=<新版本>`**，同时插入 `compliance_rule_versions` 历史行（`condition_json` 存 `{keywords, requiredFields}`）与审计 `RULE_VERSION_CREATED`/`RULE_CREATED`。
    - **后果**：编辑一条 `ACTIVE` 规则并保存后，它**立即退出检查引擎的生效规则集**（尽管弹窗副标写「不覆盖历史依据」——历史版本行确实保留，但主表当前指针已切到待审版本）。
    - 引擎侧（`runComplianceCheck` L4925–4938；`platform==='EBAY'` 在 L4926 短路走 `runEbayDetailPageCheck`，L4885 同样只取 `reviewStatus==='ACTIVE'`）：`scoped` 只含 `reviewStatus==='ACTIVE' && complianceScopeMatches` 的规则；另有 `pending`（`PENDING_REVIEW && complianceScopeMatches`）会为商品追加一条发现项：`ruleCode:'KNOWLEDGE-REVIEW-PENDING'`、`riskLevel:'P1'`、`title:'适用规则存在待审核版本'`、`reason:'规则变更尚未完成人工审核，检查引擎不会将未审核规则当作已生效依据。'`、`remediation:'请在合规知识库完成规则审核并启用，然后重新执行商品合规检查。'`、`requiresReview:true`。
    - 因此编辑 ACTIVE 规则会同时造成「原 ACTIVE 规则不再执行」+「商品多一条 P1 待审发现项」，直到重新「审核并启用」。禁止在未提示该后果的情况下把保存改成直接 `ACTIVE` 或让引擎执行 `PENDING_REVIEW` 规则。
  - `saveRule` 成功消息逐字：`` `规则 ${saved.code} 已保存为 v${saved.currentVersion}` ``，随后 `setSelectedRuleId(saved.id)`、`setEditing(false)`。
- 原生窗口与外部导航安全：
  - 禁止把 `官方依据` 的 `<a href={selectedRule.version.sourceUrl}>` 改成 `dangerouslySetInnerHTML` 或不受控脚本跳转；若要修复其无 `target`/`rel` 导致主窗口导航的问题，优先改为 `target="_blank" rel="noreferrer"` 或走 `window.desktop.system.openExternal`（改动前确认与既有守卫测试无冲突）。`recalls` 与 `enforcement` 的外部链接必须保留 `target="_blank" rel="noreferrer"`。
  - 三个表单弹窗继续走 `<PagePortal>`，确保隐藏页面时不残留可见遮罩；不得去掉 `-backdrop` class 命名（它是 `modalSuppression` 与既有样式选择器锚点）。
- 状态机与批处理边界：
  - `reviewSourceChange` 必须先处理最新 `PENDING_REVIEW` 变化的 DB 门禁（`该来源存在更新的待审批变化，请先处理最新变化`）不可删除，否则批准一条旧变化会把同来源全部待审变化批量标 `REVIEWED`（见 `AppDatabase.ts` 的批量 UPDATE）。
  - `驳回变化` 的 `current_version-1` 回退语义是既有设计；`停用规则`/`审核并启用` 直接切 `ACTIVE`/`INACTIVE` 也是当前实现，不得在没有迁移方案时加隐式中间态导致旧按钮失效。
  - 文件选择即复制（`compliance:chooseDocument` 内 `fs.copyFileSync` 到 `userData/compliance-files/`）意味着「取消弹窗」不回滚已复制文件；不得在规则里写「取消选择不会落盘文件」。合规文档只有 `APPROVED` 或 `EXPIRING` 状态被模板必需文件检查认可，`PENDING_REVIEW`/`REJECTED` 一律视为未满足必需文件。

## 4. 错误文案与持久化边界

- 加载与提示条精确口径：
  - 首载中：`正在读取合规知识库…`（`.compliance-loading`，无 `role`）；首载失败：`failure` 原文放在同一个 `.compliance-loading` 里（无重试按钮、无 `role="alert"`，保活切页不自愈，见第 2 节 L6423）。
  - 已有 `workspace` 后的操作失败：`.compliance-alert.error` 带 `role="alert"`，文本来自 `readableError(reason, '<各操作兜底文案>')`；`failure` 不自动清除（下次部分操作开头 `setFailure('')` 才清，`saveProfile`/`saveDocument` 失败前不清）。
  - 成功提示 `.compliance-alert.success` 带 `role="status"`、`aria-live="polite"`，右侧关闭按钮 `aria-label="关闭提示"` 文案 `×`，无定时自动关闭。
- `window.prompt` 7 个调用点（注意按表达式计共 7 处 prompt 弹窗文案对，零 `window.confirm`、零 `window.alert`）：
  - `updateTask`（L6417）：接收复核 prompt `请输入复核负责人`（默认 `合规专员`）；完成处理 prompt `请输入处理结论`（默认 `已核验并完成整改`）。
  - `reviewSourceChange`（L6418）：`请输入审批人`（默认 `合规负责人`）→ `请输入批准依据`（默认 `已核对官方原文、适用范围和生效日期`）或 `请输入驳回原因`（默认 `变化内容不适用或证据不足`）。
  - `updateAlert`（L6420）：`请输入接收人或处理说明`（默认 `合规专员已接收`）/ `请输入关闭结论`（默认 `问题已核验并处理`）。
  - `updateEnforcement`（L6421）：`请输入处置负责人`（默认 `合规专员`）/ `请输入实际处理结论`（默认 `已在平台核验并完成下架或整改`）。
  - `ComplianceDocumentReview.decide`（L6451）：`请输入核验依据`（默认 `已核对型号、签发机构和适用市场`）/ `请输入驳回原因`（默认 `文件与当前商品或销售市场不匹配`）。
  - 上述 prompt 只要返回空串或 `null`（取消）都直接 `return`，不改 `busy`、不写库、不报错误。
- 各操作成功与失败兜底文案对照（均经 `readableError` 或固定中文）：
  - 商品档案保存：成功 `商品合规档案已保存。`；文件保存：成功 `合规文件已存档，当前状态为待审核。`；模板保存：成功 `类目合规模板已保存。`。
  - 复核接收：`任务已进入复核。`；复核完成：`合规任务已留痕并完成。`。
  - 政策变化审批：`政策变化已批准；自动重检 ...` / `政策变化已驳回；自动重检 ...`（失败兜底 `政策变化审批失败`）。
  - 文件核验（`ComplianceDocumentReview`）：成功只 `load()` 刷新，**不设 `message` 成功条**；失败因 `decide` 无 `catch` 而无 UI 提示。
  - 商品重检：`持续重检完成：检查 X/Y 个，阻断 A 个，待复核 B 个，跳过 C 个。`（兜底 `商品批量重检失败`）。
  - 来源同步：三档文案（`官方数据同步完成：N 条；对应市场商品已重新检查。` / `检测到变化，已生成 N 个待审核规则版本。` / `检测完成，官方内容没有变化。`，均以 `${label} ` 开头，失败 `` `${label} 自动检测失败` ``）。
  - 规则保存/状态：`规则 ${code} 已保存为 v${currentVersion}`、`规则已启用，将进入后续合规检查。` / `规则状态已更新。`（兜底 `规则状态更新失败`）。
  - 许可导出/证据导出：成功 `发布合规许可已导出：${filePath}` / `合规证据报告已导出：${filePath}`；取消导出**静默无提示**；失败兜底 `发布合规许可导出失败` / `合规证据报告导出失败`。
  - 告警/在售处置：告警接收 `告警已接收。`、关闭 `告警已关闭并留痕。`；处置接收 `在售风险已接收处理。`、完成 `在售处置已完成并留痕。`。
  - DB 层直接抛出的业务错误（经 IPC 与 `readableError` 到 UI）：`数据库尚未初始化`、`合规规则不存在`、`合规来源不存在`、`当前合规来源不支持自动检测`、`平台政策来源不存在`、`政策变化记录不存在`、`该政策变化已经完成审批`、`请输入审批人`、`请输入审批意见`、`该来源存在更新的待审批变化，请先处理最新变化`、`当前来源不支持政策变化检测`、`${source.name} 返回 ${status}`、`${source.name} 未返回可验证的政策正文`。
- App 级 `error` 与本地存储边界：
  - App 级 `{error && <div className="error">…}` 位于 L2845 采集浏览器 `<section>` 内，本页不渲染；本页也不写 App 的 `setError`（`setFailure`/`setMessage` 是组件内 state）。
  - 持久化数据全部在本地 SQLite `userData/sourcing-data.sqlite` 的 `compliance_*` 表与 `userData/compliance-files/` 目录文件中；**组件不写 `localStorage`**，`sessionStorage['yd:last-page']='compliance-knowledge'` 由 App 外壳写入；栏目记忆 `sectionMemory` 仅内存。
  - 保活边界再强调：组件内 `tab`、选中项、草稿、提示条在普通切页间保留；刷新浏览器进程或 `pageAllowed` 变 false 导致 `<ComplianceKnowledgePage/>` 卸载时全部重置为初始值（`tab='overview'`、`workspace=null` 重新走 `load()`）。
