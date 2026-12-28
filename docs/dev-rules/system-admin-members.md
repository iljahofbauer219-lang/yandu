# 开发规则：系统管理 → 成员管理

> pageKey：`system-admin-members`　对应文件：`docs/dev-rules/system-admin-members.md`
> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 页面定位：系统管理（`page='system-admin'`）下管理员后台的成员管理子 tab，负责子帐号创建、角色与菜单/操作权限分配、启停、重置密码、删除与 Linduo 模型分层权限调整。组件内部 `AdminTab` 值为 `'members'`（`AdminTab` 共 `'members' | 'review' | 'crawler' | 'org'` 四种）。
- 权限分流锚点：`src/renderer/SystemAdmin.tsx` 顶层 `SystemAdmin` 组件计算 `isAdmin = hasPermission(profile, 'menu.hq.admin')`：`isAdmin` 为 true 渲染 `AdminConsole`；为 false 渲染 `PersonalSelfService`（个人改密自助页）并执行 `onDevRuleTabChange(null)` 清空子 tab 规则键。非管理员不进入成员管理，开发规则弹窗也不映射到本篇。
- tab 上报与规则解析锚点：`AdminConsole` 初始 `tab` 为 `'members'`，按钮 `role="tab"`，通过 `useEffect(() => { onDevRuleTabChange(tab) }, [tab, onDevRuleTabChange])` 上报；`App.tsx` 以 `systemAdminRuleTab`（初值 `'members'`）接住并作为 `subTab` 传给 `resolveDevRuleKey`，`SYSTEM_ADMIN_TAB_RULE_PAGES.members = 'system-admin-members'`。
- 数据与权限上下文：`AdminConsole` 拉取成员列表、待审核数与角色列表（角色含 `key` 如 `'OWNER'` 等）；当前用户 `profile` 与 `hasPermission` 来自会话上下文；接口错误统一经 `errorText(err, fallback)` 格式化。

## 2. 流程框架与上下游衔接

- 成员行与角色权限回显：`MemberRow` 编辑成员权限时使用 `editPerms` 本地勾选集合与 `editOps` 操作码勾选集合，初始回显来自成员已有权限；只持部分二级权限的老成员，一级栏目在 `MenuPermTree` 中回显为已勾选（见下方粗粒度化说明）。行内权限保存是否触发接口由 `permsChanged` 等脏检查判断。
- `MenuPermTree` 一级勾选与提交展开机制（核心口径）：
  - `MenuPermTree` 只渲染一级菜单勾选框（`menuPermissions` 一级码，操作码独立区）。
  - 提交时用 `expandMenuSelection(submitted)` 补齐被勾选一级栏目下的**全部二级权限码**再发给服务端。
  - 成员行合并提交用 `mergePermissionsForSubmit(allPerms, submitted, editOps)`（全量替换契约，同时保留该成员原本持有但未在树中暴露的隐藏非 menu、非操作码权限，防止保存把隐藏权限抹掉）。
  - 代码注释明确的既定行为：「只持部分二级的老成员回显为已勾选，保存即补齐该栏目全部二级（有意粗粒度化）」——不得擅自改成细粒度半选树改变该契约（若业务要求改，须先用户拍板并同步规则）。
- 新建子帐号：`submitCreate` 校验权限非空后调用 `createMember({ email: cPhone.trim(), name: cName.trim(), password: cPassword, permissions: expandMenuSelection(cPermissions) })`（成员登录账号字段存 `email` 字段值，实际填 11 位手机号；姓名 `name`；初始密码需满足长度与字母数字要求）；角色下拉选项 `assignableRoles` 必须排除 `r.key === 'OWNER'`（子帐号不可分配主帐号角色）。
- 角色与 Linduo 模型权限：
  - Linduo tier 调整调 `setLinduoMemberTier`；主帐号 tier 锁定全开（UI 提示 `title="主帐号默认全开组，不可修改"`）。
  - 单模型例外弹窗 `LinduoExceptionModal` 只列出服务端 `enabled` 的模型供勾选例外。
- 状态、密码与删除流转：`toggleStatus` 切换成员启用/禁用（禁用时弹 confirm 确认）；`doResetPassword` 重置指定成员密码；`doDelete` 删除成员；成功后刷新列表或局部更新行状态。无 `menu.hq.admin` 的用户访问 `page='system-admin'` 走 `PersonalSelfService` 改自己密码（属个人自助链路，不在本 tab 展示，但其密码文案边界见第 4 节供区分）。

## 3. 硬门禁与禁止事项

- 权限非空门禁：
  - 编辑保存：`editPerms.length === 0` 时报错「请至少勾选一个使用权限」并阻止提交。
  - 新建成员：`submitCreate` 未勾选权限时报错「请为子帐号选择使用权限」并阻止 `createMember`。
- 权限合并全量替换契约门禁：更新成员权限只能传 `mergePermissionsForSubmit(allPerms, submitted, editOps)` 的合并结果，且提交前经过 `expandMenuSelection` 补齐二级码；禁止直接把裸 `editPerms`（仅一级码）发给后端（会导致后端存了空二级或清掉子权限），也禁止绕过 `mergePermissionsForSubmit` 把成员原有的隐藏非菜单权限清掉。
- 操作码边界：操作权限码（`editOps` 集合，如操作类权限码）与菜单码分开收集、按既定合并规则带上；不要因为 `MenuPermTree` 只显示一级菜单就把操作码从提交里漏掉。
- OWNER 与主帐号保护：
  - `assignableRoles` 必须过滤掉 `r.key === 'OWNER'`，禁止在下拉里放出主帐号角色。
  - 主帐号（OWNER tier）模型档位由后端强制锁定，前端禁用只是展示层；不得在客户端代码里为 `OWNER` 成员调用降级 `setLinduoMemberTier` 的旁路请求，后端拒绝降级时必须如实展示错误。
- 账号/密码格式约束：创建成员手机号去空格（`cPhone.trim()`）后须为 11 位有效手机号格式，初始密码至少 8 位且包含字母与数字（`placeholder` 提示「至少8位含字母数字」）；重置密码同样遵循该强度约束，不得绕过前端校验发空密码或弱密码给接口。
- 不可逆操作确认门禁：
  - `toggleStatus` 禁用成员必须经 confirm 确认。
  - `doDelete` 必须 `window.confirm` 文案「确定删除成员「...」？删除后立即无法登录，此操作不可恢复（审计日志保留，手机号可重新注册）。」，用户取消不得调用删除接口。
- 权限入口边界：`AdminConsole` 的 4 个 tab 都必须受 `isAdmin`（`menu.hq.admin`）保护；修改 `SystemAdmin` 分流或 `onDevRuleTabChange` 上报时，必须保证非管理员路径执行 `onDevRuleTabChange(null)`（守卫测试断言该字面串存在），否则非管理员会在个人自助页看到残留的「成员管理」开发规则。

## 4. 错误文案与持久化边界

- 统一错误格式化 `errorText(err, fallback)`：若是 `ApiError` 返回 `err.message`（透传服务端中文校验/权限错误，如权限不足、手机号已注册、角色不可分配等）；若是 `TypeError`（网络层失败）返回 `'无法连接服务器'`；其余异常返回调用方给的中文 fallback（如 `'保存失败'`）。禁止在 UI 直接渲染 `String(err)` 裸露堆栈或英文 `Error: ...`。
- 已固化成功/确认文案（改动前全局检索引用）：
  - 「请至少勾选一个使用权限」「请为子帐号选择使用权限」
  - 「密码已重置，该成员下次登录需修改密码」（重置密码成功提示）
  - `确定删除成员「...」？删除后立即无法登录，此操作不可恢复（审计日志保留，手机号可重新注册）。`
  - 主帐号 tier 提示「主帐号默认全开组，不可修改」、密码 placeholder「至少8位含字母数字」
  - 个人自助改密页（非本 tab 但共用本组件文件）：「请输入原密码与新密码」「两次输入的新密码不一致」、成功「密码已修改，下次操作需重新登录」。
- 持久化真值源：成员资料、权限码集合、角色分配、Linduo tier/例外与启停状态全部持久化在**服务端组织成员库**，通过 `src/shared/api`（或对应成员 API 封装）读写；组件内 `editPerms`/`editOps` 仅为编辑草稿态，保存成功后重新拉取或与返回值对齐，刷新/重启后以服务端数据为准。审计日志由服务端保留（删除成员文案已明示「审计日志保留，手机号可重新注册」），前端不实现本地审计存储。
- 角色与权限变更对当前会话的影响：被编辑成员若正在其它客户端登录，其新权限在下一次拉取 profile/鉴权时生效；管理员自己的菜单显隐仍以自身 `profile` 权限为准，不得因编辑别人权限而在本地直接改自己的 `hasPermission` 结果。

## 5. Linduo 例外弹窗保存状态机与部分写入一致性

- 适用场景：`LinduoExceptionModal`（成员行「Linduo 例外」及普通用户「修改我的特例」共用弹窗）的草稿编辑、保存与异常提示。
- 必须：dirty 判定与保存 diff 必须以「最近一次服务端已确认基线 `baseline`」为准，不得以弹窗挂载初值 `initial` 永久对比；每写成功一笔即推进已提交基线，全部成功或部分失败后 `baseline` 必须与已落库集合对齐。
- 必须：串行写入中途失败时 fail-fast 停止后续写入（含 DELETE），如实提示「无法连接服务器/具体原因（已部分写入 N 项…）」且不得亮成功绿条，并调用 `onSaved` 通知父级拉取服务端真值；重试只提交尚未确认的增量，不得重发已确认项。
- 必须：`saving` 期间锁定全部编辑与关闭入口（行勾选、复选框、左右箭头、全部搬运、GRANT/REVOKE 切换、底部取消/保存及右上角 `✕`），函数入口同时做 `saving` 早退。
- 不得：保存失败后直接展示原生 `TypeError`（如 `Failed to fetch`）或其它非 `ApiError` 英文异常文本；错误文案一律走本页 L45 `errorText` 分层口径；零写入失败不得谎报部分写入或误触发父级重拉。

## 6. 创建与重置密码前端门禁及结果反馈

- 适用场景：`submitCreate` 与 `doResetPassword` 的前端校验与结果反馈。
- 必须：创建按「权限非空 → 手机号 `/^1\d{10}$/`（trim 后）→ 密码 8~72 位含字母数字」顺序拦截，提示分别用「请为子帐号选择使用权限」「手机号格式不正确」「密码需为 8~72 位，且同时包含字母和数字」；重置保留空密码「请输入新密码」并对弱密码同款拦截，入口 `busy` 早退。
- 必须：重置成功以局部状态点亮「待改密」徽章，不得用全量 `load()` 冲掉成功提示与编辑态；手机号输入框 `maxLength` 不得限制为 11（允许首尾空格 trim），初始密码 placeholder 固定「至少8位含字母数字」，自助改密不适用上述文案。

## 7. Linduo 例外打开互斥与错误分层

- 适用场景：`AdminConsole` 成员行「Linduo 例外」按钮触发 `openLinduoException` 打开例外弹窗的加载过程。
- 必须：函数入口以同步 `ref` 锁（`linduoExceptionLoadingRef`）做互斥早退并立即置位，不得只依赖 `loading` state 或全屏遮罩挡鼠标；锁覆盖 `fetchLinduoMemberTier` 与模型列表拉取全程，`finally` 中必须释放 ref 锁后再关闭 loading state，确保成功与失败路径后均可再次打开。
- 不得：在途加载未完成时响应第二次同行连点或跨行连点并发请求导致慢响应覆盖弹错成员窗；加载失败必须走 `errorText` 分层口径展示（网络 `TypeError` 显示「无法连接服务器」），不得裸显 `Failed to fetch`，且失败后不得残留加载遮罩或死锁后续重试。

## 8. 行操作静默刷新与 Linduo tier 非阻塞加载

- 适用场景：`MemberRow` 保存权限/改名（`saveEdit`）、启停（`toggleStatus`）、删除（`doDelete`）成功后的列表刷新，以及 `AdminConsole` 首屏与各次 `load()` 拉取 Linduo 成员 tier。
- 必须：行操作 `onChanged` 走 `load({ silent: true })` 静默刷新并 `await`（不置 `loading`、不卸载成员表格），行内 `busy` 在 `finally` 复位（含 `doDelete`）；全员 `fetchLinduoMemberTier` 在基础接口返回后后台并发拉取回填，并用 `tierLoadSeqRef` 单调序号丢弃过期批次，手动 `handleChangeMemberTier` 成功应用结果时同步递增序号使在途批次失效。
- 不得：行操作后调用非静默 `load()` 卸载表格冲掉本行「已保存/已禁用/已启用」提示或其它成员未保存的编辑面板与勾选草稿；不得 `await` 全员 tier 阻塞成员列表首屏渲染，或用晚到的旧 tier 批次覆盖用户刚手动改成的档位。

## 9. 新建、例外缓存与例外弹窗回调的静默刷新与批次防覆盖

- 适用场景：`submitCreate` 新建子帐号成功后的列表刷新、`openLinduoException` 顺手缓存成员 tier，以及 `LinduoExceptionModal` 回调 `onSaved` 通知父级重拉列表。
- 必须：`submitCreate` 与 `onSaved` 均走 `load({ silent: true })` 静默重拉服务端列表真值（`onSaved` 不得省略重拉或只信本地草稿）；`openLinduoException` 向 `memberTiers` 写入 `view.tier` 缓存前先递增 `tierLoadSeqRef` 使在途旧批次失效。
- 不得：上述回调使用非静默 `load()` 置 `loading` 卸载成员表格，冲掉其它成员未保存的编辑面板与勾选草稿；不得让晚到的旧 tier 批次覆盖刚缓存的档位。

## 10. 三级管理等级与授权边界

- 适用场景：系统管理 → 成员管理（含建号、编辑/启停/重置密码/删除、权限修改、店铺授权、Linduo 成员档位与例外、注册审核通过）及涉及成员权限的服务端接口。
- 等级事实源：必须使用独立 `User.adminLevel`（`'SUPER_ADMIN' | 'NORMAL_ADMIN' | null`）判定管理等级；`null` 为普通成员（不剥夺存量 `adminLevel=null` 持 `member.manage` 成员的原管理能力）；`adminLevel` 不得随自定义角色收敛或 `PUT /:id/permissions` 被洗掉。
- 授撤门禁：只有主帐号（`isOwner=true`）可授予、变更或撤销 `adminLevel`（建号传 `adminLevel` 与 `PUT /:id/admin-level`），非主帐号调用必须返回 403 `ADMIN_LEVEL_OWNER_ONLY`；主帐号目标仍返回 400 `CANNOT_MODIFY_OWNER`。
- 超级管理员：权限为全量 `PERMISSIONS`、`storeScope`/`stores` 为 `null`（全店含未来新增店铺）、初始 Linduo 档位设为全开组（`full`，仅初始默认、不硬锁）；除主帐号外可管理普通成员与普通管理员，超管之间不得互管（只有主帐号能管超管）。
- 普通管理员：仅可管理 `adminLevel=null` 的普通成员（建号、改权限、启停、重置密码、删除、店铺授权、成员 Linduo 档位与例外）；不得管理主帐号、超管、其他普通管理员或自身（前端按钮 `disabled` + 提示，服务端 403 `ADMIN_LEVEL_FORBIDDEN` 双保险）；不得授予 `adminLevel`；默认权限为全量菜单（含 `menu.hq` 展开二级）+ 默认业务操作码（排除 `store.manage`、`role.manage`，保留 `member.manage`），建号后仍可在成员行按需增减。
- 权限上限：非主帐号调用者在建号、`PUT roleIds`、改权限、审核通过时不得授予超出自身 `permissions` 集合的权限码（服务端 403 `PERMISSION_ABOVE_CALLER`，前端对应勾选项禁用并在提交时收敛）。
- Linduo 全局边界：全局模型启停（`PATCH /chat-models/:id/enabled`）与档位模型清单（`PUT /tiers/:id/models`）修改必须持 `role.manage`（主/超管）；所有 Linduo 管理 `GET` 接口保持 `member.manage` 门禁。
