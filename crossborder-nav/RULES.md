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
