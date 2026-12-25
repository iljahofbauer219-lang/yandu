# 开发规则：AI美工 → AI洗图

pageKey：`art-realshift`　对应文件：`docs/dev-rules/art-realshift.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：AI美工 → AI洗图，`location.page === 'realshift'`，组件是 `src/renderer/App.tsx` 中的内联组件 `RealShiftWorkbench`（约 3708–3746 行），在 App 中直接以 `<RealShiftWorkbench />` 挂载（无 props），外层 `<PageFrame show={page==='realshift'}>` 配合 `alive` 保活。权限码 `PAGE_PERM['realshift'] = 'menu.art.realshift'`；入口来自 `page='ai-art'` AI美工栏目页的 AI洗图卡片（`hasPermission(profile,'menu.art.realshift')` 条件渲染，点击 `setPage('realshift')`）。
- 与 AI生图内嵌 RealShift 的区别：本页是独立单图处理工作台，`productId` 硬编码为 `'standalone'`，输入来自本地文件对话框（`localPath`），处理结果由用户手动点选原图或优化图；`ImageStudio` 里的 RealShift（见 `art-image-studio` 规则）输入多为生成图 URL（`imageUrl`），`productId` 为真实商品 ID 且会联动 `marketplaceMedia.save` 平台素材库。两者共用主进程同一个 `RealShiftService` 与 IPC，但持久化目录子路径和下游联动不同，禁止混为一谈。
- 规则解析：pageKey `art-realshift` 在 `src/shared/devRules.ts` 的 `DIRECT_PAGE_RULE_PAGES` 中纯按 `location.page === 'realshift'` 映射，不依赖 `subTab`。
- 代码锚点：渲染层 `RealShiftWorkbench`（App.tsx）；preload 桥接 `window.desktop.image.pickRealshiftImage`（对应 `image:realshift:pick`）、`window.desktop.image.realshift`（对应 `image:realshift`）、`window.desktop.image.selectRealshift`（对应 `image:realshift:select`）；主进程 handler 在 `src/main/main.ts`（另有 `image:realshift:preflight` 通道，本页 UI 未直接调用）；核心服务 `src/main/services/RealShiftService.ts`（`RealShiftService.process`、`saveSelection`、`preflight`、`runWorker`、`runCommand`）；外部处理脚本 `tools/realshift/worker.py`。

## 2. 流程框架与上下游衔接

- 页面结构与两档参数：左侧为 `AI洗图工作台` 面板（副标 `本地处理，不覆盖原始图片`），`profile` 状态默认 `'light'`，两档切换按钮为 `轻度`（`'light'`）与 `均衡`（`'balanced'`）。规则说明固定展示 `✓ 保留原图`、`✓ 保持原始尺寸`、`✓ EXIF保持关闭`、`✓ 输出独立处理报告`。`profile` 只在选新图或处理时作为参数传入，切档本身不清空已出结果（但下次点主按钮会按新档重跑）。
- 选图流程：点击选图调 `pickImage` → `window.desktop.image.pickRealshiftImage()`（主进程 `dialog.showOpenDialog` 单选，过滤器扩展名 `['png','jpg','jpeg','webp','bmp','tif','tiff']`，取消返回 null 则不更新状态）。选中新路径后设置 `sourcePath`，同时清空上一次 `result`、`choice` 与 `error`，保留当前 `profile`。未选图时主按钮 `disabled`（`!sourcePath || processing`）。
- 本地处理主链路：点击主按钮 `processImage`（文案随状态为 `正在本地处理…` / `重新处理` / `开始AI洗图`）调 `window.desktop.image.realshift({ localPath: sourcePath, productId: 'standalone', profile })`。主进程 `RealShiftService.process` 步骤：
  1. 参数校验：无 `localPath` 且无 `imageUrl` 抛 `请选择需要处理的图片`；若传了 `imageUrl` 则必须匹配 `/^(https?:\/\/|data:image\/)/`，否则抛 `无效的图片地址`。
  2. 目录与命名：`assetRoot = path.join(app.getPath('userData'), 'ai-image-assets')`；`productId` 经 `replace(/[^a-zA-Z0-9_-]/g, '_')` 清洗（本页固定 `'standalone'`），生成 `runId = ${Date.now()}-${8位uuid前缀}`。创建 `runDir = <assetRoot>/<safeProductId>/realshift/<runId>` 与 `sourceDir = <assetRoot>/<safeProductId>/source`。原图复制到 `sourceDir/<runId>.png`（本页 localPath 走 `fs.copyFile` 原字节复制，**不覆盖用户原始文件**），优化结果输出到 `runDir/<profile>.jpg`（固定 `.jpg`），报告写到 `runDir/report.json`。
  3. Python worker 执行：工具根目录 `resolveToolRoot()` 依次查 `process.resourcesPath`、`app.getAppPath()`、`process.cwd()` 下含 `tools/realshift/worker.py` 者；解释器 `resolvePython` 依次取环境变量 `REALSHIFT_PYTHON` → `<toolRoot>/tools/realshift/.venv/bin/python` → 系统 `python3`。`runWorker` 以 `spawn` 调用 worker，参数 `--input originalPath --output processedPath --report reportPath --profile <profile> --iterations <light?'3':'5'> --seed <seed ?? 默认值>`，环境变量 `PYTHONUNBUFFERED: '1'`，cwd 为 worker 所在目录；非零退出码 reject（错误消息取 stderr 或 `命令执行失败（退出码 ...）` 同类逻辑）。
  4. 返回 `RealShiftResult`：含 `originalPath`、`processedPath`、`processedDataUrl`、`reportPath`、`originalScore`、`processedScore` 以及内部 `profile` 报告指标（`chosen_iteration` 等，界面展示 `chosenIteration + 1`）。右侧报告面板分数按 `Math.round((1 - score.risk) * 100)` 显示百分制安全分，并展示 `entropy.toFixed(3)`、`high_frequency.toFixed(3)` 等风险/频率指标；最终选择栏按 `choice` 显示 `原图` / `优化图` / `待选择`。
- 结果选用与下游边界：`saveChoice('original' | 'processed')` 调 `window.desktop.image.selectRealshift(result.reportPath, next)` → 主进程 `saveSelection(reportPath, choice)` 把 `{ choice, selectedAt: ISO时间 }` 写到同目录的 `selection.json`（返回 `{ selectionPath }`）。**它只写 `selection.json` 标记选用哪张图，既不删除也不覆盖原图，也不会自动把文件导出到用户指定目录或推入发布草稿**。调用方必须 await 该 IPC 成功后再 `setChoice(next)`，保证界面显示的 `已选` 状态与磁盘 `selection.json` 一致。空态提示 `支持PNG、JPG、WEBP、BMP和TIFF，处理全部在本机完成`。处理全程本地完成（不调云端生图 API，无需百炼 Key）。

## 3. 硬门禁与禁止事项

- 原图零覆盖红线：独立洗图页的核心承诺是 `本地处理，不覆盖原始图片` 与 `✓ 保留原图`。严禁把输出路径指向用户的 `sourcePath` 原文件、严禁在 `saveChoice` 或「使用优化图」时把 `processedPath` 复制覆盖回原图路径；原图归档副本只能写到 `<assetRoot>/<safeProductId>/source/<runId>.png`，处理产物写到独立 `runDir`。
- 路径与输入安全：`saveSelection` 必须先 `path.resolve(reportPath)` 并校验 `resolved.startsWith(path.resolve(this.assetRoot) + path.sep)`，不在 `assetRoot` 内的报告路径一律抛 `无效的RealShift报告路径`（防路径穿越写任意目录 `selection.json`）。`productId` 目录名必须经过非字母数字下划线连字符清洗。修改 `saveSelection` 时不得去掉 `assetRoot` 前缀校验或允许 `choice` 之外的任意字段写入。
- 固定输出规格与 EXIF/尺寸契约：界面明确承诺 `保持原始尺寸` 与 `EXIF保持关闭`，`tools/realshift/worker.py` 与 `--iterations` 参数（`light` → 3 次迭代，`balanced` → 5 次迭代）改动时必须同步核对契约测试与界面说明，不得在 worker 里加放大/缩尺寸或写回 EXIF 隐私信息。输出文件名按 `${profile}.jpg` 区分档位，报告固定 `report.json`（若 worker 报告 schema 改名，`RealShiftWorkbench` 读取的 `originalScore`/`processedScore`/`risk`/`entropy`/`high_frequency` 与 `chosenIteration` 必须同步适配，不得读成 undefined/NaN）。
- 状态一致性门禁：
  - 选新图（`pickImage`）必须重置 `result`、`choice`、`error`，防止拿旧报告/旧分数配新图。
  - 处理期间 `processing` 为 true 时主按钮 `disabled`，禁止并发对同一 `sourcePath` 重复触发 worker（虽然不同 `runId` 目录不撞文件，但并发多开 Python worker 会争抢本机 CPU/内存）。
  - `saveChoice` 必须等 `selectRealshift` 落盘成功后才更新 `choice`；不得在请求发出前乐观 `setChoice` 导致失败时界面与 `selection.json` 不一致。
- 权限与规则粒度：保留 `menu.art.realshift` 权限校验；规则按 `page='realshift'` 一篇管理，不为左侧面板/右侧报告拆子页签规则。

## 4. 错误文案与持久化边界

- 渲染层错误展示：`processImage` 的 catch 把错误消息写入 `error` 状态，界面用 `.generation-error` 区域展示（`reason instanceof Error ? reason.message : 'AI洗图处理失败'` 兜底）。注意 `RealShiftService.runWorker` 抛出的 Error message 通常是 Python stderr 原文（可能多行英文堆栈），修改 UI 时不要把 stderr 原文静默吞掉换成无信息提示，也不要因 worker 失败清掉 `sourcePath`（用户应能直接点 `重新处理` 重试）。
- `saveChoice` 无 catch 现状与注意点：当前 `RealShiftWorkbench` 的 `saveChoice` 是直接 `await window.desktop.image.selectRealshift(...)` 后 `setChoice(next)`，函数自身没有 `try/catch`。因此主进程抛错（如 `无效的RealShift报告路径`、磁盘写入权限失败）会成为未捕获的 Promise rejection 而 `choice` 不变。后续若补 `try/catch`，应把错误展示到 `error` 提示区且保持 `choice` 不变，禁止 catch 后照常 `setChoice` 谎报已保存。
- 环境与依赖预检（辅助排障事实）：主进程提供 `image:realshift:preflight`（`RealShiftService.preflight()`），检查 `worker.py` 是否存在（缺失返回 `未找到自然化处理脚本：<路径>。请从项目根目录启动应用。`）以及解释器能否 `import PIL, numpy`（缺 Python 提示设置 `REALSHIFT_PYTHON` 或安装 Python 3，缺依赖提示 `<python> -m pip install pillow numpy`，前缀 `自然化处理不可用：...`）。本独立页按钮目前**没有自动先调 preflight**，worker spawn 失败或 `ENOENT` 会直接在 `processImage` catch 里暴露；若后续要加「开始前预检」，必须复用该 preflight 结果，不要另写一套解释器路径解析。
- 落盘文件清单与生命周期：
  - 用户原始本地图片：只读，绝不改动（`fs.copyFile` 读取）。
  - `<userData>/ai-image-assets/standalone/source/<runId>.png`：输入原图副本（本地路径输入为字节复制；若被其他调用方以 `imageUrl` 调用则写 base64 解码或 HTTP 下载字节，HTTP 非 2xx 抛 `生成图片下载失败（HTTP <status>）`）。
  - `<userData>/ai-image-assets/standalone/realshift/<runId>/<profile>.jpg`：本次优化输出（每次处理新 `runId` 目录，重新处理不会覆盖上一轮结果，历史 `runDir` 会累积——当前代码**没有自动清理旧 `runId` 目录**机制，新增清理逻辑不得删用户已选中的 `choice` 对应目录）。
  - 同 `runDir` 下 `report.json`（worker 输出指标）与选用后生成的 `selection.json`（`{ choice: 'original'|'processed', selectedAt }`）。
  - 本页**不写 localStorage / sessionStorage**：刷新或重启后 `sourcePath`/`result`/`choice` 不自动回显上一次会话（磁盘文件仍在 `<userData>/ai-image-assets` 下，但页面没有历史恢复列表）。不要在规则或 UI 文案中声称「刷新后自动恢复上次洗图记录」。
