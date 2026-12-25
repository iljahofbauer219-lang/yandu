#!/usr/bin/env python3
"""发布 SUPPLY 候选组织共享服务端（第二阶段）。

派生自 deploy-erp-production.py，针对共享改造做三处适配：
  1. vendoring 本地 workspace 包 @sourcing/candidate-domain（dist + package.json）进镜像，
     服务端依赖改为 file:./vendor/candidate-domain，干净容器 npm ci 可解析；
  2. 服务端 build 脚本去掉 ../packages 前缀（domain 已预构建随包上传）；
  3. 本次仅应用第 16 条迁移（共享导入幂等表），不跑 ERP 角色迁移，避免扰动既有自定义角色权限。

保留旧镜像、生产库自定义格式备份、媒体卷与原服务配置；构建/迁移/健康任一失败即中止或自动回切。
不提交 Git，不上传本地环境文件、密钥、用户数据或 mock 验证脚本。
"""
import argparse
import hashlib
import io
import json
import pathlib
import shlex
import subprocess
import tarfile
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1]
SSH = ['ssh', '-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=8', '-o', 'StrictHostKeyChecking=yes', '-o', 'UpdateHostKeys=no', 'root@114.55.149.192']
BASE = '/opt/yandu/app/docker-compose.yaml'
DOMAIN = ROOT / 'packages' / 'candidate-domain'
SHARING_MIGRATION = '20261220150000_add_shared_candidate_import_operations'
INBOUND_MIGRATION = '20261225000000_add_inbound_queue_items'
EXPECTED_PRE_MIGRATIONS = 17
EXPECTED_POST_MIGRATIONS = 18


def remote(command, data=None, timeout=180):
    result = subprocess.run(SSH + [command], input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=timeout)
    if result.returncode:
        if command.startswith('docker build '):
            print((result.stdout + result.stderr).decode(errors='replace')[-4000:], flush=True)
        raise RuntimeError('远端步骤失败，退出码 ' + str(result.returncode))
    return result.stdout


def archive_file(archive, name, content):
    info = tarfile.TarInfo(name)
    info.size = len(content)
    info.mode = 0o600
    archive.addfile(info, io.BytesIO(content))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--execute', action='store_true', required=True)
    parser.parse_args()
    release_id = 'supply-sharing-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    dest = '/opt/yandu/releases/' + release_id
    output = ROOT / 'artifacts' / 'erp-production' / release_id
    output.mkdir(parents=True, exist_ok=False)
    record = {'release': release_id, 'remoteDirectory': dest, 'status': 'preparing', 'steps': []}

    def save(step):
        record['steps'].append(step)
        (output / 'deployment.json').write_text(json.dumps(record, ensure_ascii=False, indent=2))
        print(step, flush=True)

    try:
        # ---- 只读预检 ----
        deployed = json.loads(remote('docker inspect yandu-app'))[0]
        old_image = deployed['Image']
        assert deployed['Config']['Labels']['com.docker.compose.project'] == 'app'
        assert deployed['Config']['Labels']['com.docker.compose.service'] == 'app'
        compose = json.loads(remote('docker compose -p app -f ' + BASE + ' config --format json'))
        environment = compose['services']['app']['environment']
        assert environment.get('MEDIA_DRIVER', 'local') == 'local'
        assert environment.get('MEDIA_LOCAL_DIR') == '/app/data/media'
        assert environment.get('DATABASE_URL') and environment.get('JWT_SECRET')
        assert len(environment['JWT_SECRET']) >= 20
        assert any(m.get('Name') == 'app_media-data' for m in deployed['Mounts'])
        assert environment.get('PRODUCT_PAGES_DIR') == '/app/data/product-pages'
        assert environment.get('AI_ASSETS_DIR') == '/app/data/ai-assets'
        assert any(m.get('Name') == 'app_product-pages-data' for m in deployed['Mounts'])
        assert any(m.get('Name') == 'app_ai-assets-data' for m in deployed['Mounts'])
        query = 'SELECT migration_name,checksum FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL'
        js = 'const p=new (require("@prisma/client").PrismaClient)();p.$queryRawUnsafe(' + json.dumps(query) + ').then(r=>console.log(JSON.stringify(r))).finally(()=>p.$disconnect())'
        migrations = json.loads(remote('docker exec -w /app yandu-app node -e ' + shlex.quote(js)))
        local_migrations = ROOT / 'server/prisma/migrations'
        for migration in migrations:
            source = local_migrations / migration['migration_name'] / 'migration.sql'
            assert source.exists(), '生产存在本地未记录迁移，停止'
            assert hashlib.sha256(source.read_bytes()).hexdigest() == migration['checksum'], '既有迁移校验和不一致，停止'
        assert (local_migrations / SHARING_MIGRATION / 'migration.sql').exists(), '本地缺少共享导入迁移，停止'
        sharing_applied = any(m['migration_name'] == SHARING_MIGRATION for m in migrations)
        assert sharing_applied, '共享迁移未应用，停止'
        inbound_applied = any(m['migration_name'] == INBOUND_MIGRATION for m in migrations)
        assert len(migrations) in (EXPECTED_PRE_MIGRATIONS, EXPECTED_POST_MIGRATIONS), '生产迁移数量与预期不符（应为 %d 或 %d），请重新核查' % (EXPECTED_PRE_MIGRATIONS, EXPECTED_POST_MIGRATIONS)
        if inbound_applied:
            assert len(migrations) == EXPECTED_POST_MIGRATIONS, '队列迁移已应用但迁移总数不符，停止'
        else:
            assert len(migrations) == EXPECTED_PRE_MIGRATIONS, '队列迁移未应用但迁移总数不符，停止'
        # domain 必须已预构建
        assert (DOMAIN / 'dist' / 'index.js').exists(), 'domain dist 未构建，先运行 npm --prefix packages/candidate-domain run build'
        record['previousImage'] = old_image
        record['preExistingMigrations'] = len(migrations)
        record['sharingAlreadyApplied'] = sharing_applied
        record['inboundAlreadyApplied'] = inbound_applied
        save('生产容器、卷、配置、既有迁移校验通过；队列迁移' + ('已应用（续跑切换）' if inbound_applied else '待应用'))

        # ---- 备份与回滚件 ----
        rollback_tag = 'yandu-erp:rollback-' + release_id
        release_tag = 'yandu-erp:' + release_id
        qdest = shlex.quote(dest)
        remote('umask 077; mkdir -p ' + qdest + '/backup ' + qdest + '/source; docker image tag ' + old_image + ' ' + rollback_tag)
        # 压平 rollback 基础镜像（export/import 重置层深）：重复部署 FROM 上一轮 rollback 会使
        # BuildKit 快照层链累积过深报 "max depth exceeded"；压平为单层基础镜像杜绝累积（文件系统不变，回滚仍为旧代码）。
        remote('cid=$(docker create ' + rollback_tag + '); docker export "$cid" | docker import - ' + rollback_tag + '; docker rm "$cid"', timeout=600)
        record['rollbackImage'] = rollback_tag
        remote('umask 077; docker exec yandu-db sh -c ' + shlex.quote('pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc') + ' > ' + qdest + '/backup/database.dump', timeout=600)
        remote('docker exec -i yandu-db pg_restore --list < ' + qdest + '/backup/database.dump', timeout=180)
        remote('umask 077; docker exec yandu-app tar -C /app/data/media -czf - . > ' + qdest + '/backup/media.tar.gz', timeout=600)
        remote('umask 077; tar --exclude=node_modules --exclude=dist -C /opt/yandu/app -czf ' + qdest + '/backup/server-config-source.tar.gz .', timeout=600)
        backup_sizes = remote('stat -c "%n %s bytes" ' + qdest + '/backup/*').decode().strip()
        record['backups'] = backup_sizes.splitlines()
        record['backupValidation'] = 'pg_restore --list 通过；未执行完整恢复演练'
        save('已保留旧镜像、数据库自定义格式备份、媒体卷及原服务配置')

        # ---- 打包源码 + vendored domain ----
        package = io.BytesIO()
        with tarfile.open(fileobj=package, mode='w:gz') as archive:
            for directory in ['src', 'prisma']:
                for path in sorted((ROOT / 'server' / directory).rglob('*')):
                    if path.is_file() and '__tests__' not in path.parts:
                        archive.add(path, arcname=str(path.relative_to(ROOT / 'server')))
            for name in ['tsconfig.json', 'scripts/migrate-erp-roles.ts']:
                archive.add(ROOT / 'server' / name, arcname=name)
            # vendored domain：package.json + 运行时 dist（不含测试）
            archive.add(DOMAIN / 'package.json', arcname='vendor/candidate-domain/package.json')
            for path in sorted((DOMAIN / 'dist').glob('*')):
                if path.is_file() and (path.name.endswith('.js') or path.name.endswith('.d.ts')):
                    archive.add(path, arcname='vendor/candidate-domain/dist/' + path.name)
            manifest = json.loads((ROOT / 'server/package.json').read_text())
            lock = json.loads((ROOT / 'server/package-lock.json').read_text())
            for group in ['dependencies', 'devDependencies']:
                for name in list(manifest[group]):
                    if name in ['@electric-sql/pglite', '@electric-sql/pglite-socket']:
                        del manifest[group][name]
                        continue
                    if name == '@sourcing/candidate-domain':
                        manifest[group][name] = 'file:./vendor/candidate-domain'
                        continue
                    entry = lock['packages']['node_modules/' + name]
                    if entry.get('link'):
                        entry = lock['packages'][entry['resolved']]
                    manifest[group][name] = entry['version']
            # 容器内 domain 已预构建，build 不再走 ../packages 前缀
            manifest['scripts']['build'] = 'tsc -p tsconfig.json'
            record['deploymentDependencies'] = manifest['dependencies']
            record['deploymentBuildDependencies'] = manifest['devDependencies']
            archive_file(archive, 'package.json', json.dumps(manifest, indent=2).encode())
            dockerfile = f'''FROM {rollback_tag}
WORKDIR /erp
COPY package.json ./
COPY vendor ./vendor
RUN npm install --package-lock-only --include=dev --ignore-scripts --registry=https://registry.npmmirror.com && npm ci --include=dev --registry=https://registry.npmmirror.com
COPY . .
RUN ./node_modules/.bin/prisma generate && npm run build
EXPOSE 8787
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node dist/src/index.js"]
'''
            archive_file(archive, 'Dockerfile', dockerfile.encode())
            archive_file(archive, '.dockerignore', b'.env\n.env.*\n/node_modules\n/dist\n')
        content = package.getvalue()
        record['sourceArchiveSha256'] = hashlib.sha256(content).hexdigest()
        remote('tar -xzf - -C ' + qdest + '/source', data=content)
        save('发布源码与 vendored domain 已上传，未上传环境文件、密钥、用户数据或验证脚本')
        remote('DOCKER_BUILDKIT=1 docker build -t ' + release_tag + ' ' + qdest + '/source', timeout=1200)
        record['image'] = release_tag
        record['imageId'] = remote('docker image inspect --format "{{.Id}}" ' + release_tag).decode().strip()
        lock_bytes = remote('docker run --rm --entrypoint node ' + release_tag + ' -e ' + shlex.quote('process.stdout.write(require("fs").readFileSync("/erp/package-lock.json","utf8"))'))
        (output / 'deployed-package-lock.json').write_bytes(lock_bytes)
        record['deployedLockSha256'] = hashlib.sha256(lock_bytes).hexdigest()
        save('可移植锁文件安装、Prisma Client 生成和服务端构建通过')

        # ---- compose overlay 与回滚件 ----
        overlay = {'services': {'app': {'image': release_tag, 'working_dir': '/erp', 'environment': {
            'MEDIA_PUBLIC_BASE_URL': 'http://114.55.149.192', 'ERP_PATROL_ENABLED': 'false'
        }}}}
        upload = io.BytesIO()
        with tarfile.open(fileobj=upload, mode='w:gz') as archive:
            archive_file(archive, 'compose.erp.json', json.dumps(overlay).encode())
            archive_file(archive, 'compose.rollback.json', json.dumps({'services': {'app': {'image': rollback_tag}}}).encode())
        remote('tar -xzf - -C ' + qdest, data=upload.getvalue())
        command = 'docker compose -p app -f ' + BASE + ' -f ' + dest + '/compose.erp.json'
        rollback_command = 'docker compose -p app -f ' + BASE + ' -f ' + dest + '/compose.rollback.json up -d --no-deps --no-build app'
        record['composeCommand'] = command
        record['rollbackCommand'] = rollback_command

        # ---- 应用第 16 条迁移（运行容器尚未切换）----
        remote(command + ' run --rm --no-deps app ./node_modules/.bin/prisma migrate deploy', timeout=300)
        post_js = 'const p=new (require("@prisma/client").PrismaClient)();(async()=>{const m=await p.$queryRawUnsafe("SELECT count(*)::int AS n FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL");const t=await p.$queryRawUnsafe("SELECT to_regclass(\'public.shared_candidate_import_operations\')::text AS t");const q=await p.$queryRawUnsafe("SELECT to_regclass(\'public.inbound_queue_items\')::text AS q");console.log(JSON.stringify({migrations:m[0].n,sharingTable:t[0].t,inboundTable:q[0].q}));await p.$disconnect()})()'
        post = json.loads(remote(command + ' run --rm --no-deps app node -e ' + shlex.quote(post_js), timeout=120))
        assert post['migrations'] == EXPECTED_POST_MIGRATIONS, '迁移后数量不符：%s' % post
        assert post['sharingTable'] == 'shared_candidate_import_operations', '共享导入表未创建：%s' % post
        assert post['inboundTable'] == 'inbound_queue_items', '入库队列表未创建：%s' % post
        record['postMigration'] = post
        save('生产数据库入库队列增量迁移执行成功，队列表已创建')

        # ---- 切换业务容器并健康门 ----
        remote(command + ' up -d --no-deps --no-build app', timeout=180)
        try:
            health_js = '''async function check(){for(let i=0;i<30;i++){try{const a=await fetch("http://127.0.0.1:8787/health");const b=await fetch("http://127.0.0.1:8787/api/erp/products");const c=await fetch("http://127.0.0.1:8787/api/auth/me");const d=await fetch("http://127.0.0.1:8787/api/collection/candidates/reread-facts",{method:"POST"});const e=await fetch("http://127.0.0.1:8787/api/collection/tasks/import-plugin-candidates",{method:"POST"});const f=await fetch("http://127.0.0.1:8787/api/collection/inbound");if(a.status===200&&b.status===401&&c.status===401&&d.status===401&&e.status===401&&f.status===401){console.log("health=200 erp=401 auth=401 reread=401 import=401 inbound=401");return}}catch{}await new Promise(r=>setTimeout(r,1000))}process.exit(1)}check()'''
            probe = remote('docker exec yandu-app node -e ' + shlex.quote(health_js), timeout=60).decode().strip()
            record['readiness'] = probe
        except Exception:
            remote(rollback_command, timeout=180)
            record['status'] = 'rolled_back'
            save('基础健康检查失败，已回切旧镜像，保留新增兼容表，不回滚生产数据')
            raise
        record['status'] = 'deployed_pending_business_verification'
        record['finishedAt'] = datetime.now(timezone.utc).isoformat()
        save('仅业务容器已更新，健康与鉴权及共享路由检查通过，等待真实业务及客户端验证')
        print('部署记录：' + str(output / 'deployment.json'), flush=True)
    except Exception as error:
        if record['status'] != 'rolled_back':
            record['status'] = 'stopped'
        record['errorType'] = type(error).__name__
        record['errorCode'] = str(error) if isinstance(error, (AssertionError, RuntimeError)) else type(error).__name__
        (output / 'deployment.json').write_text(json.dumps(record, ensure_ascii=False, indent=2))
        print('部署中止，详见脱敏部署记录；未自动重试。', flush=True)
        raise SystemExit(1)


if __name__ == '__main__':
    main()
