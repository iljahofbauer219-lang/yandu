# 开发规则：AI视频 → Watch Skill 视频解析

pageKey：`video-watch-skill`　对应文件：`docs/dev-rules/video-watch-skill.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：AI视频 → Watch Skill 视频解析，`location.page === 'ai-video-watch'`，组件为 `src/renderer/App.tsx` 中的内联组件 `WatchSkillPage`（约 1309–1327 行），接收唯一 prop `onBack`（App 传入 `() => setPage('ai-video')`）。挂载为 `{alive('ai-video-watch') && <PageFrame show={page==='ai-video-watch'}>{pageAllowed('ai-video-watch') && <WatchSkillPage onBack={() => setPage('ai-video')} />}</PageFrame>}`。
- 上游入口与权限：上游栏目页 `page='ai-video'`（AI视频首页，要求 `canMenu('menu.video')`）中 `Watch Skill` 卡片（副标 `独立解析视频`）点击 `setPage('ai-video-watch')`。权限映射 `PAGE_PERM['ai-video-watch']` 为 `'menu.video'`（代码注释说明该页无独立子权限码，映射到 `menu.video` 与同级 `canMenu('menu.video')` 等价）。页头 `返回 AI视频` 按钮调 `onBack()` 回到 `ai-video`。
- 规则解析：pageKey `video-watch-skill` 在 `DIRECT_PAGE_RULE_PAGES` 中纯按 `location.page === 'ai-video-watch'` 映射，与 `ai-video-resource` 各自独立成篇。
- 代码锚点：视图组件 `WatchSkillPage`（App.tsx，内部 `type Task = { id; videoPath; createdAt; status: 'COMPLETED'|'FAILED'; report; framePaths; error? }`）；preload 桥接挂在 `window.desktop.system` 下：`watchSkillStatus`、`watchSkillTasks`、`watchSkillPickVideo`、`watchSkillAnalyze`、`watchSkillDownloadYoutube`；主进程 IPC 在 `src/main/main.ts`：`watch-skill:status`、`watch-skill:pick-video`、`watch-skill:download-youtube`、`watch-skill:analyze`、`watch-skill:tasks`。工具根目录 `watchSkillRoot()` 为 `path.join(bundledToolsRoot(), 'watch-skill')`，其中 `bundledToolsRoot()` 打包后为 `process.resourcesPath/.tools`、开发态为 `<项目根>/.tools`；关键帧本地预览走自定义协议 `cross-media://watch/<encodeURIComponent(framePath)>`。

## 2. 流程框架与上下游衔接

- 页面两栏与初始态：页头标题 `Watch Skill｜视频解析`，副标 `第一阶段：独立解析视频，提取语音、画面和时间戳`。初始 `message` 为 `正在读取真实安装状态…`，挂载 `useEffect` 自动执行一次 `refresh()`：并行调 `watchSkillStatus()` 与 `watchSkillTasks()`，`setChecks(result.checks)`、`setTasks(history)`，若当前还没有选中任务则默认选 `history[0] || null`（`setActiveTask(current => current || history[0] || null)`）。`refresh` 成功时 message 设为 `Watch Skill ${result.version} 已安装`（`checks.engine` 为真，版本固定 `'1.2.0'`）或 `'Watch Skill 引擎未安装'`；失败 catch 设 `message = reason.message || String(reason)`，`finally` 复位 `busy`。
- 环境四项徽标与安装判定门禁（易踩坑点）：`watch-skill:status` 主进程实际返回 `checks` 含 6 个布尔键：`repository`（`pyproject.toml` 存在）、`engine`（`.venv/bin/watch-skill` CLI 存在，Win 为 `.exe`）、`python`（`.venv/bin/python` 存在）、`ffmpeg`（`ffmpegInstaller.path` 去 `app.asar`→`app.asar.unpacked` 后可执行文件存在）、`whisper`（用该 venv python 跑 `import faster_whisper` 退出码 0）、`ocr`（`import rapidocr` 成功，或 macOS 下 `ensureWatchSkillVisionOcr()` 可用）。但页面 UI 只用 `mark(key, label)` 画 `engine` / `ffmpeg` / `whisper` / `ocr` 四项徽标（`✓` 或 `×`），环境徽标总状态为 `可用` / `环境异常`。前端的可执行门禁变量为 `installed = checks.engine && checks.ffmpeg && checks.whisper`——**注意 `checks.ocr` 不在 `installed` 里**（OCR 是尽力而为增强，缺 OCR 不阻止解析），`repository` 与 `python` 虽在主进程检查但不直接画在四项徽标里（不过 python 缺失会导致 whisper 检查失败从而间接拦住 `installed`）。
- 本地视频解析链路：按钮 `选择本地视频`（或同等入口）调 `pick()` → `watchSkillPickVideo()`（文件过滤器 `mp4, mov, mkv, webm`），选中非空路径写入 `videoPath`。`解析本地视频` 按钮 `disabled` 条件为 `busy || !videoPath || !installed`。`analyze()` 内部先 `if (!videoPath) return`（注意它自身不重复判 `installed`，靠按钮 disabled 拦截），置 `busy=true`、message `正在提取语音、媒体信息和关键帧…`，调 `watchSkillAnalyze(videoPath)`：成功后把返回任务插入 `tasks` 头部（按 id 去重）、设为 `activeTask`，message 改为 `解析完成，报告和关键帧已保存`；失败 catch 把 `reason.message` 写进 `message`，`finally` `setBusy(false)`。
- 主进程解析细节（`watch-skill:analyze`）：先校验 `videoPath` 非空且 `fs.existsSync` 否则抛 `请选择有效的视频文件`。生成任务 `id = ${Date.now()}-${sha1(videoPath).slice(0,8)}`，输出目录 `outputDir = <userData>/watch-skill-results/<id>`（递归创建）。依次执行：
  1. Watch CLI：`execFile(cli, ['watch', videoPath, '--transcript-only', '--whisper-model', 'small'], { env: PATH 前置 ffmpeg 目录, timeout: 30*60_000, maxBuffer: 10MB })`（`--transcript-only` 提取语音转录与媒体信息，whisper 模型固定 `small`）。
  2. ffmpeg 抽关键帧：`['-y', '-i', videoPath, '-vf', 'fps=1/10,scale=960:-2', '-frames:v', '12', framePattern]`（每 10 秒 1 帧、宽 960 等比缩放、最多 12 张 `frame-%03d.jpg`，超时 5 分钟）；若一张都没产出则兜底抽首帧 `frame-001.jpg`（`scale=960:-2`）。
  3. OCR 尽力而为：调 `ensureWatchSkillVisionOcr()`（macOS 优先用工具根自带 `vision-ocr`，否则用 `xcrun swiftc` 把 `src/main/advisor/vision-ocr.swift` 编译到 `<userData>/watch-skill-runtime/vision-ocr`，非 darwin 直接返回空）逐帧识别文本；整个 OCR 块包在 `try {} catch {}` 里，任何 OCR 失败都不影响任务 COMPLETED。有识别行时报告追加 `\n\n## Frame OCR\n\n- <文件名>: <文本> | ...`，无识别行追加 `_No readable text detected._`。
  4. 落盘与返回：成功任务 `status: 'COMPLETED'`，`report = ${stdout}${stderr?...}${ocrReport}`，`framePaths` 为排序后的 jpg 绝对路径数组；失败任务 `status: 'FAILED'`、`report: ''`、`framePaths: []`、`error: reason.message`。两种情况都会先 `saveWatchSkillTasks([task, ...readWatchSkillTasks()])` 持久化，然后失败分支继续 `throw reason` 让前端 catch 显示错误。因此失败后重新拉 `watchSkillTasks()` 能看到 FAILED 记录，而当前会话的 `tasks` state 因 `analyze` 抛错不会手动 push 这条失败记录（只有下次 `refresh` 或重进页面才看到 FAILED 卡）——改这块逻辑时需知悉该差异。
- YouTube 下载并解析链路：输入框绑定 `youtubeUrl`，按钮 disabled 为 `busy || !installed || !youtubeUrl.trim()`。`downloadAndAnalyze` 流程：先设 message `正在使用 Chrome Cookie 下载 YouTube 视频…` → 调 `watchSkillDownloadYoutube(youtubeUrl)` → 成功后把下载返回的本地路径同时写入 `videoPath` state 与局部 `downloaded`、message 改 `下载完成，正在解析语音和关键帧…` → 再调 `watchSkillAnalyze(downloaded)` → 全部完成设 `activeTask`、message `YouTube 下载与 Watch 解析完成`；任一步失败统一进 `catch(reason)` 显示 `reason.message`。
- YouTube 主进程下载门禁与参数：`watch-skill:download-youtube` 用 `new URL` 解析（非法 URL 本身会抛 URL 解析错误），强制 `protocol === 'https:'` 且 `hostname` 属于 `['youtube.com', 'www.youtube.com', 'youtu.be']`，否则抛 `请输入 YouTube HTTPS 链接`。yt-dlp 路径为 `<watchSkillRoot>/.venv/bin/yt-dlp`，不存在抛 `yt-dlp 未安装`。下载目录 `<userData>/watch-skill-downloads`，文件名 `%(id)s.%(ext)s`。固定参数：`--cookies-from-browser chrome`（读取本机 Chrome Cookie 绕过限制，属明确设计）、`--no-playlist`（只下单视频不拉播放列表）、`--remote-components ejs:github`、格式选择 `best[ext=mp4][height<=720]/best[height<=720]`（≤720p 优先 mp4）、`--print after_move:filepath`；macOS 下另在 `app.getPath('temp')` 写一个 `ELECTRON_RUN_AS_NODE=1` 的 node wrapper 脚本并以 `--js-runtimes node:<wrapper>` 传给 yt-dlp。`execFileAsync` 超时 `30*60_000`（30 分钟）、`maxBuffer` 5MB。stdout 按行取最后一个非空路径，为空或文件不存在抛 `YouTube 下载完成但未找到视频文件`。
- 右侧历史记录与产物展示：`tasks` 列表点击某条记录切换 `activeTask`（文件名取 `fileName(videoPath)` 即路径末段）。关键帧缩略图用 `<img src={'cross-media://watch/' + encodeURIComponent(frame)}>` 渲染本地帧图片，报告区用 `<pre>{activeTask.error || activeTask.report}</pre>` 原样显示（FAILED 任务优先显示 `error`，COMPLETED 显示转录+OCR 报告）。

## 3. 硬门禁与禁止事项

- `installed` 三要素门禁：本地解析与 YouTube 下载解析按钮都必须维持 `!installed` 禁用（`engine && ffmpeg && whisper`）。不得因为 `checks.engine` 为真就放开按钮而忽略 ffmpeg 或 whisper——没有 ffmpeg 抽帧或 whisper 转录的解析必然在 CLI 阶段失败或产出不完整报告。`ocr` 保持非门禁（仅作徽标提示），若产品要把 OCR 改硬门禁必须先由用户确认并同步 `installed` 定义。
- YouTube 安全域名校验不可放宽：只允许 HTTPS 且 hostname 精确等于 `youtube.com`、`www.youtube.com`、`youtu.be`（不含子域通配、不含 `http:`，也不含 `m.youtube.com` 等未列子域，除非用户明确要求扩充白名单）。禁止改成 substring 包含 `youtube.com`（会被 `youtube.com.evil.com` 绕过）。`--no-playlist` 必须保留，禁止一次把用户误贴的播放列表整单下载撑爆磁盘；清晰度上限 `height<=720` 用于控制体积与解码成本，上调需评估本地处理耗时。
- 本地文件与超时边界：解析仅允许 `fs.existsSync(videoPath)` 的真实本地文件（文件对话框限定 `mp4/mov/mkv/webm`）；不得把 `youtubeUrl` 字符串直接传给 `watch-skill:analyze` 而不先经下载落盘。30 分钟 CLI 超时与 ffmpeg 5 分钟抽帧超时是上游长任务保护，缩短会误杀长视频转录。
- 状态与并发门禁：解析/下载期间 `busy` 必须为 true 并禁用两个主操作按钮与 `refresh` 冲突操作（`refresh` 自身开始也 `setBusy(true)`），防止同一 `videoPath` 同时跑两个 watch 进程。失败后已生成的 `watch-skill-results/<id>` 目录和 `watch-skill-tasks.json` 的 FAILED 记录不得为了「看起来干净」而在渲染层偷偷删掉历史文件。
- 协议与本地资源边界：关键帧只通过 `cross-media://watch/` 协议加载（带 `encodeURIComponent`），不要改成把整段 jpg base64 塞 state 或直写 `file://`（渲染进程 CSP/权限模型不一致）。`activeTask.error || activeTask.report` 用 `<pre>` 文本节点渲染，禁止改成 `dangerouslySetInnerHTML` 引入 XSS。页面权限 `menu.video` 不得放宽，返回按钮固定回 `page='ai-video'`。

## 4. 错误文案与持久化边界

- 页面 message 文案真值表：
  - 初始：`正在读取真实安装状态…`。
  - `refresh` 完成：`Watch Skill 1.2.0 已安装` 或 `Watch Skill 引擎未安装`（失败显示原始错误 message）。
  - 本地解析开始：`正在提取语音、媒体信息和关键帧…`；成功：`解析完成，报告和关键帧已保存`。
  - YouTube 链路：开始 `正在使用 Chrome Cookie 下载 YouTube 视频…` → 下载完 `下载完成，正在解析语音和关键帧…` → 全完成 `YouTube 下载与 Watch 解析完成`。
  - 主进程典型抛错：`请输入 YouTube HTTPS 链接`、`yt-dlp 未安装`、`YouTube 下载完成但未找到视频文件`、`请选择有效的视频文件`，以及 yt-dlp / whisper / ffmpeg 子进程非零退出的 stderr 错误信息。`analyze` 失败前端把 `reason.message` 写进顶部/面板 `message`，而 `watch-skill-tasks.json` 中对应任务存的是 `status: 'FAILED'` 与 `error` 字段；历史区若展示该失败记录，`<pre>` 显示 `activeTask.error`。
- 持久化文件与数量上限：
  - 任务索引文件：`path.join(app.getPath('userData'), 'watch-skill-tasks.json')`（`watchSkillTasksPath()`）。`saveWatchSkillTasks` 只写 `tasks.slice(0, 20)`——**最多持久化最新 20 条记录**，更旧的记录从新任务插入后会被挤出 JSON（但磁盘上对应的 `<userData>/watch-skill-results/<id>/` 图片与旧下载文件不会同步删除，没有清理任务，属于已知磁盘累积行为，写规则时不得谎称会自动清磁盘）。
  - 解析产物目录：`<userData>/watch-skill-results/<taskId>/`，内含 `frame-001.jpg`…（jpg 关键帧），报告正文不单独另存 txt/md 文件，而是存在 `watch-skill-tasks.json` 的 `report` 字段里（页面文案 `报告和关键帧已保存` 中「报告」的落盘位置就是这个 JSON 索引）。因此若手动删了 `watch-skill-tasks.json` 或某条记录超 20 条被挤出，UI 历史列表里就看不到该报告，尽管帧目录还在——不要误导用户去 `watch-skill-results` 找报告文件。
  - YouTube 下载目录：`<userData>/watch-skill-downloads/<视频id>.<ext>`，同一视频 id 重复下载会复用同名目标（`%(id)s.%(ext)s`）。
  - 渲染层状态持久化：本页**不写 localStorage/sessionStorage**；`videoPath`、`youtubeUrl`、`activeTask` 选择仅存 React state，经 `PageFrame` 保活切页不丢，重启后 `tasks` 从 `watch-skill-tasks.json` 重读且默认选第一条，而 `videoPath` 与 `youtubeUrl` 输入框重新为空。
  - OCR 运行时缓存：macOS 下自编译 OCR 可执行文件缓存在 `<userData>/watch-skill-runtime/vision-ocr`（若工具根自带则直接用自带二进制），属于可复用缓存而非用户数据。
