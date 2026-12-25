# 砚都跨境导航站开发规则（`crossborder-nav` / `crossborder-nav-server`）

本文件是独立跨境导航站的规则真值文件，仅约束 `crossborder-nav/`（React 18 + Vite 前端）与 `crossborder-nav-server/`（Fastify 5 + Prisma 6 + PostgreSQL 后端）。修改这两个目录的代码前须先读本文件。

不将其注册进 Electron 的 `src/shared/devRules.ts`（`DEV_RULE_REGISTRY`）：本导航站是独立部署的 Web 站点，没有 Electron `location.page` 映射，注册会破坏 `devRules.test.ts` 对注册表键集合与页面映射的断言。本文件亦不约束 Electron 主应用功能页。

## 1. 架构与部署拓扑边界

- 独立工程：不并入根 pnpm workspace，不与主应用混库，独立端口（后端 `8790`）、独立数据库。
- 生产拓扑（服务器 `root@114.55.149.192`）：
  - 前端静态目录 `/opt/www/crossborder-nav`，对外路径 `http://114.55.149.192/nav/`（内嵌于 nginx，主应用 `/web/` 必须始终保持 200）。
  - 后端目录 `/opt/crossborder-nav-server`，systemd 服务 `crossborder-nav-server.service`（`EnvironmentFile=/etc/crossborder-nav-server.env`，入口 `dist/src/server.js`），监听本机 `8790`。
  - nginx `location /nav-api/` 反代到 `http://127.0.0.1:8790/api/`；`location = /nav-api/health` 指向 `/health`。因此公网 API 前缀是 `/nav-api/v1/...`（**不是** `/nav-api/api/v1`），健康检查是 `/nav-api/health`；后端直连本机调试前缀为 `http://127.0.0.1:8790/api/v1`。
- 数据库为容器 `yandu-db` 内独立库 `crossborder_nav`。**严禁触碰主库 `yandu`、`yandu-app` 主应用容器与无关 nginx 配置**（nginx 配置绝不整份 scp 覆盖；location 内不写 `add_header`）。绝不为导航站执行主应用 `npm run hot:sync` 或 `tools/restart-app.sh`。
- 数据库备份由 `/opt/crossborder-nav-server/scripts/backup-db.sh` 与 `/etc/cron.d/crossborder-nav-backup`（每日 03:20，保留 14 天）负责；root `crontab -l` 原有任务严禁改动。

## 2. 凭据、短信与安全门禁

- 账号格式固定 `/^1\d{10}$/`，密码长度 8–72 位（scrypt 哈希存储）；登录框必须记忆并预填上次登录手机号。任何接口返回与审计 `detail` 均不得包含 `passwordHash` 或明文密码。
- 凭据与密钥只存服务器 600 权限文件（`/etc/crossborder-nav-server.env`、`/root/.crossborder-nav-bootstrap-credentials`），**严禁写入代码、git、规则文件、证据文档或 Memory 工具**。探查配置只输出变量名不打印值。任何测试不得修改线上超管密码。
- 阿里云短信未配齐 4 参数（`ALIYUN_SMS_ACCESS_KEY_ID` / `ALIYUN_SMS_ACCESS_KEY_SECRET` / `ALIYUN_SMS_SIGN_NAME` / `ALIYUN_SMS_TEMPLATE_CODE`）时，`NODE_ENV=production` 对合法号码必须返回 502 且不写 `sms_codes`，**严禁用 DevEcho 在生产冒充发送**。未配短信期间用后台「手工开通账号 / 重置密码」兜底；重置密码必须递增 `tokenVersion` 吊销该用户旧 token 并写 `user.password.reset` 审计。
- 限流只统计失败次数、成功后清零；触发限流返回 **429**（带 `retryAfterSec`）而非 401（前端 `apiRequest` 遇 401 会清 token 把用户踢下线）。`trustProxy` 仅信任回环代理，防伪造左侧 `X-Forwarded-For`。
- 富文本 `contentHtml` 必须经服务端 `sanitize-html` 白名单净化；课时 `videoUrl` 仅允许 `http(s)://` 或站内相对路径，拒绝 `javascript:` 等协议。

## 3. RBAC 与生产权限变更铁律

- `SUPER_ADMIN` 在后端 `requirePermissions` 与前端 `hasPermission` 中直接放行；`canAccessAdmin = !!user && (roles.includes('SUPER_ADMIN') || permissions.length > 0)`。
- **生产环境严禁运行 `runSeed` / seed 脚本**：seed 会对系统角色执行 `rolePermission.deleteMany` + `createMany`，把管理员已调整的角色权限重置回默认。
- 新增权限的标准上线流程：先在 `src/rbac/permissions.ts` 的 `PERMISSIONS` 定义中登记，上线时用 Prisma 单行 `permission.upsert` 幂等写入该权限定义（不改 `roles` / `role_permissions` / `users`）；部署前后导出 `role_permissions` 快照做 diff 确认零变化。新后台页签加在 `AdminPage` `tabs` 数组末尾并用 `hasPermission(...)` 控制显隐。
- 审计查询本身不得写审计；审计表查询接口必须稳定排序（`createdAt desc` + `id desc`）且显式 `select` 排除 `passwordHash`。关键管理写操作（用户/角色/网址/审核/文章/套餐/订单）均须写审计，`detail` 不存敏感明文。

## 4. 内容权益与计费不变量

- 精品专栏（`Article.isPremium`）：
  - 详情接口对未解锁精品文章必须返回 `contentHtml: ''` 且 `unlocked: false`（正文绝不下发）；解锁依据为有效 `learn:premium` 或 `all_access` 权益，`course:<id>` 单科课程权益**不能**解锁精品专栏。
  - 前端文章列表与详情请求**不得传 `{ auth: false }`**，确保已登录会员携带 Bearer token；详情页对 `isPremium && !unlocked` 只渲染锁定引导卡（查看套餐 / 登录已购账号），不渲染 `.yd-rich-text`。
  - 后台文章表单更新（PATCH）未传 `isPremium` 时不得误重置原值。
- 付费课时未解锁时必须同时清空 `content`（讲义）与 `videoUrl`，不能只藏前端播放按钮。
- 订单并发与幂等：取消、确认收款、退款须在事务内用 `updateMany` 原子条件抢占状态；同一用户同一套餐重复下单待支付订单、重复 `channelTradeNo` 返回 **409**；已支付订单重复收款幂等返回 `alreadyPaid`。支付抽象只做到线下确认收款/退款登记与权益台账，未获用户明确指令不接真实在线扣款。
- 权益时长按 `entitlement_grants` 发放台账中各订单 `paidAt` 链式累加；退款删除对应 grant 后确定性重算剩余有效订单时长，全部退款彻底收回。套餐功能码必须通过服务端白名单与课程存在性校验（`course:<id>`）。
- 外键约束：`Order.plan` 为 `onDelete: Restrict`——清理测试数据或删套餐前必须先删关联订单；`Entitlement.order` 与 `AuditLog.actor` 为 `SetNull`。

## 5. 分页、防抖与前端时序门禁

- 所有分页接口 `orderBy` 末尾必须追加唯一键兜底排序（公开文章/课程列表用 `{ id: 'asc' }`，后台按创建时间倒序的列表补 `{ id: 'desc' }`），杜绝同 `sort`/同时间戳跨页重复或漏行。
- 搜索防抖 `useEffect` **严禁在挂载后 300ms 定时器里无条件 `setPage(1)`**：必须先比较 `const next = keywordInput.trim()` 与已提交 `keyword`，`next === keyword` 直接 `return`，只有关键词真实变化才 `setKeyword(next); setPage(1)`，依赖数组 `[keywordInput, keyword]`。否则公网延迟下用户进入面板 300ms 内点击第 2 页会被拉回第 1 页（请求序列 `1,2,1`）。
- 防抖/异步列表测试与 E2E 断言须覆盖「操作完成后超过防抖窗口（如 450ms）状态仍稳定」，不能只断言瞬时状态。

## 6. 浏览器自动化取证规范

- Playwright 使用本机 Chrome（`playwright-core`）时，启动参数必须包含 `--no-sandbox --no-proxy-server` 及单次 `--disable-features=SafeBrowsing,HttpsUpgrades,AutomaticHttps,AutomaticHttpsUpdates,HttpsFirstModeV2,HttpsFirstModeV2ForBalancedUserSettings,HttpsFirstBalancedMode`（`--disable-features` 只能出现一次，否则纯 HTTP IP 会被 Chrome 拦成 `ERR_BLOCKED_BY_CLIENT`）。
- 禁用 OS 截屏，只用 Playwright/CDP 截图。截图前等待 ≥300ms 避开 150ms CSS 颜色过渡假帧。
- 徽标计数断言用 `.locator('.yd-badge', { hasText: '精品专栏' })`，不用裸 `text=精品专栏`（子串匹配会同时命中外层容器导致 count=2）。
- 含 `position: fixed/sticky` 吸顶导航的表单截图用视口截图（`window.scrollTo(0,0)` 并配足够高 viewport）或先点「编辑」回填后再拍，避免元素裁剪截图把吸顶栏拼进裁剪区或漏掉底部勾选框。

## 7. TDD、git 纪律与上线 SOP

- 新功能/缺陷修复遵循 TDD：先写 PGlite 集成测试跑 RED（确认因目标行为缺失而失败），实现后 GREEN。交付门槛：后端 `npm test` 全绿 + `npm run typecheck` + `npm run build`，前端 `npx tsc --noEmit` + `npm run build`，再跑全链路 Playwright E2E（覆盖未登录、单科权益隔离、未收款锁定、收款解锁、退款重锁、分页跨页无重复、权限菜单显隐、375px `scrollWidth <= innerWidth`、全程 0 `pageerror`）并逐张目视复核截图。
- git 纪律（并行会话常驻环境）：
  - 只提交本轮文件，逐个点名或数组传参；**严禁 `git add -A`/`git add .`**、严禁裹入并行 WIP、严禁 `git checkout --`/`restore` 改他人文件、严禁 drop/apply 他人 stash、严禁 `--no-verify`、`--amend`、强推、`git reset --hard`。
  - zsh 默认不对未加引号的 `$FILES` 分词，多文件遍历/`git add` 必须用 zsh 数组 `FILES=(...)` 与 `"${FILES[@]}"`。
  - 若并行 WIP 使主工作区 lefthook 双 tsc 失败，不修改他人文件也不跳过钩子：在干净 `HEAD` 的临时隔离 worktree（软链主仓 `node_modules` 与 `server/node_modules`）复制本轮文件并正常 `git commit` 过钩子 → 核对 `origin/main` 未前进后快进推送 → `git update-ref refs/heads/main <sha>` 同步本地分支指针并同步对应路径索引（新文件在主工作区执行一次 `git add <path>` 使索引与 HEAD blob 一致，修改文件用 `update-index --cacheinfo`）→ 移除临时 worktree 并确认主仓 `node_modules` 完好。
  - 提交、推送、重启仍须用户明确口令（含用户在「直接按推荐方案执行」语境下对本导航轮次文件的授权惯例）；规则文件提交同理须口令。
- 上线 SOP：
  1. 打包用 `COPYFILE_DISABLE=1 tar --no-xattrs`（防 macOS `._*` 污染）。
  2. 迁移/变更前：实跑 `/opt/crossborder-nav-server/scripts/backup-db.sh` 并核验成功；备份 `schema.prisma`、后端 `dist` 与涉及 `src`、前端整目录到 `/root/nav-*-backup-<TS>/`；记录业务表基线计数、`audit_logs` 全量 id 快照、`role_permissions` 快照。
  3. 后端覆盖解包 → `source /etc/crossborder-nav-server.env`（不打印值）→ `npx prisma migrate deploy` → `migrate status` → `prisma generate` → `npm run build` →（如有新权限）单行权限 upsert → `systemctl restart crossborder-nav-server` → 轮询 `http://127.0.0.1:8790/health` 与公网 `/nav-api/health` 200。
  4. 前端**覆盖解包**到 `/opt/www/crossborder-nav`（不裸 `rm -rf`，保留 `shots` 与旧 hash 静态文件供已缓存旧 HTML 会话加载）；核对 `index.html` 引用 hash 与线上 JS/CSS `sha256sum` 跟本地完全一致，`/nav/` 与 `/web/` 均 200。
  5. 线上测试数据用完必须按部署前快照精确清理回基线：先删订单再删套餐，只删不在快照内的测试新增 `audit_logs`（直接 Prisma 删除避免再写审计），绝不删 `audit:view` 权限定义或系统角色映射；清理后实测计数与基线一致、超管原密码公网登录 200，并再次实跑 `backup-db.sh` 生成干净基线备份，删除服务器与本地 `/tmp` 临时包和脚本。
- 正式全链路验收与只读巡检脚本（已固化在 `crossborder-nav-server/scripts/`，验收须优先复用，禁止每次重写一次性脚本替代）：
  - `npm run test:e2e`（即 `node scripts/e2e-portal.mjs`）：43 项业务+UI 断言（手机号记忆预填、付费课时讲义/视频双清空、单科权益与精品隔离、未收款锁定/收款解锁/退款重锁/all_access、同分跨页 12+2 无重复、重复下单 409、审计分页/筛选/搜索/完整 JSON 展开、操作日志 300ms 防抖窗口内翻页 3 轮回归、无 `audit:view` 菜单隐藏与 403、375px 无溢出、全程 0 `pageerror`）。
  - 本地跑法：先 `PORT=8790 npm run dev:local` 起本地 PGlite 后端，再起前端 `vite preview`（8789，`/nav-api` 代理到 `http://127.0.0.1:8790` 并 rewrite 为 `/api`，注意 `vite.config.ts` 未配 preview 端口时须显式 `--port 8789 --host 127.0.0.1`），然后在 `crossborder-nav-server` 下执行 `npm run test:e2e`（本机默认超管 `13800000001` / `Admin12345!`，可用 `E2E_BASE_URL` / `E2E_API` / `E2E_HEALTH_URL` / `E2E_ADMIN_PHONE` / `E2E_ADMIN_PASS` 覆盖；`E2E_SHOT_DIR` 指定截图输出目录）。
  - 生产/远程跑法（直接打公网运行实例，不改线上代码、不重启服务）：必须显式设置 `E2E_ALLOW_REMOTE=1`、显式 `E2E_ADMIN_PHONE` 与 `E2E_ADMIN_PASS`（非本机无默认密码）以及 `E2E_SSH_HOST`（guard 通过 SSH stdin 在远端 `/opt/crossborder-nav-server` 读取 env 执行 `e2e-db-guard.mjs`），建议同时指定本轮独立测试前缀 `E2E_PHONE_PFX`（`1` 开头 8 位数字，脚本补 3 位序号成 11 位手机号）、`E2E_CODE_PFX`、`E2E_ROLE_PFX`、`E2E_TAG`、`E2E_COURSE_PFX`。密码只允许经环境变量传入，严禁写进脚本、规则文件或证据文档。示例：
    `E2E_ALLOW_REMOTE=1 E2E_BASE_URL=http://114.55.149.192/nav/ E2E_API=http://114.55.149.192/nav-api/v1 E2E_HEALTH_URL=http://114.55.149.192/nav-api/health E2E_SSH_HOST=root@114.55.149.192 E2E_ADMIN_PHONE=<ADMIN_PHONE> E2E_ADMIN_PASS='<ADMIN_PASS>' npm run test:e2e`
  - 自动回基线铁律：开跑前先按前缀 `clean` 预清理历史残留，再取 `snapshot`（全量 `audit_logs.id` + 13 张表计数）；`finally` 中先 `browser.close()` 停止后续请求写审计，再执行 `clean`（按测试前缀/tag 收集实体 id，删 `actorId` 或 `targetId` 命中且 `id notIn snapshot.auditIds` 的增量审计，角色带 `isSystem: false`，先删订单再删套餐，审计在删用户前删除防 `actorId` SetNull 失联）。脚本强制校验快照内审计 100% 保留、无快照外残留审计、13 项计数与基线逐项一致、超管原密码重登 200，任一不符即非零退出；`E2E_KEEP_DATA=1` 仅限临时排障，正式验收禁用。生产 E2E 通过后仍须补跑一次 `/opt/crossborder-nav-server/scripts/backup-db.sh` 留干净基线备份。
  - 本地 PGlite 多客户端门禁：guard 外部进程与 `dev-local.ts` 后端同时连同一 PGlite socket 时，两端连接 URL 都必须带 `pgbouncer=true`（关闭命名 prepared statement 缓存，统一 unnamed statement），否则 PGlite 共享 `s0` 命名空间被跨连接互相覆盖/释放，触发 `42P05 prepared statement "s0" already exists` 或后端后续事务 500（`scripts/dev-local.ts` 与 guard 本地自动推导 URL 均已内置该参数）；`e2e-db-guard.mjs` 内所有查询保持串行 `await`。
  - 后台表单 E2E 门禁：`ContentPanel` 每次保存成功或点「取消编辑」都会 `setAf(emptyArticle)` 把栏目重置回 `NEWS` 并清空输入，填表辅助函数必须**每次**显式 `selectOption` 栏目与状态，不得依赖上一次表单的选中残留；提交后不得仅凭 `.yd-alert--ok` 节点 `count() >= 1` 判定完成（成功提示节点复用，第二次提交会瞬间命中旧提示造成提前读取的竞态），必须用 `page.waitForResponse` 精确等待对应 POST 返回 2xx。
  - 只读巡检 `scripts/healthcheck.sh`：7 步纯只读检查（`crossborder-nav-server` 与 `crond` active、`/etc/cron.d/crossborder-nav-backup` 权限 644 与 `backup-db.sh` 权限 700、最新 `auto-*` 备份含 `.dump`、本机 `8790/health` 含 `"ok":true`、公网 `/nav-api/health` `/nav/` `/web/` 均 200、独立库 `crossborder_nav` 只读计数、root crontab 非注释行数只读展示），不改配置、不写库、不重启服务。服务器本机执行 `bash scripts/healthcheck.sh`；本地远程执行 `ssh -o BatchMode=yes root@114.55.149.192 bash -s < crossborder-nav-server/scripts/healthcheck.sh`。

## 8. 后台防越权、401 会话同步、投稿防刷与审计补全（含对第 2、7 节局部口径的例外与更新）

### 8.1 `user:manage` 非超管操作防越权矩阵（`src/modules/admin/routes.ts`）
- 非 `SUPER_ADMIN` 但持有 `user:manage` 权限的操作员，严禁以下 5 类操作，一律返回 **403** 且零数据库副作用：
  1. `PUT /admin/users/:id/roles` 给他人或自己授予 `SUPER_ADMIN`（`willHaveSuper` 为真）；
  2. `POST /admin/users` 手工开通账号时目标角色含 `SUPER_ADMIN`；
  3. `POST /admin/users/:id/reset-password` 重置任一当前为 `SUPER_ADMIN` 的账号密码；
  4. `PATCH /admin/users/:id/status` 停用/启用任一当前为 `SUPER_ADMIN` 的账号（「不能停用当前登录的管理员账号」自停用 `400` 仍在最前优先判定）；
  5. `PUT /admin/users/:id/roles` 调整目标当前已是 `SUPER_ADMIN`（`hadSuper`）的账号角色（含剥超管角色）。
- `PUT /admin/users/:id/roles` 校验顺序：自移除超管 `400` → 非超管且 `hadSuper || willHaveSuper` 返回 `403` → 在**同一个 `prisma.$transaction` 回调内**执行 `superCount <= 1`（「系统至少保留一名超级管理员」`400`）检查、`userRole.deleteMany/createMany` 与 `user.update(tokenVersion increment)`，防并发剥光超管与半更新状态。真正的超管管理超管/授超管正常放行 `200`。
- 前端 `UsersPanel`（`crossborder-nav/src/pages/adminPanels.tsx`）必须用 `canManageSuper = !!me?.roles.includes('SUPER_ADMIN')` 同步锁定：非超管登录时，超管行全部角色 checkbox、「保存角色」「重置密码」「停用/启用」按钮 `disabled`（配 `.yd-link-btn:disabled` 灰色样式，避免禁用按钮仍显品牌橙误导），「手工开通账号」面板中 `SUPER_ADMIN` checkbox 同样 `disabled` 但普通角色仍可勾选。
- 注意：仅持 `user:manage` 而无角色管理权限的账号调 `GET /admin/roles` 会 403（前端 catch 为 `roles=[]` 不渲染角色 checkbox），属预期行为；E2E 验证勾选框锁定可用 `page.route` 纯前端拦截 mock `/v1/admin/roles*` 返回 200（不产生任何后端写副作用）。

### 8.2 401 会话状态同步契约（`crossborder-nav/src`）
- `src/api/client.ts` 仅在「请求携带了 `Authorization` 头且响应状态为 **401**」时清空本地 token 并通知全部 `onUnauthorized` 订阅者；未带 token 的 401、**429 限流**、400/403/409 均不得清 token。
- `src/auth/AuthContext.tsx` 挂载时通过 `useEffect(() => onUnauthorized(() => setUser(null)), [])` 订阅，保证 token 被服务端吊销（401）后顶栏立即回到「登录 / 注册」并隐藏「后台管理」入口，`AdminPage` 同步显示「请先登录管理员账号」引导，严禁出现「`localStorage` token 已清但顶栏仍显示已登录用户」的脱节状态。
- 展示用户私有数据的页面（如 `SubmitPage`）在 `!user` 时必须清空本地私有列表（`setMine([])`），防止登出或 401 后残留前一账号数据。
- E2E 制造 401 的正确方式：对本轮测试账号用超管调 `PUT /admin/users/:id/roles` 重赋普通角色使其 `tokenVersion` 递增，旧 token 自然失效；**严禁通过改线上超管密码制造 401**。

### 8.3 投稿防刷、防重复与列表契约（`src/modules/sites/routes.ts`）
- **限流口径例外（对第 2 节「限流只统计失败次数、成功后清零」的限定例外，仅限投稿防刷频率场景）**：`POST /submissions` 使用 `createRateLimiter({ windowMs: 10 * 60_000, max: 10 })`，按**成功创建次数**计数——先 `submissionLimiter.check(userId)`（超限直接 **429** 带 `retryAfterSec`，绝不返回 401），再执行参数/分栏/重名/同 URL 校验，仅在 `navSite.create` 成功后 `submissionLimiter.hit(userId)`（400/409 失败不耗额度）。登录与改密/重置密码的防爆破限流仍严格遵循第 2 节「只计失败次数、成功清零」，不受此例外影响。
- 防重复投稿：同分栏已存在同 `url` 且状态为 `PENDING` 或 `APPROVED` 时返回 **409**（`REJECTED` 已驳回允许重投；不同分栏投同 URL 允许）；原同分栏同名 409 保留。审核 `APPROVED` 后进入公开 `/public/nav`。
- 投稿列表响应契约固定为 `{ submissions }`（数组字段，不得改为裸数组或分页包装破坏前端）：`GET /submissions/mine` 排序 `[{ createdAt: 'desc' }, { id: 'desc' }]`，`GET /admin/submissions` 排序 `[{ createdAt: 'asc' }, { id: 'asc' }]`，两者均带 `take: 200` 上限。

### 8.4 审计补全与前端标签同步（`auth` / `content` / `sites` 模块）
- 以下写操作必须写 `writeAudit`，且 `detail` 严禁包含密码明文、`passwordHash` 或短信验证码：
  - `user.register`（短信验证码注册成功，`actorId = targetId = 新用户 id`，`targetType: 'user'`，`detail: { phone }`）
  - `user.password.change`（登录态本人改密，`targetType: 'user'`，`detail: { via: 'self' }`，保持原返回 `{ token, user }`）
  - `user.password.reset`（自助短信重置密码成功时写 `detail: { via: 'sms' }`，与后台管理员重置密码审计区分）
  - `submission.create`（投稿 `create` 成功后写，`targetType: 'site'`，`targetId = created.id`，`detail: { name, url, categoryId }`）
  - `course.update`（`PATCH /admin/content/courses/:id` 成功后写，`targetType: 'course'`，`detail: { title: updated.title, fields: Object.keys(body) }`）
  - `course.delete`（`DELETE /admin/content/courses/:id` 先查 `title` 留存并执行删除，`existing` 存在时写，`detail: { title }`）
- 每新增审计 `action` 必须同步在 `adminPanels.tsx` 的 `AUDIT_ACTION_LABELS` 补中文标签，并在 E2E 断言「按操作类型筛选」下拉 `option[value="<action>"]` 包含对应中文文案。

### 8.5 E2E 与自清理 guard 口径更新（对第 7 节「43 项 / 13 项」数字的更新）
- 正式 `npm run test:e2e`（`scripts/e2e-portal.mjs`）现行标准升级为 **51 项业务+UI 断言、14 项表计数**；`scripts/e2e-db-guard.mjs` 的 `tableCounts` 已加入 `navSites`。第 7 节中「43 项断言」「13 张表 / 13 项计数」自本节起按 51 项 / 14 项执行（第 7 节原文保留不改）。
- `NavSite.submitter` 外键为 `onDelete: SetNull`：清理测试投稿必须先按测试用户 `submitterId in userIds` 且 `origin: 'USER'` 查出 `submissionIds`、并入审计清理的 `targetIds`（超管作为 actor 审核这些投稿产生的增量审计靠 `targetId` 命中），并在 `user.deleteMany` **之前**显式 `navSite.deleteMany({ where: { id: { in: submissionIds } } })`。若先删用户让数据库触发 `SetNull`，投稿记录失去 `submitterId` 后会永久残留成孤儿并污染公开导航。
- E2E 中新增写审计断言（如 `course.update`）只能操作**本轮 E2E 自己创建的测试实体**（例如本轮测试课程 `courseId`），严禁修改种子课程、线上真实课程或超管账号。
- 本地 `vite preview` 跑 E2E 门禁：preview 的 `/nav-api` 代理 rewrite `^/nav-api` → `/api` 会把 `/nav-api/health` 改写成 `/api/health`（后端健康路由在根路径 `/health`，导致 404），因此本地 preview 跑 `npm run test:e2e` **必须显式传 `E2E_HEALTH_URL=http://127.0.0.1:8790/health`**。
- `UsersPanel` 请求依赖 `queryKey = page|keyword|status`：E2E 用 `page.waitForResponse` 配合点击「查询」按钮时，若输入框当前值等于已提交 `keyword` 且页码未变，点击「查询」不会发请求导致超时；必须先 `fill` 成不同关键词再点击。

## 9. 吊销令牌公开详情封堵、列表排序 id 兜底与审计可追溯（含对第 7、8 节 E2E 断言数的更新）

### 9.1 公开详情 `optionalUserId` 必须校验 `tokenVersion`（`src/modules/content/routes.ts`）
- `optionalUserId` 只有在同时满足以下条件时才返回 `userId`：JWT 验签通过、`payload.sub` 非空、`typeof payload.tokenVersion === 'number'`、DB 用户存在且 `status === 'ACTIVE'`、`user.tokenVersion === payload.tokenVersion`；任一条件不满足（含缺 `tokenVersion` 的旧格式 token、改密/自助或后台重置密码/停启/调角色导致的 `tokenVersion` 不一致）一律返回 `undefined` 按游客处理。
- 公开文章详情 `GET /public/articles/:id` 与公开课程详情 `GET /public/courses/:id` 遇已吊销旧 token 必须返回 **200** 且 `unlocked: false`、正文 `contentHtml: ''`、未解锁付费课时 `content: ''` 且 `videoUrl: ''`（机密串零泄漏）；**严禁在公开详情因旧 token 抛 401**（避免公开阅读页报错，前端失效会话清理由 `AuthProvider` 挂载调 `/auth/me` 收到 401 后按第 8.2 节契约统一处理）。
- 受保护接口（如 `GET /orders/mine`）遇吊销旧 token 仍必须返回 **401**；改密或后台重置密码后签发的含新 `tokenVersion` 的新 token 正常解锁权益。

### 9.2 非唯一 `orderBy` 唯一键 `id` 兜底清单
- 所有非唯一排序必须显式带 `{ id: 'asc' }` 兜底（不得依赖 PG 堆插入序或索引扫描序；`NavSite` 存在 `@@unique([categoryId, name])` 索引，无 `orderBy` 时 PG 可能按 `name` 顺序返回）：
  - `/public/nav`：`categories` 为 `[{ sort: 'asc' }, { id: 'asc' }]`，栏内 `sites` 为 `[{ sort: 'asc' }, { id: 'asc' }]`。
  - 课程 `lessons` 子表（公开课程详情、后台课程列表、课程 POST/PATCH 返回）统一 `[{ sort: 'asc' }, { id: 'asc' }]`（即使有 `@@unique([courseId, sort])` 也保持写全防退化）。
  - 后台 `/admin/content/courses`：`[{ sort: 'asc' }, { updatedAt: 'desc' }, { id: 'asc' }]`。
  - `buildFeatureCatalog` 课程目录（`billing/routes.ts`）：`[{ sort: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }]`。
  - `/public/plans`：`[{ sort: 'asc' }, { priceCents: 'asc' }, { id: 'asc' }]`；`/admin/billing/plans`：`[{ sort: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }]`。
  - 后台 `GET /roles`：`[{ createdAt: 'asc' }, { id: 'asc' }]`；`GET /categories`：`[{ kind: 'asc' }, { sort: 'asc' }, { id: 'asc' }]`。
- `GET /public/courses` 响应在原有 `{ total, items }` 基础上纯增量补齐 `page`、`pageSize`（不得删改既有字段名）。

### 9.3 `order.cancel` 与审计 `detail` 可读定位字段
- `POST /orders/:id/cancel` 必须用 `prisma.order.updateMany({ where: { id, userId, status: 'PENDING' }, data: { status: 'CANCELLED' } })` 原子认领：仅 `count === 1` 时写 **1 条** `order.cancel` 审计（`actorId = 买家 id`、`targetType: 'order'`、`targetId = 订单 id`，`detail` 含 `orderNo`、`planName`、`amountCents`、`via: 'user'`）；非待支付重复取消返回 **400**、他人或不存在订单返回 **404**，均**不写审计**。
- 前端 `adminPanels.tsx` 的 `AUDIT_ACTION_LABELS` 必须包含 `'order.cancel': '买家取消订单'`；E2E 必须断言 `option[value="order.cancel"]` 文案与筛选后首行中文徽标、详情摘要均可见且摘要含 `orderNo`。
- 审计 `detail` 必须携带可读定位字段且严禁含密码明文、`passwordHash`、短信验证码或新密码：
  - `user.disable` / `user.enable`：`{ phone, status }`；`user.roles.update`：`{ phone, beforeRoleCodes, roleCodes }`；后台 `user.password.reset`：`{ via: 'admin', phone }`（与自助重置 `via: 'sms'` 区分）。
  - `article.create`：`{ title, category, status, isPremium }`；`article.update`：`{ title, fields, isPremium, status }`；`course.create`：`{ title, isFree, priceCents, status }`。
- **jsonb 键序事实（不得以 JS 字面量顺序推断前端摘要展示顺序）**：`audit_logs.detail` 在 PostgreSQL 中为 `jsonb`，存储与读取时按键长度再按字典序重排键（如 `via` 在 `orderNo` 前、`reason` 在 `orderNo` 前）。因此 72 字符摘要截断后要直接露出定位值，必须选用短键名（`title`/`phone`/`orderNo`）并控制无关长字段，最终以 E2E 实测首行文本包含定位值为准。
- `/admin/audit-logs` 响应 `logs[]` 只 select `actor: { select: { id, phone, nickname } }`，**不返回顶层 `actorId` 标量**；脚本断言操作人必须用 `log.actor?.id` 或 `log.actor?.phone`。

### 9.4 E2E 断言数、guard 清理白名单与生产部署 SOP（对第 7、8 节数字的更新）
- 正式 `npm run test:e2e`（`scripts/e2e-portal.mjs`）现行标准升级为 **59 项运行时业务+UI 断言、14 项表计数**（静态 `assert(` 调用点 57 处，其中「后台开通测试账号」位于循环内执行 3 次：`57 - 1 + 3 = 59`）。第 7 节「43 项」与第 8.5 节「51 项」自本节起按 **59 项**执行（第 7、8 节原文保留不改）。新增截图文件为 `06-revoked-token-locked.png`（`01`–`05` 沿用）。
- **guard 清理白名单硬边界**（越界会导致清理后计数或残留审计无法回基线）：
  - 测试用户手机号必须以 `E2E_PHONE_PFX`（匹配 `/^1\d{7}$/`）开头；套餐 `code` 必须以 `E2E_CODE_PFX` 开头；课程标题必须以 `E2E_COURSE_PFX`（默认 `${TAG}课程`）开头；测试文章 `tags` 数组必须含 `E2E_TAG`；测试角色 `code` 以 `E2E_ROLE_PFX` 开头且 `isSystem: false`。
  - **线上 E2E 严禁创建后台 `navCategory`（分栏）或 `origin: 'ADMIN'` 的 `navSite`**（guard 不清理此类记录）；排序验收一律用纯只读单调性断言，不在线上造分栏/后台网址。
  - 所有写审计的 E2E 步骤必须放在 `const auditTotalBeforeReads = au1.total` **之前**；从该记录点到 `afterReads.total` 读取之间只允许纯只读接口与 UI 操作（确保「审计查询与翻页筛选本身不写入新审计」断言成立）。
  - E2E 注入已吊销 token 的浏览器断言应检查「锁定卡可见 + DOM 不含机密正文 + 失效 token 被 `/auth/me` 401 同步清理（`localStorage.nav_auth_token === null`）」，不得假定旧 token 会一直留在 localStorage。
  - `POST /admin/users` 传 `roleIds: []` 会自动赋 `USER` 角色（其角色调整审计 `beforeRoleCodes` 为 `['USER']`）；`Lesson` 有 `@@unique([courseId, sort])` 约束，单测/E2E 造课时禁止同课程 `sort` 重复。
- **生产部署与取证 SOP 补充**：
  - 后端编译产物在服务器 `dist/src/`（无 `dist/src/scripts`），`scripts/` 源码独立位于 `/opt/crossborder-nav-server/scripts/`。部署源码覆盖前先核对服务器 `src/` 与目标基线 commit 的 sha256 一致（防服务器 `npm run build` 混入未知 `src` 差异）；覆盖后依次 `prisma migrate deploy`、`prisma migrate status`、`prisma generate`、`npm run build` 并 grep 校验 `dist` 含新逻辑，全部通过后再 `systemctl restart crossborder-nav-server`（只重启该导航服务，不碰 `yandu-app`/`yandu-db` 或 root crontab）。
  - macOS 打包必须加 `COPYFILE_DISABLE=1` 与 `tar --no-xattrs`（避免把 `._*` AppleDouble 文件带上服务器）；计算 sha256 一律用绝对路径并在写入变量后做非空断言。前端在 `dist/` 内打包 `index.html` 与本轮 hash 资产，用 `tar -xzf <pkg> -C /opt/www/crossborder-nav` 覆盖解包，**严禁 `rm -rf` `/opt/www/crossborder-nav`**（保留 `flags/`、`logos/`、`shots/` 等目录）。
  - 线上 E2E 开跑前：实跑 `backup-db.sh`、备份 `dist`/`scripts`/前端 `index.html`+`assets` 及 `role_permissions` 全量行、`audit_logs` 全量 id 到 700 权限备份目录；超管密码从 `/root/.crossborder-nav-bootstrap-credentials` 内存解析（`password=` 行 `cut -d= -f2-`），预检公网登录 200 后仅经 env 传 E2E 子进程，不打印不落盘。收尾除 guard 自报外，必须另跑独立 SQL 核查：测试前缀残留全 0、当前 `audit_logs` id 集合与开跑前**逐 id 相等**、`role_permissions` 逐行 diff 0、超管原密码未变且公网重登 200、`healthcheck.sh` PASS，并再次实跑 `backup-db.sh` 生成干净基线备份。

## 10. 短信验证码原子核销、待支付订单并发防重与链接/课时排序规范（含对第 8、9 节条款与 E2E 断言数的更新）

### 10.1 短信验证码原子核销与严格尝试上限（`src/modules/auth/routes.ts`）
- `verifySmsCode` 严禁「先读后写」的非原子 `findFirst` + `update` 核销，必须用带条件的 `updateMany` 原子认领：
  - 查询最新未消费验证码 `findFirst({ where: { phone, scene, consumedAt: null }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] })`；不存在或已过期返回 400；`record.attempts >= CODE_MAX_ATTEMPTS`（5）直接返回 429。
  - 验证码错误：`updateMany({ where: { id: record.id, consumedAt: null, attempts: { lt: CODE_MAX_ATTEMPTS } }, data: { attempts: { increment: 1 } } })`；`inc.count !== 1` 返回 429「验证码错误次数过多，请重新获取」，否则返回 400「验证码不正确」。并发 30 个错码后 DB `attempts` 必须严格等于 5（不得超计）且 `consumedAt` 仍为 `null`，随后即使提交正确验证码也返回 429。
  - 验证码正确：`updateMany({ where: { id: record.id, consumedAt: null, attempts: { lt: CODE_MAX_ATTEMPTS } }, data: { consumedAt: new Date() } })`；`consumed.count !== 1` 返回 400「验证码已被使用或已失效，请重新获取」。同一验证码并发重置密码必须且只能 1 个请求成功 200（另一个返回 4xx），`tokenVersion` 恰好 +1、`user.password.reset`（`via: 'sms'`）审计恰好 1 条，只有成功那次使用的新密码可登录。
  - 对码认领成功后，必须紧随执行 `updateMany({ where: { phone, scene, consumedAt: null, id: { not: record.id } }, data: { consumedAt: new Date() } })` 作废同 `phone + scene` 其它未消费验证码，防一码通过后旧码继续可用。
- `/auth/sms-code` 查询最新验证码（判断重发间隔）的 `orderBy` 同样必须为 `[{ createdAt: 'desc' }, { id: 'desc' }]`（对第 9.2 节非唯一排序补 `id` 兜底规则的适用补充）。
- 生产未配置阿里云短信 4 参数时必须继续返回 502 且不写 `sms_codes`（严禁 DevEcho 冒充），本节核销约束只在真实产生验证码记录后生效；后台手工开号/重置密码兜底不变。

### 10.2 待支付订单并发防重部分唯一索引（`orders_one_pending_per_user_plan` 与 `POST /orders`）
- 数据库层必须有部分唯一索引兜底「同一用户同一套餐最多一笔 PENDING 订单」，由 migration SQL 维护（Prisma DSL 不表达部分唯一索引，`schema.prisma` 只加注释不改字段）：
  - migration `20261226030000_orders_pending_unique/migration.sql`：`CREATE UNIQUE INDEX "orders_one_pending_per_user_plan" ON "orders" ("userId", "planId") WHERE "status" = 'PENDING';`。
  - 仅限 `status = 'PENDING'`：订单取消（`CANCELLED`）、确认收款（`PAID`）、退款（`REFUNDED`）后用户可正常重新下单或续费，**严禁**把索引写成不带 `WHERE` 的全量 `@@unique([userId, planId])`。
- `POST /orders`（`src/modules/billing/routes.ts`）采用「`existingPending` 快路径 + DB 唯一索引兜底 + `P2002` 捕获转 409」：
  - 快路径命中或捕获 `P2002` 都必须返回 **409**，响应 `{ message, orderId }`（`P2002` 分支尽力 `findFirst` 当前 PENDING 订单回填 `orderId`，查不到时可省略 `orderId`），`message` 统一复用常量 `DUPLICATE_PENDING_MESSAGE`（含「待支付」），不得把并发唯一键冲突漏成 500 或 401。
  - `orderCreateLimiter.hit(userId)` 限流计数位置保持在快路径之后、`create` 之前；非 `P2002` 错误必须 `throw` 交统一错误处理，不得吞错。`provider.createPayment` 只在真正 `create` 成功（201）后调用，409 不重复创建支付单。

### 10.3 URL 协议白名单、课时 `sort` 规范化与 `course.update` 审计补充
- URL 白名单（`src/modules/content/routes.ts`、`src/modules/sites/routes.ts`、前端 `src/pages/ArticlesPage.tsx`）：
  - `isHttpUrl(v)`：`/^https?:\/\//i.test(v)` 且 `z.string().url().safeParse(v).success`；`isSafeSitePath(v)`：`v.startsWith('/') && !v.startsWith('//')`（严禁 `//evil.com` 协议相对地址绕过）。
  - `articleWriteSchema.sourceUrl`：仅允许空串或合法 http(s) 链接（`httpSourceUrlSchema`），`javascript:`、`data:`、`ftp:`、`//...` 一律 400；POST/PATCH 空串落库为 `null`（PATCH 非法值 400 时原值不得被覆盖）。前端文章详情「查看原文来源 ↗」仅在 `article.sourceUrl && /^https?:\/\//i.test(article.sourceUrl)` 时渲染 `<a>`。
  - 文章/课程 `coverUrl`（`optionalUrl`）、课时 `videoUrl`：允许 http(s) 或 `/` 开头且非 `//` 的站内路径（`coverUrl` 可空，`videoUrl` 必填且拒绝 `//`）；投稿 `logoSchema`（`sites/routes.ts`）同步收紧为 `v === '' || v.startsWith('./') || (v.startsWith('/') && !v.startsWith('//')) || /^https?:\/\//i.test(v)`（注意 `logoSchema` 对 http(s) 沿用正则前缀口径；导航网址 `url`/`httpUrlSchema` 仍为严格 `.url()` + http(s)）。
- 课时 `sort` 规范化（`assignLessonSorts`）：
  - `lessonSchema.sort` 为 `z.number().int().min(0).optional()`；服务端 `assignLessonSorts` 两轮分配：第一轮保留不重复的显式 `sort`（含 `sort: 0`，**严禁再用 `l.sort || idx` 把 `0` 吞成 `idx`**），第二轮为未填或重复项按数组顺序填充当前最小未占用的非负整数，保证同课程 `sort` 互不重复且升序确定。
  - 对第 9.4 节「`Lesson` 有 `@@unique([courseId, sort])` 约束，单测/E2E 造课时禁止同课程 `sort` 重复」的补充：服务端现在对重复/缺省 `sort` 自动规范化兜底、不再因重复撞唯一键返回 500（如入参 `[sort:1, sort:0]` 对应课时按 sort 升序返回 `乙零,甲一` 且 sort 为 `0,1`，两个重复 `sort:0` 规范为 `0,1`）；第 9.4 节原文保留，新测试可显式覆盖 `sort:0` 与重复 `sort` 场景。
- `course.update` 审计 `detail` 对第 8.4 节 `detail: { title: updated.title, fields: Object.keys(body) }` 的**纯增量补充**：现写入 `{ title: updated.title, fields: Object.keys(body), isFree: updated.isFree, priceCents: updated.priceCents, status: updated.status }`（改后价格、是否免费、状态直接可读，与第 9.3 节 `course.create` 对齐；原 `title`、`fields` 保留，严禁含 `passwordHash` 等秘密）。本节未新增审计 `action`，`AUDIT_ACTION_LABELS` 无需新增键。

### 10.4 E2E 断言数更新为 62 项与 E2E 新增门禁（对第 7、8.5、9.4 节数字的更新）
- 正式 `npm run test:e2e`（`scripts/e2e-portal.mjs`）现行标准升级为 **62 项运行时业务+UI 断言、14 项表计数**（静态 `assert(` 调用点 60 处，其中「后台开通测试账号」在循环内执行 3 次：`60 - 1 + 3 = 62`；若用 `grep -c "assert("` 统计会把 `function assert(` 定义多算 1 次得 61，需注意区分）。第 7 节「43 项」、第 8.5 节「51 项」、第 9.4 节「59 项」自本节起统一按 **62 项**执行（各节原文保留不改）；表计数仍为 14 项（`smsCodes` 不在 `tableCounts` 内）。截图仍为 `01`–`06` 共 6 张。
- 第 47–49 项新增断言（位置紧接第 46 项 `/public/nav`、`/public/plans` 只读排序断言之后、`const auditTotalBeforeReads` 记录之前）及门禁注意：
  - 并发下单断言：新建测试用户（`phoneAt(26)`，命中 `E2E_PHONE_PFX`）并登录，对同一 `planVip.id` 并发 `POST /orders` 3 笔，断言恰 1 个 201、2 个 409 且 409 的 `orderId` 均等于 201 订单 id、`message` 含「待支付」。**并发下单断言后严禁额外调用 `POST /orders/:id/cancel` 清理该 PENDING 订单**：额外 cancel 会新写一条更晚的 `order.cancel` 审计，抢占后续「筛选 `order.cancel` 后首行摘要含 `cancelOrderNo`」断言（第 55 项）的首行导致误失败；该测试 PENDING 订单留在 DB 由收尾 guard 按 `userId in userIds`（或 `planId in planIds`）统一删除即可回基线。
  - `sourceUrl` 白名单断言：创建 `javascript:alert(1)` 必须 400；合法 `https://example.com/source-ok`（`tags: [E2E_TAG]`、`status: 'PUBLISHED'`）201，PATCH 为 `javascript:alert(1)` 必须 400 且公开详情读回仍为原合法链接。测试文章必须带 `tags: [E2E_TAG]`、课程标题必须带 `E2E_COURSE_PFX`（默认 `${E2E_TAG}课程`）前缀，确保命中 guard 清理白名单；线上 E2E 仍严禁创建 `navCategory` 或 `origin: 'ADMIN'` 的 `navSite`（单测需要分栏时只在隔离测试库内 `prisma.navCategory.create`）。

## 11. 投稿并发防重部分唯一索引、审核一次性状态机与后台写冲突 409 契约（含对第 6、7、8.3、8.4、8.5、9.4、10.4 节相关口径的更新）

### 11.1 投稿防重 DB 部分唯一索引与 `P2002`→409 兜底（严禁改删种子凑唯一）
- 数据库索引（migration `20261226040000_nav_sites_user_active_url_unique`，由 SQL 维护，`prisma/schema.prisma` 的 `NavSite` 仅写注释说明、不写 `@@unique`）：
  - `CREATE UNIQUE INDEX "nav_sites_user_active_url_key" ON "nav_sites" ("categoryId", "url") WHERE "origin" = 'USER' AND "status" IN ('PENDING', 'APPROVED');`
  - 索引名必须为 `nav_sites_user_active_url_key`（Prisma `P2002` 时 `meta.target` 可能返回字段名或索引名，两种都要兼容），`WHERE` 条件三要素（`origin = 'USER'`、`status IN ('PENDING','APPROVED')`、`("categoryId", "url")`）缺一不可。
- 为什么 `WHERE` 必须限定 `origin = 'USER'`：线上 148 条种子网址（`origin = 'SEED'`）本身合法存在 **3 组同分栏同 URL**（中东 `https://www.amazon.com` 3 条：`亚马逊沙特站/亚马逊阿联酋站/亚马逊土耳其站`；澳洲 `https://www.kmart.com.au` 2 条：`Kmart.com.au/Kmart.co.nz`；非洲 `https://www.tospinomall.com` 2 条：`Tospino B2B/TospinoMall`）。严禁改删/合并这些种子行去迁就全量唯一索引，也严禁写不带 `origin` 过滤的 `@@unique([categoryId, url])` 或全量 `UNIQUE(categoryId, url)` 导致 `prisma migrate deploy` 在存量库失败。本索引边界：
  - `USER` 的 `PENDING` 与 `APPROVED` 之间、内部同 `(categoryId, url)` 互斥（DB 直插双 `PENDING` 或双 `APPROVED` 均抛 `P2002`）；
  - `SEED`、`ADMIN` 来源的网址不受此部分唯一索引限制（同 URL `SEED`×3 + `ADMIN`×2 可并存）；跨分栏同 URL 允许；`USER` 记录被 `REJECTED` 后释放该 URL 的唯一占位，允许以新名称重新投稿；
  - 注意**应用层预检**与**DB 部分唯一索引**的边界差异：`POST /submissions` 的 `dupUrl` 预检仍不限 `origin`（只按 `categoryId + url + status in ['PENDING','APPROVED']`），因此用户顺序投稿撞种子已有活跃 URL 仍按第 8.3 节返回 409；DB 部分唯一索引只负责兜住并发竞态下穿过预检的 `USER` 重复写入。
- `POST /submissions`（`src/modules/sites/routes.ts`）契约：
  - 导出常量 `SUBMISSION_NAME_CONFLICT_MESSAGE = '该分栏下已存在同名网址，请换个名称或分栏'`、`SUBMISSION_URL_CONFLICT_MESSAGE = '该网址在此分栏已有待审核或已收录记录，请勿重复投稿'`，以及共用工具函数 `isP2002(err)`（判 `err?.code === 'P2002'`）与 `uniqueConflictTarget(err)`（`err.meta.target` 为数组则 `map(String).join(',')`，字符串则原样返回，否则 `''`）。
  - `navSite.create` 用 `let created` + try/catch 包裹：非 `P2002` 直接 `throw`；`P2002` 时 `target.includes('name')` 返回同名 409（上述常量文案），`target.includes('url')` 返回 URL 409（上述常量文案），`target` 为空时兜底 `findUnique({ where: { categoryId_name } })` 查到记录则返回同名 409、否则返回 URL 409。
  - `submissionLimiter.hit(userId)` **必须放在 `create` try/catch 成功之后**（第 8.3 节「`check` 在前、`hit` 仅成功后执行」不变；并发失败的 409 与参数/分栏 400 一律不消耗每用户 10 次/10 分钟投稿限流额度）。`submission.create` 审计（`detail: { name, url, categoryId }`）与 `201 { submission }` 响应只在成功后执行/返回。

### 11.2 投稿审核一次性原子状态机与 `ReviewPanel` 只读契约
- `POST /admin/submissions/:id/review`（`src/modules/admin/routes.ts`）：
  - 保留 zod 入参校验与「`decision === 'REJECTED'` 且 `reviewNote` 为空返回 400」的驳回必填意见规则。
  - 状态迁移**禁止先 `findUnique` 再 `update`**（并发双审会双双通过检查导致双写状态、双写审计）；必须使用单条 `updateMany({ where: { id, origin: 'USER', status: 'PENDING' }, data: { status: body.decision, reviewNote: body.reviewNote || (body.decision === 'APPROVED' ? '审核通过' : ''), reviewedById: req.currentUser!.id, reviewedAt: new Date() } })` 原子认领。
  - `claimed.count !== 1` 时查 `findUnique({ where: { id }, select: { id: true, origin: true } })`：不存在或 `origin !== 'USER'`（如对后台直接建的 `ADMIN` 站点调审核接口）返回 `404 { message: '投稿不存在' }`；存在且为 `USER`（已非 `PENDING`）返回 `409 { message: '该投稿已审核，请勿重复操作' }`。409/404 **均不得写审计、不得覆盖**原 `status`、`reviewNote`、`reviewedAt`、`reviewedById`。并发同向或反向（APPROVED+REJECTED）审核同一投稿严格恰 1 个 200 + 1 个 409，驳回后改判也通过 409 拒绝。
  - 认领成功后 `findUniqueOrThrow` 读取 `updated` 再写审计：`action` 沿用 `submission.approve` / `submission.reject`（**不新增审计 action**，前端 `AUDIT_ACTION_LABELS` 已有对应中文标签），`detail` 为 `{ name: updated.name, status: updated.status, reviewNote: updated.reviewNote ?? '' }`（对第 8.4 节审核审计 `detail` 的**纯增量补充**：新增 `status` 与实际落库的 `reviewNote`——通过未填意见时落库默认值为 `'审核通过'`；`name` 保留，严禁含 `passwordHash` 等秘密）。
  - 同名唯一键 `categoryId_name` 不按 `status` 过滤：被驳回（`REJECTED`）的投稿仍占用其原名称，用户重投需换名称（换名后同 URL 可重投生成新 `PENDING` 记录）。
- 前端 `src/pages/adminPanels.tsx` `ReviewPanel`：
  - 仅当 `s.status === 'PENDING'` 渲染 `.yd-review-row`（审核意见 `.yd-input` + 「通过上架」`APPROVED` 按钮 + 「驳回」`REJECTED` 按钮）；非 `PENDING`（`APPROVED`/`REJECTED` 等）只渲染 `<p className="yd-muted yd-small yd-review-readonly">` 只读文案「已审核（已通过/已驳回），不可重复审核。审核意见：…」，不得保留可点的审核按钮。
  - `review` 函数的 `catch` 除 `setError(...)` 外**必须 `await load()`** 刷新审核队列，使他人已抢先审核的卡片立即从可编辑切换为只读。

### 11.3 后台唯一约束写接口 `P2002`→409、事务外审计与 `roleIds` 去重幂等
- 通用铁律：①保留/补齐写前业务预检快速返回友好 4xx；②`create`/`update` 用 try/catch 捕获 `isP2002` 转 409，非 `P2002` 一律 `throw`；③**`writeAudit` 必须放在 try/catch 成功之后（try 块外）执行**——严禁把 `writeAudit` 放进 try 内，防止审计写入异常被 `P2002` catch 吞掉误判，或写库失败却已产生审计。本轮各端点精确契约：
  - `POST /admin/roles`：`code` `findUnique` 预检返回 409 `'角色编码已存在'`，create `P2002` catch 同文案 409；`role.create` 审计在成功后写。顺序重码与并发同码均严格不返回 500、只落 1 行角色且只写 1 条 `role.create` 审计。
  - `POST /admin/billing/plans`（`src/modules/billing/routes.ts`）：保留 `code` 预检 `'套餐编码已存在'`，create `P2002` catch 同文案 409；`plan.create` 审计（`detail: { code, features }`）在成功后写。
  - `POST /admin/categories`：未显式传 `code` 时默认编码格式为 `` `custom-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}` ``（带 6 位十六进制随机后缀，禁止只用 `Date.now()` 导致同毫秒并发自动建分栏撞码）；保留显式 `code` 预检 `'分栏编码已存在'`，create `P2002` catch 同文案 409；审计在成功后写。
  - `POST /admin/sites` 与 `PATCH /admin/sites/:id`：模块常量 `ADMIN_SITE_NAME_CONFLICT_MESSAGE = '该分栏下已存在同名网址'`、`ADMIN_SITE_URL_CONFLICT_MESSAGE = '该网址在此分栏已有待审核或已收录记录'`（注意比投稿接口文案短，不带「请换个名称或分栏」「请勿重复投稿」后缀，断言 409 文案时用包含匹配或对应常量，勿混用投稿常量）。create/update `P2002` catch 先按 `uniqueConflictTarget(err)`（含 `name` / 含 `url`）区分，空 target 时兜底查 `categoryId_name`（PATCH 需用 `targetCategoryId = body.categoryId ?? existing.categoryId`、`targetName = body.name ?? existing.name` 并排除自身 `nameTaken.id !== id`）判断同名/同 URL 返回 409；非 `P2002` `throw`。`PATCH` 在 `body.categoryId` 提供时必须预检 `navCategory.findUnique`，不存在返回 `400 { message: '分栏不存在' }`（防外键 `P2003` 500）；`PATCH` 更新 `href` 沿用 `existing.origin === 'SEED' ? existing.href : body.url` 不变；`site.create`/`site.update` 审计在成功后写。
  - `roleIds` 去重幂等：
    - `POST /admin/users`（`src/modules/admin/routes.ts`）：`createUserBody.parse` 后先 `const uniqueRoleIds = [...new Set(roleIds)]`，角色存在性查询与数量校验（`uniqueRoleIds.length > 0 && targetRoles.length !== uniqueRoleIds.length` → 400 `'包含不存在的角色'`）均按 `uniqueRoleIds`；`uniqueRoleIds.length === 0` 才赋默认 `USER` 角色（显式传非空重复 `roleIds` 去重后非空，不会错误落入默认 `USER` 分支）。`phone` `findUnique` 预检 `'该手机号已注册，可直接登录或重置密码'` 保留；`user.create` 的 try/catch **只包 `prisma.user.create` 本身**，其 `isP2002` catch 只对应手机号并发冲突返回同一 409 文案（非 `P2002` `throw`）；`writeAudit`（`user.create`）与 `201` 响应移到 try/catch 之后。传入 `[r, r]` 建号只生成 1 条 `user_roles`、返回 `user.roles.length === 1`。
    - `PUT /admin/users/:id/roles`：zod 仍为 `z.object({ roleIds: z.array(z.string()).max(20) })`（**注意 `.max(20)` 在去重前生效**，传 >20 个原始元素即便重复也先被 zod 400）；parse 后先 `uniqueRoleIds = [...new Set(roleIds)]`，`role.findMany({ in: uniqueRoleIds })` 校验 `roles.length !== uniqueRoleIds.length` → 400 `'包含不存在的角色'`；超管自移除保护、非超管调超管 403、最后一名超管保护、`userRole.deleteMany` + `createMany`（`uniqueRoleIds.map(...)`）+ `tokenVersion: { increment: 1 }` 全部保持在原 `$transaction` 与权限门禁内不变。传空数组 `[]` 语义为清空该用户全部角色（不赋默认 `USER`）。审计 `user.roles.update` 仍在事务成功后写 1 条。

### 11.4 E2E 断言数更新为 66 项、截图 7 张与第 50–53 项门禁（对第 6、7、8.5、9.4、10.4 节的更新）
- 正式 `npm run test:e2e`（`scripts/e2e-portal.mjs`）现行标准升级为 **66 项运行时业务+UI 断言、14 项表计数**（静态 `assert(` 调用点 64 处，其中「后台开通测试账号」在循环内执行 3 次：`64 - 1 + 3 = 66`；`grep -c "assert("` 会把 `function assert(` 定义多算 1 次得 65，需注意区分）。第 7 节「43 项」、第 8.5 节「51 项」、第 9.4 节「59 项」、第 10.4 节「62 项」自本节起统一按 **66 项**执行（各节原文保留不改）；表计数仍为 14 项（`smsCodes` 不在 `tableCounts` 内）。
- 截图由 `01`–`06` 扩展为 **`01`–`07` 共 7 张**，新增第 7 张 `07-submission-review-state.png`（后台「投稿审核」面板已审核只读卡与待审核可操作卡同屏对比）。`snap` 函数签名扩展为 `snap(page, name, keepScroll = false)`：默认 `keepScroll=false` 时照旧执行 `window.scrollTo(0, 0)`（所有旧调用零行为变化，符合第 6 节吸顶导航防裁剪习惯）；`keepScroll=true` 时跳过 `window.scrollTo(0,0)` 以保留 `scrollIntoView({ block: 'center' })` 的滚动位置，用于拍两张相邻卡片同屏对比——这是对第 6 节 `window.scrollTo(0,0)` 做法的特定场景补充而非废止。
- 新增 **第 50–53 项**断言（位置紧接原第 49 项 `sort:0`/`course.update` 断言之后、`const au1 = await mustApi(...)` 审计分页断言与 `auditTotalBeforeReads` 记录之前；原第 50–62 项运行时顺延为第 54–66 项）：
  - **第 50 项（并发投稿防重）**：用 `POST /admin/users` 创建 `phoneAt(27)`（`roleIds: []`，命中 `E2E_PHONE_PFX` 前缀清理白名单）并登录得 `token27`；在既有分栏 `cat1.id` 下对同一随机 `raceUrlA` 用不同 `name` 并发 `POST /submissions` 3 笔 → 状态排序后 `201,409,409` 且 409 `message` 含 `'请勿重复投稿'`；再对同一 `` `${TAG}并发同名站` ``（`sameName`）用不同随机 URL 并发 3 笔 → `201,409,409` 且 409 `message` 含 `'同名网址'`；`/submissions/mine` 复核该 URL 活跃记录恰 1 条且为 201 那条、`sameName` 恰 1 条且为 `PENDING`。
  - **第 51 项（审核一次性状态机）**：对第 50 项 `raceSubId` 并发提交 `APPROVED`（意见 `` `${TAG}并发通过意见` ``）与 `REJECTED`（意见 `` `${TAG}并发驳回意见` ``）→ 状态排序 `[200,409]`、409 含 `'已审核'`；记录胜出方 `winnerStatus`/`winnerNote`；再发第三次**反向**审核 → 409；`/submissions/mine` 确认 `status === winnerStatus && reviewNote === winnerNote` 未被覆盖；分别拉 `action=submission.approve` 与 `action=submission.reject`（`pageSize=50`）合并过滤 `targetId === raceSubId` 恰 1 条且 `detail?.name === raceSubName`、`detail?.status === winnerStatus`、`detail?.reviewNote === winnerNote`（胜出方向取决于并发时序，两个 action 合并断言，严禁写死必为 `approve` 或必为 `reject`）。
  - **第 52 项（`roleIds` 去重 + 角色编码并发冲突）**：`POST /admin/users` 建 `phoneAt(28)` 传 `[noAuditRoleId, noAuditRoleId]` → 201 且 `user.roles.length === 1` 且 `roles[0].id === noAuditRoleId`；`PUT /admin/users/:id/roles` 传同样重复 `roleIds` → 200；`dupRoleCode` 为 `` `${ROLE_PFX}R4DUP`.slice(0, 32)` `` 并发 3 笔 `POST /admin/roles` → `[201,409,409]` 且 409 含 `'角色编码'`，角色列表中该 `code` 恰 1 行（`isSystem:false` 且 `code` 命中 `E2E_ROLE_PFX` 前缀，guard 自动清理），`role.create` 审计中 `targetId` 为该角色 id 恰 1 条。
  - **第 53 项（套餐编码并发冲突 + `ReviewPanel` UI 对比截图）**：`dupPlanCode = planCode('r4dup')`（`active: false` 不上架不产生订单、`features: ['all_access']`、`priceCents: 1000`、`durationDays: 30`）并发 3 笔 `POST /admin/billing/plans` → `[201,409,409]` 且 409 含 `'套餐编码'`（`code` 命中 `E2E_CODE_PFX` 前缀由 guard 清理）。随后 UI 验证：**必须先 `openAdminTab(adminPage, '用户管理')` 再 `openAdminTab(adminPage, '投稿审核')`**（先切走再切回强制 `ReviewPanel` 重挂载，避免 React `setActive` 同值不重挂载残留旧状态），点 `.yd-toolbar .yd-tab` 中 `hasText: '全部'`；卡片定位器用 `.yd-admin-body > div > .yd-panel`（配合 `hasText` 站点名，勿用宽泛 `.yd-panel` 误命中外层容器），断言已审卡 `.yd-review-readonly` 含 `'不可重复审核'` 与 `winnerNote` 且「通过上架」「驳回」按钮数均为 0、待审卡（`sameName`）两按钮各 1 个；再 `scrollIntoView({ block: 'center' })` 断言两卡 boundingBox 均在视口高度内后调 `await snap(adminPage, '07-submission-review-state.png', true)`。
- E2E 全局门禁在本轮继续有效（违者会造成假失败或线上脏数据）：
  - 所有会写审计的新增 API 操作必须放在 `const auditTotalBeforeReads` 记录**之前**；其后到「审计查询与翻页筛选本身不写入新审计」断言之间只能做只读 `GET` 与前端 tab 切换（`GET /admin/submissions` 不写审计，安全）。
  - 严禁在并发下单断言（第 47 项）之外额外调用 `POST /orders/:id/cancel`（会抢占 `order.cancel` 首行断言 `cancelOrderNo` 导致误失败）；线上 E2E 仍严禁创建 `navCategory` 或 `origin: 'ADMIN'` 的 `navSite`（第 50–53 项只复用既有 `cat1.id` 与 `origin: 'USER'` 投稿，测试投稿在 guard 中按 `submitterId in userIds` 收集并在删用户前删除，不留 `SetNull` 孤儿）。所有测试密码只存在于运行内存/env 与单测源码中，**严禁写入 `RULES.md`、`EVIDENCE.md` 或 git 跟踪文档**。

## 12. 角色权限实时生效与令牌吊销解耦、超管保护并发锁、真实删除审计与短信核销事务边界（含对第 7、8.1、8.2、8.4、10.1、11.3、11.4 节相关口径的更新）
### 12.1 角色定义编辑与个人角色分配解耦（对第 8.2 节「401 制造方式」的补充界定）
- `authenticate`（`src/auth/guards.ts`）每次请求均按 `sub` 从数据库实时加载用户状态、角色与权限并校验 `tokenVersion` 与 `status`；`requirePermissions` 只检查这份实时权限集合。因此权限收回与令牌吊销是两条独立机制，不得混用 `tokenVersion` 表达「角色模板权限变更」。
- `PUT /admin/roles/:id`（角色定义编辑，`src/modules/admin/routes.ts`）：保留「角色不存在 404」「`SUPER_ADMIN` 角色修改 `permissionCodes` 400」「未知权限码 400」；在 `$transaction` 内仅更新 `role`（`name`/`description`）并按需替换 `role_permissions`（`deleteMany` + `createMany`），**严禁触碰成员 `user.tokenVersion`**。成员已持有的 JWT 继续有效（`/auth/me` 仍 200），权限收回后受保护接口立即返回 **403（非 401）**，权限恢复后同一 token 无需重新登录即恢复 200，已解锁的付费/精品内容权益不因角色改名或权限模板调整被误吊销。
- 个人角色分配 `PUT /admin/users/:id/roles` 仍在成功后 `tokenVersion` 递增 1（第 8.2 节用其制造 401 的口径仅适用于此类**个人角色/凭据/状态变更**，不适用于 `PUT /roles/:id`）；`PATCH /admin/users/:id/status`、后台重置密码、本人改密、短信重置密码成功同样递增 `tokenVersion` 使旧 token 401。
### 12.2 超管保护事务级咨询锁、`ACTIVE` 名额口径与零审计失败路径（对第 8.1、8.4、11.3 节的更新）
- `PATCH /admin/users/:id/status` 与 `PUT /admin/users/:id/roles` 的所有「最后一名超管」计数与写库**必须放在同一个 `$transaction` 内，且回调第一行先取 PostgreSQL 事务级咨询锁**：
  `await tx.$queryRaw` `` SELECT pg_advisory_xact_lock(${SUPER_ADMIN_GUARD_LOCK_KEY}::bigint)::text AS "locked" ``（模块常量 `SUPER_ADMIN_GUARD_LOCK_KEY = 732091827`）。
  - **Prisma `$queryRaw` 序列化铁律**：`pg_advisory_xact_lock` 返回 `void`，不写 `::text` 转换会被 Prisma 以 `P2010`（`Failed to deserialize column of type 'void'`）拒绝并炸成 500；必须保留 `${SUPER_ADMIN_GUARD_LOCK_KEY}::bigint` 与 `::text AS "locked"`。
  - 禁止用「事务外 `SELECT` 超管计数 + 事务内写库」代替锁内检查（两个超管并发互停/互剥会双双读到 `superCount=2` 而都写 200，把 ACTIVE 超管清零）。
- 「最后一名超管」保护只统计、只保护 **`status === 'ACTIVE'`** 的超管（对第 8.1 节未区分目标状态的计数口径的明确更新）：
  - `PATCH /admin/users/:id/status` 最后超管判定条件为 `status === 'DISABLED' && target.status === 'ACTIVE' && targetIsSuper && superCount <= 1` → 400 `'系统至少保留一名超级管理员'`（`superCount` 只 `count` `status: 'ACTIVE'` 且含 `SUPER_ADMIN` 角色的用户）。
  - `PUT /admin/users/:id/roles` 最后超管判定条件为 `target.status === 'ACTIVE' && hadSuper && !willHaveSuper && superCount <= 1` → 400 同文案。目标已是 `DISABLED` 时不再占用 ACTIVE 超管名额，剥除其超管角色正常放行 `200`（自移除超管 400 仍优先拦截）。
  - 校验与返回顺序（均在锁内）：先 `findUnique` 不存在返回 `404`；`PATCH status` 为「自停用 `400`（事务外前置）→ 非超管改超管 `403`（`'仅超级管理员可修改超级管理员状态'`）→ 最后 ACTIVE 超管 `400`」；`PUT roles` 为「`roleIds` 去重与角色存在性预检 `400`（事务外，第 11.3 节）→ 自移除超管 `400` → 非超管且 `hadSuper || willHaveSuper` `403` → 最后 ACTIVE 超管 `400`」。事务回调用可辨识联合 `{ ok: false as const, statusCode, message } | { ok: true as const, ... }` 返回失败，回调外先 `if (!result.ok) return reply.code(result.statusCode).send(...)` 再 `writeAudit`——**任何 4xx/5xx 失败路径严禁写审计**（零新增 `audit_logs`），状态与 `tokenVersion` 保持不变。
- 成功审计 `detail` 定位字段（第 8.4 节与第 11.3 节 `detail` 的纯增量补充，`action` 均沿用既有编码、不新增 `AUDIT_ACTION_LABELS` 键）：
  - `user.disable` / `user.enable`：`detail: { phone: updated.phone, status }`（`status` 为新状态 `'DISABLED'`/`'ACTIVE'`）。
  - `user.roles.update`：`detail: { phone, beforeRoleCodes, roleCodes }`（`beforeRoleCodes` 为锁内改前角色码数组，`roleCodes` 为本次目标角色码数组）。
  - 自停/自剥超管保护、跨账号停用/启用测试超管（旧 token 立即 401、停用态密码登录 403 `'账号已被停用，请联系管理员'` 且不累计登录失败限流）均受 E2E 与单测双重覆盖。
### 12.3 四类 DELETE 原子删除、404/400 语义、定位审计与前端内联报错（对第 8.4 节的补充）
- 四个删除端点统一改为「**直接执行删除并捕获 Prisma 错误码，成功提交后才写审计**」，严禁「先 `findUnique` 不存在返回 200 `{ok:true}`」或「不存在也写删除审计」的假成功行为：
  - `DELETE /admin/categories/:id`（`category:manage`）：保留删前 `navSite.count` 非空预检（`count > 0` → `400` `'分栏下还有 N 个网址，请先移走或删除后再删分栏'`）；直接 `navCategory.delete({ where: { id } })`，catch `P2025` → `404 { message: '分栏不存在' }`；catch `P2003`（预检后并发挂入网址的外键竞态）→ 重新 `count` 并返回 `400`（有值带最新数量、为 0 或兜底带通用「分栏下还有网址，请先移走或删除后再删分栏」文案），其它错误 `throw`。成功后写 `category.delete`，`detail: { name: deleted.name, code: deleted.code }`。
  - `DELETE /admin/sites/:id`（`site:manage`）：直接 `navSite.delete`，catch `P2025` → `404 { message: '网址不存在' }`；成功后写 `site.delete`，`detail: { name: deleted.name, url: deleted.url }`。
  - `DELETE /admin/content/articles/:id` 与 `DELETE /admin/content/courses/:id`（`src/modules/content/routes.ts`，`content:manage`）：直接 `article.delete` / `course.delete`，catch `P2025` → 分别 `404` `'文章不存在'` / `'课程不存在'`（非 `P2025` `throw`）；成功后分别写 `article.delete`（`detail: { title: deleted.title }`）与 `course.delete`（`detail: { title: deleted.title }`，以本次 `delete` 返回值为准，替代旧的先 `findUnique` 再 `delete` 两步写法）。
  - 四者共同铁律：`404`/`400` 重复删除或并发竞争失败时**审计零新增**；同一记录并发多次 DELETE 严格恰 `1` 个 `200`、其余全部 `404`，对应 `*.delete` 审计恰好 `1` 条；上述 4 个 `action` 在 `AUDIT_ACTION_LABELS` 中均已有中文标签（「删除分栏」「删除网址」「删除文章」「删除课程」），无需新增键。
- 前端 `src/pages/adminPanels.tsx` `ContentPanel` 文章与课程的「删除」按钮 `onClick` **必须 `try/catch` 包裹 `apiRequest(DELETE)` 与列表刷新**：先 `setError(''); setNotice('')`，成功 `await loadArticles()` / `await loadCourses()`，失败 `catch (e) { setError(e instanceof Error ? e.message : '删除失败') }`，经 `<Msg>` 渲染 `.yd-alert.yd-alert--error` 内联展示后端 `message`（如 `'文章不存在'`），严禁裸 `await` 产生未捕获 Promise rejection / `pageerror`，且失败时已加载的行不凭空消失（角色、分栏、网址删除函数既有 `try/catch + setError` 保持不变）。

### 12.4 自助重置密码与注册短信两阶段核销及停用门禁（对第 10.1 节的细化，保留错码 `attempts` 独立提交）
- 第 10.1 节「验证码正确原子认领、错码 `attempts` 严格 ≤5、核销后作废同 `phone+scene` 其它未消费码」全部继续有效；为实现「后续业务失败绝不吞码，而错码扣次必须立即落库」，将原单一 `verifySmsCode` 拆为**两阶段**（`src/modules/auth/routes.ts`）：
  1. 阶段一 `checkSmsCodeForConsumption(prisma, jwtSecret, phone, scene, code)`（**在业务 `$transaction` 外**执行）：`findFirst` 最新未消费码（`orderBy: [{ createdAt: 'desc' }, { id: 'desc' }]`），不存在/过期 400 `'验证码不存在或已过期'`，`attempts >= 5` 429；错码执行条件 `updateMany`（`id + consumedAt: null + attempts: { lt: 5 }`）`attempts` 自增并**立即独立提交**，`inc.count !== 1` 返回 429、否则返回 400 `'验证码不正确'`；对码只返回 `record.id` 不标 `consumedAt`。
  2. 阶段二 `consumeSmsCode(tx, recordId, phone, scene)`（**在业务 `$transaction` 内**第一步执行）：条件 `updateMany({ where: { id: recordId, consumedAt: null, attempts: { lt: 5 } }, data: { consumedAt: new Date() } })`，`count !== 1` 抛 `400` `'验证码已被使用或已失效，请重新获取'` 回滚整个事务；随后作废同 `phone + scene` 其它未消费码。并发同码提交仍严格恰 `1` 个成功。
- 自助重置密码 `POST /auth/reset-password` 固定执行顺序：`resetBody.parse` → `user.findUnique`（不存在 `400` `'该手机号尚未注册'`）→ **`user.status !== 'ACTIVE'` 直接返回 `403 { message: '账号已被停用，请联系管理员' }`**（在 `hashPassword` 与任何短信查询/核销**之前**判定，停用态请求既不消耗也不增加验证码 `attempts`，`tokenVersion` 不变，启用后原未过期验证码仍可正常重置）→ `hashPassword` → 阶段一错码/对码校验 → `$transaction` 内 `consumeSmsCode` + **条件更新** `tx.user.updateMany({ where: { id: user.id, status: 'ACTIVE' }, data: { passwordHash, tokenVersion: { increment: 1 } } })`：`count !== 1`（校验通过后、写库前被并发停用的 TOCTOU 窗口）抛 `403` 触发事务回滚，**连同本次验证码消费一并回滚**，绝不停用账号改密成功或白扣验证码 → 事务提交后才 `writeAudit('user.password.reset', detail: { via: 'sms' })`（失败路径零审计）。
- 注册 `POST /auth/register` 固定执行顺序：`registerBody.parse` → 已注册 `409` → **在核销验证码之前先查 `role.findUnique({ where: { code: 'USER' } })`**，缺失直接抛 `500` `'默认角色未初始化'`（此时未触碰验证码，`consumedAt` 保持 `null`，补回默认角色后同一验证码可立即注册成功）→ `hashPassword` → 阶段一校验 → `$transaction` 内 `consumeSmsCode` + `user.create`（含 `USER` 角色关联）+ `user.update(lastLoginAt)`（`P2002` catch 返回 `409` 由事务回滚保证不吞码）→ 提交后写 `user.register` 审计并签发 token。

### 12.5 PGlite 单会话并发测试纪律（`src/modules/admin/r5-consistency.test.ts` 第 4、5 项）
- 本地测试库 PGlite 是单会话嵌入式引擎，不能靠「多开 `PrismaClient` + 真实 `FOR UPDATE` 行锁互斥 + `pg_stat_activity` 查等待」模拟生产多连接行锁（多 PrismaClient 连 PGlite socket 还会放大 `s0` prepared statement 命名空间冲突风险，见第 7 节）。验证「路由确实先取咨询锁再读计数，且临界区互斥」的标准做法：
  - 保持被测路由使用**同一个 `prisma` 实例**，仅用 `new Proxy(prisma, { get(target, prop, receiver) { if (prop === '$transaction') return customTx; return Reflect.get(target, prop, receiver) } })` 覆写 `$transaction`，并把 `prisma: prismaProxy` 传给独立的 `buildApp({ ..., prisma: prismaProxy, ... })` 实例注入路由（**严禁直接改全局共享 `app.prisma` 污染同文件其它用例**）。
  - `customTx` 内自建 `fakeTx`：拦截 `$queryRaw`，仅当 SQL 文本包含 `'pg_advisory_xact_lock'` 时获取进程内 promise 链互斥锁（未加锁直接执行业务的代码会在双到屏障处超时失败，从而证明锁是前置条件）；`user.count` 先读真实 DB 计数再等待**两方代际屏障（generation barrier）**让并发两路都抵达后再放行，使无锁实现必然双双读到旧值而失败、有锁实现严格串行得到 `[200, 400]`。
  - **严禁用 `vi.spyOn(prisma, '$transaction').mockImplementation(...)` 后 `mockRestore()` 搭配 `Proxy`**（`mockRestore` 会把原属性写回目标对象，破坏 `Proxy` 的 get 拦截或残留包装，引发后续用例 `$transaction is not a function` / `undefined`）；测试结束只需关闭该专用 `buildApp` 实例并 `await prisma.$disconnect()`（按测试文件既有生命周期清理测试数据）。

### 12.6 E2E 断言数更新为 76 项与第 54–63 项线上清理白名单门禁（对第 7、8.5、9.4、10.4、11.4 节数字与清理口径的更新）
- 正式 `npm run test:e2e`（`scripts/e2e-portal.mjs`）现行标准升级为 **76 项运行时业务+UI 断言、14 项表计数**（静态 `assert(` 调用点 **74** 处，其中「后台开通测试账号」在循环内执行 3 次：`74 - 1 + 3 = 76`；`grep -c "assert("` 含 `function assert(` 定义为 **75**）。第 7 节「43」、第 8.5 节「51」、第 9.4 节「59」、第 10.4 节「62」、第 11.4 节「66」自本节起统一按 **76 项**执行（各节原文保留不改）；表计数仍为 **14** 项（`smsCodes` 仍不在 `tableCounts` 内）。截图仍为 **`01`–`07` 共 7 张**不变。
- 新增 **第 54–63 项**运行时断言统一放在 `await snap(adminPage, '07-submission-review-state.png', true)` **之后**、`const au1 = await mustApi('/admin/audit-logs?page=1&pageSize=20', { token: adminToken })` 与 `auditTotalBeforeReads` **之前**（原第 54–66 项运行时顺延为第 64–76 项），确保所有写审计步骤都在「审计查询与翻页筛选本身不写入新审计」基线计数之前完成：
  - **第 54–56 项（角色定义与 `tokenVersion` 解耦）**：新建自定义角色 `r5RoleCode = \`${ROLE_PFX}R5LIVE\`.slice(0, 32)`（`permissionCodes: ['content:manage']`，`isSystem:false` 且命中 `E2E_ROLE_PFX` 由 guard 清理），创建 `phoneAt(29)` 用户并挂该角色、登录得 `r5Token`；改名 `PUT /roles/:id` → 200 且原 `r5Token` `/auth/me` 200、受保护 `GET /admin/content/articles` 200；清空 `permissionCodes: []` → 原 token `/auth/me` 仍 200（实时权限减少）但受保护接口 **403 非 401**；恢复 `['content:manage']` → 原 token 不重新登录即恢复 200。
  - **第 57–59 项（超管保护、跨账号启停与并发角色调整）**：创建 `phoneAt(30)`、`phoneAt(31)` 两个测试超管（`roleIds:[superRoleId]`），登录 `phoneAt(30)` 得 `token30`。第 57 项：`token30` 自停 400 `'不能停用当前登录的管理员账号'`、自剥超管 `roleIds:[]` 400 `'不能移除自己的超级管理员角色'`，`keyword=user30Id` 审计 `total` 前后不变且账号仍 `ACTIVE` 含超管、`token30` `/auth/me` 200。第 58 项：用 `adminToken` 停用 `user30` → 200、`token30` `/auth/me` 立即 **401**、停用态密码登录 **403**（不触发登录失败限流计数），重新启用 → 200，且 `user.disable`/`user.enable` 审计 `detail` 含 `phone` 与对应 `status`。第 59 项：对 `user31` 并发 3 路 `PUT roles` 全部 200 无 500、超管角色保留，`user.roles.update` 审计 3 条且 `detail` 含 `phone`/`beforeRoleCodes`/`roleCodes`（3 路并发非互斥全成功，专验真实 PostgreSQL 咨询锁 SQL 可用且无 `P2010`）。`phoneAt(29/30/31)` 与既有 `1–3, 10–15, 20–23, 25–28` 不冲突，均命中 `E2E_PHONE_PFX`。
  - **第 60–62 项（DELETE 404 零审计与真实删除定位审计）**：用 4 个 `` `r5-missing-${randomBytes(8).toString('hex')}` `` 随机不存在 ID 分别 DELETE 分栏/网址/文章/课程 → 全部 `404` 且全表审计 `total` 严格零增长。第 61 项：用 **`r5Token`（`phoneAt(29)` 非超管测试角色用户）** 创建带 `tags: [TAG]` 的 `delArt` 与标题带 `COURSE_TITLE_PFX` 的 `delCourse`（201），再用 **`r5Token`** 删除 → 各 200，各落恰 1 条 `actorId = user29.id` 且 `detail.title` 与原标题一致的 `article.delete`/`course.delete` 审计。第 62 项：对已删两 ID 再次 DELETE → 均 404，删除审计仍各仅 1 条。
  - **第 63 项（前端文章删除 404 内联报错 UI 断言）**：用 `r5Token` 创建留存至清理阶段的 `uiArt`（`tags: [TAG]`、`DRAFT` 状态），`openAdminTab(adminPage, '学习/资讯/视频发布', true)` 切到发布面板；用 `adminPage.route('**/v1/admin/content/articles/' + uiArtId)` **仅拦截 `request.method() === 'DELETE'`** 并 `route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: '文章不存在' }) })`（其它方法 `route.continue()`，拦截计数 `uiIntercepted`），在 `try/finally` 中 `unroute` 防路由泄漏污染后续用例。点击该行「删除」后断言：`uiIntercepted === 1`、页面出现 `.yd-alert--error` 且文本含 `'文章不存在'`、该行 `uiArtRow.count()` 仍为 `1`、`pageErrors.length` 与点击前完全相等（无未捕获 rejection/`pageerror`）。
- **guard `targetIds` 收集时机与线上零孤儿铁律（必须遵守，否则 `leftoverNewAudits` 非零导致 E2E 假失败）**：
  - `scripts/e2e-db-guard.mjs` 清理审计的条件为 `actorId in userIds` **或** `targetId in targetIds`（且 `id notIn snapshot.auditIds`）；而 `targetIds` 只从**清理时刻数据库里仍然存在的行**（本轮前缀/tag 命中的用户、角色、套餐、文章、课程、投稿等，以及删用户前先收集的 `submissionIds`）收集 id。若用 `adminToken`（`actorId` 不在 `userIds`）去调 API **真实删除**某测试文章/课程/角色，该实体行已消失、`targetId` 不会进入 `targetIds`，这条由超管产生的删除审计就会既不被 `actorId` 命中也不被 `targetId` 命中而**残留为孤儿审计**！
  - 因此线上/本地正式 E2E 必须遵守：①凡要真实调 API 删除的测试内容（第 61 项文章/课程），其创建者/删除操作者必须用**测试用户 token（`r5Token`，`actorId ∈ userIds`）**，靠 `actorId` 分支清走审计；②**严禁在 E2E 中调用 `DELETE /admin/roles/:id`**——自定义测试角色必须留到 guard 按 `code` 前缀（`E2E_ROLE_PFX`）与 `isSystem: false` 统一清理；③线上仍**严禁创建 `navCategory` 或 `origin: 'ADMIN'` 的 `navSite`**，分栏与网址 DELETE 在线只打不存在的 `r5-missing-` 随机 ID（404 零写入零审计）；④第 63 项 UI 测试的 `uiArt` 因 `page.route` 拦截未真实删除、清理时仍在库中（带 `TAG` 标签），天然进入 `targetIds` 并由 guard 正常删除，不得为了让其进 `targetIds` 而撤掉拦截真删。
  - 其余全局门禁不变：正式验收禁用 `E2E_KEEP_DATA=1`；所有测试密码与超管凭据只经 env/运行内存传递，**严禁写入 `RULES.md`、`EVIDENCE.md`、截图说明或 git 跟踪文件**；线上 E2E 后必须复核全量快照 `diffs: []`、`audit_logs` id 集合与 `role_permissions` 行集合与部署前完全一致、原超管公网密码登录 200，并实跑 `backup-db.sh` 与 `healthcheck.sh`。
