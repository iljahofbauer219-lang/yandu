# 开发规则：跨境导航站（独立门户）

pageKey：`crossborder-nav-portal`　对应文件：`docs/dev-rules/crossborder-nav-portal.md`

> 本文件由主帐号在顶栏「开发规则」维护。AI 修改本页功能前必须先完整阅读本文件并逐条遵守；不得偏离本文件的流程、事实源与门禁。修改规则本身须先经用户确认。

## 1. 页面定位与代码锚点

- 本规则面向的对象：**独立部署的「砚都跨境导航」Web 门户及其后端**，即仓库内 `crossborder-nav/`（React + Vite 前端，公网入口 `http://114.55.149.192/nav/`）与 `crossborder-nav-server/`（Fastify + Prisma + PostgreSQL 后端，公网前缀 `/nav-api`，服务器 systemd 服务 `crossborder-nav-server.service`，独立数据库，不与主应用 `yandu` 库混用）。
- 与 Electron 主应用的关系：该门户**不是** `App.tsx` 里的独立 `page` 路由。它在主应用内有两处真实接触点，两者映射必须严格区分：
  - **IE浏览内嵌打开导航站**（本规则的主映射）：侧栏「IE浏览」`page='ie-browser'`，组件 `src/renderer/IEBrowserPanel.tsx`（`IEBrowserPanel`），默认起始页即 `http://114.55.149.192/nav/`（主进程 `BrowserWorkspace.openDefaultNavIfNeeded` / `ensureDefaultNav`）。当且仅当 `page === 'ie-browser'` 且 `IEBrowserPanel` 处于 `active === true`、当前活动视图地址（`browserState.platform === 'ie'` 的 `browserState.url`）经 `isNavPortalUrl` 判定命中导航站（协议 `http:`/`https:`、主机 `114.55.149.192`、默认端口、路径精确为 `/nav` 或以 `/nav/` 开头）时，`IEBrowserPanel` 通过 `onDevRuleTabChange('nav-portal')` 上报 `subTab='nav-portal'`，`resolveDevRuleKey` 返回 `crossborder-nav-portal`。
  - **离开导航站或页面不可见**：活动网址为 `/nav-api/health`（非 `/nav` 页面路径）、`:8080` 等其它端口、其它域名、`about:blank` 等任意非导航站地址，或 `active=false`、组件卸载时，`IEBrowserPanel` 必须上报 `null`；此时 `resolveDevRuleKey({ page: 'ie-browser' })` 仍返回 `ie-browser`（见 `ie-browser.md`），不得抢占内嵌浏览器自身的规则。
  - **AI总部「跨境导航」外链卡片**：`page='ai-hq'`（`ai-hq-home`）上的「跨境导航」卡片调用 `window.desktop.system.openExternal('http://114.55.149.192/nav/')` 用系统浏览器打开，不跳内部路由，该页规则恒为 `ai-hq-home`，不按卡片拆规则。
  - 显式映射锚点：`src/shared/devRules.ts` 中 `DEV_RULE_REGISTRY['crossborder-nav-portal']`（`label: '跨境导航站（独立门户）'`）与 `resolveDevRuleKey` 中 `location.page === 'ie-browser' && location.subTab === 'nav-portal'` 分支；`App.tsx` 用 `ieBrowserNavRuleTab` 状态把 `IEBrowserPanel` 的 `onDevRuleTabChange` 接入 `subTab`。
- 详细规则真值源关系：本文件是第 5 轮加固沉淀进主应用「开发规则」弹窗的核心门禁摘要；门户项目的**完整、持续追加式规则真值源**是仓库根下的 `crossborder-nav/RULES.md`（`## 1.`–`## 12.`，后节对前节数字或口径的更新以后节注明为准）。开发导航站代码前必须同时完整阅读 `crossborder-nav/RULES.md`，两者不一致时以 `crossborder-nav/RULES.md` 最新追加章节及用户当场指令为准。

## 2. 流程框架与上下游衔接

- 后端模块锚点（`crossborder-nav-server/src/`）：
  - 认证与短信：`modules/auth/routes.ts`（`/auth/sms-code`、`/auth/register`、`/auth/login`、`/auth/reset-password`、`/auth/change-password`、`/auth/me`），令牌校验与权限实时读取在 `auth/guards.ts`（`authenticate` 每次请求实时读库取用户状态、`tokenVersion` 与角色权限集合）。
  - 后台管理：`modules/admin/routes.ts`（用户、角色、套餐、分栏、网址、投稿审核、订单确认收款/退款、审计查询），审计写入统一走 `modules/audit.ts` 的 `writeAudit`（在事务提交成功后调用，禁止包进会回滚的业务 try 块导致假审计）。
  - 投稿与内容：`modules/sites/routes.ts`（用户投稿、列表查重）、`modules/content/routes.ts`（文章、课程公开列表/详情 `optionalUserId` 权益校验与后台内容管理）、`modules/billing/`（套餐下单、待支付订单唯一约束与线下收退款）。
- 前端模块锚点（`crossborder-nav/`）：
  - 页面：`src/pages/AuthPage.tsx`（登录/注册/短信重置密码）、`PricingPage.tsx`（套餐购买与待支付订单）、`SubmitPage.tsx`（用户投稿）、`ArticlesPage.tsx`、`VideoPage.tsx`（课程/精品权益解锁展示）、`AdminPage.tsx` 与 `src/pages/adminPanels.tsx`（`ContentPanel`、`ReviewPanel`、用户/角色管理等后台面板）。
  - 401 会话同步契约（§8.2）：个人角色变更、停用/启用账号、自助或后台重置密码等递增 `tokenVersion` 的操作使旧 JWT 失效返回 401，前端收到 401 必须同步清空本地会话与顶栏登录态；而角色模板权限调整返回 403 时不得当作未登录踢出。
- 部署与数据边界：生产部署只更新 `crossborder-nav` 静态产物与 `crossborder-nav-server` 并重启 `crossborder-nav-server.service`；绝不触碰同机主应用 `yandu` 数据库、`yandu-app` 容器、无关 nginx 配置或 root crontab 非注释行。生产严禁运行 seed 改删线上 148 条种子网址（其中 `origin='SEED'` 自带 3 组同分栏同 URL：`[2,2,3]`）。

## 3. 硬门禁与禁止事项

以下五条为第 5 轮加固沉淀的核心长期门禁（与 `crossborder-nav/RULES.md` §12 完全一致，细则与历史条款例外见该文件）：

- **① 角色模板权限实时生效与 `tokenVersion` 解耦**：
  - 角色模板编辑接口 `PUT /admin/roles/:id`（改名或调整权限）必须实时生效且**不得递增成员 `tokenVersion`**。因为 `authenticate` 实时读库鉴权，权限收回后成员持有的原 token 调受保护接口必须立即返回 **403 而非 401**，权限恢复后无需重登立即恢复 200。
  - 只有针对**个人**的角色分配（`PUT /admin/users/:id/roles`）、账号停用/启用（`PATCH /admin/users/:id/status`）和密码变更/重置才递增 `tokenVersion`（个人改角色仍递增 `tokenVersion` 使旧 token 401，保持 §8.2 契约）。禁止把两类接口的 `tokenVersion` 语义混同。
- **② 最后超管保护并发串行化与 `ACTIVE` 名额口径**：
  - 停用/启用与分配角色两个接口在检查「最后一名超管」前，必须在同一 `$transaction` 首行执行事务级咨询锁 `pg_advisory_xact_lock`（固定锁键 `732091827`，SQL 带 `::text` cast 即 `::text AS "locked"` 防 Prisma `P2010` void 反序列化报错），把并发停用与并发剥角色的操作串行化。
  - 最后超管保护只统计 `status === 'ACTIVE'` 且当前具备超管角色的账号（已停用超管不再占名额，SQL 条件须带 `target.status === 'ACTIVE'`）。已停用账号本身不可登录，对其重复停用或修改不得误判为「剥夺最后超管」。
  - 所有失败路径（403 非超管操作超管、400/409 最后超管保护等 4xx）必须保证零部分写入且**禁止写审计**；成功审计 `detail` 必须带定位字段（`phone`、`status`、`beforeRoleCodes`/`roleCodes` 等）。
- **③ 四类 DELETE 真实删除语义与前端内联报错**：
  - 分栏、网址、文章、课程四类后台 DELETE 必须直接执行 `delete` 并捕获 Prisma `P2025` 转为 **404**（分栏非空保留 400、删除瞬间新增子项触发 `P2003` 转 400），并发重复删除同一记录必须严格恰 1 个 200、其余 404，不得先 `findUnique` 再删的 TOCTOU 假成功或统一 500。
  - 删除失败（404/400 等）**禁止写审计**；删除成功审计 `detail` 必须带被删对象的定位信息（分栏 `name+code`、网址 `name+url`、文章/课程 `title`）。
  - 前端 `ContentPanel` 的文章/课程删除按钮以及各后台删除入口必须在 `try/catch` 中捕获失败并内联 `setError` 展示后端返回文案（如「文章不存在」），并渲染 `yd-alert yd-alert--error`，禁止裸 `void api.delete(...)` 产生未捕获 `pageerror`。
- **④ 短信两阶段核销、停用门禁与不吞码边界**：
  - `DISABLED`（已停用）账号在 `POST /auth/reset-password` 中必须在短信验证码核销与密码哈希之前直接返回 **403**（「账号已被停用，请联系管理员」），不消耗验证码也不累加 `attempts`。
  - 短信核销必须拆为两阶段：事务外 `checkSmsCodeForConsumption` 做只读校验与错码计数——错码时 `attempts` 用条件 `updateMany` **独立提交**（严格上限 5 次，第 5 次错即返回 429「验证码错误次数过多，请重新获取」），后续业务失败不得回滚错码扣次；事务内 `consumeSmsCode` 用条件 `updateMany({ consumedAt: null, ... })` 原子认领（`count !== 1` 抛 400）并核销同手机号同场景其它未用码。
  - 自助重置密码在事务内叠加 `user.updateMany({ where: { id, status: 'ACTIVE' }, data: { ..., tokenVersion: { increment: 1 } } })` 防并发停用 TOCTOU：若 `count !== 1` 抛 403 使验证码消费一并回滚（业务失败不得吞验证码）；密码哈希必须放在事务外预先计算以缩短持锁时间。
  - `POST /auth/register` 必须在核销验证码**之前**预查 `USER` 默认角色是否存在（缺失直接 500「默认角色未初始化」，不消耗验证码），并在事务内完成核销与建号，提交成功后再写 `writeAudit`。
- **⑤ E2E 与生产数据安全红线**：
  - 正式 E2E（`crossborder-nav-server/scripts/e2e-portal.mjs`，当前契约 **76 项运行时断言**、14 项表计数基线、7 张截图）中，真实调 API 删除测试内容必须**由测试用户 token 执行**（例如用 `au1` 测试账号 token 删自己文章避免 `guard` 孤儿审计），**禁止在 E2E 中调用删除角色接口**（角色删除不在线上清理白名单且会污染权限守卫），**禁止在 E2E 中线上新建分栏或 `origin` 为 `'ADMIN'` 来源的站点**（自动清理 guard 只认测试前缀/指定来源白名单，建了删不掉会留脏数据）。
  - 正式验收严禁设 `E2E_KEEP_DATA=1`；验收后必须自动回 14 项表计数基线，并独立用 SQL 复核测试前缀/标签残留全 0、`audit_logs` 既有集合与 `role_permissions` 零 diff、`nav_sites` 148 条种子与 3 组同 URL 不变、超管密码哈希/`tokenVersion`/角色/状态零变化。
  - 并发集成测试（如 `src/modules/admin/r5-consistency.test.ts`）用 PGlite 单会话模拟 `$transaction` 与行锁互斥时必须用 Proxy/fakeTx 正确传递事务客户端并加代际屏障，不得伪造互相独立的事务让测试假绿。

## 4. 错误文案与持久化边界

- 后端固定/关键错误文案（不得随意改写或改成 500）：
  - 短信与认证：`请输入 11 位大陆手机号（1 开头）`、`密码至少 8 位`、`密码最多 72 位`、`验证码须为 6 位数字`、`验证码不存在或已过期`（400）、`验证码错误次数过多，请重新获取`（429）、`验证码不正确`（400）、`验证码已被使用或已失效，请重新获取`（400）、`该手机号已注册，请直接登录`（409）、`该手机号尚未注册`（400）、`账号已被停用，请联系管理员`（403）、`默认角色未初始化`（500）、`手机号或密码错误`（401）。阿里云短信未配置或发送失败返回 502 且**不写 `sms_codes`**（不得用 DevEcho 冒充真实发送）。
  - 删除与唯一约束：不存在记录 DELETE 返回 404（如 `文章不存在` 等按资源命名的「XX 不存在」文案），分栏非空删除 400、并发子项 `P2003` 400；后台角色/套餐/分栏/网址与用户手机号唯一冲突 `P2002` 统一转 409（网址区分同名与同 URL 文案），`PATCH /admin/sites/:id` 目标分栏不存在 400。
  - 权限与令牌：未带/伪造/`tokenVersion` 不符或已停用用户的旧 token 返回 401；已登录但权限不足、非超管操作超管、角色权限被收回访问受保护接口返回 **403**（403 不得触发前端登出清 token，401 必须触发）。
- 前端错误展示边界：
  - 后台面板（`adminPanels.tsx`）写操作失败必须捕获并内联展示错误条（`yd-alert yd-alert--error`），不得抛出未捕获 Promise 拒绝；投稿审核 `ReviewPanel` 审核失败必须 `load()` 刷新列表以对齐并发已被他人审核的状态（非 `PENDING` 只读展示审核意见、不渲染意见框与按钮）。
  - 浏览器导航验收禁止在页内弹原生 `window.alert`/`confirm` 阻断截图（线上 Chrome 验收依赖 0 `pageerror`、无未处理 dialog）。
- 持久化与审计边界：
  - 门户业务数据持久化在独立 PostgreSQL 库（`users`、`roles`、`permissions`、`user_roles`、`role_permissions`、`sms_codes`、`plans`、`orders`、`articles`、`courses`、`nav_categories`、`nav_sites`、`audit_logs` 等表），JWT 不存服务端会话表而靠 `tokenVersion` 吊销；前端登录 token 存浏览器本地存储，401 时同步清除。
  - 主应用 Electron 侧仅为本规则新增的 `ieBrowserNavRuleTab` 状态保存在 `App.tsx` React state（或 `IEBrowserPanel` 派生上报），**不写任何 localStorage/sessionStorage 键**；`crossborder-nav-portal.md` 文件本身由主进程 `DevRulesService` 在主帐号鉴权（`/api/auth/me` 校验 `isOwner === true`）后原子读写 `docs/dev-rules/crossborder-nav-portal.md`。
  - 秘密与凭据红线：超管密码、测试密码、JWT 令牌**严禁**写入本规则文件、`crossborder-nav/RULES.md`、`EVIDENCE.md`、git 跟踪文档、提交信息或长期记忆；线上生效凭据交接只允许在用户回复正文首行明文交付一次。
