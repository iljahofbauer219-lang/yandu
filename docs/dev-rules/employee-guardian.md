# 开发规则：AI员工 → 知识库守卫

pageKey：`employee-guardian`　对应文件：`docs/dev-rules/employee-guardian.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：AI员工 → 知识库守卫独立工作台，`location.page === 'ai-employee-guardian'`，在 `src/renderer/App.tsx` 中挂载 `<AIEmployee position="知识库守卫" onBackToHub={() => setPage('ai-employee')} onSelfLink={() => setPage('ai-employee-guardian')} onNavigatePosition={navigateEmployeePosition} />`，不传 `initialTab`，内部默认 `activeTab = 'home'`。权限码为 `menu.employee`（`PAGE_PERM['ai-employee-guardian']`）。
- 入口导航：`navigateEmployeePosition` 对岗位名 `'知识库守卫'` 显式路由到 `ai-employee-guardian`，并先调 `publishEmployeeHubPrefill` 写入非空白预填或清除旧键、派发 `EMPLOYEE_HUB_PREFILL_EVENT`；预填仅在本工作台可见（`PageVisibilityContext` 为 true，含首次挂载、保活切回激活与可见期间收到事件）时由 `useEmployeeHubPrefill` 消费并立即 `removeItem`，填入 `draft` 并切回 `home`（不自动发送），无 prefill 时保留现有草稿与页签。`App.tsx` 中 `ai-employee` 是 AI员工栏目首页（员工大全），已单独注册 `employee-hub` 规则，打开开发规则弹窗命中 `employee-hub.md`，不会串用本篇守卫规则。
- 规则解析：pageKey 为 `employee-guardian`，在 `src/shared/devRules.ts` 的 `DIRECT_PAGE_RULE_PAGES` 中按 `page` 一对一映射，覆盖守卫内部 `home`/`process`/`archive` 等所有子状态，不读取 `subTab`。
- 代码锚点：工作台壳 `src/renderer/AIEmployee.tsx`（`AGENTS` 中 `{ name: '知识库守卫', role: '知识库自动收集 · 增量更新守卫', color: '#14b8a6', ready: true, modelId: 'qwen3.6-flash', icon: '卫' }`，`POSITION_SUGGESTIONS.知识库守卫`，`POSITION_EXAMPLE.知识库守卫`）；技能配置条 `src/renderer/WorkbenchSkillConfig.tsx` 与 `src/shared/employeeSkills.ts`；岗位 slug 映射 `src/shared/agentCategories.ts`（`agentSlug('知识库守卫') === 'guardian'`）；主进程模型白名单与直连实现 `src/main/services/AiEmployeeChatService.ts`（`POSITION_MODEL_WHITELIST`、`listModels`、`chat`、`CHAT_TIMEOUT_MS`）。知识库页「守卫技能」区是技能全局/守卫配置的另一入口，与本页内嵌技能配置条共享 `employeeSkills` 数据层但 scope 不同。

## 2. 流程框架与上下游衔接

- 可见页签与首页内容：知识库守卫页签栏只有 `⌂ 员工大全`（回 `ai-employee`）、岗位徽章（回 `initialTab ?? 'home'`，即 `home`）、`对话`（`process`）、`历史`（`archive`）和 `📦 商品库` 抽屉按钮（打开商品库抽屉，非聊天页签）。不渲染 `报告` 页签（`showWorkbenchTab` 仅 Listing精造师为 true），也不渲染 `商品` 1688 浏览器页签（`showBrowserTab` 仅选品调研员为 true），输入栏不显示 1688 提取与平台快捷选择 chips（`showSelectionTools` 为 false）。
- 首页差异化：`POSITION_SUGGESTIONS['知识库守卫']` 提供 6 条知识库主题建议（知识库现有内容、补充新文档、增量更新触发、长期未命中文档、运营经验沉淀、守卫能力介绍），输入框占位提示取 `POSITION_EXAMPLE['知识库守卫']`（`帮我看看知识库最近新增了哪些内容…`）。首页内嵌 `<WorkbenchSkillConfig position="知识库守卫" />`（默认折叠，只列 applicable 技能，修改写入员工级 localStorage 键 `aiEmployee.skills.guardian`）。
- 模型白名单与可用性真值：主进程 `POSITION_MODEL_WHITELIST` 中 `guardian: ['qwen3.6-flash']`。`listModels('知识库守卫')` 从全量候选里过滤出 `qwen3.6-flash`（名称 `通义千问 3.6 Flash`，hint `直连 · 支持图片理解`，provider `'bailian'`，`supportsVision: true`，`available = Boolean(process.env.BAILIAN_API_KEY)`）。注意 `all` 候选里虽然定义了 `maxkb-guardian`（`知识库守卫（MaxKB）`，依赖 `MAXKB_GUARDIAN_TOKEN`），但它不在守卫白名单内，UI 下拉不会也不应出现它。守卫的 `positionDefaultModel` 取 `AGENTS` 中的 `'qwen3.6-flash'`，与白名单一致：若 localStorage 旧值不在白名单或 `available` 为 false 且白名单列表非空，模型加载 effect 会把选择回退到 `qwen3.6-flash` 并写入 `yd.aiEmployee.chatModel:知识库守卫`；`list` 为空或 IPC 异常时保留当前选择并静默处理。
- 发送与对话链路：守卫没有选品提取卡（`initialExtraction` 只对选品调研员初始化，守卫 `extracted` 恒为 null），因此 `send()` 中的 `selectionGenerationGate(null, ...)` 恒返回空串直接放行。请求文本为 `${factPackage}\n目标平台：${targetPlatform}\n交付要求：完整 Markdown 报告必须直接写入本次聊天回复，不得只返回 /tmp 等本地文件路径。`：`factPackage` 在无 `extracted` 时等于 `requirement`（用户输入原文），`targetPlatform` 为 `reportPlatform(platform || requirement)`（`platform` 状态为 `''`，按提问文本推断平台），`prevHistory` 取最近 10 条 `messages` 作为多轮上下文（不像选品报告那样清空历史）。首次发送生成 `conv-${Date.now()}` 作为 `convId`，先把含用户消息的 `nextMessages` 落盘 `persistConversation`，再切 `activeTab` 到 `process` 并调用 `aiEmployee.ask`。
- 主进程直连与附件处理：`qwen3.6-flash` 走百炼 OpenAI 兼容 `chat/completions` 直连（`CHAT_TIMEOUT_MS = 240_000`），非 MaxKB 路由。因为该模型 `supportsVision: true`，带图片附件时原生走多模态输入，不会触发 `图片附件将由千问视觉模型描述后并入提问`（仅当所选模型 `supportsVision` 为 false 时才由千问视觉模型先描述图片再并入提问）。
- 样例库开关差异：守卫的 `SAMPLE_LIB_DEFAULT_BY_POSITION` 默认值为 `false`（区别于选品调研员与 Listing精造师的默认 `true`），localStorage 键 `aiEmployee:useSampleLibrary:知识库守卫`（`'1'`/`'0'`）。仅当用户显式打开时，主进程才注入 `SAMPLE_LIBRARY_KB_REFERENCE_PROMPT` 引用「选品分析师」样例库——守卫日常问的是知识库库存与增量更新，默认不混入选品报告样例约束是刻意设计。
- 报告导出与商品库衔接：assistant 消息含 Markdown `#` 标题（`/#\s+/`）时气泡显示 `⇩ 下载 .docx`（`aiEmployee.exportWordReport` 输出真 OOXML .docx）；`📦 商品库` 抽屉复用全局商品库组件（与选品调研员看到的商品库抽屉同源），历史项支持 word/pdf/markdown 导出（`aiEmployee.exportDocument`）。

## 3. 硬门禁与禁止事项

- 白名单边界：UI 模型下拉严格受 `POSITION_MODEL_WHITELIST.guardian = ['qwen3.6-flash']` 约束，禁止把 `maxkb-guardian`、通用百炼模型或 DeepSeek 等直接加进守卫下拉来「丰富选择」（主进程内部修正模型链不属于守卫常规聊天白名单）。匹配白名单的键必须经 `agentSlug(position)`（守卫为 `'guardian'`），禁止用中文岗位名直接做字典 key（岗位改名会产生孤儿白名单）。
- 回退与空列表保护：模型加载 effect 中 `list.length === 0` 时必须保留 `current` 等待扩展或后续重试，不得把 `modelId` 强行清空成 `''`；列表加载 `.catch` 必须静默保留当前选择，不得弹错误横幅或清掉 localStorage 已选模型。白名单列表非空时若 `hit.available` 为 false（例如未配 `BAILIAN_API_KEY`），允许保留本地 `modelId` 之外的回退逻辑按现状执行，但不得在前端伪造 `available: true`。
- 岗位身份与历史隔离：`agentName` 固定为 `position`（`知识库守卫`），切换或加载历史会话时不得把角色改成历史记录里的其他岗位；历史列表只展示 `visibleHistory`（`item.roleName === position`）的记录。禁止把选品调研员的提取卡/身份锁、1688 浏览器 stage 或 Listing精造师的 `workbench` 页签串到守卫工作台。
- 不得夸大执行能力（事实红线）：当前守卫对话壳是「聊天问答 + 本地技能配置开关（`WorkbenchSkillConfig` 写 localStorage）」，发送一段文字不会自动完成知识库入库、向量化重建或增量同步。UI 文案、提示词承诺或后续改造若宣称守卫能自动执行 KB 写操作，必须有明确的主进程工具调用/API 落盘链路佐证，禁止只靠提示词话术模拟已执行结果。
- 权限与规则粒度：必须保留 `menu.employee` 权限校验与 `<PageFrame>`/`alive` 挂载语义；`employee-guardian` 纯按 `page='ai-employee-guardian'` 映射，未经用户确认不得改成按 `home`/`process`/`archive` 拆 `subTab` 规则。

## 4. 错误文案与持久化边界

- 60 秒 UI 超时与上游超时关系：外层 UI 硬超时 `SENDING_HARD_TIMEOUT_MS = 60_000` 会先于主进程直连 `CHAT_TIMEOUT_MS = 240_000` 触发。到点调用 `aiEmployee.cancelAsk(execRequestId)`（内部 `AbortController` 中断上游 fetch，catch 静默）并复位 `setSending(false)`，notice 显示 `请求等待超过 60 秒，UI 状态已自动恢复，上游已主动中断；如需重试请点发送` 或在原 notice 后追加 `（已等待 60s，UI 状态已自动恢复，上游已主动中断）`。用户手动点 `取消（Xs）` 走 `cancelSend`（`cancelAsk` 未命中也静默），提示 `已取消当前请求` 或追加 `（已主动取消）`，取消不应作为红色失败错误展示。
- 错误格式与防白屏：所有 `ask`、导出、模型调用异常经 `readableError` 剥离 `Error invoking remote method '...': Error:` 和 `Error:` 前缀（空串回退 `请求失败`）。导出 Word 失败显示 `Word 导出失败：${result.error}` 或空内容提示 `当前消息没有可导出的报告内容`，文档导出失败兜底 `文档下载失败`。历史长报告使用 `MessageRenderBoundary` 做单条渲染兜底，异常时显示 `该历史文档的增强排版未能加载，已切换为安全原文视图。` 并附 `<pre>` 原文。
- 挂载期旧报告实体化：对持久化历史里的 assistant 消息，若内容为旧的「完整报告已输出至 /tmp/...」式路径引用，挂载 effect 会调 `aiEmployee.materializeMarkdownReport` 尝试读回正文并 `saveHistoryToStorage` 更新；每条历史用 ref 集合去重只尝试一次，文件不存在或内容不合格时保留原回复，禁止无限循环重试 IPC。
- 持久化键与清理边界汇总：
  - 历史数组 `localStorage['yd.aiEmployee.history']`：与另外两个 AI员工岗位共用，上限 `MAX_HISTORY = 50`，元素含 `{ id, title, roleName: '知识库守卫', createdAt, messages }`；读取必须过滤 `roleName === '知识库守卫'`。
  - 当前会话指针 `yd.aiEmployee.activeHistoryId`：`openKnowledgeHome`（无 `onBackToHub` 时的兜底）清空内存 `messages`/`attachments`/`extracted`/`notice` 并 `localStorage.removeItem(ACTIVE_HISTORY_KEY)`，但不删除 `yd.aiEmployee.history` 里已存的历史记录；`⌂ 员工大全` 在本岗位挂载时因传了 `onBackToHub` 而优先跳回 `ai-employee`。
  - 删除历史项 `deleteHistoryItem` 无确认弹窗，直接从 localStorage 历史数组移除并调 `saveExtractionState(id, null)`（对守卫而言对应桶本为空，属共用清理动作）；删除当前会话时同步重置内存状态。
  - 岗位级键：模型 `yd.aiEmployee.chatModel:知识库守卫`、样例库 `aiEmployee:useSampleLibrary:知识库守卫`（默认 false，存 `'0'`/不写）、技能覆盖 `aiEmployee.skills.guardian`（旧中文后缀键读取时迁移，见 `employeeSkills`）。守卫不使用 `yd.aiEmployee.extractedByConversation:v1` 做身份锁持久化（该存储读取分支只对选品调研员开启）。附件上限 `{ image: 4, doc: 3 }`。

## 5. 商品列表分页栏与每页条数本机记忆
- 适用场景：知识库守卫工作台内商品库抽屉商品列表底部统一使用公共分页组件 `ListPaginationBar` 与 hook `useListPagination`（`src/renderer/ListPaginationBar.tsx`），切片/页码/条数纯函数复用 `src/shared/ebayLibraryPagination.ts`（`paginateEbayListings` 等）。样式统一用全局 `.list-pagination` 系列类名（定义于 `src/renderer/image-studio.css`），显式声明 `flex-direction:row; overflow-y:visible`，不得恢复 `.ebay-library-layout` 父级作用域限制或引入全局裸 `<nav>` 竖排污染。
- 分页栏组成与条数口径：仅在过滤结果非空时渲染，包含「共 X 条 / 共 N 页」、`‹`/`›` 上/下一页、页码窗（首尾保留、中间 `…` 折叠、当前页 `aria-current="page"` 高亮）、「到 [输入] 页 确定」跳页，以及「每页 [下拉 50/100/200/500] 条 + 自定义输入 + 设置」。默认每页 100 条，自定义收 1～1000 正整数（非预设值在下拉临时补显当前值）；非法条数或非法跳页给完整中文提示（带「知道了」动作按钮）并保持当前生效值/页码、清空草稿输入。
- 独立本机记忆：每页条数写入本机 `localStorage` 独立键（`list-page-size:v1:<listKey>`；线上产品主列表沿用原键 `ebay-library-page-size:v1`），各列表之间互不干扰、跨重启记忆；纯本机 UI 偏好，不上云、不触发跨机同步或脏标记，动态存储键变化时重新读取对应键值。
- 全集与切片边界：过滤后的原列表数组保持完整全集供计数与空态判断，仅商品卡片/表格行渲染改用切片数组（不再一次挂载全部商品节点）；切 tab、切目录/地区/筛选、改搜索词或改每页条数均回第 1 页，数据减少致页码越界由切片纯函数自动收敛到有效页；手动翻页/跳页后平滑滚动回列表区块顶部（弹窗内嵌列表滚动对应容器即可）。
- 无商品勾选列表：不新增勾选列或批量勾选框，仅做卡片/表格行分页切片。存储键：商品库 `ProductLibrary` 抽屉传入独立键 `product-library:employee-guardian`。
- 商品库抽屉内仅对过滤后 `filtered` 列表分页切片渲染，点击单选 `onSelect` 回填与关闭弹窗行为完全不变；每页条数记忆与其它岗位及员工大全弹窗相互独立。
