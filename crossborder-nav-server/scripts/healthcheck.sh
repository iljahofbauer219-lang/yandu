#!/usr/bin/env bash
# 跨境导航站只读巡检：不改配置、不重启服务、不写数据库。
# 用法：
#   bash scripts/healthcheck.sh
#   ssh -o BatchMode=yes root@114.55.149.192 bash -s < scripts/healthcheck.sh
#   PUBLIC_BASE=http://114.55.149.192 bash scripts/healthcheck.sh
set -euo pipefail

SERVICE_NAME="${SERVICE_NAME:-crossborder-nav-server}"
CRON_SERVICE="${CRON_SERVICE:-crond}"
PUBLIC_BASE="${PUBLIC_BASE:-http://114.55.149.192}"
PUBLIC_BASE="${PUBLIC_BASE%/}"
LOCAL_HEALTH="${LOCAL_HEALTH:-http://127.0.0.1:8790/health}"
BACKUP_SCRIPT="${BACKUP_SCRIPT:-/opt/crossborder-nav-server/scripts/backup-db.sh}"
CRON_FILE="${CRON_FILE:-/etc/cron.d/crossborder-nav-backup}"
BACKUP_ROOT="${BACKUP_ROOT:-/opt/backups/crossborder-nav}"
DB_CONTAINER="${DB_CONTAINER:-yandu-db}"
DB_NAME="${DB_NAME:-crossborder_nav}"
DB_USER="${DB_USER:-yandu}"

file_mode() {
  stat -c '%a' "$1" 2>/dev/null || stat -f '%Lp' "$1"
}

http_code() {
  curl -sS -o /dev/null -m 15 -w '%{http_code}' "$1"
}

echo "[1/7] systemd 服务状态"
svc_state="$(systemctl is-active "$SERVICE_NAME" || true)"
[ "$svc_state" = "active" ] || { echo "[FAIL] $SERVICE_NAME 状态为 $svc_state"; exit 1; }
echo "[OK] $SERVICE_NAME = active"
cron_state="$(systemctl is-active "$CRON_SERVICE" || true)"
[ "$cron_state" = "active" ] || { echo "[FAIL] $CRON_SERVICE 状态为 $cron_state"; exit 1; }
echo "[OK] $CRON_SERVICE = active"

echo "[2/7] 定时备份文件与权限"
[ -f "$CRON_FILE" ] || { echo "[FAIL] 缺少 $CRON_FILE"; exit 1; }
[ "$(file_mode "$CRON_FILE")" = "644" ] || { echo "[FAIL] $CRON_FILE 权限须为 644，实际 $(file_mode "$CRON_FILE")"; exit 1; }
grep -q 'backup-db.sh' "$CRON_FILE" || { echo "[FAIL] $CRON_FILE 未包含 backup-db.sh"; exit 1; }
[ -f "$BACKUP_SCRIPT" ] || { echo "[FAIL] 缺少 $BACKUP_SCRIPT"; exit 1; }
[ "$(file_mode "$BACKUP_SCRIPT")" = "700" ] || { echo "[FAIL] $BACKUP_SCRIPT 权限须为 700，实际 $(file_mode "$BACKUP_SCRIPT")"; exit 1; }
echo "[OK] cron 644、backup-db.sh 700"

echo "[3/7] 最新自动备份产物"
latest_dir="$(find "$BACKUP_ROOT" -maxdepth 1 -type d -name 'auto-*' 2>/dev/null | sort | tail -n 1)"
[ -n "$latest_dir" ] || { echo "[FAIL] $BACKUP_ROOT 下无 auto-* 备份目录"; exit 1; }
dump_count="$(find "$latest_dir" -maxdepth 1 -type f -name '*.dump' | wc -l | tr -d ' ')"
[ "$dump_count" -ge 1 ] || { echo "[FAIL] $latest_dir 内无 .dump 备份文件"; exit 1; }
echo "[OK] 最新备份目录 $(basename "$latest_dir")（.dump 文件 $dump_count 个）"

echo "[4/7] 本机后端健康检查"
health_body="$(curl -fsS -m 10 "$LOCAL_HEALTH")"
echo "$health_body" | tr -d '[:space:]' | grep -q '"ok":true' || { echo "[FAIL] $LOCAL_HEALTH 响应异常：$health_body"; exit 1; }
echo "[OK] $LOCAL_HEALTH 正常"

echo "[5/7] 公网入口 HTTP 状态"
for path in /nav-api/health /nav/ /web/; do
  code="$(http_code "${PUBLIC_BASE}${path}")"
  [ "$code" = "200" ] || { echo "[FAIL] ${PUBLIC_BASE}${path} 返回 $code（期望 200）"; exit 1; }
  echo "[OK] ${PUBLIC_BASE}${path} -> 200"
done

echo "[6/7] 独立库只读计数（不触碰主库 yandu）"
db_counts="$(docker exec "$DB_CONTAINER" psql -U "$DB_USER" -d "$DB_NAME" -t -A -c "SELECT json_build_object('users',(SELECT count(*) FROM users),'articles',(SELECT count(*) FROM articles),'courses',(SELECT count(*) FROM courses),'plans',(SELECT count(*) FROM plans),'orders',(SELECT count(*) FROM orders),'auditLogs',(SELECT count(*) FROM audit_logs),'permissions',(SELECT count(*) FROM permissions),'rolePermissions',(SELECT count(*) FROM role_permissions));")"
echo "[OK] DB $DB_NAME 计数：$db_counts"

echo "[7/7] root crontab 非注释行数（只读展示）"
root_cron_lines="$(crontab -l 2>/dev/null | grep -v '^[[:space:]]*#' | grep -v '^[[:space:]]*$' | wc -l | tr -d ' ' || true)"
echo "[OK] root crontab 非注释行数 = $root_cron_lines（未做任何修改）"

echo "HEALTHCHECK PASS"
