/**
 * 「优选通过直入正式仓 ACTIVE、入库处理只承接抄送与人工退回」生产服务端发布（含第 23 条迁移）。
 * 迁移 22→23：预检生产已应用 22 条 sha256 全匹配且本地 23 条目录唯一差集为新迁移，
 * 迁移前记录队列分布，migrate deploy 必须实际应用 20270102000000_selection_direct_warehouse，
 * 切换后断言迁移数=23、SELECTION 队列残留=0、编译产物含直写 ACTIVE 与 WAREHOUSE 入队闸。
 * 压平回滚镜像 + pg_dump/媒体卷/配置备份 + 健康门失败自动回切；HEAD 须等于已推送的 origin/main。
 */
import { spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOMAIN = path.join(ROOT, 'packages', 'candidate-domain')
const BASE = '/opt/yandu/app/docker-compose.yaml'
const PREV_MIGRATIONS = 22
const EXPECTED_MIGRATIONS = 23
const NEW_MIGRATION = '20270102000000_selection_direct_warehouse'
const PINNED_HOST_KEY_SHA256 = 'SHA256:e700/cix/G5mFoZN4DXC2z6bxmCCQf6OomPlAy1FHl0'
const HOST = '114.55.149.192'

if (!process.argv.includes('--execute')) {
  console.error('用法：node tools/deploy-selection-direct-warehouse-production.mjs --execute')
  process.exit(1)
}

const releaseId = process.env.DEPLOY_RELEASE_ID || ('selection-direct-wh-' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'))
const dest = '/opt/yandu/releases/' + releaseId
const outputDir = path.join(ROOT, 'artifacts', 'selection-direct-warehouse-production', releaseId)
fs.mkdirSync(outputDir, { recursive: true })

const keyscan = spawnSync('ssh-keyscan', ['-t', 'ed25519', HOST], { encoding: 'utf8' })
const keyLine = String(keyscan.stdout || '').split(/\r?\n/).find(line => line.includes('ssh-ed25519'))
if (!keyLine) throw new Error('未获取到生产机 ED25519 主机公钥')
const knownHostsFile = path.join(outputDir, 'known_hosts')
fs.writeFileSync(knownHostsFile, keyLine + '\n', 'utf8')
const fp = spawnSync('ssh-keygen', ['-lf', knownHostsFile], { encoding: 'utf8' }).stdout || ''
if (!fp.includes(PINNED_HOST_KEY_SHA256)) throw new Error('主机公钥指纹与只读盘点记录不符，停止：' + fp.trim())

const SSH_BASE = [
  '-T', '-i', path.join(os.homedir(), '.ssh', 'id_mac_jump'), '-o', 'IdentitiesOnly=yes',
  '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10',
  '-o', 'StrictHostKeyChecking=yes', '-o', 'UserKnownHostsFile=' + knownHostsFile, '-o', 'UpdateHostKeys=no',
  'root@' + HOST
]

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts })
}

function remoteScript(script, { timeoutMs = 180000, allowFail = false } = {}) {
  const r = spawnSync('ssh', [...SSH_BASE, 'bash -s'], { input: script, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 })
  const out = String(r.stdout || '')
  const err = String(r.stderr || '')
  if (r.status !== 0 && !allowFail) {
    const e = new Error('远端步骤失败 rc=' + r.status + ' tail=' + (out + '\n' + err).slice(-1500).replace(/(DATABASE_URL|JWT_SECRET|PASSWORD)[^\s]*/g, '$1=<redacted>'))
    e.stdoutTail = (out + '\n' + err).slice(-3000)
    throw e
  }
  return { code: r.status, out, err }
}

function assert(cond, msg) {
  if (!cond) throw new Error('断言失败：' + msg)
}

const record = { release: releaseId, remoteDirectory: dest, status: 'preparing', steps: [] }
function save(step) {
  record.steps.push(step)
  fs.writeFileSync(path.join(outputDir, 'deployment.json'), JSON.stringify(record, null, 2))
  console.log('[' + releaseId + '] ' + step)
}

let rollbackPrepared = false
let composeBaseWithNew = ''
let rollbackCommand = ''

try {
  run('git', ['fetch', 'origin', 'main'], { cwd: ROOT, timeout: 120000 })
  const dirty = run('git', ['status', '--short', '--', 'server/src', 'server/prisma', 'server/tsconfig.json', 'server/package.json', 'server/package-lock.json', 'packages/candidate-domain/src', 'packages/candidate-domain/package.json'], { cwd: ROOT }).stdout.trim()
  assert(dirty === '', 'server 源码存在未提交改动：' + dirty)
  const head = run('git', ['rev-parse', 'HEAD'], { cwd: ROOT }).stdout.trim()
  const remoteMain = run('git', ['rev-parse', 'origin/main'], { cwd: ROOT }).stdout.trim()
  assert(head === remoteMain, '本地 HEAD 与 origin/main 不一致，拒绝部署未推送代码：' + head + ' vs ' + remoteMain)

  const domainBuild = run('node', ['node_modules/typescript/bin/tsc', '-p', 'packages/candidate-domain/tsconfig.json'], { cwd: ROOT, timeout: 180000 })
  assert(domainBuild.status === 0, 'candidate-domain tsc 构建失败：' + domainBuild.stderr)
  assert(fs.existsSync(path.join(DOMAIN, 'dist', 'index.js')), 'candidate-domain dist 未构建')

  const pre = remoteScript(`
set -e
df -P -BG / | awk 'NR==2 {gsub("G","",$4); print "DISK_AVAIL_GB:" $4}'
docker inspect yandu-db --format '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{end}}'
docker inspect yandu-app --format '{{.State.Status}}'
docker inspect yandu-app --format '{{json .Config.Labels}}'
docker inspect yandu-app --format '{{json .Mounts}}'
docker inspect yandu-app --format '{{.Image}}'
docker exec yandu-db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At -c "SELECT origin, status, count(*) FROM inbound_queue_items GROUP BY origin, status ORDER BY origin, status"'
docker exec -w /erp yandu-app node -e '
const p = new (require("@prisma/client").PrismaClient)();
p.$queryRawUnsafe("SELECT migration_name,checksum FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY started_at").then(r => console.log("MIG_JSON:" + JSON.stringify(r))).finally(() => p.$disconnect());
'
`)

  const diskAvailGb = Number(pre.out.match(/DISK_AVAIL_GB:(\d+)/)?.[1] || 0)
  assert(diskAvailGb >= 20, '生产根盘可用空间不足 20GB（当前 ' + diskAvailGb + 'GB），拒绝构建备份')
  assert(pre.out.includes('running healthy'), 'yandu-db 非 healthy：' + pre.out.slice(0, 300))
  assert(/^running/m.test(pre.out), 'yandu-app 非 running')

  const labels = JSON.parse(pre.out.split('\n').find(l => l.startsWith('{')))
  const mounts = JSON.parse(pre.out.split('\n').filter(l => l.startsWith('['))[0])
  const oldImageId = pre.out.split('\n').find(l => /^sha256:[0-9a-f]{64}$/.test(l.trim()))?.trim()
  const migLine = pre.out.split('\n').find(l => l.startsWith('MIG_JSON:'))
  assert(migLine, '未取到 _prisma_migrations 结果')
  const migrations = JSON.parse(migLine.slice('MIG_JSON:'.length))
  const queueDistLines = pre.out.split('\n').filter(l => /^(SELECTION|ERP|WAREHOUSE)\|/.test(l.trim())).map(l => l.trim())
  assert(labels['com.docker.compose.project'] === 'app' && labels['com.docker.compose.service'] === 'app', 'compose 项目/服务标签异常')
  assert(mounts.some(m => m.Name === 'app_media-data'), 'media 卷未挂载')
  assert(mounts.some(m => m.Name === 'app_product-pages-data') && mounts.some(m => m.Name === 'app_ai-assets-data'), 'product-pages / ai-assets 卷未挂载')

  const localMigDir = path.join(ROOT, 'server', 'prisma', 'migrations')
  const localMigNames = fs.readdirSync(localMigDir).filter(name => fs.existsSync(path.join(localMigDir, name, 'migration.sql')))
  for (const m of migrations) {
    assert(m.migration_name !== NEW_MIGRATION, '生产已存在目标迁移 ' + NEW_MIGRATION + '，与待迁移状态不符')
    const file = path.join(localMigDir, m.migration_name, 'migration.sql')
    assert(fs.existsSync(file), '生产存在本地未记录迁移：' + m.migration_name)
    const sum = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
    assert(sum === m.checksum, '既有迁移校验和不一致：' + m.migration_name)
  }
  assert(migrations.length === PREV_MIGRATIONS, '生产已应用迁移数非 ' + PREV_MIGRATIONS + '：' + migrations.length)
  assert(localMigNames.length === EXPECTED_MIGRATIONS, '本地迁移目录数非 ' + EXPECTED_MIGRATIONS + '：' + localMigNames.length)
  assert(localMigNames.includes(NEW_MIGRATION), '本地缺少新迁移目录：' + NEW_MIGRATION)
  const appliedSet = new Set(migrations.map(m => m.migration_name))
  const pendingLocal = localMigNames.filter(n => !appliedSet.has(n))
  assert(pendingLocal.length === 1 && pendingLocal[0] === NEW_MIGRATION, '本地与生产待迁移差集非唯一目标迁移：' + pendingLocal.join(','))

  const prevConfigFiles = String(labels['com.docker.compose.project.config_files'] || '').split(',').filter(Boolean)
  const prevOverlayPath = prevConfigFiles.length > 1 ? prevConfigFiles[prevConfigFiles.length - 1].trim() : ''
  let prevOverlay = { services: { app: {} } }
  if (prevOverlayPath && prevOverlayPath !== BASE) {
    const raw = remoteScript(`cat '${prevOverlayPath}'`, { allowFail: true })
    if (raw.code === 0 && raw.out.trim()) prevOverlay = JSON.parse(raw.out)
  }
  const prevApp = prevOverlay.services?.app || {}
  const prevImageRef = remoteScript(`docker image inspect --format '{{index .RepoTags 0}}' '${oldImageId}'`, { allowFail: true }).out.trim() || oldImageId

  const envCheck = JSON.parse(remoteScript(`
docker compose -p app -f ${BASE} config --format json | docker exec -i -w /app yandu-app node -e '
let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const e=JSON.parse(s).services.app.environment;console.log(JSON.stringify({MEDIA_DRIVER:e.MEDIA_DRIVER||"local",MEDIA_LOCAL_DIR:e.MEDIA_LOCAL_DIR,PRODUCT_PAGES_DIR:e.PRODUCT_PAGES_DIR,AI_ASSETS_DIR:e.AI_ASSETS_DIR,hasDb:Boolean(e.DATABASE_URL),jwtLen:String(e.JWT_SECRET||"").length}))})
'`).out.trim().split('\n').pop())
  assert(envCheck.MEDIA_DRIVER === 'local' && envCheck.MEDIA_LOCAL_DIR === '/app/data/media', 'MEDIA_DRIVER/DIR 异常')
  assert(envCheck.PRODUCT_PAGES_DIR === '/app/data/product-pages' && envCheck.AI_ASSETS_DIR === '/app/data/ai-assets', '业务目录未落卷')
  assert(envCheck.hasDb && envCheck.jwtLen >= 20, 'DATABASE_URL / JWT_SECRET 异常')

  record.previousImageId = oldImageId
  record.preExistingMigrations = migrations.length
  record.preQueueDistribution = queueDistLines
  record.preDiskAvailGb = diskAvailGb
  save('预检通过：生产 ' + migrations.length + ' 条迁移 sha256 全一致、唯一待迁移=' + NEW_MIGRATION + '、根盘可用 ' + diskAvailGb + 'GB；迁移前队列分布=' + queueDistLines.join('; ') + '；HEAD=' + head.slice(0, 8))

  const rollbackTag = 'yandu-erp:rollback-' + releaseId
  const releaseTag = 'yandu-erp:' + releaseId
  record.rollbackImage = rollbackTag
  record.releaseImage = releaseTag

  remoteScript(`
set -e
umask 077
mkdir -p '${dest}/backup' '${dest}/source'
docker image tag '${oldImageId}' '${rollbackTag}'
cid=$(docker create '${rollbackTag}')
docker export "$cid" | docker import --change 'WORKDIR /erp' --change 'CMD ["sh","-c","./node_modules/.bin/prisma migrate deploy && node dist/src/index.js"]' - '${rollbackTag}' >/dev/null
docker rm "$cid" >/dev/null
docker exec yandu-db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > '${dest}/backup/database.dump'
docker exec -i yandu-db pg_restore --list < '${dest}/backup/database.dump' > /dev/null
docker exec yandu-app tar -C /app/data/media -czf - . > '${dest}/backup/media.tar.gz'
tar --exclude=node_modules --exclude=dist -C /opt/yandu/app -czf '${dest}/backup/server-config-source.tar.gz' .
stat -c '%n %s' '${dest}'/backup/*
`, { timeoutMs: 900000 }).out.split('\n').filter(Boolean).forEach(line => { record.backupFiles = record.backupFiles || []; record.backupFiles.push(line) })
  rollbackPrepared = true
  save('备份完成：pg_dump(-Fc 校验通过) + media 卷 + 服务配置；回滚镜像已压平为单层并打标签')

  const stageDir = path.join(outputDir, 'stage')
  fs.rmSync(stageDir, { recursive: true, force: true })
  fs.mkdirSync(path.join(stageDir, 'scripts'), { recursive: true })
  for (const dir of ['src', 'prisma']) {
    fs.cpSync(path.join(ROOT, 'server', dir), path.join(stageDir, dir), {
      recursive: true,
      filter: src => !src.includes('__tests__') && !src.endsWith('.test.ts')
    })
  }
  fs.copyFileSync(path.join(ROOT, 'server', 'tsconfig.json'), path.join(stageDir, 'tsconfig.json'))
  fs.copyFileSync(path.join(ROOT, 'server', 'scripts', 'migrate-erp-roles.ts'), path.join(stageDir, 'scripts', 'migrate-erp-roles.ts'))

  const vendorPkgDir = path.join(stageDir, 'vendor', 'candidate-domain')
  fs.mkdirSync(path.join(vendorPkgDir, 'dist'), { recursive: true })
  fs.copyFileSync(path.join(DOMAIN, 'package.json'), path.join(vendorPkgDir, 'package.json'))
  for (const f of fs.readdirSync(path.join(DOMAIN, 'dist'))) {
    if (f.endsWith('.js') || f.endsWith('.d.ts')) fs.copyFileSync(path.join(DOMAIN, 'dist', f), path.join(vendorPkgDir, 'dist', f))
  }

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'package.json'), 'utf8'))
  const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'server', 'package-lock.json'), 'utf8'))
  for (const group of ['dependencies', 'devDependencies']) {
    for (const name of Object.keys(manifest[group])) {
      if (name === '@electric-sql/pglite' || name === '@electric-sql/pglite-socket') {
        delete manifest[group][name]
        continue
      }
      if (name === '@sourcing/candidate-domain') {
        manifest[group][name] = 'file:./vendor/candidate-domain'
        continue
      }
      let entry = lock.packages['node_modules/' + name]
      if (entry && entry.link) entry = lock.packages[entry.resolved]
      assert(entry && entry.version, 'lock 中缺少依赖 ' + name)
      manifest[group][name] = entry.version
    }
  }
  manifest.scripts.build = 'tsc -p tsconfig.json'
  fs.writeFileSync(path.join(stageDir, 'package.json'), JSON.stringify(manifest, null, 2))

  const dockerfile = `FROM ${rollbackTag}
WORKDIR /erp
COPY package.json ./
COPY vendor ./vendor
RUN npm install --package-lock-only --include=dev --ignore-scripts --registry=https://registry.npmmirror.com && npm ci --include=dev --registry=https://registry.npmmirror.com
COPY . .
RUN ./node_modules/.bin/prisma generate && npm run build
EXPOSE 8787
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node dist/src/index.js"]
`
  fs.writeFileSync(path.join(stageDir, 'Dockerfile'), dockerfile)
  fs.writeFileSync(path.join(stageDir, '.dockerignore'), '.env\n.env.*\nnode_modules\ndist\n')

  const archivePath = path.join(outputDir, 'source.tar.gz')
  const tarRes = run('tar', ['-czf', 'source.tar.gz', '-C', 'stage', '.'], { cwd: outputDir })
  assert(tarRes.status === 0, '本地打 tar 包失败：' + tarRes.stderr)
  const archiveBytes = fs.readFileSync(archivePath)
  record.sourceArchiveSha256 = crypto.createHash('sha256').update(archiveBytes).digest('hex')

  const up = spawnSync('ssh', [...SSH_BASE, 'tar -xzf - -C ' + dest + '/source'], { input: archiveBytes, timeout: 300000, maxBuffer: 16 * 1024 * 1024 })
  assert(up.status === 0, '上传源码包失败')
  save('源码与 vendored domain 已上传（未上传本地 .env、密钥、用户数据）')

  remoteScript(`DOCKER_BUILDKIT=1 docker build -t '${releaseTag}' '${dest}/source'`, { timeoutMs: 1500000 })
  record.imageId = remoteScript(`docker image inspect --format '{{.Id}}' '${releaseTag}'`).out.trim()
  save('远端镜像构建成功：' + record.imageId)

  const mergedEnv = { ...(prevApp.environment || {}), MEDIA_PUBLIC_BASE_URL: 'http://114.55.149.192', ERP_PATROL_ENABLED: 'false' }
  const overlay = {
    services: {
      app: {
        ...prevApp,
        image: releaseTag,
        working_dir: '/erp',
        environment: mergedEnv
      }
    }
  }
  const rollbackOverlay = {
    services: {
      app: {
        ...prevApp,
        image: prevImageRef || oldImageId,
        working_dir: '/erp',
        environment: mergedEnv
      }
    }
  }
  record.previousImage = rollbackOverlay.services.app.image
  remoteScript(`
set -e
cat > '${dest}/compose.erp.json' <<'EOF'
${JSON.stringify(overlay)}
EOF
cat > '${dest}/compose.rollback.json' <<'EOF'
${JSON.stringify(rollbackOverlay)}
EOF
`)

  composeBaseWithNew = `docker compose -p app -f ${BASE} -f ${dest}/compose.erp.json`
  rollbackCommand = `docker compose -p app -f ${BASE} -f ${dest}/compose.rollback.json up -d --no-deps --no-build app`

  const migDeploy = remoteScript(`${composeBaseWithNew} run --rm --no-deps app ./node_modules/.bin/prisma migrate deploy`, { timeoutMs: 300000 })
  record.migrateDeployOutput = (migDeploy.out + '\n' + migDeploy.err).trim().slice(-1200)
  assert(record.migrateDeployOutput.includes(NEW_MIGRATION) && /All migrations have been successfully applied/i.test(record.migrateDeployOutput), '预期应用 1 条迁移 ' + NEW_MIGRATION + '，实际输出异常：' + record.migrateDeployOutput)
  save('迁移已应用：' + NEW_MIGRATION)

  remoteScript(`${composeBaseWithNew} up -d --no-deps --no-build app`, { timeoutMs: 180000 })
  try {
    const healthSource = [
      'const fs = require("fs");',
      'async function check() {',
      '  for (let i = 0; i < 40; i++) {',
      '    try {',
      '      const routesJs = fs.readFileSync("dist/src/modules/collection/routes.js", "utf8");',
      '      const repoJs = fs.readFileSync("dist/src/modules/collection/repository.js", "utf8");',
      '      const decisionSeg = repoJs.slice(repoJs.indexOf("async updateSelectionDecision("), repoJs.indexOf("async updateSelectionCategory("));',
      '      const intakeStart = repoJs.indexOf("async intakeInboundQueue(");',
      '      const intakeSeg = repoJs.slice(intakeStart, repoJs.indexOf("async reeditInboundQueue(", intakeStart));',
      '      const retStart = repoJs.indexOf("async returnSelectionToCandidates(");',
      '      const retSeg = repoJs.slice(retStart, repoJs.indexOf("async upsertSupplyWarehouseProduct(", retStart));',
      '      const hasDirectActive = decisionSeg.includes("upsertSupplyWarehouseProduct(payload)") && !decisionSeg.includes("intakeInboundQueue") && retSeg.includes("inboundQueueItem.deleteMany") && /origin:\\s*["\\\']SELECTION["\\\']/.test(retSeg);',
      '      const hasWarehouseGate = /row\\.origin\\s*!==\\s*["\\\']WAREHOUSE["\\\']/.test(intakeSeg);',
      '      const hasRejectReturn = routesJs.includes("/inbound/rejected/return-to-candidates") && routesJs.includes("collection.inbound.returnRejected") && repoJs.includes("returnRejectedInboundToCandidates") && repoJs.includes("returnInboundRowToCandidates") && !routesJs.includes("/inbound/:id/reopen") && !repoJs.includes("reopenInboundQueue");',
      '      const a = await fetch("http://127.0.0.1:8787/health");',
      '      const b = await fetch("http://127.0.0.1:8787/api/auth/me");',
      '      const c = await fetch("http://127.0.0.1:8787/api/collection/inbound/rejected/return-to-candidates", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });',
      '      const d = await fetch("http://127.0.0.1:8787/api/collection/inbound/intake", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });',
      '      if (hasDirectActive && hasWarehouseGate && hasRejectReturn && a.status === 200 && b.status === 401 && c.status === 401 && d.status === 401) {',
      '        console.log("direct-active=true warehouse-gate=true reject-return-kept=true health=200 auth/me=401 return-unauth=401 intake-unauth=401");',
      '        process.exit(0);',
      '      }',
      '    } catch {}',
      '    await new Promise(r => setTimeout(r, 1000));',
      '  }',
      '  process.exit(1);',
      '}',
      'check();'
    ].join('\n') + '\n'
    const upHealth = spawnSync('ssh', [...SSH_BASE, 'cat > ' + dest + '/health-check.cjs'], { input: healthSource, encoding: 'utf8', timeout: 30000 })
    assert(upHealth.status === 0, '健康检查脚本上传失败：' + upHealth.stderr)
    const health = remoteScript(`docker cp ${dest}/health-check.cjs yandu-app:/tmp/health-check.cjs && docker exec -w /erp yandu-app node /tmp/health-check.cjs`, { timeoutMs: 90000 }).out.trim()
    const migCount = remoteScript(`docker exec yandu-db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At -c "SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL"'`).out.trim()
    assert(migCount === String(EXPECTED_MIGRATIONS), '切换后迁移数非 ' + EXPECTED_MIGRATIONS + '：' + migCount)
    const newMigOk = remoteScript(`docker exec yandu-db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At -c "SELECT count(*) FROM _prisma_migrations WHERE migration_name = '"'"'${NEW_MIGRATION}'"'"' AND finished_at IS NOT NULL AND rolled_back_at IS NULL"'`).out.trim()
    assert(newMigOk === '1', '新迁移记录未完成应用：' + newMigOk)
    const selQueueLeft = remoteScript(`docker exec yandu-db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At -c "SELECT count(*) FROM inbound_queue_items WHERE origin = '"'"'SELECTION'"'"'"'`).out.trim()
    assert(selQueueLeft === '0', 'SELECTION 队列仍有残留：' + selQueueLeft)
    record.readiness = health
    record.postMigrationCount = Number(migCount)
    record.selectionQueueRemaining = 0
  } catch (healthErr) {
    remoteScript(rollbackCommand, { timeoutMs: 180000, allowFail: true })
    record.status = 'rolled_back'
    save('健康检查失败，已自动回切旧镜像：' + String(healthErr.message || healthErr))
    throw new Error('健康检查未通过，已回滚到旧镜像')
  }

  record.status = 'deployed'
  record.finishedAt = new Date().toISOString()
  save('生产服务端已切换上线：迁移 22→23 已应用，SELECTION 队列清零，直写 ACTIVE 与 WAREHOUSE 入队闸编译断言、健康与鉴权门禁全通过')
  console.log('DEPLOY_RESULT_JSON:' + JSON.stringify({ releaseId, status: record.status, releaseTag, previousImage: record.previousImage, postMigrationCount: record.postMigrationCount, selectionQueueRemaining: record.selectionQueueRemaining, preQueueDistribution: record.preQueueDistribution, readiness: record.readiness }))
} catch (error) {
  if (record.status !== 'rolled_back') record.status = rollbackPrepared ? 'stopped' : 'aborted_pre_backup'
  record.errorMessage = String(error && error.message ? error.message : error)
  fs.writeFileSync(path.join(outputDir, 'deployment.json'), JSON.stringify(record, null, 2))
  if (error && error.stdoutTail) console.error(String(error.stdoutTail).slice(-2000))
  console.error('DEPLOY_FAILED: ' + record.errorMessage)
  process.exit(1)
}
