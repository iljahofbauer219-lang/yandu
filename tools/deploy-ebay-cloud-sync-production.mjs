/**
 * eBay 跨机云同步生产服务端发布（迁移 18 -> 19）。
 * 复用 deploy-supply-sharing-production.py 的 vendored domain + 可移植锁镜像模板与备份/回滚流程；
 * 全部远端步骤经 `ssh ... bash -s` 标准输入下发，规避 Windows 参数转义；不在本地或远端回显任何密钥。
 */
import { spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOMAIN = path.join(ROOT, 'packages', 'candidate-domain')
const BASE = '/opt/yandu/app/docker-compose.yaml'
const MIGRATION = '20261227000100_ebay_cloud_sync'
const EXPECTED_PRE = 18
const EXPECTED_POST = 19
const PINNED_HOST_KEY_SHA256 = 'SHA256:e700/cix/G5mFoZN4DXC2z6bxmCCQf6OomPlAy1FHl0'
const HOST = '114.55.149.192'

if (!process.argv.includes('--execute')) {
  console.error('用法：node tools/deploy-ebay-cloud-sync-production.mjs --execute')
  process.exit(1)
}

const releaseId = process.env.DEPLOY_RELEASE_ID || ('ebay-cloud-sync-' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'))
const dest = '/opt/yandu/releases/' + releaseId
const outputDir = path.join(ROOT, 'artifacts', 'ebay-cloud-sync-production', releaseId)
fs.mkdirSync(outputDir, { recursive: true })

// 固定本次已核实的主机 ED25519 公钥（不读写用户 ~/.ssh/known_hosts）
const keyscan = spawnSync('ssh-keyscan', ['-t', 'ed25519', HOST], { encoding: 'utf8' })
const keyLine = String(keyscan.stdout || '').split(/\r?\n/).find(line => line.includes('ssh-ed25519'))
if (!keyLine) throw new Error('未获取到生产机 ED25519 主机公钥')
const knownHostsFile = path.join(outputDir, 'known_hosts')
fs.writeFileSync(knownHostsFile, keyLine + '\n', 'utf8')
const fp = spawnSync('ssh-keygen', ['-lf', knownHostsFile], { encoding: 'utf8' }).stdout || ''
if (!fp.includes(PINNED_HOST_KEY_SHA256)) throw new Error('主机公钥指纹与本次只读盘点记录不符，停止：' + fp.trim())

const SSH_BASE = [
  '-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10',
  '-o', 'StrictHostKeyChecking=yes', '-o', 'UserKnownHostsFile=' + knownHostsFile, '-o', 'UpdateHostKeys=no',
  'root@' + HOST
]

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts })
}

function remoteScript(script, { timeoutMs = 180000, binaryInput = null, allowFail = false } = {}) {
  const r = binaryInput !== null
    ? spawnSync('ssh', [...SSH_BASE, 'bash -s'], { input: Buffer.concat([Buffer.from(script + '\n', 'utf8'), binaryInput]), timeout: timeoutMs, maxBuffer: 128 * 1024 * 1024 })
    : spawnSync('ssh', [...SSH_BASE, 'bash -s'], { input: script, encoding: 'utf8', timeout: timeoutMs, maxBuffer: 64 * 1024 * 1024 })
  const out = Buffer.isBuffer(r.stdout) ? r.stdout.toString('utf8') : String(r.stdout || '')
  const err = Buffer.isBuffer(r.stderr) ? r.stderr.toString('utf8') : String(r.stderr || '')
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
  // 0. 本地干净度与 domain 构建产物
  const git = 'C:/Users/zhuyunchu/.qoder/bin/git/bin/git.exe'
  const dirty = run(git, ['status', '--short', '--', 'server/src', 'server/prisma', 'packages/candidate-domain/src'], { cwd: ROOT }).stdout.trim()
  assert(dirty === '', 'server 源码存在未提交改动：' + dirty)
  assert(fs.existsSync(path.join(DOMAIN, 'dist', 'index.js')), 'candidate-domain dist 未构建')

  // 1. 只读预检：容器/卷/非密钥配置 + 18 条迁移校验和
  const pre = remoteScript(`
set -e
docker inspect yandu-app --format '{{json .Config.Labels}}'
docker inspect yandu-app --format '{{json .Mounts}}'
docker inspect yandu-app --format '{{.Image}}'
docker compose -p app -f ${BASE} config --format json > /tmp/ebay-deploy-compose-check.json
node_path=$(docker exec yandu-app sh -c 'command -v node')
docker exec -w /app yandu-app node -e '
const fs = require("fs");
const composeCheck = 1;
const p = new (require("@prisma/client").PrismaClient)();
p.$queryRawUnsafe("SELECT migration_name,checksum FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY started_at").then(r => console.log("MIG_JSON:" + JSON.stringify(r))).finally(() => p.$disconnect());
'
docker exec -w /app yandu-app node -e '
const fs = require("fs");
const p = new (require("@prisma/client").PrismaClient)();
p.$queryRawUnsafe("SELECT 1 as ok").then(() => console.log("PRISMA_OK")).finally(() => p.$disconnect());
'
rm -f /tmp/ebay-deploy-compose-check.json
`).out

  const labels = JSON.parse(pre.split('\n').find(l => l.startsWith('{')))
  const mounts = JSON.parse(pre.split('\n').filter(l => l.startsWith('['))[0])
  const oldImageId = pre.split('\n').find(l => /^sha256:[0-9a-f]{64}$/.test(l.trim()))?.trim()
  const migLine = pre.split('\n').find(l => l.startsWith('MIG_JSON:'))
  assert(migLine, '未取到 _prisma_migrations 结果')
  const migrations = JSON.parse(migLine.slice('MIG_JSON:'.length))
  assert(labels['com.docker.compose.project'] === 'app' && labels['com.docker.compose.service'] === 'app', 'compose 项目/服务标签异常')
  assert(mounts.some(m => m.Name === 'app_media-data'), 'media 卷未挂载')
  assert(mounts.some(m => m.Name === 'app_product-pages-data') && mounts.some(m => m.Name === 'app_ai-assets-data'), 'product-pages / ai-assets 卷未挂载')

  const localMigDir = path.join(ROOT, 'server', 'prisma', 'migrations')
  for (const m of migrations) {
    const file = path.join(localMigDir, m.migration_name, 'migration.sql')
    assert(fs.existsSync(file), '生产存在本地未记录迁移：' + m.migration_name)
    const sum = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
    assert(sum === m.checksum, '既有迁移校验和不一致：' + m.migration_name)
  }
  const cloudApplied = migrations.some(m => m.migration_name === MIGRATION)
  assert(migrations.length === EXPECTED_PRE || migrations.length === EXPECTED_POST, '生产迁移数非 18/19：' + migrations.length)
  assert((migrations.length === EXPECTED_POST) === cloudApplied, '迁移数与新迁移状态不一致')

  // 非密钥环境变量核对（只读 compose config 指定键，不回显全量环境）
  const envCheck = JSON.parse(remoteScript(`
docker compose -p app -f ${BASE} config --format json | docker exec -i -w /app yandu-app node -e '
let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const e=JSON.parse(s).services.app.environment;console.log(JSON.stringify({MEDIA_DRIVER:e.MEDIA_DRIVER||"local",MEDIA_LOCAL_DIR:e.MEDIA_LOCAL_DIR,MEDIA_PUBLIC_BASE_URL:e.MEDIA_PUBLIC_BASE_URL||"",PRODUCT_PAGES_DIR:e.PRODUCT_PAGES_DIR,AI_ASSETS_DIR:e.AI_ASSETS_DIR,hasDb:Boolean(e.DATABASE_URL),jwtLen:String(e.JWT_SECRET||"").length}))})
'`).out.trim().split('\n').pop())
  assert(envCheck.MEDIA_DRIVER === 'local' && envCheck.MEDIA_LOCAL_DIR === '/app/data/media', 'MEDIA_DRIVER/DIR 异常')
  assert(envCheck.PRODUCT_PAGES_DIR === '/app/data/product-pages' && envCheck.AI_ASSETS_DIR === '/app/data/ai-assets', '业务目录未落卷')
  assert(envCheck.hasDb && envCheck.jwtLen >= 20, 'DATABASE_URL / JWT_SECRET 异常')

  record.previousImageId = oldImageId
  record.preExistingMigrations = migrations.length
  record.cloudMigrationAlreadyApplied = cloudApplied
  save('预检通过：既有 ' + migrations.length + ' 条迁移校验和全一致，新迁移' + (cloudApplied ? '已应用（续跑）' : '待应用'))

  // 2. 备份与回滚镜像
  const rollbackTag = 'yandu-erp:rollback-' + releaseId
  const releaseTag = 'yandu-erp:' + releaseId
  record.rollbackImage = rollbackTag
  record.releaseImage = releaseTag

  remoteScript(`
set -e
umask 077
mkdir -p '${dest}/backup' '${dest}/source'
docker image tag '${oldImageId}' '${rollbackTag}'
# 压平旧镜像层深，避免多层 FROM rollback 叠加导致 BuildKit max depth exceeded；同时保留原镜像不动供回滚引用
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
  save('备份完成：pg_dump(-Fc 校验通过) + media 卷 + 服务配置，回滚标签已就绪')

  // 3. 本地暂存源码并打包上传（不含 .env / __tests__ / node_modules）
  const stageDir = path.join(outputDir, 'stage')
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

  const build = remoteScript(`DOCKER_BUILDKIT=1 docker build -t '${releaseTag}' '${dest}/source'`, { timeoutMs: 1500000 })
  record.imageId = remoteScript(`docker image inspect --format '{{.Id}}' '${releaseTag}'`).out.trim()
  save('远端镜像构建成功：' + record.imageId)

  // 4. 覆盖层与回滚覆盖层（回滚引用原镜像 tag/digest 原样配置）
  const oldRepoTag = remoteScript(`docker image inspect --format '{{index .RepoTags 0}}' '${oldImageId}'`).out.trim()
  const overlay = {
    services: {
      app: {
        image: releaseTag,
        working_dir: '/erp',
        environment: { MEDIA_PUBLIC_BASE_URL: 'http://114.55.149.192', ERP_PATROL_ENABLED: 'false' }
      }
    }
  }
  const rollbackOverlay = {
    services: {
      app: {
        image: oldRepoTag || oldImageId,
        working_dir: '/erp',
        environment: { MEDIA_PUBLIC_BASE_URL: 'http://114.55.149.192', ERP_PATROL_ENABLED: 'false' }
      }
    }
  }
  record.previousImage = rollbackOverlay.services.app.image
  const writeOverlays = remoteScript(`
set -e
cat > '${dest}/compose.erp.json' <<'EOF'
${JSON.stringify(overlay)}
EOF
cat > '${dest}/compose.rollback.json' <<'EOF'
${JSON.stringify(rollbackOverlay)}
EOF
`, { allowFail: false })
  assert(writeOverlays.code === 0, '写入覆盖层失败')

  composeBaseWithNew = `docker compose -p app -f ${BASE} -f ${dest}/compose.erp.json`
  rollbackCommand = `docker compose -p app -f ${BASE} -f ${dest}/compose.rollback.json up -d --no-deps --no-build app`

  // 5. 先执行数据库增量迁移并核对结构（不切线上容器）
  remoteScript(`${composeBaseWithNew} run --rm --no-deps app ./node_modules/.bin/prisma migrate deploy`, { timeoutMs: 300000 })
  const postCheck = remoteScript(`
set -e
docker exec -i yandu-db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At' <<'SQL'
SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL;
SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('ebay_title_stage_drafts','ebay_listing_sync_states');
SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND ((table_name='ebay_stores' AND column_name IN ('external_store_key','merged_into_store_id')) OR (table_name='ebay_local_products' AND column_name IN ('stage_removed_at','extras')));
SQL
`).out.trim().split('\n').map(s => s.trim())
  assert(postCheck[0] === String(EXPECTED_POST) && postCheck[1] === '2' && postCheck[2] === '4', '迁移后结构核对失败：' + JSON.stringify(postCheck))
  record.postMigration = { migrations: Number(postCheck[0]), newTables: 2, newColumns: 4 }
  save('生产数据库增量迁移成功：18 -> 19，2 张新表与 4 个新列核对通过')

  // 6. 仅切换业务容器并健康门
  remoteScript(`${composeBaseWithNew} up -d --no-deps --no-build app`, { timeoutMs: 180000 })
  try {
    const health = remoteScript(`
docker exec yandu-app node -e '
async function check() {
  for (let i = 0; i < 30; i++) {
    try {
      const a = await fetch("http://127.0.0.1:8787/health")
      const b = await fetch("http://127.0.0.1:8787/api/erp/products")
      const c = await fetch("http://127.0.0.1:8787/api/auth/me")
      const d = await fetch("http://127.0.0.1:8787/api/ebay/stores/cloud-resolve", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })
      const e = await fetch("http://127.0.0.1:8787/api/ebay/local-products/sync-snapshots", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })
      if (a.status === 200 && b.status === 401 && c.status === 401 && d.status === 401 && e.status === 401) {
        console.log("health=200 erp=401 auth=401 cloud-resolve=401 sync-snapshots=401")
        process.exit(0)
      }
    } catch {}
    await new Promise(r => setTimeout(r, 1000))
  }
  process.exit(1)
}
check()
'`, { timeoutMs: 60000 }).out.trim()
    record.readiness = health
  } catch (healthErr) {
    remoteScript(rollbackCommand, { timeoutMs: 180000, allowFail: true })
    record.status = 'rolled_back'
    save('健康检查失败，已自动回切旧镜像：' + String(healthErr.message || healthErr))
    throw new Error('健康检查未通过，已回滚到旧镜像')
  }

  record.status = 'deployed'
  record.finishedAt = new Date().toISOString()
  save('生产服务端已切换上线并通过健康与云同步新路由门')
  console.log('DEPLOY_RESULT_JSON:' + JSON.stringify({ releaseId, status: record.status, releaseTag, previousImage: record.previousImage, postMigration: record.postMigration, readiness: record.readiness }))
} catch (error) {
  if (record.status !== 'rolled_back') record.status = rollbackPrepared ? 'stopped' : 'aborted_pre_backup'
  record.errorMessage = String(error && error.message ? error.message : error)
  fs.writeFileSync(path.join(outputDir, 'deployment.json'), JSON.stringify(record, null, 2))
  if (error && error.stdoutTail) console.error(String(error.stdoutTail).slice(-2000))
  console.error('DEPLOY_FAILED: ' + record.errorMessage)
  process.exit(1)
}
