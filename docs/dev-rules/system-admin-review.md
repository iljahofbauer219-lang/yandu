# 开发规则：系统管理 → 注册审核

> pageKey：`system-admin-review`　对应文件：`docs/dev-rules/system-admin-review.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：系统管理（`page='system-admin'`）下管理员后台的「注册审核」子 tab，处理新用户注册申请的通过（分配初始权限）与拒绝，对应注册审核状态 `PENDING`。组件内部 `AdminTab` 值为 `'review'`。
- 代码锚点：`src/renderer/SystemAdmin.tsx` 中的 `AdminConsole`（渲染 `tab === 'review'` 列表与 `PendingRow` 组件）与 `PendingRow`（行内权限勾选、通过 `doApprove`、拒绝 `doReject`）；父层受 `isAdmin = hasPermission(profile, 'menu.hq.admin')` 保护，非管理员进入 `PersonalSelfService` 并上报 `subTab = null`。
- tab 导航与角标：`role="tab"` 按钮文案「注册审核」，附带待审核数量角标（pending 数量大于 0 时展示，数据来自服务端待审核列表）；点击后 `tab` 变为 `'review'`，`AdminConsole` 的 `useEffect` 调 `onDevRuleTabChange(tab)` 上报给 App 的 `setSystemAdminRuleTab`。
- 规则解析链：`App.tsx` 在 `page === 'system-admin'` 时把 `systemAdminRuleTab` 作为 `subTab` 传给 `resolveDevRuleKey`；`src/shared/devRules.ts` 中 `SYSTEM_ADMIN_TAB_RULE_PAGES.review = 'system-admin-review'`，`DEV_RULE_REGISTRY['system-admin-review']` 指向本文件。

## 2. 流程框架与上下游衔接

- 上游来源：新用户在注册入口提交手机号、姓名与密码后，服务端创建状态为 `PENDING` 的成员/申请记录（处于未激活待审状态，不能凭注册申请直接登录业务功能）；管理员后台拉取待审核列表并汇总 pending 数量角标。
- 审核动作链（`PendingRow`）：
  - 权限勾选：审核员在行内通过权限勾选组件选择授予新成员的权限集合（本地 state 如 `perms`），与成员管理的权限勾选口径一致——勾选一级栏目后提交时调 `expandMenuSelection(perms)` 展开补齐全部二级权限码。
  - 通过 `doApprove`：校验权限非空后调用 `approveMember(id, expandMenuSelection(perms))` 通知服务端批准并落权限；成功后触发父层刷新待审核列表（及成员总数/成员列表）与 pending 角标，该行从待审核列表移除，新成员转为正式成员出现在「成员管理」（`members` tab）中。
  - 拒绝 `doReject`：先弹确认（`window.confirm`），确认后调用 `rejectMember(id)`；服务端将申请标记为拒绝/驳回状态，成功后刷新待审核列表并移除该行。
- 与相邻 tab 衔接：审核通过后成员归「成员管理」（规则 `system-admin-members`）继续做权限微调、禁用、重置密码或分配角色/Linduo tier；注册审核本身不负责编辑既有成员权限或修改成员角色。角标 pending 计数随审核通过/拒绝实时减少，若其它客户端有新注册进入，以重新拉取列表时的服务端数量为准。

## 3. 硬门禁与禁止事项

- 通过前权限非空门禁：`PendingRow.doApprove` 在未勾选任何使用权限时必须报错 `'请勾选使用权限'` 并直接返回，**不得调用** `approveMember`；禁止默认给一个无权限的「空壳」正式成员或擅自替审核员默认勾选全权限。
- 权限展开提交门禁：批准接口入参必须是 `expandMenuSelection(perms)`（含一级与展开后的二级权限码），不得把未展开的一级裸数组直接传给 `approveMember`（会造成批准后有菜单名无子页面权限或反之的残缺状态）。
- 拒绝确认门禁：`doReject` 必须先经 `window.confirm` 且文案为 `确定拒绝「...」的注册申请？`，只有用户点确定才调用 `rejectMember`；拒绝是驳回注册申请，不得误调删除正式成员接口（`deleteMember`）或禁用接口。
- 状态隔离门禁：待审核列表只能展示 `PENDING` 状态的申请，已通过或已拒绝的行在服务端确认成功后必须移出当前列表；不得把 `PENDING` 成员与正式成员混在一个列表渲染，也不得在 `PENDING` 状态提前显示「可登录」状态。
- 管理员权限边界：整个 `review` tab 只在 `isAdmin`（`menu.hq.admin`）为 true 的 `AdminConsole` 内可见；前端显隐之外，`approveMember`/`rejectMember` 服务端接口自身的管理员鉴权不得削弱，不能改成普通成员可调用审核接口。
- 并发与重复提交：行内操作进行中使用按钮 loading/disabled 状态防连点；接口未返回前不得提前从列表移除该行并假报审核完成，失败时必须保留该行及已勾选权限供重试。
- tab 上报规则约束：`AdminConsole` 的 `onDevRuleTabChange` 上报保持现状（含非管理员 `onDevRuleTabChange(null)` 分支字面串），不要改成只在点击 tab 按钮时手动上报而漏掉初始挂载与组件卸载后的状态同步。

## 4. 错误文案与持久化边界

- 固化错误与确认文案（改动须同步测试与规则）：
  - 未勾权限通过时：「请勾选使用权限」
  - 拒绝确认框：`确定拒绝「...」的注册申请？`（插值为申请成员名称）
  - 网络/接口异常沿用组件统一 `errorText` 规则：`ApiError` → `err.message`（如「申请不存在或已处理」「无权限执行此操作」等服务端原文）；`TypeError` → 「无法连接服务器」；其它异常 → 调用处中文兜底文案。
- 行内错误展示：审核失败提示应呈现在当前行或审核列表可见的错误区域，便于审核员就地修正权限勾选或重试；不要把 `window.confirm` 误用于报错，也不要在成功后弹多余阻断弹窗打断连续审核。
- 持久化真值源：注册申请状态（`PENDING` / 已通过 / 已拒绝）、审核后授予的权限码集合均持久化在服务端成员/审核存储，由 `approveMember`、`rejectMember` 及待审核查询接口读写；渲染层的 `perms` 勾选草稿、pending 数量与待审核列表为内存态，切换 tab 或刷新后重新向服务端拉取，不得以本地缓存伪造未审核数量。
- 拒绝后的账号边界：被拒绝的申请在服务端保留审核结果记录（用于防重或追溯），与正式成员表隔离；拒绝后同一手机号能否重新注册由服务端既定策略决定，前端文案不得承诺与代码不符的「永久封禁手机号」或「立即自动删除账号」行为。
