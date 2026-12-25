import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const serverDir = path.resolve(__dirname, '..')
const guardSource = fs.readFileSync(path.join(__dirname, 'e2e-db-guard.mjs'), 'utf8')

const BASE_URL = (process.env.E2E_BASE_URL || 'http://127.0.0.1:8789/nav/').replace(/\/?$/, '/')
const BASE_ORIGIN = new URL(BASE_URL).origin
const BASE_PATH = new URL(BASE_URL).pathname
const API_BASE = (process.env.E2E_API || `${BASE_ORIGIN}/nav-api/v1`).replace(/\/$/, '')
const HEALTH_URL = process.env.E2E_HEALTH_URL || (API_BASE.includes('/nav-api/') ? `${BASE_ORIGIN}/nav-api/health` : API_BASE.replace(/\/api\/v1$/, '/health'))

const isLocal = ['127.0.0.1', 'localhost', '::1'].includes(new URL(BASE_URL).hostname)
if (!isLocal && process.env.E2E_ALLOW_REMOTE !== '1') {
  throw new Error(`目标 ${BASE_URL} 非本机地址：对远程/生产跑 E2E 必须显式设置 E2E_ALLOW_REMOTE=1`)
}

const ADMIN_PHONE = process.env.E2E_ADMIN_PHONE || (isLocal ? '13800000001' : '')
const ADMIN_PASS = process.env.E2E_ADMIN_PASS || (isLocal ? 'Admin12345!' : '')
if (!ADMIN_PHONE || !ADMIN_PASS) throw new Error('必须提供 E2E_ADMIN_PHONE 与 E2E_ADMIN_PASS（非本机环境禁止默认密码）')

const PHONE_PFX = process.env.E2E_PHONE_PFX || '13900001'
if (!/^1\d{7}$/.test(PHONE_PFX)) throw new Error('E2E_PHONE_PFX 须为 1 开头的 8 位数字（脚本在其后补 3 位序号组成 11 位手机号）')
const CODE_PFX = process.env.E2E_CODE_PFX || 'e2e_'
if (!/^[a-z][a-z0-9_]{0,20}$/.test(CODE_PFX)) throw new Error('E2E_CODE_PFX 须匹配 /^[a-z][a-z0-9_]{0,20}$/')
const ROLE_PFX = process.env.E2E_ROLE_PFX || 'E2E_'
if (!/^[A-Z][A-Z0-9_]{0,20}$/.test(ROLE_PFX)) throw new Error('E2E_ROLE_PFX 须匹配 /^[A-Z][A-Z0-9_]{0,20}$/')
const TAG = process.env.E2E_TAG || 'E2E验收'
if (TAG.length < 2 || TAG.length > 60) throw new Error('E2E_TAG 长度须为 2–60')
const COURSE_TITLE_PFX = process.env.E2E_COURSE_PFX || `${TAG}课程`
const guardConfig = { phonePfx: PHONE_PFX, codePfx: CODE_PFX, rolePfx: ROLE_PFX, tag: TAG, courseTitlePfx: COURSE_TITLE_PFX }

const KEEP_DATA = process.env.E2E_KEEP_DATA === '1'
const SHOT_DIR = process.env.E2E_SHOT_DIR || ''
const CHROME_PATH = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const SSH_HOST = process.env.E2E_SSH_HOST || ''
const SSH_DIR = process.env.E2E_SSH_DIR || '/opt/crossborder-nav-server'
const SSH_ENV_FILE = process.env.E2E_SSH_ENV_FILE || '/etc/crossborder-nav-server.env'

if (!isLocal && !SSH_HOST) throw new Error('非本机 E2E 必须设置 E2E_SSH_HOST 以便测试后自动清理回基线')

const phoneAt = (n) => `${PHONE_PFX}${String(n).padStart(3, '0')}`
const planCode = (s) => {
  const c = `${CODE_PFX}${s}`
  if (!/^[a-z][a-z0-9_]{1,30}$/.test(c)) throw new Error(`生成的套餐编码不合规：${c}`)
  return c
}
const roleCode = `${ROLE_PFX}NOAUDIT`.slice(0, 32)
const PREMIUM_SECRET = `PREM_${randomBytes(8).toString('hex')}_机密正文`
const LESSON_SECRET = `LESSON_${randomBytes(8).toString('hex')}_机密讲义`
const FREE_SECRET = `FREE_${randomBytes(8).toString('hex')}_公开正文`
const USER_PASSWORD = 'E2eTestPass!2026'

let passCount = 0
function assert(cond, name, detail = '') {
  if (!cond) throw new Error(`断言失败 #${passCount + 1}：${name}${detail ? ` —— ${String(detail).slice(0, 400)}` : ''}`)
  passCount++
  console.log(`[PASS ${passCount}] ${name}`)
}

async function waitFor(cond, timeoutMs = 20000, label = '条件', intervalMs = 150) {
  const start = Date.now()
  let lastErr = ''
  while (Date.now() - start < timeoutMs) {
    try {
      if (await cond()) return
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e)
    }
    await new Promise((r) => setTimeout(r, intervalMs))
  }
  throw new Error(`等待超时：${label}${lastErr ? `（${lastErr}）` : ''}`)
}

async function api(p, { method = 'GET', token = '', body } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${API_BASE}${p}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let data = {}
  try { data = JSON.parse(text) } catch { data = { raw: text } }
  return { status: res.status, data }
}

async function mustApi(p, opts = {}, expected = [200]) {
  const exp = Array.isArray(expected) ? expected : [expected]
  const r = await api(p, opts)
  if (!exp.includes(r.status)) throw new Error(`API ${opts.method || 'GET'} ${p} 期望 ${exp.join('/')}，实得 ${r.status}：${JSON.stringify(r.data).slice(0, 300)}`)
  return r.data
}

let cachedLocalDbUrl = ''
function findListeningPortsOfPid(pid, excludePort) {
  const r = spawnSync('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN', '-a', '-p', String(pid)], { encoding: 'utf8' })
  const ports = new Set()
  for (const line of (r.stdout || '').split('\n')) {
    const m = line.match(/TCP\s+\S+:(\d+)\s+\(LISTEN\)/)
    if (m && Number(m[1]) !== excludePort) ports.add(Number(m[1]))
  }
  return [...ports]
}

function resolveLocalDatabaseUrl() {
  if (process.env.E2E_DATABASE_URL) return process.env.E2E_DATABASE_URL
  if (cachedLocalDbUrl) return cachedLocalDbUrl
  let pid = process.env.E2E_DEV_PID || ''
  if (!pid) {
    const r = spawnSync('lsof', ['-nP', '-iTCP:8790', '-sTCP:LISTEN', '-t'], { encoding: 'utf8' })
    pid = (r.stdout || '').trim().split('\n')[0] || ''
  }
  if (!pid) throw new Error('未找到本地后端进程 PID；请设置 E2E_DATABASE_URL 或 E2E_DEV_PID 或 E2E_SSH_HOST')
  const candidates = findListeningPortsOfPid(pid, 8790)
  if (!candidates.length) throw new Error(`PID ${pid} 下未找到 PGlite socket 监听端口；请显式设置 E2E_DATABASE_URL`)
  // pgbouncer=true 关闭命名 prepared statement 缓存，避免与 dev-local 后端进程在 PGlite 内冲突（42P05 s0）
  cachedLocalDbUrl = `postgresql://postgres:postgres@127.0.0.1:${candidates[0]}/postgres?connection_limit=1&pgbouncer=true`
  return cachedLocalDbUrl
}

function runGuard(payload) {
  const b64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64')
  let res
  if (SSH_HOST) {
    const remoteCmd = `cd ${SSH_DIR} && set -a && . ${SSH_ENV_FILE} && set +a && E2E_GUARD_PAYLOAD_B64='${b64}' node --input-type=module`
    res = spawnSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', SSH_HOST, remoteCmd], {
      input: guardSource, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 180000,
    })
  } else {
    const dbUrl = resolveLocalDatabaseUrl()
    res = spawnSync(process.execPath, ['--input-type=module'], {
      cwd: serverDir,
      env: { ...process.env, DATABASE_URL: dbUrl, E2E_GUARD_PAYLOAD_B64: b64 },
      input: guardSource, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, timeout: 180000,
    })
  }
  if (res.error) throw new Error(`执行 guard 失败：${res.error.message}`)
  const line = (res.stdout || '').split('\n').find((l) => l.startsWith('E2E_GUARD_JSON:'))
  if (res.status !== 0 || !line) {
    throw new Error(`guard(${payload.mode}) 退出码 ${res.status}：${(res.stderr || res.stdout || '').slice(-800)}`)
  }
  return JSON.parse(line.slice('E2E_GUARD_JSON:'.length))
}

const pageErrors = []
const CHROME_ARGS = [
  '--no-sandbox',
  '--no-proxy-server',
  '--disable-blink-features=AutomationControlled',
  '--test-type',
  '--disable-features=SafeBrowsing,HttpsUpgrades,AutomaticHttps,AutomaticHttpsUpdates,HttpsFirstModeV2,HttpsFirstModeV2ForBalancedUserSettings,HttpsFirstBalancedMode',
]

async function makeAuthedContext(browser, token, viewport = { width: 1440, height: 1100 }) {
  const ctx = await browser.newContext({ viewport, locale: 'zh-CN' })
  if (token) {
    await ctx.addInitScript((t) => {
      localStorage.setItem('nav_auth_token', t)
      localStorage.setItem('nav_last_login_phone', '')
    }, token)
  }
  return ctx
}

function watchPage(page) {
  page.setDefaultTimeout(25000)
  page.on('pageerror', (e) => pageErrors.push(`${page.url()} :: ${e.message}`))
  return page
}

async function uiLogin(page, phone, password) {
  await page.goto(`${BASE_URL}login/`, { waitUntil: 'domcontentloaded' })
  const phoneInput = page.locator('input[placeholder="请输入 11 位手机号"]')
  await phoneInput.waitFor({ state: 'visible' })
  await phoneInput.fill(phone)
  await page.locator('input[type="password"]').fill(password)
  const [resp] = await Promise.all([
    page.waitForResponse((r) => r.url().includes('/v1/auth/login') && r.request().method() === 'POST'),
    page.locator('form.yd-form').getByRole('button', { name: '登录', exact: true }).click(),
  ])
  if (resp.status() !== 200) throw new Error(`UI 登录失败 ${resp.status()}：${await resp.text()}`)
  await page.waitForFunction(() => !!localStorage.getItem('nav_auth_token'))
}

async function openAdminTab(page, label, forceRemount = false) {
  const btn = page.locator('.yd-admin-menu', { hasText: label })
  await btn.waitFor({ state: 'visible' })
  const active = await btn.evaluate((el) => el.classList.contains('is-active'))
  if (!active || forceRemount) await btn.click()
}

async function snap(page, name, keepScroll = false) {
  if (!SHOT_DIR) return
  fs.mkdirSync(SHOT_DIR, { recursive: true })
  if (!keepScroll) await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {})
  await page.waitForTimeout(400)
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: false })
}

async function setLabelCheckbox(container, textPart, want) {
  const label = container.locator('label.yd-check').filter({ hasText: textPart }).first()
  await label.waitFor({ state: 'visible' })
  const cb = label.locator('input[type="checkbox"]')
  if ((await cb.isChecked()) !== want) await cb.click()
}

async function main() {
  const started = Date.now()
  console.log(`[E2E] 目标 BASE_URL=${BASE_URL} API_BASE=${API_BASE} KEEP_DATA=${KEEP_DATA ? 1 : 0}`)
  const healthRes = await fetch(HEALTH_URL).then(async (r) => ({ status: r.status, body: await r.json().catch(() => ({})) }))
  assert(healthRes.status === 200 && healthRes.body?.ok === true, '后端 /health 健康检查返回 ok:true')

  const preClean = runGuard({ mode: 'clean', config: guardConfig })
  console.log(`[E2E] 开跑前按测试前缀预清理残留：removed=${JSON.stringify(preClean.removed)}`)
  const snapRes = runGuard({ mode: 'snapshot' })
  const baseline = snapRes.snapshot
  assert(Array.isArray(baseline.auditIds), '开跑前成功取得基线快照（auditIds + 14 项表计数）', JSON.stringify(baseline.counts))

  let browser = null
  let mainError = null
  try {
    const adminLogin = await api('/auth/login', { method: 'POST', body: { phone: ADMIN_PHONE, password: ADMIN_PASS } })
    assert(adminLogin.status === 200 && !!adminLogin.data.token, '管理员 API 密码登录成功返回 token', adminLogin.status)
    assert(!JSON.stringify(adminLogin.data).includes('passwordHash'), '登录响应不包含 passwordHash')
    const adminToken = adminLogin.data.token

    const roleRes = await mustApi('/admin/roles', {
      method: 'POST', token: adminToken,
      body: { code: roleCode, name: `${TAG}仅用户管理`, description: 'E2E 无 audit:view 权限角色', permissionCodes: ['user:manage'] },
    }, 201)
    const noAuditRoleId = roleRes.role.id

    const userIds = {}
    for (const [key, phone, roleIds] of [
      ['courseBuyer', phoneAt(1), []],
      ['learnBuyer', phoneAt(2), []],
      ['noAudit', phoneAt(3), [noAuditRoleId]],
    ]) {
      const u = await mustApi('/admin/users', {
        method: 'POST', token: adminToken,
        body: { phone, password: USER_PASSWORD, nickname: `${TAG}${key}`, roleIds },
      }, 201)
      assert(!u.user.passwordHash && u.user.id, `后台开通测试账号 ${key} 成功且不返回 passwordHash`)
      userIds[key] = u.user.id
    }
    for (let i = 10; i < 16; i++) {
      await mustApi('/admin/users', {
        method: 'POST', token: adminToken,
        body: { phone: phoneAt(i), password: USER_PASSWORD, nickname: `${TAG}审计样本${i}`, roleIds: [] },
      }, 201)
    }

    const courseTitle = `${COURSE_TITLE_PFX}单科权益`
    const courseRes = await mustApi('/admin/content/courses', {
      method: 'POST', token: adminToken,
      body: {
        title: courseTitle, summary: `${TAG}付费课程`, level: '进阶', category: '平台运营',
        isFree: false, priceCents: 19900, status: 'PUBLISHED', sort: 0,
        lessons: [
          { title: '试看导论', videoUrl: 'https://example.com/e2e-intro.mp4', isFree: true, content: '试看讲义公开', durationSec: 60, sort: 0 },
          { title: '付费正课', videoUrl: 'https://example.com/e2e-paid.mp4', isFree: false, content: LESSON_SECRET, durationSec: 600, sort: 1 },
        ],
      },
    }, 201)
    const courseId = courseRes.course.id

    const guestCourse = await mustApi(`/public/courses/${courseId}`)
    const guestPaidLesson = guestCourse.course.lessons.find((l) => !l.isFree)
    assert(
      guestCourse.course.unlocked === false && guestPaidLesson && guestPaidLesson.videoUrl === '' && guestPaidLesson.content === ''
      && !JSON.stringify(guestCourse).includes(LESSON_SECRET),
      '访客访问付费课时同时清空 videoUrl 与讲义 content（零泄漏）',
    )

    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: process.env.E2E_HEADLESS !== '0', args: CHROME_ARGS })
    const adminCtx = await makeAuthedContext(browser, '')
    const adminPage = watchPage(await adminCtx.newPage())
    await adminPage.setViewportSize({ width: 1440, height: 1360 })
    await uiLogin(adminPage, ADMIN_PHONE, ADMIN_PASS)
    await adminPage.goto(`${BASE_URL}login/`, { waitUntil: 'domcontentloaded' })
    await waitFor(async () => (await adminPage.locator('input[placeholder="请输入 11 位手机号"]').inputValue()) === ADMIN_PHONE, 8000, '登录框预填上次手机号')
    assert(true, '管理员 UI 登录成功且登录框记忆预填上次手机号')

    await adminPage.goto(`${BASE_URL}admin/`, { waitUntil: 'domcontentloaded' })
    await openAdminTab(adminPage, '套餐与订单')

    async function uiCreatePlan({ code, name, priceYuan, days, featureLabel }) {
      const form = adminPage.locator('form.yd-form-grid').filter({ hasText: '套餐编码' })
      await form.locator('input[placeholder="vip_month"]').fill(code)
      await form.locator('input[placeholder="月度会员"]').fill(name)
      await form.locator('input[type="number"][min="0"]').fill(String(priceYuan))
      await form.locator('input[type="number"][min="1"]').fill(String(days))
      await setLabelCheckbox(form, '全站付费内容通看', featureLabel === 'all_access')
      if (featureLabel !== 'all_access') await setLabelCheckbox(form, featureLabel, true)
      const [resp] = await Promise.all([
        adminPage.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/admin/billing/plans'), { timeout: 15000 }),
        form.getByRole('button', { name: '创建套餐', exact: true }).click(),
      ])
      if (!resp.ok()) throw new Error(`UI 创建套餐 ${name} 失败：HTTP ${resp.status()} ${await resp.text()}`)
      await waitFor(async () => await adminPage.locator('.yd-alert--ok', { hasText: '套餐已创建并上架' }).count() >= 1, 10000, `套餐 ${name} 成功提示`)
    }

    const planLearnCode = planCode('learn')
    const planCourseCode = planCode('course')
    const planVipCode = planCode('vip')
    const planLearnName = `${TAG}精品月卡`
    const planCourseName = `${TAG}单科套餐`
    const planVipName = `${TAG}全站通看VIP`

    await uiCreatePlan({ code: planLearnCode, name: planLearnName, priceYuan: '99', days: 30, featureLabel: '学习网精品专栏阅读权限' })
    await uiCreatePlan({ code: planCourseCode, name: planCourseName, priceYuan: '199', days: 30, featureLabel: `课程解锁：${courseTitle}` })
    await mustApi('/admin/billing/plans', {
      method: 'POST', token: adminToken,
      body: { code: planVipCode, name: planVipName, description: '', priceCents: 29900, currency: 'CNY', durationDays: 30, features: ['all_access'], active: true, sort: 99 },
    }, 201)
    const badFeature = await api('/admin/billing/plans', {
      method: 'POST', token: adminToken,
      body: { code: planCode('bad'), name: `${TAG}非法权益套餐`, priceCents: 100, durationDays: 30, features: ['bogus:feature'], active: true },
    })
    const adminPlans = await mustApi('/admin/billing/plans', { token: adminToken })
    const planLearn = adminPlans.plans.find((p) => p.code === planLearnCode)
    const planCourse = adminPlans.plans.find((p) => p.code === planCourseCode)
    const planVip = adminPlans.plans.find((p) => p.code === planVipCode)
    assert(
      planLearn?.features?.join() === 'learn:premium' && planCourse?.features?.join() === `course:${courseId}`
      && planVip?.features?.join() === 'all_access' && badFeature.status === 400,
      '后台套餐创建（UI+API）权益保存正确，非白名单权益编码被 400 拒绝',
    )

    await openAdminTab(adminPage, '学习/资讯/视频发布')
    const articleForm = adminPage.locator('form.yd-form-grid').filter({ hasText: '设为精品专栏' })

    async function fillArticleForm({ title, summary, content, premium }) {
      await articleForm.locator('label.yd-field').filter({ hasText: '栏目' }).locator('select').selectOption('LEARN')
      await articleForm.locator('label.yd-field').filter({ hasText: '状态' }).locator('select').selectOption('PUBLISHED')
      await articleForm.locator('label.yd-field').filter({ hasText: '标题' }).locator('input').fill(title)
      await articleForm.locator('label.yd-field').filter({ hasText: '摘要' }).locator('input').fill(summary)
      await articleForm.locator('textarea.yd-textarea').fill(content)
      await articleForm.locator('label.yd-field').filter({ hasText: '标签' }).locator('input').fill(TAG)
      await setLabelCheckbox(articleForm, '设为精品专栏', premium)
    }

    const premiumTitle = `${TAG}精品主文`
    await fillArticleForm({ title: premiumTitle, summary: `${TAG}精品摘要`, content: `机密精品正文${PREMIUM_SECRET}`, premium: true })
    const [pubResp1] = await Promise.all([
      adminPage.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/admin/content/articles'), { timeout: 15000 }),
      articleForm.getByRole('button', { name: '提交发布', exact: true }).click(),
    ])
    if (!pubResp1.ok()) throw new Error(`精品文章发布失败：HTTP ${pubResp1.status()} ${await pubResp1.text()}`)

    const premiumRow = adminPage.locator('table.yd-table tbody tr').filter({ hasText: premiumTitle })
    await premiumRow.getByRole('button', { name: '编辑', exact: true }).click()
    await waitFor(async () => {
      const cb = articleForm.locator('label.yd-check').filter({ hasText: '设为精品专栏' }).locator('input[type="checkbox"]')
      return await cb.isChecked()
    }, 8000, '编辑回填精品勾选')
    await snap(adminPage, '01-admin-premium-article.png')
    await articleForm.getByRole('button', { name: '取消编辑', exact: true }).click()
    assert(true, '后台 UI 发布精品专栏文章且编辑回填 isPremium=true')

    const freeTitle = `${TAG}免费公开课笔记`
    await fillArticleForm({ title: freeTitle, summary: `${TAG}免费摘要`, content: `免费正文${FREE_SECRET}`, premium: false })
    const [pubResp2] = await Promise.all([
      adminPage.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/admin/content/articles'), { timeout: 15000 }),
      articleForm.getByRole('button', { name: '提交发布', exact: true }).click(),
    ])
    if (!pubResp2.ok()) throw new Error(`免费文章发布失败：HTTP ${pubResp2.status()} ${await pubResp2.text()}`)

    const pubList = await mustApi(`/public/articles?category=LEARN&keyword=${encodeURIComponent(TAG)}&pageSize=50`)
    const premiumItem = pubList.items.find((i) => i.title === premiumTitle)
    const freeItem = pubList.items.find((i) => i.title === freeTitle)
    assert(!!premiumItem && !!freeItem && premiumItem.isPremium === true && freeItem.isPremium === false && !('contentHtml' in premiumItem), '公开列表返回 isPremium 标识且不携带正文 contentHtml', JSON.stringify({ total: pubList?.total, matched: (pubList?.items || []).map((i) => ({ title: i.title, isPremium: i.isPremium, hasContentHtml: 'contentHtml' in i })) }))
    const premiumId = premiumItem.id
    const freeId = freeItem.id

    const pgIds = []
    for (let i = 1; i <= 14; i++) {
      const created = await mustApi('/admin/content/articles', {
        method: 'POST', token: adminToken,
        body: {
          category: 'LEARN', title: `${TAG}分页${String(i).padStart(2, '0')}`, summary: `${TAG}分页摘要`,
          contentHtml: '<p>分页正文</p>', tags: [TAG], isFeatured: false, isPremium: false, status: 'PUBLISHED', sort: 77,
        },
      }, 201)
      pgIds.push(created.article.id)
    }
    const tieIso = new Date(Date.now() - 3600_000).toISOString()
    const tieRes = runGuard({ mode: 'tie-articles', articleIds: pgIds, publishedAt: tieIso, sort: 77 })
    assert(tieRes.updated === 14, '14 篇分页样本 publishedAt 与 sort 已全部对齐为同分（实测 id 兜底排序）')

    const pgUrl = (p) => `/public/articles?category=LEARN&keyword=${encodeURIComponent(`${TAG}分页`)}&page=${p}&pageSize=12`
    const p1a = await mustApi(pgUrl(1))
    const p2a = await mustApi(pgUrl(2))
    const p1b = await mustApi(pgUrl(1))
    const p2b = await mustApi(pgUrl(2))
    const ids1 = p1a.items.map((i) => i.id)
    const ids2 = p2a.items.map((i) => i.id)
    assert(
      p1a.total === 14 && p2a.total === 14 && ids1.length === 12 && ids2.length === 2
      && new Set([...ids1, ...ids2]).size === 14 && ids1.every((id) => pgIds.includes(id)),
      '公开文章分页接口 14 篇同分严格切分为 12+2、跨页零交集零遗漏',
    )
    assert(ids1.join() === p1b.items.map((i) => i.id).join() && ids2.join() === p2b.items.map((i) => i.id).join(), '同分分页重复查询顺序稳定不漂移')

    const guestCtx = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: 'zh-CN' })
    const guestPage = watchPage(await guestCtx.newPage())
    await guestPage.goto(`${BASE_URL}learn/`, { waitUntil: 'domcontentloaded' })
    await guestPage.locator('.yd-toolbar input.yd-search-inline').fill(`${TAG}分页`)
    await waitFor(async () => (await guestPage.locator('.yd-article-card').count()) === 12 && (await guestPage.locator('.yd-pager').innerText()).includes('第 1 / 2 页'), 15000, '前台学习网第 1 页 12 张卡片')
    const uiPage1Titles = await guestPage.locator('.yd-article-title').allInnerTexts()
    await guestPage.locator('.yd-pager').getByRole('button', { name: '2', exact: true }).click()
    await waitFor(async () => (await guestPage.locator('.yd-article-card').count()) === 2 && (await guestPage.locator('.yd-pager').innerText()).includes('第 2 / 2 页'), 15000, '前台学习网第 2 页 2 张卡片')
    const uiPage2Titles = await guestPage.locator('.yd-article-title').allInnerTexts()
    assert(uiPage1Titles.length === 12 && uiPage2Titles.length === 2 && uiPage1Titles.every((t) => !uiPage2Titles.includes(t)) && uiPage1Titles.every((t) => t.startsWith(`${TAG}分页`)), '前台 UI 点击页码 2 展示 2 篇且与第 1 页零重复')

    await guestPage.locator('.yd-toolbar input.yd-search-inline').fill(premiumTitle)
    await waitFor(async () => (await guestPage.locator('.yd-article-card').count()) === 1, 15000, '搜索定位精品文章卡片')
    const badgeCount = await guestPage.locator('.yd-article-card').first().locator('.yd-badge', { hasText: '精品专栏' }).count()
    assert(badgeCount === 1, '精品文章卡片展示且仅展示 1 个「精品专栏」徽标')

    const guestDetail = await api(`/public/articles/${premiumId}`)
    assert(guestDetail.data.article.unlocked === false && guestDetail.data.article.contentHtml === '' && !JSON.stringify(guestDetail.data).includes(PREMIUM_SECRET), '访客调精品详情接口 contentHtml 为空且 unlocked=false')
    await guestPage.goto(`${BASE_URL}article/${premiumId}`, { waitUntil: 'domcontentloaded' })
    await guestPage.locator('.yd-premium-lock').waitFor({ state: 'visible' })
    assert(
      (await guestPage.locator('.yd-rich-text').count()) === 0
      && (await guestPage.getByRole('button', { name: '查看会员套餐', exact: true }).count()) === 1
      && (await guestPage.getByRole('button', { name: '登录已购账号', exact: true }).count()) === 1
      && !(await guestPage.content()).includes(PREMIUM_SECRET),
      '访客打开精品详情页仅见锁定引导卡与双按钮，DOM 零正文泄漏',
    )
    await guestPage.locator('.yd-premium-lock').getByRole('button', { name: '查看会员套餐', exact: true }).click()
    await waitFor(() => new URL(guestPage.url()).pathname === `${BASE_PATH}pricing/`, 8000, '点击「查看会员套餐」跳转定价页')
    assert(true, '锁定卡「查看会员套餐」正确跳转套餐页')

    await guestPage.goto(`${BASE_URL}article/${freeId}`, { waitUntil: 'domcontentloaded' })
    await guestPage.locator('.yd-rich-text').waitFor({ state: 'visible' })
    assert((await guestPage.locator('.yd-rich-text').innerText()).includes(FREE_SECRET) && (await guestPage.locator('.yd-premium-lock').count()) === 0, '免费文章访客可直接阅读全文')

    const courseBuyerToken = (await mustApi('/auth/login', { method: 'POST', body: { phone: phoneAt(1), password: USER_PASSWORD } })).token
    const cbOrder = await mustApi('/orders', { method: 'POST', token: courseBuyerToken, body: { planId: planCourse.id } }, 201)
    await mustApi(`/admin/billing/orders/${cbOrder.order.id}/mark-paid`, { method: 'POST', token: adminToken, body: { transactionRef: `TX-COURSE-${Date.now()}-${randomBytes(3).toString('hex')}` } })
    const cbPremium = await mustApi(`/public/articles/${premiumId}`, { token: courseBuyerToken })
    assert(cbPremium.article.unlocked === false && cbPremium.article.contentHtml === '', '单科 course:<id> 权益不能解锁精品专栏')
    const cbCourse = await mustApi(`/public/courses/${courseId}`, { token: courseBuyerToken })
    assert(cbCourse.course.unlocked === true && cbCourse.course.lessons.some((l) => !l.isFree && l.content.includes(LESSON_SECRET) && l.videoUrl !== ''), '单科 course:<id> 权益正确解锁本课程付费课时与讲义')

    const cbOrder2 = await mustApi('/orders', { method: 'POST', token: courseBuyerToken, body: { planId: planCourse.id } }, 201)
    const dupOrder = await api('/orders', { method: 'POST', token: courseBuyerToken, body: { planId: planCourse.id } })
    assert(dupOrder.status === 409 && String(dupOrder.data.message || '').includes('待支付'), '同用户同套餐已有待支付订单重复下单返回 409 而非 401')
    await mustApi(`/orders/${cbOrder2.order.id}/cancel`, { method: 'POST', token: courseBuyerToken })
    assert(true, '买家可取消待支付订单')

    const buyer2Ctx = await makeAuthedContext(browser, '')
    const buyer2Page = watchPage(await buyer2Ctx.newPage())
    await uiLogin(buyer2Page, phoneAt(2), USER_PASSWORD)
    await buyer2Page.goto(`${BASE_URL}pricing/`, { waitUntil: 'domcontentloaded' })
    const planCard = buyer2Page.locator('.yd-plan-card').filter({ hasText: planLearnName })
    await planCard.getByRole('button', { name: '立即下单开通', exact: true }).click()
    await waitFor(async () => {
      const rows = await buyer2Page.locator('table.yd-table tbody tr').filter({ hasText: planLearnName }).allInnerTexts()
      return rows.some((t) => t.includes('待确认收款'))
    }, 15000, '我的订单出现待确认收款订单')
    const b2OrdersBefore = await mustApi('/orders/mine?page=1&pageSize=10', { token: await buyer2Page.evaluate(() => localStorage.getItem('nav_auth_token')) })
    const learnOrderId = b2OrdersBefore.orders[0].id
    const learnOrderNo = b2OrdersBefore.orders[0].orderNo
    const unpaidDetail = await mustApi(`/public/articles/${premiumId}`, { token: await buyer2Page.evaluate(() => localStorage.getItem('nav_auth_token')) })
    await buyer2Page.goto(`${BASE_URL}article/${premiumId}`, { waitUntil: 'domcontentloaded' })
    await buyer2Page.locator('.yd-premium-lock').waitFor({ state: 'visible' })
    assert(unpaidDetail.article.unlocked === false && (await buyer2Page.locator('.yd-rich-text').count()) === 0, '精品套餐下单后未确认收款仍保持锁定（API 与 UI 一致）')

    await adminPage.goto(`${BASE_URL}admin/`, { waitUntil: 'domcontentloaded' })
    await openAdminTab(adminPage, '套餐与订单')
    const orderSearch = adminPage.locator('input[placeholder="搜索订单号 / 手机号 / 昵称"]')
    await orderSearch.fill(phoneAt(2))
    const payRow = adminPage.locator('.yd-orders-table tbody tr').filter({ hasText: learnOrderNo })
    await payRow.waitFor({ state: 'visible' })
    await payRow.getByRole('button', { name: '确认收款', exact: true }).click()
    const payModal = adminPage.locator('.yd-modal-card[role="dialog"]')
    await payModal.waitFor({ state: 'visible' })
    await payModal.locator('input[placeholder*="转账单号"]').fill(`TX-LEARN-${Date.now()}-${randomBytes(3).toString('hex')}`)
    await payModal.getByRole('button', { name: '确认已收款并开通', exact: true }).click()
    await payModal.waitFor({ state: 'detached' })
    await waitFor(async () => await adminPage.locator('.yd-alert--ok', { hasText: '已确认收款' }).count() >= 1, 10000, '收款成功提示')
    assert(true, '管理员 UI 弹窗确认收款并发放权益成功')

    await buyer2Page.goto(`${BASE_URL}article/${premiumId}`, { waitUntil: 'domcontentloaded' })
    await buyer2Page.locator('.yd-rich-text').waitFor({ state: 'visible' })
    const unlockedText = await buyer2Page.locator('.yd-rich-text').innerText()
    assert(unlockedText.includes(PREMIUM_SECRET) && (await buyer2Page.locator('.yd-premium-lock').count()) === 0 && (await buyer2Page.locator('.yd-badge', { hasText: '已解锁全文' }).count()) === 1, '确认收款后会员前台立即解锁精品全文并显示已解锁徽标')
    await snap(buyer2Page, '02-premium-unlocked.png')

    await waitFor(async () => {
      await payRow.waitFor({ state: 'visible' })
      return await payRow.getByRole('button', { name: '退款登记', exact: true }).count() === 1
    }, 15000, '订单状态刷新为已支付出现退款按钮')
    await payRow.getByRole('button', { name: '退款登记', exact: true }).click()
    const refundModal = adminPage.locator('.yd-modal-card[role="dialog"]')
    await refundModal.waitFor({ state: 'visible' })
    await refundModal.locator('input[placeholder*="协商退款"]').fill(`${TAG}验收测试退款`)
    await refundModal.getByRole('button', { name: '确认已退款并扣减权益', exact: true }).click()
    await refundModal.waitFor({ state: 'detached' })
    await waitFor(async () => await adminPage.locator('.yd-alert--ok', { hasText: '已登记退款' }).count() >= 1, 10000, '退款成功提示')
    assert(true, '管理员 UI 弹窗登记退款成功')

    await buyer2Page.goto(`${BASE_URL}article/${premiumId}`, { waitUntil: 'domcontentloaded' })
    await buyer2Page.locator('.yd-premium-lock').waitFor({ state: 'visible' })
    const buyer2TokenNow = await buyer2Page.evaluate(() => localStorage.getItem('nav_auth_token'))
    const afterRefundDetail = await mustApi(`/public/articles/${premiumId}`, { token: buyer2TokenNow })
    const afterRefundEnt = await mustApi('/entitlements/mine', { token: buyer2TokenNow })
    const lpEnt = afterRefundEnt.entitlements.find((e) => e.featureCode === 'learn:premium')
    assert(afterRefundDetail.article.unlocked === false && afterRefundDetail.article.contentHtml === '' && (!lpEnt || lpEnt.status !== 'ACTIVE') && !(await buyer2Page.content()).includes(PREMIUM_SECRET), '退款登记后权益收回、精品文章重新锁定且讲义/正文零残留')

    const vipOrder = await mustApi('/orders', { method: 'POST', token: buyer2TokenNow, body: { planId: planVip.id } }, 201)
    await mustApi(`/admin/billing/orders/${vipOrder.order.id}/mark-paid`, { method: 'POST', token: adminToken, body: { transactionRef: `TX-VIP-${Date.now()}-${randomBytes(3).toString('hex')}` } })
    await buyer2Page.goto(`${BASE_URL}article/${premiumId}`, { waitUntil: 'domcontentloaded' })
    await buyer2Page.locator('.yd-rich-text').waitFor({ state: 'visible' })
    const vipCourse = await mustApi(`/public/courses/${courseId}`, { token: buyer2TokenNow })
    assert((await buyer2Page.locator('.yd-rich-text').innerText()).includes(PREMIUM_SECRET) && vipCourse.course.unlocked === true, 'all_access 全站通看权益同时解锁精品专栏与付费课程')

    const buyer2Audit = await api('/admin/audit-logs', { token: buyer2TokenNow })
    assert(buyer2Audit.status === 403, '普通会员无 audit:view 权限访问审计接口返回 403')

    // ---------- 安全与可靠性加固验收：防垂直越权 / 401 会话同步 / 投稿防刷与查重 / 关键审计 ----------
    const allRolesRes = await mustApi('/admin/roles', { token: adminToken })
    const superRoleId = allRolesRes.roles.find((r) => r.code === 'SUPER_ADMIN')?.id
    if (!superRoleId) throw new Error('未找到 SUPER_ADMIN 角色 id')
    const targetSuperPhone = phoneAt(20)
    const targetSuperUser = await mustApi('/admin/users', {
      method: 'POST', token: adminToken,
      body: { phone: targetSuperPhone, password: USER_PASSWORD, nickname: `${TAG}一次性测试超管`, roleIds: [superRoleId] },
    }, 201)
    const targetSuperId = targetSuperUser.user.id
    const noAuditLogin = await mustApi('/auth/login', { method: 'POST', body: { phone: phoneAt(3), password: USER_PASSWORD } })
    const noToken = noAuditLogin.token
    const noH = { token: noToken }

    const esc1 = await api(`/admin/users/${userIds.noAudit}/roles`, { ...noH, method: 'PUT', body: { roleIds: [noAuditRoleId, superRoleId] } })
    const esc2 = await api('/admin/users', { ...noH, method: 'POST', body: { phone: phoneAt(22), password: USER_PASSWORD, roleIds: [superRoleId] } })
    const esc3 = await api(`/admin/users/${targetSuperId}/reset-password`, { ...noH, method: 'POST', body: { newPassword: 'HijackPass!999' } })
    const esc4 = await api(`/admin/users/${targetSuperId}/status`, { ...noH, method: 'PATCH', body: { status: 'DISABLED' } })
    const esc5 = await api(`/admin/users/${targetSuperId}/roles`, { ...noH, method: 'PUT', body: { roleIds: [noAuditRoleId] } })
    const noMeAfterEsc = await api('/auth/me', { token: noToken })
    const targetSuperRelogin = await api('/auth/login', { method: 'POST', body: { phone: targetSuperPhone, password: USER_PASSWORD } })
    const phantomLogin = await api('/auth/login', { method: 'POST', body: { phone: phoneAt(22), password: USER_PASSWORD } })
    assert(
      [esc1, esc2, esc3, esc4, esc5].every((r) => r.status === 403)
      && noMeAfterEsc.status === 200 && !noMeAfterEsc.data.user.roles.includes('SUPER_ADMIN')
      && targetSuperRelogin.status === 200 && targetSuperRelogin.data.user.roles.includes('SUPER_ADMIN') && targetSuperRelogin.data.user.status === 'ACTIVE'
      && phantomLogin.status === 401,
      '非超管 user:manage 操作员自提权/建超管/重置超管密码/停用超管/剥超管角色 5 路越权全部 403 且无副作用',
      JSON.stringify([esc1.status, esc2.status, esc3.status, esc4.status, esc5.status]),
    )

    const noAuditSecCtx = await makeAuthedContext(browser, '')
    const noAuditSecPage = watchPage(await noAuditSecCtx.newPage())
    await noAuditSecPage.setViewportSize({ width: 1440, height: 1360 })
    await noAuditSecPage.route('**/v1/admin/roles*', (route) => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        roles: [
          { id: noAuditRoleId, code: `${ROLE_PFX}NOAUDIT`, name: '仅用户管理测试角色', description: '', isSystem: false, userCount: 1, permissions: ['user:manage'] },
          { id: superRoleId, code: 'SUPER_ADMIN', name: '超级管理员', description: '', isSystem: true, userCount: 1, permissions: [] },
        ],
      }),
    }))
    await uiLogin(noAuditSecPage, phoneAt(3), USER_PASSWORD)
    await noAuditSecPage.goto(`${BASE_URL}admin/`, { waitUntil: 'domcontentloaded' })
    await openAdminTab(noAuditSecPage, '用户管理')
    await noAuditSecPage.locator('table.yd-table tbody tr').first().waitFor({ state: 'visible' })
    await noAuditSecPage.locator('input[placeholder="搜索手机号 / 昵称"]').fill(targetSuperPhone)
    await Promise.all([
      noAuditSecPage.waitForResponse((r) => r.url().includes('/admin/users') && r.request().method() === 'GET' && r.status() === 200),
      noAuditSecPage.locator('.yd-toolbar button', { hasText: '查询' }).click(),
    ])
    const superRow = noAuditSecPage.locator('table.yd-table tbody tr').filter({ hasText: targetSuperPhone })
    await superRow.waitFor({ state: 'visible' })
    await noAuditSecPage.locator('button.yd-btn--solid', { hasText: '手工开通账号' }).click()
    await noAuditSecPage.locator('.yd-create-user-panel').waitFor({ state: 'visible' })
    const rowBtnsDisabled = await Promise.all([
      superRow.getByRole('button', { name: '保存角色', exact: true }).isDisabled(),
      superRow.getByRole('button', { name: '重置密码', exact: true }).isDisabled(),
      superRow.getByRole('button', { name: '停用', exact: true }).isDisabled(),
    ])
    const rowSuperCbDisabled = await superRow.locator('label.yd-check', { hasText: '超级管理员' }).locator('input').isDisabled()
    const createSuperCb = noAuditSecPage.locator('.yd-create-user-panel label.yd-check', { hasText: '超级管理员' }).locator('input')
    const createNormalCb = noAuditSecPage.locator('.yd-create-user-panel label.yd-check', { hasText: '仅用户管理测试角色' }).locator('input')
    const createLockOk = (await createSuperCb.isDisabled()) && !(await createNormalCb.isDisabled())
    await snap(noAuditSecPage, '04-admin-non-super-locked.png')
    assert(rowBtnsDisabled.every(Boolean) && rowSuperCbDisabled && createLockOk, '非超管 user:manage 界面锁定超管行的保存角色/重置密码/停用及超管角色勾选，新建面板禁勾超管但普通角色可选')

    await noAuditSecPage.locator('button.yd-btn', { hasText: '收起开通表单' }).click()
    await mustApi(`/admin/users/${userIds.noAudit}/roles`, {
      method: 'PUT', token: adminToken, body: { roleIds: [noAuditRoleId] },
    })
    await noAuditSecPage.locator('input[placeholder="搜索手机号 / 昵称"]').fill('138')
    const [unauthResp] = await Promise.all([
      noAuditSecPage.waitForResponse((r) => r.url().includes('/admin/users') && r.status() === 401),
      noAuditSecPage.locator('.yd-toolbar button', { hasText: '查询' }).click(),
    ])
    if (unauthResp.status() !== 401) throw new Error('预期触发 401 的响应未返回 401')
    await noAuditSecPage.locator('.yd-login-gate').waitFor({ state: 'visible' })
    await noAuditSecPage.locator('header a', { hasText: '登录 / 注册' }).waitFor({ state: 'visible' })
    const after401 = {
      token: await noAuditSecPage.evaluate(() => localStorage.getItem('nav_auth_token')),
      adminNavCount: await noAuditSecPage.locator('.yd-subnav-link--admin').count(),
      gateText: await noAuditSecPage.locator('.yd-login-gate').innerText(),
    }
    await snap(noAuditSecPage, '05-admin-401-session-synced.png')
    assert(
      after401.token === null && after401.adminNavCount === 0 && after401.gateText.includes('请先登录管理员账号'),
      'tokenVersion 失效触发 401 后前端同步登出：清 token、顶栏回到「登录 / 注册」并隐藏后台入口、显示登录引导',
      JSON.stringify(after401),
    )
    await noAuditSecCtx.close()

    const navBefore = await mustApi('/public/nav')
    const pubCats = navBefore.categories.filter((c) => Array.isArray(c.sites))
    if (pubCats.length < 2) throw new Error('公开导航可用启用分栏不足 2 个，无法执行跨栏投稿断言')
    const cat1 = pubCats[0]
    const cat2 = pubCats[1]
    const subUrl = `https://sub-${randomBytes(4).toString('hex')}.example.com`
    const subA = await mustApi('/submissions', {
      method: 'POST', token: courseBuyerToken,
      body: { categoryId: cat1.id, name: `${TAG}投稿站点A`, url: subUrl, desc: 'E2E 投稿测试' },
    }, 201)
    const subIdA = subA.submission.id
    const dupSub = await api('/submissions', {
      method: 'POST', token: courseBuyerToken,
      body: { categoryId: cat1.id, name: `${TAG}投稿站点A换名`, url: subUrl },
    })
    const subCross = await mustApi('/submissions', {
      method: 'POST', token: courseBuyerToken,
      body: { categoryId: cat2.id, name: `${TAG}投稿跨栏`, url: subUrl },
    }, 201)
    await mustApi(`/admin/submissions/${subIdA}/review`, {
      method: 'POST', token: adminToken, body: { decision: 'APPROVED', reviewNote: `${TAG}验收通过` },
    })
    const navAfter = await mustApi('/public/nav')
    const cat1After = navAfter.categories.find((c) => c.id === cat1.id)
    assert(
      dupSub.status === 409 && subCross.submission?.id
      && cat1After && cat1After.sites.some((s) => s.id === subIdA),
      '投稿首次 201、同分栏同 URL 换名 409、跨分栏同 URL 允许，审核通过后公网导航立即可见',
      `dupStatus=${dupSub.status}`,
    )
    const subAudits = await mustApi('/admin/audit-logs?action=submission.create&page=1&pageSize=50', { token: adminToken })
    assert(subAudits.logs.some((l) => l.targetId === subIdA), '投稿成功写入 submission.create 审计且可按 action 精确检索')

    const limitUser = await mustApi('/admin/users', {
      method: 'POST', token: adminToken,
      body: { phone: phoneAt(21), password: USER_PASSWORD, nickname: `${TAG}限流测试号`, roleIds: [] },
    }, 201)
    userIds.submissionLimiter = limitUser.user.id
    const limitToken = (await mustApi('/auth/login', { method: 'POST', body: { phone: phoneAt(21), password: USER_PASSWORD } })).token
    let allTenCreated = true
    for (let i = 0; i < 10; i++) {
      const r = await api('/submissions', {
        method: 'POST', token: limitToken,
        body: { categoryId: cat1.id, name: `${TAG}限流样本${i}`, url: `https://limit-${randomBytes(4).toString('hex')}.example.com` },
      })
      if (r.status !== 201) allTenCreated = false
    }
    const eleventh = await api('/submissions', {
      method: 'POST', token: limitToken,
      body: { categoryId: cat1.id, name: `${TAG}限流第11次`, url: `https://limit-${randomBytes(4).toString('hex')}.example.com` },
    })
    assert(allTenCreated && eleventh.status === 429 && eleventh.data.retryAfterSec > 0, '投稿频率限制：每用户 10 次成功投稿后第 11 次返回 429 并带 retryAfterSec', JSON.stringify({ allTenCreated, status: eleventh.status }))

    await mustApi(`/admin/content/courses/${courseId}`, {
      method: 'PATCH', token: adminToken, body: { summary: `${TAG}课程已更新` },
    })
    const cuAudits = await mustApi('/admin/audit-logs?action=course.update&page=1&pageSize=20', { token: adminToken })
    assert(cuAudits.logs.some((l) => l.targetId === courseId), '课程更新写入 course.update 审计并可按 action 检索')

    // ---------- 令牌吊销封堵 / order.cancel 审计与可读 detail / 排序 id 兜底验收（全部写审计在本段完成，位于 auditTotalBeforeReads 之前） ----------
    const coursePageRes = await mustApi('/public/courses?page=2&pageSize=5')
    const courseDetailOrder = await mustApi(`/public/courses/${courseId}`)
    assert(
      coursePageRes.page === 2 && coursePageRes.pageSize === 5 && coursePageRes.total >= 1
      && courseDetailOrder.course.lessons.every((l, idx, arr) => idx === 0 || arr[idx - 1].sort <= l.sort),
      '/public/courses 返回 page/pageSize 增量字段，公开课程课时按 sort 升序返回',
    )

    const revokePhone = phoneAt(23)
    const revokeBuyer = await mustApi('/admin/users', {
      method: 'POST', token: adminToken,
      body: { phone: revokePhone, password: USER_PASSWORD, nickname: `${TAG}吊销令牌买家`, roleIds: [] },
    }, 201)
    const revokeBuyerId = revokeBuyer.user.id
    const revokeToken1 = (await mustApi('/auth/login', { method: 'POST', body: { phone: revokePhone, password: USER_PASSWORD } })).token
    const revokeOrder = await mustApi('/orders', { method: 'POST', token: revokeToken1, body: { planId: planVip.id } }, 201)
    await mustApi(`/admin/billing/orders/${revokeOrder.order.id}/mark-paid`, {
      method: 'POST', token: adminToken, body: { transactionRef: `TX-REVOKE-${Date.now()}-${randomBytes(3).toString('hex')}` },
    })
    const preRevokeArt = await mustApi(`/public/articles/${premiumId}`, { token: revokeToken1 })
    const preRevokeCourse = await mustApi(`/public/courses/${courseId}`, { token: revokeToken1 })
    if (preRevokeArt.article.unlocked !== true || preRevokeCourse.course.unlocked !== true) {
      throw new Error('前置条件失败：改密前买家旧 token 未能正常解锁精品文章与付费课程')
    }

    const REVOKE_NEW_PASS = 'E2eRevokeNew!2026'
    const changedPw = await mustApi('/auth/change-password', {
      method: 'POST', token: revokeToken1, body: { oldPassword: USER_PASSWORD, newPassword: REVOKE_NEW_PASS },
    })
    const revokeToken2 = changedPw.token
    const oldTokenProtected = await api('/orders/mine', { token: revokeToken1 })
    const freshTokenArt = await mustApi(`/public/articles/${premiumId}`, { token: revokeToken2 })
    const oldTokenArt = await api(`/public/articles/${premiumId}`, { token: revokeToken1 })
    const oldTokenCourse = await api(`/public/courses/${courseId}`, { token: revokeToken1 })
    const oldPaidLesson = oldTokenCourse.data?.course?.lessons?.find((l) => !l.isFree)
    assert(
      oldTokenProtected.status === 401 && revokeToken2 && revokeToken2 !== revokeToken1
      && freshTokenArt.article.unlocked === true && freshTokenArt.article.contentHtml.includes(PREMIUM_SECRET)
      && oldTokenArt.status === 200 && oldTokenArt.data.article.unlocked === false && oldTokenArt.data.article.contentHtml === ''
      && !JSON.stringify(oldTokenArt.data).includes(PREMIUM_SECRET)
      && oldTokenCourse.status === 200 && oldTokenCourse.data.course.unlocked === false
      && oldPaidLesson && oldPaidLesson.unlocked === false && oldPaidLesson.videoUrl === '' && oldPaidLesson.content === ''
      && !JSON.stringify(oldTokenCourse.data).includes(LESSON_SECRET) && !JSON.stringify(oldTokenCourse.data).includes('e2e-paid.mp4'),
      '买家改密后旧 token 受保护接口 401，公开精品/付费课程详情按游客锁定（新 token 仍解锁，正文/视频/讲义零泄漏且不返 401）',
      JSON.stringify({ protectedStatus: oldTokenProtected.status, artStatus: oldTokenArt.status, unlocked: oldTokenArt.data?.article?.unlocked }),
    )

    const revokedCtx = await makeAuthedContext(browser, revokeToken1)
    const revokedPage = watchPage(await revokedCtx.newPage())
    await revokedPage.goto(`${BASE_URL}article/${premiumId}`, { waitUntil: 'domcontentloaded' })
    await revokedPage.locator('.yd-premium-lock').waitFor({ state: 'visible' })
    await waitFor(async () => (await revokedPage.evaluate(() => localStorage.getItem('nav_auth_token'))) === null, 10000, '失效 token 被 401 会话同步清理')
    const revokedDom = await revokedPage.content()
    await snap(revokedPage, '06-revoked-token-locked.png')
    assert(
      (await revokedPage.locator('.yd-rich-text').count()) === 0 && !revokedDom.includes(PREMIUM_SECRET),
      '浏览器携带已吊销旧 token 打开精品详情页仅显示锁定卡、正文零泄漏，失效会话被同步登出',
    )
    await revokedCtx.close()

    const cbFreshToken = (await mustApi('/auth/login', { method: 'POST', body: { phone: phoneAt(1), password: USER_PASSWORD } })).token
    const cancelOrderRes = await mustApi('/orders', { method: 'POST', token: cbFreshToken, body: { planId: planVip.id } }, 201)
    const cancelOrderId = cancelOrderRes.order.id
    const cancelOrderNo = cancelOrderRes.order.orderNo
    const cancel1 = await api(`/orders/${cancelOrderId}/cancel`, { method: 'POST', token: cbFreshToken })
    const cancel2 = await api(`/orders/${cancelOrderId}/cancel`, { method: 'POST', token: cbFreshToken })
    const cancelByOther = await api(`/orders/${cancelOrderId}/cancel`, { method: 'POST', token: limitToken })
    const cancelAuditsRes = await mustApi('/admin/audit-logs?action=order.cancel&page=1&pageSize=50', { token: adminToken })
    const myCancelAudits = cancelAuditsRes.logs.filter((l) => l.targetId === cancelOrderId)
    assert(
      cancel1.status === 200 && cancel2.status === 400 && cancelByOther.status === 404
      && myCancelAudits.length === 1 && myCancelAudits[0].actor?.id === userIds.courseBuyer
      && myCancelAudits[0].detail?.orderNo === cancelOrderNo && myCancelAudits[0].detail?.planName === planVipName
      && myCancelAudits[0].detail?.via === 'user' && !JSON.stringify(myCancelAudits[0].detail).includes('passwordHash'),
      '买家取消订单仅原子成功写 1 条 order.cancel 审计（重复取消 400/他人取消 404 不写），detail 含 orderNo/planName',
      JSON.stringify({ cancel1: cancel1.status, cancel2: cancel2.status, other: cancelByOther.status, auditCount: myCancelAudits.length, sample: myCancelAudits[0] }),
    )

    const auditDetailPhone = phoneAt(25)
    const auditDetailUser = await mustApi('/admin/users', {
      method: 'POST', token: adminToken,
      body: { phone: auditDetailPhone, password: USER_PASSWORD, nickname: `${TAG}审计详情样本`, roleIds: [] },
    }, 201)
    const auditDetailUid = auditDetailUser.user.id
    await mustApi(`/admin/users/${auditDetailUid}/status`, { method: 'PATCH', token: adminToken, body: { status: 'DISABLED' } })
    await mustApi(`/admin/users/${auditDetailUid}/status`, { method: 'PATCH', token: adminToken, body: { status: 'ACTIVE' } })
    await mustApi(`/admin/users/${auditDetailUid}/roles`, { method: 'PUT', token: adminToken, body: { roleIds: [noAuditRoleId] } })
    const ADMIN_RESET_PASS = 'AdminRevoke!2026'
    await mustApi(`/admin/users/${revokeBuyerId}/reset-password`, {
      method: 'POST', token: adminToken, body: { newPassword: ADMIN_RESET_PASS },
    })
    const afterAdminResetCourse = await mustApi(`/public/courses/${courseId}`, { token: revokeToken2 })
    const disAudits = await mustApi('/admin/audit-logs?action=user.disable&page=1&pageSize=50', { token: adminToken })
    const roleUpdAudits = await mustApi('/admin/audit-logs?action=user.roles.update&page=1&pageSize=50', { token: adminToken })
    const resetAudits = await mustApi('/admin/audit-logs?action=user.password.reset&page=1&pageSize=50', { token: adminToken })
    const disMatch = disAudits.logs.find((l) => l.targetId === auditDetailUid)
    const roleMatch = roleUpdAudits.logs.find((l) => l.targetId === auditDetailUid && l.detail?.beforeRoleCodes)
    const resetMatch = resetAudits.logs.find((l) => l.targetId === revokeBuyerId && l.detail?.via === 'admin')
    assert(
      afterAdminResetCourse.course.unlocked === false
      && disMatch?.detail?.phone === auditDetailPhone && disMatch?.detail?.status === 'DISABLED'
      && roleMatch?.detail?.phone === auditDetailPhone && roleMatch?.detail?.beforeRoleCodes?.includes('USER')
      && roleMatch?.detail?.roleCodes?.includes(roleCode)
      && resetMatch?.detail?.phone === revokePhone && !JSON.stringify(resetMatch.detail).includes(ADMIN_RESET_PASS),
      '停启/调角色/后台重置密码审计 detail 含手机号、前后角色码与 via=admin，后台重置后新 token 同步失去课程解锁',
      JSON.stringify({ dis: disMatch?.detail, role: roleMatch?.detail, reset: resetMatch?.detail, courseUnlocked: afterAdminResetCourse.course.unlocked }),
    )

    const traceArtTitle = `${TAG}审计溯源原标题`
    const traceArtNewTitle = `${TAG}审计溯源新标题`
    const traceArt = await mustApi('/admin/content/articles', {
      method: 'POST', token: adminToken,
      body: { category: 'LEARN', title: traceArtTitle, summary: '', contentHtml: '<p>溯源正文</p>', tags: [TAG], isFeatured: false, isPremium: false, status: 'DRAFT' },
    }, 201)
    await mustApi(`/admin/content/articles/${traceArt.article.id}`, {
      method: 'PATCH', token: adminToken, body: { title: traceArtNewTitle },
    })
    const traceCourseTitle = `${COURSE_TITLE_PFX}审计溯源草稿`
    const traceCourse = await mustApi('/admin/content/courses', {
      method: 'POST', token: adminToken,
      body: { title: traceCourseTitle, summary: '', isFree: true, priceCents: 0, status: 'DRAFT', lessons: [] },
    }, 201)
    const artCreateAudits = await mustApi('/admin/audit-logs?action=article.create&page=1&pageSize=50', { token: adminToken })
    const artUpdateAudits = await mustApi('/admin/audit-logs?action=article.update&page=1&pageSize=50', { token: adminToken })
    const courseCreateAudits = await mustApi('/admin/audit-logs?action=course.create&page=1&pageSize=50', { token: adminToken })
    assert(
      artCreateAudits.logs.some((l) => l.targetId === traceArt.article.id && l.detail?.title === traceArtTitle)
      && artUpdateAudits.logs.some((l) => l.targetId === traceArt.article.id && l.detail?.title === traceArtNewTitle)
      && courseCreateAudits.logs.some((l) => l.targetId === traceCourse.course.id && l.detail?.title === traceCourseTitle),
      'article.create/update 与 course.create 审计 detail 携带 title 可按标题直接定位',
    )

    const navSortedCheck = await mustApi('/public/nav')
    const pubPlansCheck = await mustApi('/public/plans')
    const navCatsSorted = navSortedCheck.categories.every((c, i, arr) => {
      const selfOk = i === 0 || arr[i - 1].sort < c.sort || (arr[i - 1].sort === c.sort && arr[i - 1].id < c.id)
      const sitesOk = c.sites.every((s, j, sArr) => j === 0 || sArr[j - 1].sort < s.sort || (sArr[j - 1].sort === s.sort && sArr[j - 1].id < s.id))
      return selfOk && sitesOk
    })
    const plansSorted = pubPlansCheck.plans.every((p, i, arr) => {
      if (i === 0) return true
      const prev = arr[i - 1]
      return prev.sort < p.sort || (prev.sort === p.sort && (prev.priceCents < p.priceCents || (prev.priceCents === p.priceCents && prev.id < p.id)))
    })
    assert(
      navCatsSorted && plansSorted,
      '/public/nav 分栏与栏内网址按 (sort,id) 严格有序，/public/plans 按 (sort,priceCents,id) 严格有序（纯只读断言）',
    )

    const racePhone = phoneAt(26)
    await mustApi('/admin/users', {
      method: 'POST', token: adminToken,
      body: { phone: racePhone, password: USER_PASSWORD, nickname: `${TAG}并发下单号`, roleIds: [] },
    }, 201)
    const raceToken = (await mustApi('/auth/login', { method: 'POST', body: { phone: racePhone, password: USER_PASSWORD } })).token
    const raceOrders = await Promise.all(Array.from({ length: 3 }, () => api('/orders', {
      method: 'POST', token: raceToken, body: { planId: planVip.id },
    })))
    const raceCreated = raceOrders.filter((r) => r.status === 201)
    const raceConflicts = raceOrders.filter((r) => r.status === 409)
    const raceOrderId = raceCreated[0]?.data?.order?.id
    assert(
      raceOrders.length === 3 && raceCreated.length === 1 && raceConflicts.length === 2
      && !!raceOrderId && raceConflicts.every((r) => r.data?.orderId === raceOrderId && String(r.data?.message || '').includes('待支付')),
      '同一用户同一套餐并发 3 笔下单严格只创建 1 笔 PENDING（其余 409 指向同单）',
      raceOrders.map((r) => r.status).join(','),
    )

    const badSourceCreate = await api('/admin/content/articles', {
      method: 'POST', token: adminToken,
      body: { category: 'NEWS', title: `${TAG}非法来源`, contentHtml: '<p>正文</p>', sourceUrl: 'javascript:alert(1)', tags: [TAG] },
    })
    const srcArt = await mustApi('/admin/content/articles', {
      method: 'POST', token: adminToken,
      body: { category: 'NEWS', title: `${TAG}合法原文来源`, summary: '', contentHtml: '<p>来源测试正文</p>', sourceUrl: 'https://example.com/source-ok', tags: [TAG], status: 'PUBLISHED' },
    }, 201)
    const badSourcePatch = await api(`/admin/content/articles/${srcArt.article.id}`, {
      method: 'PATCH', token: adminToken, body: { sourceUrl: 'javascript:alert(2)' },
    })
    const srcPub = await mustApi(`/public/articles/${srcArt.article.id}`)
    assert(
      badSourceCreate.status === 400 && badSourcePatch.status === 400 && srcPub.article.sourceUrl === 'https://example.com/source-ok',
      '文章 sourceUrl 拒绝 javascript: 等非 http(s) 协议且保留合法原文链接',
      `create=${badSourceCreate.status} patch=${badSourcePatch.status}`,
    )

    const sortCourse = await mustApi('/admin/content/courses', {
      method: 'POST', token: adminToken,
      body: {
        title: `${COURSE_TITLE_PFX}零排序`, summary: '', isFree: true, priceCents: 0, status: 'DRAFT',
        lessons: [
          { title: '甲一', videoUrl: 'https://example.com/a1.mp4', isFree: true, sort: 1 },
          { title: '乙零', videoUrl: 'https://example.com/b0.mp4', isFree: true, sort: 0 },
        ],
      },
    }, 201)
    await mustApi(`/admin/content/courses/${sortCourse.course.id}`, {
      method: 'PATCH', token: adminToken, body: { priceCents: 12300, isFree: false, status: 'DRAFT' },
    })
    const sortCourseAudits = await mustApi('/admin/audit-logs?action=course.update&page=1&pageSize=50', { token: adminToken })
    assert(
      sortCourse.course.lessons.map((l) => l.title).join(',') === '乙零,甲一'
      && sortCourse.course.lessons.map((l) => l.sort).join(',') === '0,1'
      && sortCourseAudits.logs.some((l) => l.targetId === sortCourse.course.id && l.detail?.priceCents === 12300 && l.detail?.isFree === false && l.detail?.status === 'DRAFT'),
      '课程课时显式 sort:0 不被吞且不撞唯一键，course.update 审计记录改后价格/收费/状态',
    )

    // ---------- 投稿并发防重 / 审核一次性状态机 / roleIds 去重与角色套餐并发 409（位于 auditTotalBeforeReads 之前） ----------
    const raceUser27 = await mustApi('/admin/users', {
      method: 'POST', token: adminToken,
      body: { phone: phoneAt(27), password: USER_PASSWORD, nickname: `${TAG}并发投稿测试号`, roleIds: [] },
    }, 201)
    const token27 = (await mustApi('/auth/login', { method: 'POST', body: { phone: phoneAt(27), password: USER_PASSWORD } })).token
    const raceUrlA = `https://sub-race-url-${randomBytes(4).toString('hex')}.example.com`
    const raceUrlRs = await Promise.all(
      [0, 1, 2].map((i) => api('/submissions', {
        method: 'POST', token: token27,
        body: { categoryId: cat1.id, name: `${TAG}并发URL${i}-${randomBytes(2).toString('hex')}`, url: raceUrlA },
      })),
    )
    const raceUrlStatuses = raceUrlRs.map((r) => r.status).sort((a, b) => a - b)
    const raceUrlWinner = raceUrlRs.find((r) => r.status === 201)?.data?.submission
    const raceSubId = raceUrlWinner?.id || ''
    const raceSubName = raceUrlWinner?.name || ''

    const sameName = `${TAG}并发同名站`
    const raceNameRs = await Promise.all(
      [0, 1, 2].map((i) => api('/submissions', {
        method: 'POST', token: token27,
        body: { categoryId: cat1.id, name: sameName, url: `https://sub-race-name-${i}-${randomBytes(4).toString('hex')}.example.com` },
      })),
    )
    const raceNameStatuses = raceNameRs.map((r) => r.status).sort((a, b) => a - b)
    const pendingSameNameId = raceNameRs.find((r) => r.status === 201)?.data?.submission?.id || ''
    const mine27A = await mustApi('/submissions/mine', { token: token27 })
    const mineUrlRows = (mine27A.submissions || []).filter((s) => s.url === raceUrlA && (s.status === 'PENDING' || s.status === 'APPROVED'))
    const mineNameRows = (mine27A.submissions || []).filter((s) => s.name === sameName)
    assert(
      raceUrlStatuses.join(',') === '201,409,409'
      && raceUrlRs.filter((r) => r.status === 409).every((r) => String(r.data?.message || '').includes('请勿重复投稿'))
      && raceNameStatuses.join(',') === '201,409,409'
      && raceNameRs.filter((r) => r.status === 409).every((r) => String(r.data?.message || '').includes('同名网址'))
      && !!raceSubId && mineUrlRows.length === 1 && mineUrlRows[0].id === raceSubId
      && !!pendingSameNameId && mineNameRows.length === 1 && mineNameRows[0].id === pendingSameNameId && mineNameRows[0].status === 'PENDING',
      '并发投稿防重：同分栏同 URL 不同名与同分栏同名不同 URL 各 3 并发均恰 1 笔 201 + 2 笔 409（文案区分 URL/同名）且库中仅 1 条活跃记录',
      JSON.stringify({ raceUrlStatuses, raceNameStatuses, urlRows: mineUrlRows.length, nameRows: mineNameRows.length }),
    )

    const raceApproveNote = `${TAG}并发通过意见`
    const raceRejectNote = `${TAG}并发驳回意见`
    const reviewPair = await Promise.all([
      api(`/admin/submissions/${raceSubId}/review`, { method: 'POST', token: adminToken, body: { decision: 'APPROVED', reviewNote: raceApproveNote } }),
      api(`/admin/submissions/${raceSubId}/review`, { method: 'POST', token: adminToken, body: { decision: 'REJECTED', reviewNote: raceRejectNote } }),
    ])
    const reviewPairStatuses = reviewPair.map((r) => r.status).sort((a, b) => a - b)
    const reviewOk = reviewPair.find((r) => r.status === 200)
    const reviewConflict = reviewPair.find((r) => r.status === 409)
    const winnerStatus = reviewOk?.data?.submission?.status || ''
    const winnerNote = reviewOk?.data?.submission?.reviewNote || ''
    const thirdReview = await api(`/admin/submissions/${raceSubId}/review`, {
      method: 'POST', token: adminToken,
      body: { decision: winnerStatus === 'APPROVED' ? 'REJECTED' : 'APPROVED', reviewNote: '试图改判覆盖的第三次意见' },
    })
    const mine27B = await mustApi('/submissions/mine', { token: token27 })
    const raceSubAfter = (mine27B.submissions || []).find((s) => s.id === raceSubId)
    const approveAuditRes = await mustApi('/admin/audit-logs?action=submission.approve&page=1&pageSize=50', { token: adminToken })
    const rejectAuditRes = await mustApi('/admin/audit-logs?action=submission.reject&page=1&pageSize=50', { token: adminToken })
    const raceReviewAudits = [...(approveAuditRes.logs || []), ...(rejectAuditRes.logs || [])].filter((l) => l.targetId === raceSubId)
    assert(
      reviewPairStatuses.join(',') === '200,409'
      && String(reviewConflict?.data?.message || '').includes('已审核')
      && thirdReview.status === 409
      && raceSubAfter && raceSubAfter.status === winnerStatus && raceSubAfter.reviewNote === winnerNote
      && (winnerStatus === 'APPROVED' || winnerStatus === 'REJECTED')
      && raceReviewAudits.length === 1
      && raceReviewAudits[0].detail?.name === raceSubName
      && raceReviewAudits[0].detail?.status === winnerStatus
      && raceReviewAudits[0].detail?.reviewNote === winnerNote,
      '投稿审核一次性原子状态机：并发通过与驳回恰 1 个 200 + 1 个 409，重复/改判审核 409 不覆盖原状态与意见，审核审计恰 1 条且含 name/status/reviewNote',
      JSON.stringify({ reviewPairStatuses, thirdStatus: thirdReview.status, auditCount: raceReviewAudits.length, winnerStatus }),
    )

    const dupRoleAssignUser = await mustApi('/admin/users', {
      method: 'POST', token: adminToken,
      body: { phone: phoneAt(28), password: USER_PASSWORD, nickname: `${TAG}角色去重测试号`, roleIds: [noAuditRoleId, noAuditRoleId] },
    }, 201)
    const dupRolePut = await api(`/admin/users/${dupRoleAssignUser.user.id}/roles`, {
      method: 'PUT', token: adminToken, body: { roleIds: [noAuditRoleId, noAuditRoleId] },
    })
    const dupRoleCode = `${ROLE_PFX}R4DUP`.slice(0, 32)
    const roleRaceRs = await Promise.all(
      [0, 1, 2].map(() => api('/admin/roles', {
        method: 'POST', token: adminToken,
        body: { code: dupRoleCode, name: `${TAG}并发同码角色`, description: '', permissionCodes: [] },
      })),
    )
    const roleRaceStatuses = roleRaceRs.map((r) => r.status).sort((a, b) => a - b)
    const r4AllRolesRes = await mustApi('/admin/roles', { token: adminToken })
    const dupRoleRows = (r4AllRolesRes.roles || []).filter((r) => r.code === dupRoleCode)
    const dupRoleId = dupRoleRows[0]?.id || ''
    const roleCreateAudits = await mustApi('/admin/audit-logs?action=role.create&page=1&pageSize=50', { token: adminToken })
    const dupRoleCreateAuditCount = (roleCreateAudits.logs || []).filter((l) => l.targetId === dupRoleId).length
    assert(
      dupRoleAssignUser.user.roles.length === 1 && dupRoleAssignUser.user.roles[0].id === noAuditRoleId
      && dupRolePut.status === 200
      && roleRaceStatuses.join(',') === '201,409,409'
      && roleRaceRs.filter((r) => r.status === 409).every((r) => String(r.data?.message || '').includes('角色编码'))
      && dupRoleRows.length === 1 && dupRoleCreateAuditCount === 1,
      'roleIds 重复传入去重幂等（开通 201 仅 1 角色、调整 200），角色编码并发 3 笔恰 1 个 201 + 2 个 409 且仅 1 行 1 条审计',
      JSON.stringify({ rolesLen: dupRoleAssignUser.user.roles.length, putStatus: dupRolePut.status, roleRaceStatuses, dupRoleRows: dupRoleRows.length }),
    )

    const dupPlanCode = planCode('r4dup')
    const planRaceRs = await Promise.all(
      [0, 1, 2].map(() => api('/admin/billing/plans', {
        method: 'POST', token: adminToken,
        body: { code: dupPlanCode, name: `${TAG}并发套餐`, description: '', priceCents: 1000, durationDays: 30, features: ['all_access'], active: false },
      })),
    )
    const planRaceStatuses = planRaceRs.map((r) => r.status).sort((a, b) => a - b)
    await openAdminTab(adminPage, '用户管理')
    await openAdminTab(adminPage, '投稿审核')
    await adminPage.locator('.yd-toolbar .yd-tab', { hasText: '全部' }).click()
    const cardOf = (name) => adminPage.locator('.yd-admin-body > div > .yd-panel', { hasText: name })
    const reviewedCard = cardOf(raceSubName)
    const pendingCard = cardOf(sameName)
    await reviewedCard.locator('.yd-review-readonly').waitFor({ state: 'visible', timeout: 15000 })
    await pendingCard.getByRole('button', { name: '通过上架', exact: true }).waitFor({ state: 'visible', timeout: 15000 })
    const reviewedApproveBtns = await reviewedCard.getByRole('button', { name: '通过上架', exact: true }).count()
    const reviewedRejectBtns = await reviewedCard.getByRole('button', { name: '驳回', exact: true }).count()
    const reviewedReadonlyText = await reviewedCard.locator('.yd-review-readonly').innerText()
    const pendingApproveBtns = await pendingCard.getByRole('button', { name: '通过上架', exact: true }).count()
    const pendingRejectBtns = await pendingCard.getByRole('button', { name: '驳回', exact: true }).count()

    await reviewedCard.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const reviewedBox = await reviewedCard.boundingBox()
    const pendingBox = await pendingCard.boundingBox()
    const viewportH = await adminPage.evaluate(() => window.innerHeight)
    const bothInViewport = !!(reviewedBox && pendingBox
      && reviewedBox.y >= 0 && reviewedBox.y + reviewedBox.height <= viewportH
      && pendingBox.y >= 0 && pendingBox.y + pendingBox.height <= viewportH)

    assert(
      planRaceStatuses.join(',') === '201,409,409'
      && planRaceRs.filter((r) => r.status === 409).every((r) => String(r.data?.message || '').includes('套餐编码'))
      && reviewedApproveBtns === 0 && reviewedRejectBtns === 0
      && reviewedReadonlyText.includes('不可重复审核') && reviewedReadonlyText.includes(winnerNote)
      && pendingApproveBtns === 1 && pendingRejectBtns === 1
      && bothInViewport,
      '套餐编码并发 3 笔恰 1 个 201 + 2 个 409；ReviewPanel 已审核行只读无审核按钮、待审核行保留按钮且两对比卡同屏可见',
      JSON.stringify({ planRaceStatuses, reviewedApproveBtns, reviewedRejectBtns, pendingApproveBtns, pendingRejectBtns, bothInViewport }),
    )
    await snap(adminPage, '07-submission-review-state.png', true)

    // #54 Round 5：角色定义与 token 解耦、权限实时生效、超管守卫、删除 404 零审计与定位审计、前端删除错误兜底
    const auditsForTarget = async (targetId, action) => {
      const r = await mustApi(`/admin/audit-logs?keyword=${encodeURIComponent(targetId)}&action=${encodeURIComponent(action)}&page=1&pageSize=100`, { token: adminToken })
      return r.logs.filter((l) => l.targetId === targetId)
    }
    const r5RoleCode = `${ROLE_PFX}R5LIVE`.slice(0, 32)
    const r5RoleRes = await mustApi('/admin/roles', {
      method: 'POST', token: adminToken,
      body: { code: r5RoleCode, name: `${TAG}R5实时权限角色`, permissionCodes: ['content:manage'] },
    }, 201)
    const r5RoleId = r5RoleRes.role.id
    const u29Res = await mustApi('/admin/users', {
      method: 'POST', token: adminToken,
      body: { phone: phoneAt(29), password: USER_PASSWORD, nickname: `${TAG}R5权限成员`, roleIds: [r5RoleId] },
    }, 201)
    const u30Res = await mustApi('/admin/users', {
      method: 'POST', token: adminToken,
      body: { phone: phoneAt(30), password: USER_PASSWORD, nickname: `${TAG}R5超管甲`, roleIds: [superRoleId] },
    }, 201)
    const u31Res = await mustApi('/admin/users', {
      method: 'POST', token: adminToken,
      body: { phone: phoneAt(31), password: USER_PASSWORD, nickname: `${TAG}R5超管乙`, roleIds: [superRoleId] },
    }, 201)
    const user29Id = u29Res.user.id
    const user30Id = u30Res.user.id
    const user31Id = u31Res.user.id
    const r5Token = (await mustApi('/auth/login', { method: 'POST', body: { phone: phoneAt(29), password: USER_PASSWORD } })).token
    const token30 = (await mustApi('/auth/login', { method: 'POST', body: { phone: phoneAt(30), password: USER_PASSWORD } })).token

    const renameRoleR = await api(`/admin/roles/${r5RoleId}`, { method: 'PUT', token: adminToken, body: { name: `${TAG}R5已改名角色` } })
    const meAfterRename = await api('/auth/me', { token: r5Token })
    const artAfterRename = await api('/admin/content/articles', { token: r5Token })
    assert(
      renameRoleR.status === 200 && meAfterRename.status === 200 && artAfterRename.status === 200
      && meAfterRename.data.user.permissions.includes('content:manage'),
      'R5 角色定义仅改名不吊销成员既有 token，/auth/me 与受保护接口均保持 200',
      JSON.stringify({ rename: renameRoleR.status, me: meAfterRename.status, art: artAfterRename.status }),
    )

    const stripPermR = await api(`/admin/roles/${r5RoleId}`, { method: 'PUT', token: adminToken, body: { permissionCodes: [] } })
    const meAfterStrip = await api('/auth/me', { token: r5Token })
    const artAfterStrip = await api('/admin/content/articles', { token: r5Token })
    assert(
      stripPermR.status === 200 && meAfterStrip.status === 200 && artAfterStrip.status === 403
      && !meAfterStrip.data.user.permissions.includes('content:manage'),
      'R5 角色权限收回后原 token 不失效（/auth/me 仍 200 且权限实时减少），受保护接口立即 403 而非 401',
      JSON.stringify({ strip: stripPermR.status, me: meAfterStrip.status, art: artAfterStrip.status }),
    )

    const restorePermR = await api(`/admin/roles/${r5RoleId}`, { method: 'PUT', token: adminToken, body: { permissionCodes: ['content:manage'] } })
    const artAfterRestore = await api('/admin/content/articles', { token: r5Token })
    assert(
      restorePermR.status === 200 && artAfterRestore.status === 200,
      'R5 角色权限恢复后原 token 无需重新登录即恢复访问',
      JSON.stringify({ restore: restorePermR.status, art: artAfterRestore.status }),
    )

    const u30AuditsBeforeSelf = (await mustApi(`/admin/audit-logs?keyword=${user30Id}&page=1&pageSize=100`, { token: adminToken })).total
    const selfDisableR = await api(`/admin/users/${user30Id}/status`, { method: 'PATCH', token: token30, body: { status: 'DISABLED' } })
    const selfStripSuperR = await api(`/admin/users/${user30Id}/roles`, { method: 'PUT', token: token30, body: { roleIds: [] } })
    const u30AuditsAfterSelf = (await mustApi(`/admin/audit-logs?keyword=${user30Id}&page=1&pageSize=100`, { token: adminToken })).total
    const u30AfterSelf = (await mustApi(`/admin/users?keyword=${phoneAt(30)}&page=1&pageSize=10`, { token: adminToken })).users.find((u) => u.id === user30Id)
    const me30AfterSelf = await api('/auth/me', { token: token30 })
    assert(
      selfDisableR.status === 400 && selfDisableR.data.message === '不能停用当前登录的管理员账号'
      && selfStripSuperR.status === 400 && selfStripSuperR.data.message === '不能移除自己的超级管理员角色'
      && u30AuditsAfterSelf === u30AuditsBeforeSelf
      && u30AfterSelf && u30AfterSelf.status === 'ACTIVE' && u30AfterSelf.roles.some((r) => r.code === 'SUPER_ADMIN')
      && me30AfterSelf.status === 200,
      'R5 测试超管自停用与自剥超管角色均 400 拒绝、零新增审计且账号/角色/会话状态不变',
      JSON.stringify({ selfDisableR: selfDisableR.status, selfStripSuperR: selfStripSuperR.status, auditDelta: u30AuditsAfterSelf - u30AuditsBeforeSelf }),
    )

    const crossDisR = await api(`/admin/users/${user30Id}/status`, { method: 'PATCH', token: adminToken, body: { status: 'DISABLED' } })
    const me30AfterDis = await api('/auth/me', { token: token30 })
    const login30WhileDis = await api('/auth/login', { method: 'POST', body: { phone: phoneAt(30), password: USER_PASSWORD } })
    const crossEnR = await api(`/admin/users/${user30Id}/status`, { method: 'PATCH', token: adminToken, body: { status: 'ACTIVE' } })
    const u30StatusAudits = [
      ...(await auditsForTarget(user30Id, 'user.disable')),
      ...(await auditsForTarget(user30Id, 'user.enable')),
    ]
    assert(
      crossDisR.status === 200 && crossDisR.data.user.status === 'DISABLED'
      && me30AfterDis.status === 401
      && login30WhileDis.status === 403 && login30WhileDis.data.message === '账号已被停用，请联系管理员'
      && crossEnR.status === 200 && crossEnR.data.user.status === 'ACTIVE'
      && u30StatusAudits.some((l) => l.action === 'user.disable' && l.detail?.status === 'DISABLED' && l.detail?.phone === phoneAt(30))
      && u30StatusAudits.some((l) => l.action === 'user.enable' && l.detail?.status === 'ACTIVE' && l.detail?.phone === phoneAt(30)),
      'R5 管理员跨账号停用/启用测试超管成功，旧 token 立即 401、停用态登录 403，审计 detail 含 phone 与 status',
      JSON.stringify({ dis: crossDisR.status, oldMe: me30AfterDis.status, disLogin: login30WhileDis.status, en: crossEnR.status, auditN: u30StatusAudits.length }),
    )

    const raceRoleRs = await Promise.all([
      api(`/admin/users/${user31Id}/roles`, { method: 'PUT', token: adminToken, body: { roleIds: [superRoleId] } }),
      api(`/admin/users/${user31Id}/roles`, { method: 'PUT', token: adminToken, body: { roleIds: [superRoleId, noAuditRoleId] } }),
      api(`/admin/users/${user31Id}/roles`, { method: 'PUT', token: adminToken, body: { roleIds: [superRoleId] } }),
    ])
    const u31AfterRace = (await mustApi(`/admin/users?keyword=${phoneAt(31)}&page=1&pageSize=10`, { token: adminToken })).users.find((u) => u.id === user31Id)
    const u31RoleAudits = await auditsForTarget(user31Id, 'user.roles.update')
    assert(
      raceRoleRs.every((r) => r.status === 200)
      && u31AfterRace && u31AfterRace.roles.some((r) => r.code === 'SUPER_ADMIN')
      && u31RoleAudits.length === 3
      && u31RoleAudits.every((l) => l.detail?.phone === phoneAt(31) && Array.isArray(l.detail?.beforeRoleCodes) && Array.isArray(l.detail?.roleCodes)),
      'R5 真实库 3 路并发 PUT 用户角色在事务级咨询锁下全部 200 无 500，角色收敛且审计 detail 含 beforeRoleCodes/roleCodes/phone',
      JSON.stringify({ statuses: raceRoleRs.map((r) => r.status), roleN: u31AfterRace?.roles.length, auditN: u31RoleAudits.length }),
    )

    const auditTotalBefore404 = (await mustApi('/admin/audit-logs?page=1&pageSize=1', { token: adminToken })).total
    const missingIds = Array.from({ length: 4 }, () => `r5-missing-${randomBytes(8).toString('hex')}`)
    const del404Rs = await Promise.all([
      api(`/admin/categories/${missingIds[0]}`, { method: 'DELETE', token: adminToken }),
      api(`/admin/sites/${missingIds[1]}`, { method: 'DELETE', token: adminToken }),
      api(`/admin/content/articles/${missingIds[2]}`, { method: 'DELETE', token: adminToken }),
      api(`/admin/content/courses/${missingIds[3]}`, { method: 'DELETE', token: adminToken }),
    ])
    const auditTotalAfter404 = (await mustApi('/admin/audit-logs?page=1&pageSize=1', { token: adminToken })).total
    assert(
      del404Rs.every((r) => r.status === 404) && auditTotalAfter404 === auditTotalBefore404,
      'R5 分栏/网址/文章/课程删除不存在记录均返回 404 且审计总数零增长（失败不写审计）',
      JSON.stringify({ statuses: del404Rs.map((r) => r.status), auditDelta: auditTotalAfter404 - auditTotalBefore404 }),
    )

    const r5TagHex = randomBytes(4).toString('hex')
    const delArtTitle = `${TAG}R5真删文章${r5TagHex}`
    const delCourseTitle = `${COURSE_TITLE_PFX}R5真删${r5TagHex}`.slice(0, 140)
    const delArtCreated = await mustApi('/admin/content/articles', {
      method: 'POST', token: r5Token,
      body: { category: 'LEARN', title: delArtTitle, contentHtml: '<p>R5 删除定位测试</p>', tags: [TAG], status: 'DRAFT' },
    }, 201)
    const delCourseCreated = await mustApi('/admin/content/courses', {
      method: 'POST', token: r5Token,
      body: { title: delCourseTitle, summary: `${TAG}R5删除定位`, isFree: true, priceCents: 0, status: 'DRAFT', lessons: [] },
    }, 201)
    const delArtId = delArtCreated.article.id
    const delCourseId = delCourseCreated.course.id
    const realDelRs = await Promise.all([
      api(`/admin/content/articles/${delArtId}`, { method: 'DELETE', token: r5Token }),
      api(`/admin/content/courses/${delCourseId}`, { method: 'DELETE', token: r5Token }),
    ])
    const artDelAudits1 = await auditsForTarget(delArtId, 'article.delete')
    const courseDelAudits1 = await auditsForTarget(delCourseId, 'course.delete')
    assert(
      realDelRs.every((r) => r.status === 200)
      && artDelAudits1.length === 1 && artDelAudits1[0].detail?.title === delArtTitle
      && courseDelAudits1.length === 1 && courseDelAudits1[0].detail?.title === delCourseTitle,
      'R5 文章与课程真实删除 200 且各落 1 条含原 title 定位字段的删除审计（操作者为非超管测试角色）',
      JSON.stringify({ statuses: realDelRs.map((r) => r.status), aN: artDelAudits1.length, cN: courseDelAudits1.length }),
    )

    const repeatDelRs = await Promise.all([
      api(`/admin/content/articles/${delArtId}`, { method: 'DELETE', token: r5Token }),
      api(`/admin/content/courses/${delCourseId}`, { method: 'DELETE', token: r5Token }),
    ])
    const artDelAudits2 = await auditsForTarget(delArtId, 'article.delete')
    const courseDelAudits2 = await auditsForTarget(delCourseId, 'course.delete')
    assert(
      repeatDelRs.every((r) => r.status === 404)
      && artDelAudits2.length === 1 && courseDelAudits2.length === 1,
      'R5 已删文章/课程重复 DELETE 返回 404 且删除审计仍各仅 1 条不重复写',
      JSON.stringify({ statuses: repeatDelRs.map((r) => r.status), aN: artDelAudits2.length, cN: courseDelAudits2.length }),
    )

    const uiArtTitle = `${TAG}R5界面删除兜底${r5TagHex}`
    const uiArtCreated = await mustApi('/admin/content/articles', {
      method: 'POST', token: r5Token,
      body: { category: 'LEARN', title: uiArtTitle, contentHtml: '<p>R5 UI 删除错误展示</p>', tags: [TAG], status: 'DRAFT' },
    }, 201)
    const uiArtId = uiArtCreated.article.id
    await openAdminTab(adminPage, '学习/资讯/视频发布', true)
    const uiArtRow = adminPage.locator('table.yd-table tbody tr').filter({ hasText: uiArtTitle })
    await uiArtRow.waitFor({ state: 'visible', timeout: 15000 })
    const uiDelPattern = `**/v1/admin/content/articles/${uiArtId}`
    let uiIntercepted = 0
    await adminPage.route(uiDelPattern, async (route) => {
      if (route.request().method() !== 'DELETE') return route.continue()
      uiIntercepted++
      await route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ message: '文章不存在' }) })
    })
    const pageErrorsBeforeUiDel = pageErrors.length
    try {
      await uiArtRow.locator('button.yd-danger', { hasText: '删除' }).click()
      await adminPage.locator('.yd-alert--error').filter({ hasText: '文章不存在' }).first().waitFor({ state: 'visible', timeout: 10000 })
    } finally {
      await adminPage.unroute(uiDelPattern)
    }
    const uiDelErrText = await adminPage.locator('.yd-alert--error').filter({ hasText: '文章不存在' }).first().innerText()
    assert(
      uiIntercepted === 1 && uiDelErrText.includes('文章不存在') && (await uiArtRow.count()) === 1
      && pageErrors.length === pageErrorsBeforeUiDel,
      'R5 前端文章删除失败（404）在页面内联展示错误文案、不崩溃且不产生未捕获 pageerror',
      JSON.stringify({ uiIntercepted, uiDelErrText, pageErrorsDelta: pageErrors.length - pageErrorsBeforeUiDel }),
    )

    const au1 = await mustApi('/admin/audit-logs?page=1&pageSize=20', { token: adminToken })
    const au2 = await mustApi('/admin/audit-logs?page=2&pageSize=20', { token: adminToken })
    assert(
      au1.total > 20 && Array.isArray(au1.logs) && au1.logs.length === 20 && au2.logs.length >= 1
      && au1.logs.every((l) => !au2.logs.some((x) => x.id === l.id))
      && !JSON.stringify(au1).includes('passwordHash'),
      '审计接口分页总数/字段正确（logs 数组）、跨页 ID 零重叠且不泄露 passwordHash',
      `total=${au1.total}`,
    )
    const auditTotalBeforeReads = au1.total

    await openAdminTab(adminPage, '用户管理', true)
    const auditReqUrls = []
    const reqListener = (req) => { if (req.url().includes('/v1/admin/audit-logs')) auditReqUrls.push(req.url()) }
    adminPage.on('request', reqListener)
    let debounceRoundsOk = true
    let debounceDetail = ''
    for (let r = 1; r <= 3; r++) {
      await openAdminTab(adminPage, '用户管理', true)
      await adminPage.locator('.yd-admin-menu', { hasText: '操作日志' }).click()
      const btn2 = adminPage.locator('.yd-audit-panel .yd-pager').getByRole('button', { name: '2', exact: true })
      await btn2.waitFor({ state: 'visible' })
      const startIdx = auditReqUrls.length
      await btn2.click()
      await adminPage.waitForTimeout(650)
      const slice = auditReqUrls.slice(startIdx)
      const pageNums = slice.map((u) => new URL(u).searchParams.get('page'))
      const curText = await adminPage.locator('.yd-audit-panel .yd-pager .is-current-page').innerText()
      const ok = curText === '2' && pageNums.includes('2') && !pageNums.includes('1')
      if (!ok) { debounceRoundsOk = false; debounceDetail = `第 ${r} 轮 cur=${curText} 请求 page 序列=${pageNums.join(',')}`; break }
    }
    adminPage.off('request', reqListener)
    assert(debounceRoundsOk, '操作日志连续 3 轮进入后 300ms 防抖窗口内点第 2 页，650ms 后仍稳定在第 2 页且无 page=1 覆盖请求', debounceDetail)

    await adminPage.locator('.yd-audit-panel select[aria-label="按操作类型筛选"]').selectOption('order.refund')
    await waitFor(async () => {
      const rows = adminPage.locator('.yd-audit-table tbody tr')
      const n = await rows.count()
      if (n < 1) return false
      for (let i = 0; i < n; i++) { if (!(await rows.nth(i).innerText()).includes('order.refund')) return false }
      return true
    }, 15000, '筛选 order.refund 结果刷新')
    const refundApi = await mustApi(`/admin/audit-logs?action=order.refund&page=1&pageSize=20`, { token: adminToken })
    assert((await adminPage.locator('.yd-audit-panel h3').innerText()).includes(`共 ${refundApi.total} 条`) && refundApi.total >= 1, '审计面板按 order.refund 筛选总数与接口一致')

    const actionSelect = adminPage.locator('.yd-audit-panel select[aria-label="按操作类型筛选"]')
    const labelChecks = await Promise.all([
      actionSelect.locator('option[value="course.update"]').innerText(),
      actionSelect.locator('option[value="submission.create"]').innerText(),
      actionSelect.locator('option[value="user.register"]').innerText(),
      actionSelect.locator('option[value="user.password.change"]').innerText(),
      actionSelect.locator('option[value="course.delete"]').innerText(),
    ])
    assert(
      labelChecks[0].includes('更新课程') && labelChecks[1].includes('用户提交投稿') && labelChecks[2].includes('短信注册账号')
      && labelChecks[3].includes('本人修改密码') && labelChecks[4].includes('删除课程'),
      '操作日志筛选下拉框包含全部新增审计类型的中文标签',
      JSON.stringify(labelChecks),
    )

    const refundRow = adminPage.locator('.yd-audit-table tbody tr').filter({ hasText: learnOrderId })
    await refundRow.locator('summary', { hasText: '完整 JSON' }).click()
    await refundRow.locator('.yd-audit-json').waitFor({ state: 'visible' })
    const refundJsonText = await refundRow.locator('.yd-audit-json').innerText()
    assert(refundJsonText.includes('revokedFeatures') && refundJsonText.includes('learn:premium') && refundJsonText.includes(learnOrderNo), '退款审计行展开「完整 JSON」可见 revokedFeatures 与订单号')
    await snap(adminPage, '03-admin-audit-refund-json.png')

    await actionSelect.selectOption('order.cancel')
    await waitFor(async () => {
      const rows = adminPage.locator('.yd-audit-table tbody tr')
      const n = await rows.count()
      for (let i = 0; i < n; i++) {
        if ((await rows.nth(i).innerText()).includes(cancelOrderNo)) return true
      }
      return false
    }, 15000, '筛选 order.cancel 出现本轮取消订单行')
    const cancelOptionLabel = await actionSelect.locator('option[value="order.cancel"]').innerText()
    const cancelFirstRowText = await adminPage.locator('.yd-audit-table tbody tr').first().innerText()
    assert(
      cancelOptionLabel.includes('买家取消订单') && cancelFirstRowText.includes('买家取消订单') && cancelFirstRowText.includes(cancelOrderNo),
      '操作日志下拉含 order.cancel「买家取消订单」中文标签，筛选后首行徽标与详情摘要直接可见订单号',
      JSON.stringify({ cancelOptionLabel, cancelFirstRowText: cancelFirstRowText.slice(0, 200) }),
    )

    await adminPage.locator('.yd-audit-panel select[aria-label="按操作类型筛选"]').selectOption('')
    const auditKwInput = adminPage.locator('.yd-audit-panel input[placeholder*="搜索操作人"]')
    await auditKwInput.fill(learnOrderId)
    const kwTarget = await mustApi(`/admin/audit-logs?keyword=${encodeURIComponent(learnOrderId)}&page=1&pageSize=20`, { token: adminToken })
    await waitFor(async () => {
      const t = await adminPage.locator('.yd-audit-panel h3').innerText()
      return t.includes(`共 ${kwTarget.total} 条`) && (await adminPage.locator('.yd-audit-table tbody tr').count()) === kwTarget.logs.length
    }, 15000, '按目标 ID 搜索审计')
    assert(kwTarget.total >= 2 && kwTarget.logs.every((l) => l.targetId === learnOrderId), '按目标 ID（订单 ID）搜索精确命中收款与退款审计')

    await auditKwInput.fill(ADMIN_PHONE)
    const kwPhone = await mustApi(`/admin/audit-logs?keyword=${encodeURIComponent(ADMIN_PHONE)}&page=1&pageSize=20`, { token: adminToken })
    await waitFor(async () => (await adminPage.locator('.yd-audit-panel h3').innerText()).includes(`共 ${kwPhone.total} 条`), 15000, '按操作人手机号搜索审计')
    assert(kwPhone.total >= 1 && kwPhone.logs.every((l) => l.actor?.phone === ADMIN_PHONE), '按操作人手机号搜索审计精确命中本人操作')

    const afterReads = await mustApi('/admin/audit-logs?page=1&pageSize=1', { token: adminToken })
    assert(afterReads.total === auditTotalBeforeReads, '审计查询与翻页筛选本身不写入新审计')

    const noAuditCtx = await makeAuthedContext(browser, '')
    const noAuditPage = watchPage(await noAuditCtx.newPage())
    await uiLogin(noAuditPage, phoneAt(3), USER_PASSWORD)
    await noAuditPage.goto(`${BASE_URL}admin/`, { waitUntil: 'domcontentloaded' })
    await noAuditPage.locator('.yd-admin-side').waitFor({ state: 'visible' })
    await noAuditPage.locator('.yd-admin-menu', { hasText: '用户管理' }).waitFor({ state: 'visible' })
    const auditMenuCount = await noAuditPage.locator('.yd-admin-menu', { hasText: '操作日志' }).count()
    const noAuditToken = await noAuditPage.evaluate(() => localStorage.getItem('nav_auth_token'))
    const noAuditApi = await api('/admin/audit-logs', { token: noAuditToken })
    assert(auditMenuCount === 0 && noAuditApi.status === 403, '无 audit:view 权限角色后台隐藏「操作日志」菜单且接口返回 403')

    const mobileGuestCtx = await browser.newContext({ viewport: { width: 375, height: 812 }, locale: 'zh-CN' })
    const mobilePage = watchPage(await mobileGuestCtx.newPage())
    const overflowChecks = []
    const checkNoOverflow = async (label) => {
      await mobilePage.waitForTimeout(350)
      const m = await mobilePage.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }))
      overflowChecks.push({ label, ...m })
    }
    await mobilePage.goto(`${BASE_URL}learn/`, { waitUntil: 'domcontentloaded' })
    await mobilePage.locator('.yd-toolbar input.yd-search-inline').fill(`${TAG}分页`)
    await waitFor(async () => (await mobilePage.locator('.yd-article-card').count()) === 12, 15000, '移动端列表加载')
    await checkNoOverflow('移动端学习网列表')
    await mobilePage.goto(`${BASE_URL}pricing/`, { waitUntil: 'domcontentloaded' })
    await mobilePage.locator('.yd-plan-card').first().waitFor({ state: 'visible' })
    await checkNoOverflow('移动端套餐页')
    await mobilePage.goto(`${BASE_URL}article/${premiumId}`, { waitUntil: 'domcontentloaded' })
    await mobilePage.locator('.yd-premium-lock').waitFor({ state: 'visible' })
    await checkNoOverflow('移动端精品锁定卡')
    assert(overflowChecks.every((x) => x.sw <= x.iw), '375px 移动端学习网列表/套餐页/精品锁定卡均无横向溢出', JSON.stringify(overflowChecks))

    const mobileAdminCtx = await makeAuthedContext(browser, adminToken, { width: 375, height: 812 })
    const mobileAdminPage = watchPage(await mobileAdminCtx.newPage())
    await mobileAdminPage.goto(`${BASE_URL}admin/`, { waitUntil: 'domcontentloaded' })
    await openAdminTab(mobileAdminPage, '操作日志')
    await mobileAdminPage.locator('.yd-audit-table tbody tr').first().waitFor({ state: 'visible' })
    await mobileAdminPage.waitForTimeout(350)
    const auditMobileOverflow = await mobileAdminPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    await openAdminTab(mobileAdminPage, '套餐与订单')
    await mobileAdminPage.locator('.yd-orders-table').waitFor({ state: 'visible' })
    await mobileAdminPage.waitForTimeout(350)
    const billingMobileOverflow = await mobileAdminPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    assert(auditMobileOverflow && billingMobileOverflow, '375px 移动端后台「操作日志」与「套餐与订单」面板均无横向溢出')

    assert(pageErrors.length === 0, '全链路 Playwright 执行期间 0 个未捕获 pageerror', pageErrors.join(' | '))
    console.log(`[E2E] 全部业务与 UI 断言通过，共 ${passCount} 项，耗时 ${((Date.now() - started) / 1000).toFixed(1)}s`)
  } catch (err) {
    mainError = err
  } finally {
    if (browser) {
      try { await browser.close() } catch (e) { console.error('[E2E] 关闭浏览器异常：', e?.message || e) }
    }
    if (!KEEP_DATA) {
      try {
        const clean = runGuard({ mode: 'clean', config: guardConfig, snapshot: baseline })
        if (clean.preservedSnapshotAudits !== baseline.auditIds.length) {
          throw new Error(`快照内审计保留数不符：期望 ${baseline.auditIds.length}，实得 ${clean.preservedSnapshotAudits}`)
        }
        if (clean.leftoverNewAudits.length > 0) {
          throw new Error(`清理后仍有未识别的增量审计行：${JSON.stringify(clean.leftoverNewAudits)}`)
        }
        const diffs = Object.keys(baseline.counts).filter((k) => clean.counts[k] !== baseline.counts[k])
        if (diffs.length) {
          throw new Error(`清理后表计数未回到基线：${diffs.map((k) => `${k}: 基线 ${baseline.counts[k]} ≠ 现值 ${clean.counts[k]}`).join('；')}`)
        }
        const relogin = await api('/auth/login', { method: 'POST', body: { phone: ADMIN_PHONE, password: ADMIN_PASS } })
        if (relogin.status !== 200 || !relogin.data.token) {
          throw new Error(`清理回基线后超管原密码登录失败：HTTP ${relogin.status}`)
        }
        console.log(`[CLEANUP OK] 测试数据已精确清理回基线，超管原密码登录 200；14 项表计数=${JSON.stringify(clean.counts)}`)
      } catch (cleanErr) {
        console.error(`[CLEANUP FAIL] ${cleanErr instanceof Error ? cleanErr.message : String(cleanErr)}`)
        if (!mainError) mainError = cleanErr
        else process.exitCode = 2
      }
    } else {
      console.log('[E2E] E2E_KEEP_DATA=1，按参数保留测试现场数据（未自动清理）')
    }
  }

  if (mainError) throw mainError
  console.log(`E2E PORTAL PASS（断言 ${passCount} 项全绿${KEEP_DATA ? '，保留现场' : '，已自动清理回基线'}）`)
}

main().catch((err) => {
  console.error(`\nE2E PORTAL FAIL: ${err instanceof Error ? (err.stack || err.message) : String(err)}`)
  process.exitCode = 1
})
