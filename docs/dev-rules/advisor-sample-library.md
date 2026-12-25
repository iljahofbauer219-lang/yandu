# 开发规则：AI总部 → 报告样例库

pageKey：`advisor-sample-library`　对应文件：`docs/dev-rules/advisor-sample-library.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：「AI总部 → 报告样例库」（复用 `menu.advisor` 权限），`location.page === 'ai-sample-library'`，组件文件 `src/renderer/SampleLibrary.tsx`（组件 `SampleLibrary`）。
- 挂载与权限门禁（App.tsx L2745）：`<PageFrame show={page==='ai-sample-library'}>{pageAllowed('ai-sample-library') && <SampleLibrary onBackToHub={() => setPage('ai-hq')} />}</PageFrame>`。`PAGE_PERM['ai-sample-library'] = 'menu.advisor'`（L1398），`pageAllowed` 会强制校验 `menu.advisor`（`hasPermission` 对 `isOwner` 或 `permissions === 'ALL'` 恒 true）。上游「AI总部」首页的「报告样例库」卡片同样包 `hasPermission(profile, 'menu.advisor')`。
- 角色与 CRUD 边界：`SampleLibrary` 组件内部**没有任何 `isOwner` 或角色判断**，只要通过 `menu.advisor` 进入页面，就能看到并使用全部按钮（含一键入库 MaxKB、启用守卫自动同步、立即同步、一键重试）。页面**没有**样例的新增、编辑、删除、上传、导入或导出功能，也没有确认弹窗。
- 返回路径：页头左上角 `← 返回 AI 总部` 按钮调 `onBackToHub()`，固定 `setPage('ai-hq')`。
- 规则解析：pageKey `advisor-sample-library` 在 `DIRECT_PAGE_RULE_PAGES` 中按 `'ai-sample-library'` 纯 page 映射，`label` 为 `'AI总部 → 报告样例库'`。左侧 A/B/C/D 样例切换（`activeLetter`）与右侧 `markdown`/`docx` tab 不拆 `subTab` 规则。
- **当前运行时必现崩溃（2026-12-26 热更包 CDP 活体实测确认）**：尽管 `resolveDevRuleKey` 映射与规则 `.md` 文件均已就绪，但只要 `page='ai-sample-library'` 实际渲染 `<SampleLibrary>`，首帧 `useMemo` 即抛 `ReferenceError: process is not defined`，触发根级防白屏兜底（`[renderer] root render failed`），用户看到整页「页面未能加载」；**当前活体无法在该页正常打开界面，也无法停留后点开顶栏「开发规则」弹窗**（规则映射本身已用单测验证返回 `advisor-sample-library`）。

## 2. 流程框架与上下游衔接

- 双栏布局与本地状态：`activeLetter` 初值 `'A'`（A/B/C/D 四张卡片可选），右侧预览 tab 初值 `'markdown'`（按钮 `📄 Markdown 原文`）或 `'docx'`（按钮 `📦 .docx 二进制`）。本页没有多级分类树，左侧就是 A/B/C/D 四张样例概览卡（`usePanelCollapse('sample-list')` 控制列表折叠）。
- 数据源与文件路径解析（`src/shared/sampleLibrary.ts`）：定义在 `SAMPLE_DEFINITIONS`（L78–133），文件位于 `artifacts/online-advisor-parity/sample-{A,B,C,D}-*.{md,docx}`，加载入口 `loadSampleLibrary()`（L179–195）。目录解析 `resolveArtifactDir()`（L145–171）依次拼 `process.cwd()`（L149 第一行即执行）、`typeof __dirname === 'string' ? __dirname : process.cwd()`（L153）逐级上溯、`process.resourcesPath`（L161）。这套路径解析**只适用于主进程或 Node/tsx 脚本环境**（如仓库根 cwd 下的 verify 工具），**不适用于 Vite 渲染层产物**。
- 崩溃根因（源码级真值，纠正「渲染层 Node 直读可用」的旧假设）：`src/shared/sampleLibrary.ts` L14 顶层 `import { existsSync, readFileSync, statSync } from 'node:fs'`；`SampleLibrary.tsx`（L21–32）直接从 `../shared/sampleLibrary` import `loadSampleLibrary` / `loadSampleMarkdown`，并在 L65 首行渲染 `useMemo(() => loadSampleLibrary(), [])` 同步调用 → 进入 `resolveArtifactDir()` L149 `process.cwd()`。**打包/热更后的渲染层 bundle 没有 Node `process` 全局**，因此在第一行 `process.cwd()` 就抛 `ReferenceError: process is not defined`（Vite 把 `node:fs`/`node:path` 外部化或 shim 后同样无法在浏览器上下文执行真实文件 IO），根本走不到 `existsSync`/`readFileSync`。preload 已暴露的 `ai-sample-library:list` IPC（`preload.ts:224`）目前**没有被 `SampleLibrary` 调用**，且仅有列表还不够（还缺 markdown 正文读取 IPC）。
- 样例元数据与一致性校验：
  - 四张卡片说明（`LETTER_DESCRIPTIONS`，L38–43）：A `全部证据完整 + 利润达标`、B `合规证据偏短（< 8 字符）`、C `成本过重，定价不可行`、D `23 evidence 全未核验`。
  - 卡片还展示 letter、decision、title、毛利率%、悲观利润$、`DIRECT` 以及 `⚠️ 失败门禁：` 列表（L549–574）；4 种决策枚举见 `SAMPLE_DECISION_TOKENS`（`sampleLibrary.ts:21-43`）。
  - 元数据条统计 markdown 的 H2/H3/表格/段落/列表/链接数量，并给出 `✅/⚠️ 附录`、`✅/⚠️ 6 部分` 检查标记（L617–633）。
  - `assertDecisionConsistency`（`sampleLibrary.ts:306-314`）校验 `系统入场结论 = X，报告最终结论 = Y` 是否一致，UI 展示 `✅ 决策可追溯：` 或 `⚠️ 决策可追溯失败：{reason}`（L636–645）——这是校验展示，**不会阻止**用户查看或把该样例入库到 MaxKB。
- `.docx` 打开链路（不调内置预览）：点击按钮 `⇩ 用系统应用（Word / WPS / LibreOffice）打开` → `window.desktop.aiEmployee.sampleLibrary.openDocx({ filePath })`（IPC `ai-sample-library:open-docx`，`preload.ts:225`）→ 主进程 `src/main/main.ts:3317-3327` 校验后执行 `shell.openPath` 调起系统默认应用。
- MaxKB 一键入库目标与流程（`src/shared/sampleLibraryKbIngest.ts`）：
  - 目标常量 `SAMPLE_LIBRARY_KB_TARGET`（L22–30）：`agentKey: 'sourcing'`、`kbName: '选品分析师知识库'`、`categoryRoot: '报告样例库'`（`describeTarget` 返回的 `agentName` 为 `'选品分析师'`）。
  - 入库 6 个 markdown：A/B/C/D 四份报告 + `sample-library-decision-gates.md` + `sample-library-traceability-rule.md`，分别放入叶子分类 `报告样例库/{A|B|C|D|决策门禁|可追溯约束}`（L34–76）。
  - 点 `📥 一键入库到知识库`（L196–223）直接 `preview()` 后 `ingest({ parse: true })`，**无确认弹窗**，走 IPC `sample-library-kb:preview` 与 `sample-library-kb:ingest`（`main.ts:3213-3214`）。
  - 注意 `preview()` 代码注释虽写「不触网」，实际第一步会调 `ensureAgentKb('sourcing')`（`SampleLibraryKbIngestor.ts:32-40`）去连 MaxKB 确保知识库/映射存在——网络未通或 MaxKB 未配置时 `preview` 阶段就可能失败。
  - `ingest` 真实流程（`SampleLibraryKbIngestor.ts:47-166`）：`ensureAgentKb` → 创建根/叶子分类（忽略 `同名分类已存在` 错误）→ 按文件名去重记入 `skipped` → 上传新文档并补齐分类 → 对新文档触发解析（`parse: true`）。本地空文件/缺失文件记入 `本地文件不存在或为空：{path}`；**单个文件失败会聚合进 `errors` 数组而不中断整批**，最终函数正常返回 `{ uploaded, skipped, errors, ... }`。
- MaxKB 自动同步守卫（Guardian）链路：
  - 预置守卫技能名常量 `SAMPLE_LIBRARY_KB_GUARDIAN_NAME = '报告样例库自动同步'`（`src/main/services/SampleLibraryKbGuardianLauncher.ts:22`）。
  - `launch` 走 IPC `sample-library-kb:guardian-launch` → `launchNow`（Launcher L46–127）：先 `ensure`（确保技能存在并把参数对齐为 `frequency: 'daily'`、`syncMode: 'soft'`、`orphanCleanup: true`、`softFallbackHard: true`），再 `runNow`。
  - 页面两个按钮 `🛡 启用守卫自动同步` 和已启用后的 `🔄 立即同步` **都调同一个 `api.launch()`**（L226–253、L375–400）——由此产生一个已核实的副作用：`launch` 内的 `ensure` 会把 `syncMode` 重置回 `'soft'`（Launcher L85）。因此如果用户先切到 `硬同步`，再点「🔄 立即同步」，同步模式会被悄悄改回软同步！
  - 切模式走 `kbGuardian.state()`（IPC `kbGuardian:list-skills`）读取列表 + `kbGuardian.update`（IPC `kbGuardian:update-skill`）更新（L288–320）。注意 L244 `handleRunNowGuardian` 里判空误写成了 `if (!api?.launch) return`（检查的是 launch 而不是 runNow），改这块时要知道这个历史笔误。
  - 守卫进度通过事件订阅 `kbGuardian.onRunEvent`（IPC 事件 `kbGuardian:run-event`）接收，**仅当 `actuallyRunning` 为真且耗时 `> 30_000`ms 时**才显示进度条（L83–104、L452–475）；短任务直接出结果不出进度条。状态查询走 `guardianStatus`（IPC `sample-library-kb:guardian-status`）。
  - 一键重试 `🔁 一键重试`（L258–285、L507）：从守卫日志里找**最后一条带 `failures` 的记录**（找不到则用 `logs[0]`）调 `kbGuardian.retryFailed`（IPC `kbGuardian:retry-failed`）。并发触发 `runNow` 被服务端拒绝时返回 `reason: '技能不存在' | '该技能正在运行'`（`KbGuardianService.ts:217-221`），但本页 UI 没有展示 `runNowReason` 字段。
- 与 AI员工工作台的引用联动（在 `AIEmployee.tsx` 侧，不在本页）：
  - 开关存在 localStorage 键 `` aiEmployee:useSampleLibrary:${position} ``（值 `'1'` / `'0'`，`AIEmployee.tsx:413-437`）。默认开启的岗位是 `选品调研员`、`Listing精造师`；`知识库守卫`、`竞品分析员`、`产品定价员`、`类目优选员` 默认为 `false`。
  - `AIEmployee.tsx:1376` 把 `useSampleLibrary` 传给 `window.desktop.aiEmployee.ask`（IPC `ai-employee:ask`）；`src/main/services/AiEmployeeChatService.ts:374-377` 在开关为 true 时往 user content 末尾拼接 `SAMPLE_LIBRARY_KB_REFERENCE_PROMPT`（`sampleLibraryKbIngest.ts:195-202`，要求模型命中样例时明示「参考样例 X：xxx」，且该提示词里写的库名是「选品分析师」，与本页 `kbName`「选品分析师知识库」差一个「知识库」后缀）。**该提示词仅在 MaxKB 链路注入（:390、:429、:443），直连大模型链路不注入**。
  - 此开关与本页「是否已入库/守卫是否启用」**没有状态联动**：用户在工作台开了 `useSampleLibrary` 开关，不会自动触发本页入库。

## 3. 硬门禁与禁止事项

- 权限与环境边界：`pageAllowed('ai-sample-library')`（`menu.advisor`）与入口卡片 `hasPermission(..., 'menu.advisor')` 不得移除。本页的 `sample-library-kb:*`、`kbGuardian:*` IPC handler（`main.ts:3212-3233`）在主进程**没有额外做 isOwner/角色校验**，因此前端门禁是唯一拦截非授权成员触发 MaxKB 写入/守卫变更的关口——不要把入库、守卫按钮对所有人无差别开放到无 `menu.advisor` 的页面。若产品要求收紧为仅主帐号可点入库，必须前后端一起加校验并更新本规则。
- 渲染层 Node 依赖崩溃硬门禁（修复方向与现状不得混淆）：**禁止**在渲染层组件或会被渲染层 import 的共享模块顶层/同步渲染路径中调用 `process.cwd()`、`process.resourcesPath`、`__dirname` 或执行 `node:fs` 文件 IO。正确修复方向是把 `artifacts/online-advisor-parity` 的目录解析、列表与 markdown 读取全部下沉到**主进程 IPC**（复用/完善 `ai-sample-library:list` 并补齐 markdown 正文读取通道，或复用 `resolveSampleLibraryArtifactDir` 的主进程侧逻辑），渲染层只通过 `window.desktop` 异步取数并渲染 loading/错误态；同时检查 `electron-builder` `files`/`extraResources`/`asar` 配置确保安装版 `process.resourcesPath/artifacts/online-advisor-parity` 真实存在（安装版若缺目录，主进程侧才返回「报告 markdown 缺失: ...」）。在完成该修复并通过活体复验前，任何文档/汇报都**不得声称本页当前可正常打开**。
- 入库部分失败不得谎报全成功（重要已知缺陷口径）：`ingest` 遇单文件失败只往 `errors` 数组（元素为 `{ file: string; error: string }`，`SampleLibraryKbIngestor.ts:51`）塞错误而**不抛异常**，前端 `SampleLibrary.tsx:209-219` 把 `result.errors.length` 存进 `summary.errors` 数字字段，只要不抛异常就渲染 `✅ 入库完成 · 上传 … · 错误 {errors} · 耗时 …ms · 目标 …`。修改结果展示时**必须**在 `summary.errors > 0`（即 `result.errors.length > 0`）时显示为部分失败/警告态，不能把「错误 N」藏在 `✅ 入库完成` 里误导用户以为 6 个文件全部入库成功；同时不要假装实现了自动回滚（当前无回滚，已上传的文件留在 MaxKB）。
- `preview()` 非纯本地事实：不得向用户承诺「预览绝不触网」——`preview` 会调 `ensureAgentKb('sourcing')` 访问 MaxKB。
- 守卫 `syncMode` 被重置陷阱：在修复 `launch` / `ensure` 重置 `syncMode` 的问题前，规则事实必须写清「点『🔄 立即同步』会把硬同步重置回软同步」；若产品要求「立即同步保持当前模式」，正确改法是 `launch` 区分「首次 ensure 初始化」与「已存在技能只 runNow 不覆写 syncMode」，并同步修改本条款，而不是在前端点按钮前偷偷再发一次 `kbGuardian.update` 打补丁。
- 重复触发与无确认操作：一键入库和守卫启用均无二次确认弹窗，按钮 `busy` 状态（`预览中` / `入库中` / `启用中` / `同步中`）期间必须保持禁用防连点；不得在循环或 `useEffect` 挂载时自动调 `ingest` / `launch`（会造成每次打开页面都向 MaxKB 写数据或启动任务）。

## 4. 错误文案与持久化边界

- 当前首帧崩溃时的真实错误文案与行为（已实测）：渲染进程 console 报错 `ReferenceError: process is not defined` 与 `[renderer] root render failed ReferenceError: process is not defined`（附带 `resolveArtifactDir`/`loadSampleLibrary` 压缩后栈帧）；根级 ErrorBoundary 整页替换为 `页面未能加载`、说明 `已阻止界面白屏。请点击“重新加载”；若问题再次出现，系统会保留错误信息用于修复。` 与按钮 `重新加载`；崩溃重载后落回默认页 `ie-browser`（`sessionStorage['yd:last-page']` 被重置为 `'ie-browser'`）。因此**当前在活体上打不开本页顶栏开发规则弹窗不是规则未注册，而是本页组件先崩溃**。
- 样例正文加载与文档校验文案（仅在 Node `process`/`fs` 可用的运行环境下才会走到的代码路径，当前渲染层先崩在 L65）：
  - 加载中 `加载中…`；加载失败 `加载失败：{sample.error}`。`loadSampleMarkdown`（`sampleLibrary.ts:209-222`）对缺失/读失败**返回 `LoadError` 对象而非 throw**：`未知样例: {letter}`、`报告 markdown 缺失: {meta.markdownPath}`、`读取失败: {err.message}`（均带 `meta`）。但 `SampleLibrary.tsx` L111–116 把调用包在 `Promise.resolve().then(() => { ... })` 里且**未挂 `.catch()`**——若 `loadSampleLibrary()`（L210）在 `resolveArtifactDir()` 抛异常（例如 `process` 未定义但 L65 被绕过），会变成未处理 Promise rejection 且 `loading` 永远停在 `true`，这是修复 L65 时必须一并补 `.catch()` 的连带缺陷。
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
