# 开发规则：系统管理 → 组织信息

> pageKey：`system-admin-org`　对应文件：`docs/dev-rules/system-admin-org.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：系统管理（`page='system-admin'`）下管理员后台的「组织信息」子 tab，以**只读描述列表**展示当前组织名称、当前登录成员、身份角色以及组织内角色列表（含成员数）。组件内部 `AdminTab` 值为 `'org'`。
- 代码锚点：`src/renderer/SystemAdmin.tsx` 中 `AdminConsole` 在 `tab === 'org'` 分支渲染的只读 `<dl>` 结构（含若干 `dt`/`dd` 键值项）与角色列表渲染；`roles` 数据来自 `AdminConsole` 拉取的角色接口结果，当前登录与组织信息来自 `profile`（会话 profile，如 `profile.org.name`、`profile.name`、`profile.email` 等）。
- 权限与 tab 上报：`AdminConsole` 只对有 `menu.hq.admin` 权限的用户渲染（否则走 `PersonalSelfService` 并报 `onDevRuleTabChange(null)`）；`tab` 经 `useEffect` 调 `onDevRuleTabChange(tab)` 上报到 `App.tsx` 的 `setSystemAdminRuleTab`。
- 规则解析链：`App.tsx` 在 `page === 'system-admin'` 时传 `subTab: systemAdminRuleTab`（此处 `'org'`）给 `resolveDevRuleKey`，`src/shared/devRules.ts` 的 `SYSTEM_ADMIN_TAB_RULE_PAGES.org = 'system-admin-org'` 映射到本文件；`DEV_RULE_REGISTRY['system-admin-org']` 的 label 为 `'系统管理 → 组织信息'`。

## 2. 流程框架与上下游衔接

- 页面内容事实（按当前 `<dl>` 只读字段）：
  - 「组织名称」展示 `profile.org.name`（当前成员所属组织名称）。
  - 「当前登录」展示当前登录成员的姓名与账号信息（形如 `profile.name（profile.email）`）。
  - 「身份」按当前用户身份展示：主帐号显示 `主帐号 · 拥有全部权限`，非主帐号显示 `子帐号`（基于 `profile` 中主帐号标识如 `isOwner` 判断）。
  - 「角色列表」展示 `roles` 中的角色名称与成员数（形如 `r.name（r.memberCount人）`，多个角色并列展示，无角色时按现有兜底显示空/占位）。
- 数据来源链路：`profile` 来自当前登录会话状态（服务端 `/api/auth/me` 或登录态返回），包含 `org` 与角色/主帐号标识；`roles` 来自 `AdminConsole` 的角色列表请求（含每个角色的 `name` 与 `memberCount`）。本页无自身额外的 `useEffect` 拉取请求（复用父组件已加载的 props/state），因此切到该 tab 时直接消费父层数据。
- 上下游关系：角色定义与成员数量的变化来源于「成员管理」（成员分配角色、创建/删除成员）与「注册审核」（审批通过分配权限/角色）的写结果，这些变更落服务端后刷新 `AdminConsole` 的 `roles` 数据即反映到本页「角色列表」人数；本页自身不发起任何变更请求，也不向其它 tab 传递编辑状态。
- 与成员管理权限的关系：本页展示的是角色元信息汇总（名称与人数），具体某个角色包含哪些权限码不在本 tab 展开编辑；需要查看或调整成员权限时由管理员切到「成员管理」tab（对应规则 `system-admin-members`）。

## 3. 硬门禁与禁止事项

- 只读边界铁律：本 tab 当前定位为纯展示视图，**没有任何编辑表单、保存按钮或写接口调用**。修改本页代码时不得擅自新增本地可编辑输入框直接改 `profile.org.name` 或伪造「保存成功」提示（那只会改内存不落库，重启即丢且误导用户）；若未来业务要求支持修改组织名称，必须先确认服务端是否有对应写接口与权限校验，并同步更新本规则。
- 身份判断事实源：「身份」字段（主帐号 / 子帐号）必须依据会话 `profile` 的主帐号标识渲染，禁止根据「能否看到某个菜单」或成员列表数量来推断身份，也不得把身份文案写死为「主帐号 · 拥有全部权限」导致子帐号管理员（若被授予 `menu.hq.admin` 权限）被错误标成主帐号。
- 角色人数口径：「角色列表」中的 `memberCount` 直接取服务端返回的角色对象字段（`r.memberCount`），不要在渲染层用本地缓存的成员数组长度重算覆盖（容易漏掉未加载成员或 PENDING 成员口径差异）；无角色或字段缺省按现有空值兜底展示，不渲染 `undefined`/`NaN`。
- 敏感信息保护：页面只展示姓名、账号标识与组织名等常规信息；严禁在此 `<dl>` 或展开详情中添加密码哈希、token、Cookie、API Key 等敏感字段的明文展示（`profile` 上即使带有其它字段也不得顺手铺出）。
- 管理员访问边界：保持 `SystemAdmin` 的 `isAdmin` 分流逻辑不变；非管理员访问 `page='system-admin'` 只能进入 `PersonalSelfService`，不能通过修改本 tab 组件绕过外层 `AdminConsole` 判断来暴露组织角色列表。同时保留 `onDevRuleTabChange(null)` 上报分支，防止非管理员子 tab 键残留。
- `onDevRuleTabChange` 默认参数保护：`SystemAdmin` 与 `AdminConsole` 的回调 prop 默认值（`= () => undefined`）与 `useEffect` 依赖数组不得删除，保证未传回调的测试/挂载场景不报错，切到 `'org'` 时能稳定上报。

## 4. 错误文案与持久化边界

- 展示文案口径（既有中文文案保持一致）：
  - 身份标签：`主帐号 · 拥有全部权限`（主帐号）、`子帐号`（非主帐号）。
  - 角色列表项格式：`` `${r.name}（${r.memberCount}人）` ``（括号内为成员数 + 「人」字），标签名为「组织名称」「当前登录」「身份」「角色列表」等中文键名。
- 空值与异常兜底：若 `profile.org` 尚未加载或为空，应沿用组件可选链/兜底占位（避免直接访问 `profile.org.name` 抛 TypeError 白屏整个系统管理页）；若 `roles` 请求失败，`AdminConsole` 顶层错误提示沿用统一 `errorText` 规则（`ApiError` 取 `err.message`、`TypeError` 显示「无法连接服务器」、其余走中文 fallback），本只读 tab 不单独弹错或伪造空角色掩盖网络错误。
- 持久化边界：组织名称、当前登录成员资料、角色列表与角色成员数全部持久化在服务端（组织表、成员表、角色表），本页只做只读映射；渲染层不存在本地编辑草稿、也不写 localStorage 保存本页展示值。页面刷新或重新登录后重新从服务端会话与角色接口获取真值。
- 数据时效边界：本页展示的 `memberCount` 与 `profile.org.name` 反映最近一次拉取时的快照；若管理员刚在「成员管理」完成创建/删除成员，需等角色数据重新拉取后人数才更新，本页不应在本地手动加减人数冒充实时同步。
