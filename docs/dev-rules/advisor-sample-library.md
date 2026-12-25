# 开发规则：AI总部 → 报告样例库

pageKey：`advisor-sample-library`　对应文件：`docs/dev-rules/advisor-sample-library.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：「AI总部 → 报告样例库」（复用 `menu.advisor` 权限），`location.page === 'ai-sample-library'`，组件文件 `src/renderer/SampleLibrary.tsx`（组件 `SampleLibrary`）。
- 挂载与权限门禁（App.tsx L2745）：`<PageFrame show={page==='ai-sample-library'}>{pageAllowed('ai-sample-library') && <SampleLibrary onBackToHub={() => setPage('ai-hq')} />}</PageFrame>`。`PAGE_PERM['ai-sample-library'] = 'menu.advisor'`（L1398），`pageAllowed` 会强制校验 `menu.advisor`（`hasPermission` 对 `isOwner` 或 `permissions === 'ALL'` 恒 true）。上游「AI总部」首页的「报告样例库」卡片同样包 `hasPermission(profile, 'menu.advisor')`。
- 角色与 CRUD 边界：`SampleLibrary` 组件内部**没有任何 `isOwner` 或角色判断**，只要通过 `menu.advisor` 进入页面，就能看到并使用全部按钮（含一键入库 MaxKB、启用守卫自动同步、立即同步、一键重试）。页面**没有**样例的新增、编辑、删除、上传、导入或导出功能，也没有确认弹窗。
- 返回路径：页头左上角 `← 返回 AI 总部` 按钮调 `onBackToHub()`，固定 `setPage('ai-hq')`。
- 规则解析：pageKey `advisor-sample-library` 在 `DIRECT_PAGE_RULE_PAGES` 中按 `'ai-sample-library'` 纯 page 映射，`label` 为 `'AI总部 → 报告样例库'`。左侧 A/B/C/D 样例切换（`activeLetter`）与右侧 `markdown`/`docx` tab 不拆 `subTab` 规则。
- **首帧崩溃已根治并通过活体复验（2026-12-26 热更包 CDP 9225 实测）**：原「渲染层直调 `loadSampleLibrary()` → `process.cwd()` 抛 `ReferenceError: process is not defined` → 根级 ErrorBoundary 整页『页面未能加载』」缺陷已按第 3 节硬门禁方向下沉主进程修复。实测结果：进入 `page='ai-sample-library'` 无白屏、无未捕获异常（`pageErrors=0`），左侧渲染 A/B/C/D 4 卡，样本 A 正文 13096 字符渲染完成且 `loading` 归零，显示 `✅ 决策可追溯`，页脚 `4/4 markdown 存在 · 4/4 docx 存在`；点击 B 卡正常切换正文；在本页直接点击顶栏「开发规则」可正常打开 4 卡弹窗（`docs/dev-rules/advisor-sample-library.md`、无 `dev-rule-error`）并正常关闭且页面保持挂载。

## 2. 流程框架与上下游衔接

- 双栏布局与本地状态：`activeLetter` 初值 `'A'`（A/B/C/D 四张卡片可选），右侧预览 tab 初值 `'markdown'`（按钮 `📄 Markdown 原文`）或 `'docx'`（按钮 `📦 .docx 二进制`）。本页没有多级分类树，左侧就是 A/B/C/D 四张样例概览卡（`usePanelCollapse('sample-list')` 控制列表折叠）。
- 数据源与模块分层（纯/IO 已拆分，两个模块各司其职）：
  - 纯数据与纯函数在 `src/shared/sampleLibraryCore.ts`（**不 import 任何 Node 内置模块、不用 Node 全局，浏览器安全**）：`SAMPLE_DECISION_TOKENS`（L29–34）、`SAMPLE_DEFINITIONS`（L71–126）、`listSampleLetters`、`extractReportMetadata`（L154）、`assertDecisionConsistency`（L216），以及全部 `SampleMeta`/`LoadedSample`/`LoadError` 类型。
  - Node 文件层在 `src/shared/sampleLibrary.ts`（**只允许主进程与 Node 脚本使用**）：`resolveArtifactDir()`（L29–50）、`loadSampleLibrary()`（L56–72）、`loadSampleMarkdown()`（L74–87），并通过 `export * from './sampleLibraryCore'` 重导出全部纯导出，保持 `main` 服务与 verify 脚本（`tools/verify-sample-library-online.ts`、`tools/verify-ai-employee-prompt-integration.ts`）原导入路径不变。
  - 目录解析 `resolveArtifactDir()` 候选顺序：`<cwd>/artifacts/online-advisor-parity` → `__dirname` 上溯 2/3/4 级 → `process.resourcesPath/artifacts/online-advisor-parity`；返回第一个 `existsSync` 命中的目录，全不命中时返回第一个候选（`cwd` 下路径）供上层给出稳定缺失文案。
- 主进程 IPC 取数链路（修复后现状真值）：
  - 渲染层 `SampleLibrary.tsx`（L21–30）只从 `../shared/sampleLibraryCore` import 纯函数、常量与类型，**禁止**再 import `../shared/sampleLibrary` 的 IO 函数或在组件内调用 `process.cwd()`/`__dirname`。
  - 挂载 `useEffect`（L106–147，`reloadToken` 变化时重跑）异步调用已有 preload 桥 `window.desktop.aiEmployee.sampleLibrary.list()`（`ipcRenderer.invoke('ai-sample-library:list')`，`preload.ts:210–227`）。**preload 运行时函数体未改**，仅 TS 类型新增可选字段，因此热更老安装包（preload 不随热更换）也能直接用。
  - 主进程 handler `main.ts:3329` 调用 `src/main/services/sampleLibraryList.ts` 的 `buildSampleLibraryListPayload()`：在主进程内执行 `loadSampleLibrary()` 与逐项 `loadSampleMarkdown(s.letter)`，每项返回完整 `SampleMeta`（含 `artifactDir`、`markdownPath`、`docxPath`）加 `content?: string` 与 `markdownError?: string`。单篇 markdown 缺失/读失败只写该项 `markdownError`，不拖垮其它卡片；目录解析抛错走 catch 返回 `{ ok: false, error, samples: [] }`。
  - 渲染层用 `libraryState`（`{ loading, error, items }`）存结果，`library`、`loading`、`sample`（保持 `LoadedSample | LoadError` 形状）经 `useMemo` 派生（L153–164），切换 A/B/C/D 与 `markdown`/`docx` tab 纯本地切换不再发 IPC；`Promise` 链带 `.catch()` 与 `cancelled` 取消保护，失败必把 `loading` 置 `false`。
  - 安装包资源：`electron-builder.yml` 顶层 `extraResources` 与 `win.extraResources`（平台数组会覆盖顶层，须重复写）均已加入 `artifacts/online-advisor-parity` → `artifacts/online-advisor-parity`（filter `**/*.md`、`**/*.docx`），新打安装包中 `process.resourcesPath/artifacts/online-advisor-parity` 真实存在。注意：**已发出去的旧安装包不会因热更补出 resources 目录**，若某台安装机本地既无 cwd 目录又无 resources 目录，主进程会如实返回 `markdownError`（`报告 markdown 缺失: ...`）由界面展示，而不是崩溃。
- 样例元数据与一致性校验：
  - 四张卡片说明（`LETTER_DESCRIPTIONS`，L38–43）：A `全部证据完整 + 利润达标`、B `合规证据偏短（< 8 字符）`、C `成本过重，定价不可行`、D `23 evidence 全未核验`。
  - 卡片还展示 letter、decision、title、毛利率%、悲观利润$、`DIRECT` 以及 `⚠️ 失败门禁：` 列表（L575–617）；4 种决策枚举见 `SAMPLE_DECISION_TOKENS`（`sampleLibraryCore.ts:29-34`）。
  - 元数据条统计 markdown 的 H2/H3/表格/段落/列表/链接数量，并给出 `✅/⚠️ 附录`、`✅/⚠️ 6 部分` 检查标记（L660–676）。
  - `assertDecisionConsistency`（`sampleLibraryCore.ts:216-225`）校验 `系统入场结论 = X，报告最终结论 = Y` 是否一致，UI 展示 `✅ 决策可追溯：` 或 `⚠️ 决策可追溯失败：{reason}`（L679–688）——这是校验展示，**不会阻止**用户查看或把该样例入库到 MaxKB。
- `.docx` 打开链路（不调内置预览）：点击按钮 `⇩ 用系统应用（Word / WPS / LibreOffice）打开` → `window.desktop.aiEmployee.sampleLibrary.openDocx({ filePath })`（IPC `ai-sample-library:open-docx`，`preload.ts:228`）→ 主进程 `src/main/main.ts:3317-3327` 校验后执行 `shell.openPath` 调起系统默认应用。
- MaxKB 一键入库目标与流程（`src/shared/sampleLibraryKbIngest.ts`）：
  - 目标常量 `SAMPLE_LIBRARY_KB_TARGET`（L22–30）：`agentKey: 'sourcing'`、`kbName: '选品分析师知识库'`、`categoryRoot: '报告样例库'`（`describeTarget` 返回的 `agentName` 为 `'选品分析师'`）。
  - 入库 6 个 markdown：A/B/C/D 四份报告 + `sample-library-decision-gates.md` + `sample-library-traceability-rule.md`，分别放入叶子分类 `报告样例库/{A|B|C|D|决策门禁|可追溯约束}`（L34–76）。
  - 点 `📥 一键入库到知识库`（L239–266）直接 `preview()` 后 `ingest({ parse: true })`，**无确认弹窗**，走 IPC `sample-library-kb:preview` 与 `sample-library-kb:ingest`（`main.ts:3213-3214`）。
  - 注意 `preview()` 代码注释虽写「不触网」，实际第一步会调 `ensureAgentKb('sourcing')`（`SampleLibraryKbIngestor.ts:32-40`）去连 MaxKB 确保知识库/映射存在——网络未通或 MaxKB 未配置时 `preview` 阶段就可能失败。
  - `ingest` 真实流程（`SampleLibraryKbIngestor.ts:47-166`）：`ensureAgentKb` → 创建根/叶子分类（忽略 `同名分类已存在` 错误）→ 按文件名去重记入 `skipped` → 上传新文档并补齐分类 → 对新文档触发解析（`parse: true`）。本地空文件/缺失文件记入 `本地文件不存在或为空：{path}`；**单个文件失败会聚合进 `errors` 数组而不中断整批**，最终函数正常返回 `{ uploaded, skipped, errors, ... }`。
- MaxKB 自动同步守卫（Guardian）链路：
  - 预置守卫技能名常量 `SAMPLE_LIBRARY_KB_GUARDIAN_NAME = '报告样例库自动同步'`（`src/main/services/SampleLibraryKbGuardianLauncher.ts:22`）。
  - `launch` 走 IPC `sample-library-kb:guardian-launch` → `launchNow`（Launcher L46–127）：先 `ensure`（确保技能存在并把参数对齐为 `frequency: 'daily'`、`syncMode: 'soft'`、`orphanCleanup: true`、`softFallbackHard: true`），再 `runNow`。
  - 页面两个按钮 `🛡 启用守卫自动同步` 和已启用后的 `🔄 立即同步` **都调同一个 `api.launch()`**（L269–296）——由此产生一个已核实的副作用：`launch` 内的 `ensure` 会把 `syncMode` 重置回 `'soft'`（Launcher L85）。因此如果用户先切到 `硬同步`，再点「🔄 立即同步」，同步模式会被悄悄改回软同步！
  - 切模式走 `kbGuardian.state()`（IPC `kbGuardian:list-skills`）读取列表 + `kbGuardian.update`（IPC `kbGuardian:update-skill`）更新（L331–363）。注意 L287 `handleRunNowGuardian` 里判空误写成了 `if (!api?.launch) return`（检查的是 launch 而不是 runNow），改这块时要知道这个历史笔误。
  - 守卫进度通过事件订阅 `kbGuardian.onRunEvent`（IPC 事件 `kbGuardian:run-event`）接收，**仅当 `actuallyRunning` 为真且耗时 `> 30_000`ms 时**才显示进度条（L82–104、L493–518）；短任务直接出结果不出进度条。状态查询走 `guardianStatus`（IPC `sample-library-kb:guardian-status`）。
  - 一键重试 `🔁 一键重试`（L301–328）：从守卫日志里找**最后一条带 `failures` 的记录**（找不到则用 `logs[0]`）调 `kbGuardian.retryFailed`（IPC `kbGuardian:retry-failed`）。并发触发 `runNow` 被服务端拒绝时返回 `reason: '技能不存在' | '该技能正在运行'`（`KbGuardianService.ts:217-221`），但本页 UI 没有展示 `runNowReason` 字段。
- 与 AI员工工作台的引用联动（在 `AIEmployee.tsx` 侧，不在本页）：
  - 开关存在 localStorage 键 `` aiEmployee:useSampleLibrary:${position} ``（值 `'1'` / `'0'`，`AIEmployee.tsx:413-437`）。默认开启的岗位是 `选品调研员`、`Listing精造师`；`知识库守卫`、`竞品分析员`、`产品定价员`、`类目优选员` 默认为 `false`。
  - `AIEmployee.tsx:1376` 把 `useSampleLibrary` 传给 `window.desktop.aiEmployee.ask`（IPC `ai-employee:ask`）；`src/main/services/AiEmployeeChatService.ts:374-377` 在开关为 true 时往 user content 末尾拼接 `SAMPLE_LIBRARY_KB_REFERENCE_PROMPT`（`sampleLibraryKbIngest.ts:195-202`，要求模型命中样例时明示「参考样例 X：xxx」，且该提示词里写的库名是「选品分析师」，与本页 `kbName`「选品分析师知识库」差一个「知识库」后缀）。**该提示词仅在 MaxKB 链路注入（:390、:429、:443），直连大模型链路不注入**。
  - 此开关与本页「是否已入库/守卫是否启用」**没有状态联动**：用户在工作台开了 `useSampleLibrary` 开关，不会自动触发本页入库。

## 3. 硬门禁与禁止事项

- 权限与环境边界：`pageAllowed('ai-sample-library')`（`menu.advisor`）与入口卡片 `hasPermission(..., 'menu.advisor')` 不得移除。本页的 `sample-library-kb:*`、`kbGuardian:*` IPC handler（`main.ts:3212-3233`）在主进程**没有额外做 isOwner/角色校验**，因此前端门禁是唯一拦截非授权成员触发 MaxKB 写入/守卫变更的关口——不要把入库、守卫按钮对所有人无差别开放到无 `menu.advisor` 的页面。若产品要求收紧为仅主帐号可点入库，必须前后端一起加校验并更新本规则。
- 渲染层 Node 依赖崩溃硬门禁（持续有效，防回归）：**禁止**在渲染层组件或会被渲染层 import 的共享模块顶层/同步渲染路径中调用 `process.cwd()`、`process.resourcesPath`、`__dirname` 或执行 `node:fs` 文件 IO。目录解析、列表与 markdown 读取必须留在**主进程**（当前实现：`ai-sample-library:list` → `buildSampleLibraryListPayload`），渲染层只准 import `../shared/sampleLibraryCore` 纯模块并通过 `window.desktop` 异步取数、渲染 loading/错误态并挂 `.catch()`；安装版 `process.resourcesPath/artifacts/online-advisor-parity` 由 `electron-builder.yml` `extraResources` 保证（安装版若缺目录，主进程侧返回「报告 markdown 缺失: ...」）。本修复已于 2026-12-26 落地并通过活体 CDP 复验；`src/renderer/__tests__/sampleLibraryAsync.test.tsx` 含源码与 `extraResources` 守卫，后续改动不得删掉这些断言。
- 入库部分失败不得谎报全成功（重要已知缺陷口径）：`ingest` 遇单文件失败只往 `errors` 数组（元素为 `{ file: string; error: string }`，`SampleLibraryKbIngestor.ts:51`）塞错误而**不抛异常**，前端 `SampleLibrary.tsx:252-262` 把 `result.errors.length` 存进 `summary.errors` 数字字段，只要不抛异常就渲染 `✅ 入库完成 · 上传 … · 错误 {errors} · 耗时 …ms · 目标 …`。修改结果展示时**必须**在 `summary.errors > 0`（即 `result.errors.length > 0`）时显示为部分失败/警告态，不能把「错误 N」藏在 `✅ 入库完成` 里误导用户以为 6 个文件全部入库成功；同时不要假装实现了自动回滚（当前无回滚，已上传的文件留在 MaxKB）。
- `preview()` 非纯本地事实：不得向用户承诺「预览绝不触网」——`preview` 会调 `ensureAgentKb('sourcing')` 访问 MaxKB。
- 守卫 `syncMode` 被重置陷阱：在修复 `launch` / `ensure` 重置 `syncMode` 的问题前，规则事实必须写清「点『🔄 立即同步』会把硬同步重置回软同步」；若产品要求「立即同步保持当前模式」，正确改法是 `launch` 区分「首次 ensure 初始化」与「已存在技能只 runNow 不覆写 syncMode」，并同步修改本条款，而不是在前端点按钮前偷偷再发一次 `kbGuardian.update` 打补丁。
- 重复触发与无确认操作：一键入库和守卫启用均无二次确认弹窗，按钮 `busy` 状态（`预览中` / `入库中` / `启用中` / `同步中`）期间必须保持禁用防连点；不得在循环或 `useEffect` 挂载时自动调 `ingest` / `launch`（会造成每次打开页面都向 MaxKB 写数据或启动任务）。

## 4. 错误文案与持久化边界

- 历史首帧崩溃文案（2026-12-26 修复前实测记录，仅作排障对照，现已不复现）：渲染进程曾报 `ReferenceError: process is not defined` 与 `[renderer] root render failed`，根级 ErrorBoundary 整页替换为 `页面未能加载` 并把 `sessionStorage['yd:last-page']` 重置为 `'ie-browser'`。修复后活体实测本页正常渲染、无 `pageErrors`，若未来再次出现该栈帧，优先排查是否有新代码把 `sampleLibrary.ts`（Node fs 层）重新 import 进了渲染层。
- 样例加载与文档校验文案（修复后真值）：
  - 列表加载中显示 `加载中…`（`libraryState.loading`）。列表整体失败（`list()` reject、桥缺失或返回 `ok:false`）由 `.catch()` 统一收尾 `loading:false`，显示 `加载失败：{error.message}` 与按钮 `重新加载样例`（点击递增 `reloadToken` 重新调 `list()`），**不会**出现未处理 rejection 或 `loading` 永久卡在 `true`。
  - 桥未注入文案：`当前环境未注入 sampleLibrary.list API（请更新 main / preload）`；`list()` 返回非 ok 且无 `error` 时文案：`样例库列表返回异常`。
  - 单篇正文缺失/读失败显示 `加载失败：{sample.error}`：主进程 `loadSampleMarkdown`（`sampleLibrary.ts:74-87`）返回 `LoadError` 对象（不 throw），错误原文为 `未知样例: {letter}`、`报告 markdown 缺失: {meta.markdownPath}`、`读取失败: {err.message}`，写入该项 `markdownError`；若热更遇到旧主进程尚未下发 `content` 字段，渲染层兜底同样显示 `加载失败：报告 markdown 缺失: {markdownPath}`，其余卡片仍可正常点击切换。
  - 一致性校验：`✅ 决策可追溯：...` / `⚠️ 决策可追溯失败：{reason}`；附录与 6 部分徽标为 `✅ 附录` / `⚠️ 附录`、`✅ 6 部分` / `⚠️ 6 部分`。
  - 页脚统计 markdown / docx 存在数量，并展示参考文档链接 `docs/选品分析师-报告样例库.md`。
- `.docx` 打开文案真值表：`正在调起系统应用打开 .docx …`、`当前环境未注入 openDocx API（开发模式下可手动打开文件）`、`✅ 已调起系统应用打开：{docxFile}`、`⚠️ 打开失败：{err}（路径：{path}）`、`⚠️ 异常：{msg}`。主进程 `open-docx` 前置校验抛错：`filePath 缺失`、`文件不存在：{filePath}`。
- MaxKB 环境与连接报错原文（`src/main/services/MaxkbKnowledgeService.ts:47-68, 99-101, 239-249`）：
  - `未配置 MAXKB_BASE_URL（请检查 .env.local）`
  - `未配置 MAXKB_ADMIN_TOKEN：...`
  - `ERR_KB_DATASETS_UNCONFIGURED` 及说明 `未配置 MAXKB_KNOWLEDGE_DATASETS：请在 MaxKB Web Console（http://114.55.149.192:8080/admin）创建知识库后，把 KB ID 以英文逗号分隔填入 .env.local 的该变量，然后重启应用`
  - 库不可读 `MAXKB_KNOWLEDGE_DATASETS 声明了 N 个知识库，但一个都没能读取到。...`、无匹配库 `MAXKB_KNOWLEDGE_DATASETS 已声明的知识库中没有「选品分析师」对应的库...`
  - 约束：MaxKB 社区版（CE）不支持通过 API 新建/删除知识库数据集本身（只能在其下建分类与文档），`MAXKB_KNOWLEDGE_DATASETS` 必须先在 MaxKB 后台手工建库并填 `.env.local`。
- 入库、守卫与重试文案：
  - 目标标签：`🎯 目标：{agentName} · {kbName} · 多级分类「{categoryRoot}」`，加载失败兜底 `未检测到目标 KB 描述（需在 AI 参谋中打开）`。
  - 按钮 loading：`⏳ 预览中…`、`⏳ 入库中…`、`⏳ 状态加载中…`、`⏳ 启用中…`、`⏳ 同步中…`、`⏳ 重试中…`。
  - 结果条：`✅ 入库完成 · 上传 … · 错误 {errors} · 耗时 …ms · 目标 …`（含 errors 但走成功分支的已知口径）；整体抛错 `⚠️ 入库失败：{msg}`。
  - 守卫状态与模式：`🟢 软同步（保留旧 docId）`、`🟠 硬同步（先删旧再传新）`；`🧹 孤儿清理`、`🔁 软→硬回退` 仅在对应计数 > 0 时显示；从未跑过显示 `尚未运行过（每日 ≥ 09:00 自动检测，或点上方「🔄 立即同步」手动跑）`。
  - 守卫操作统一 catch 前缀 `⚠️ 守卫状态加载失败：{msg}`（注意：启用、切模式、同步、状态加载失败的 catch 都共用这个以「守卫状态加载失败」开头的文案，排障时不要被文案字面误导成只是「查询状态」失败）；未注入提示有 `当前环境未注入 sampleLibraryKb.ingest API（请更新 main / preload）`、`当前环境未注入 sampleLibraryKb.launch API（请更新 main / preload）`、`当前环境未注入 kbGuardian.update API`、`当前环境未注入 kbGuardian.retryFailed API`、`找不到当前守卫技能`。
  - 重试提示：`该技能尚无运行日志，无法重试` 或 `重试完成：处理 X · 成功 X · 跳过 X · 仍失败 X`（前缀 `✅` 或 `⚠️`）。空文件错误写入聚合错误 `本地文件不存在或为空：{path}`。
- 持久化清单：
  - 本页 `SampleLibrary` 组件业务数据（选中的 A/B/C/D、markdown/docx tab、入库结果、守卫状态）**不写 localStorage / sessionStorage**，仅存 React state；唯一 localStorage 写入是面板折叠 `'app-panel-collapse:v1'` 里的 `'sample-list'`。
  - 跨页相关的 localStorage 键 `` aiEmployee:useSampleLibrary:${position} `` 属于 `AIEmployee.tsx` 工作台设置（值 `'1'`/`'0'`），不在本页读写。
  - 样例源文件持久化在磁盘 `artifacts/online-advisor-parity/`（6 个 md + 4 个 docx）；MaxKB 里的文档与分类持久化在远端 MaxKB 服务（按文件名去重 `skipped`，不会重复上传同名文件，但同名内容若本地改了，软同步是否更新取决于守卫同步逻辑而非「一键入库」的跳过逻辑——「一键入库」遇同名文件是直接 `skipped` 跳过的，不会覆盖远端旧文档！改样例内容后要入库生效需理解这一去重口径）。
