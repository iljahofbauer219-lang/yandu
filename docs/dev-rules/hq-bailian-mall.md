# 开发规则：AI总部 → 百炼模型广场

pageKey：`hq-bailian-mall`　对应文件：`docs/dev-rules/hq-bailian-mall.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面入口与路由：「AI总部 → 百炼模型广场」，`location.page === 'bailian-mall'`，组件文件 `src/renderer/BailianModelMallPage.tsx`（组件 `BailianModelMallPage`）。
- 挂载与唯一 prop（App.tsx L2889）：`<BailianModelMallPage onBack={() => setPage('ai-hq')} />`。它只接收 `onBack` 一个回调（固定回 `page='ai-hq'`），**没有** `onOpenLlmKeys`、`onOpenBailian` 或弹窗回调 props。
- 权限事实：本页不在 `PAGE_PERM`（App.tsx L1383–1406）中，`pageAllowed('bailian-mall')` 恒为 `true`。入口为 AI总部首页「百炼模型广场」卡片（该卡未包 `hasPermission`，仅受外层 `canMenu('menu.hq')` 约束）。组件内部也没有任何 `isOwner` / `member.manage` 角色判断，所有可见功能对进入本页的人完全一致。
- 规则解析：pageKey `hq-bailian-mall` 在 `DIRECT_PAGE_RULE_PAGES` 按 `'bailian-mall'` 纯 page 映射，`label` 为 `'AI总部 → 百炼模型广场'`；能力筛选与关键词搜索不拆 `subTab` 规则。

## 2. 流程框架与上下游衔接

- 纯静态模型目录：数据为组件内常量 `BAILIAN_MODELS`（`BailianModelMallPage.tsx` L51–81），共 **24 个模型**，构成为：文本 11 个、视觉/多模态 4 个、翻译/嵌入 2 个、生图 6 个、语音 1 个。目录不请求任何接口、不读服务端数据库，离线也能完整渲染全部模型卡。
- 与主进程百炼生图服务的差异（已知口径事实）：`src/main/services/BailianImageService.ts:11` 的生图服务里另有 `z-image-turbo`（¥0.04/张），并未收进本页 `BAILIAN_MODELS`；因此组件注释里「一一对应」（L72）的说法不完全准确。本页是浏览展示目录，不是 AI 生图实际可选模型列表的真值源（AI 生图可选模型以 `ImageStudio` / `BailianImageService` 为准）。
- 能力分类体系：`CAPABILITIES` 与 `CAPABILITY_META` 共 **9 项**（L38–48、L83），与 Linduo 广场的 6 项能力不同（百炼含翻译、生图等细分标签）。能力筛选默认全选，判定逻辑为「模型任一能力出现在选中集合中即保留」（OR 命中，L117），不要求模型同时具备全部勾选能力。
- 关键词搜索范围（L120–123）：`keyword` 匹配模型的 `id`、`name`、`description` 以及 **`briefRating`** 四个字段——注意比 Linduo 广场多匹配一个 `briefRating`（一句话点评/评分简述字段），搜索 placeholder 虽写「按 id / 名称 / 描述搜索」，但输入 briefRating 里的词也能搜到。
- Key 状态展示（L91–98）：挂载时调 `window.desktop.llmKeys.list()`（IPC `llm-keys:list`），查找 `id === 'bailian'` 的条目取 `configured` 布尔值，仅用于顶部 chip 文案和每张模型卡底部的可用状态标签，**不会**触发任何价格或测试请求。
- 价格展示口径（L138、L233–245）：只有 6 个生图模型内置了写死的 `costLabel`（分别为 ¥0.16、¥0.08、¥0.20、¥0.10、¥0.12、¥0.20 每张的静态文案），其余 18 个模型一律显示 `— 暂无 —`；副标题明确写 `价格以百炼控制台为准`。本页**不调用**任何百炼价格抓取 IPC，也没有类似 Linduo 的「立即抓取价格」按钮。
- 页面操作与边界：顶栏只有 Key 状态 chip 与「返回 AI总部」按钮（L141–146，`onClick={onBack}`）。生图模型卡固定带绿色/高亮标签 `已接入 AI 美工`（L221，6 张生图卡都有）。**没有**「去配置 Key」按钮（百炼卡即使未配 Key 也不会出现跳 `llm-keys` 的按钮，这一点与 Linduo 广场不同）、没有复制模型名按钮、没有测试调用按钮、模型卡片无 `onClick` 点击详情或弹窗。

## 3. 硬门禁与禁止事项

- 静态目录与展示定位：本页是只读模型导览页，不得在未接真实接口的情况下添加「测试调用」「立即生成」「抓取实时价格」等伪功能按钮；用户要配置百炼 Key 需自行去「大模型API Key」页（`llm-keys`），若产品要求加跳转按钮须新增 `onOpenLlmKeys` prop 并在 App.tsx L2889 传入 `() => setPage('llm-keys')`，同时更新本规则。
- `BAILIAN_MODELS` 与 AI 生图服务解耦认知：改本页 `BAILIAN_MODELS` 不会自动改变 `ImageStudio`（AI美工 → AI生图）实际调用百炼生图的模型列表；反过来给 `BailianImageService` 加模型也不会自动出现在本页。两处同步必须显式改代码，且修改 AI 生图相关逻辑前须先读 `docs/dev-rules/art-image-studio.md`。
- 静态价格文案诚实性：6 个 `costLabel` 是内置参考价，必须保留副标题 `价格以百炼控制台为准`，不得改成「实时价格」「官方最新报价」等误导性表述；非生图模型没有内置单价时保持 `— 暂无 —`，不要编造 token 单价填进去。
- Key 明文与状态边界：本组件只消费 `llmKeys.list()` 返回项的 `configured` 布尔值，禁止读取、打印或渲染任何 API Key 明文。`id === 'bailian'` 的匹配键名不能写错成 `'bailian-mall'` 或 `'dashscope'`（否则永远显示未配置）。
- 筛选 OR 逻辑与计数一致性：能力筛选保持「任一命中」语义，改动为多选 AND 会导致勾选多个能力后列表骤减甚至全空；`命中 {n} / 24 个模型` 中的分母文案与空态展示须与实际过滤结果一致（若将来增删 `BAILIAN_MODELS` 数量，同步更新硬编码的 `/ 24 个模型` 文案、AI总部入口卡 `<small>` 的 `阿里百炼 24 个` 副标及本规则）。
- 导航边界：`onBack` 固定回 `page='ai-hq'`，不要改成浏览器 history `back()`（用户可能是通过深链或刷新恢复进本页的，history 栈内上一页未必是 AI总部）。

## 4. 错误文案与持久化边界

- 页面文案真值表：
  - Key chip：`正在读取 Key 状态…` → `已配置 BAILIAN_API_KEY` / `未配置 BAILIAN_API_KEY`。
  - 卡片状态：`可用` / `需先配置 BAILIAN_API_KEY`；生图卡固定标签 `已接入 AI 美工`。
  - 价格区：生图卡显示各自内置 `costLabel`（如 `¥0.16/张` 等格式，以源码 `costLabel` 字符串为准），其余卡显示 `— 暂无 —`；副标题 `价格以百炼控制台为准`。
  - 搜索与计数：placeholder `按 id / 名称 / 描述搜索`，计数 `命中 {n} / 24 个模型`，空态 `没有匹配的模型，请调整筛选条件`。
  - 顶栏返回按钮：文案为返回 AI总部（`onBack` 触发 `setPage('ai-hq')`）。
- 错误处理特点：`llmKeys.list()` 仅用于读取 `configured` 状态，本页没有价格接口、没有生成接口、没有 token 请求，因此**不存在** IPC 业务错误横幅或 `[role="alert"]`；即使 Key 服务读取异常，页面静态模型列表依然照常展示，不会白屏或清空 `BAILIAN_MODELS`。
- 持久化清单：
  - 本组件业务数据**不写 localStorage / sessionStorage**。唯一落盘的是筛选面板折叠状态：`usePanelCollapse('bailian-mall-filter')`（L86）写入 localStorage 键 `'app-panel-collapse:v1'` 下的 `bailian-mall-filter` 布尔值。
  - 9 项能力勾选集合与搜索输入框 `keyword` 只存 React `useState`：页内保活切换不丢，应用重启或整窗 reload 后重置为「9 项能力全选 + 空关键词」。
  - 模型数据持久化位置：硬编码在前端源码 `src/renderer/BailianModelMallPage.tsx` 的 `BAILIAN_MODELS` 常量中，随安装包/热更包分发，不存数据库文件，也不受服务端目录同步任务影响。
