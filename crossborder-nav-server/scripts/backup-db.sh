#!/bin/sh
set -eu

umask 077

backup_root=${NAV_BACKUP_ROOT:-/opt/backups/crossborder-nav}
container=${NAV_DB_CONTAINER:-yandu-db}
db_user=${NAV_DB_USER:-yandu}
db_name=${NAV_DB_NAME:-crossborder_nav}
retention_days=${NAV_BACKUP_RETENTION_DAYS:-14}

mkdir -p "$backup_root"
chmod 700 "$backup_root"

stamp=$(date +%Y%m%d-%H%M%S)
tmp="$backup_root/.auto-$stamp.tmp"
final="$backup_root/auto-$stamp"

if [ -e "$final" ]; then
  echo "[backup] target already exists: $final" >&2
  exit 1
fi

cleanup() {
  if [ -d "$tmp" ]; then
    rm -rf "$tmp"
  fi
}
trap cleanup EXIT INT TERM

mkdir -p "$tmp"
chmod 700 "$tmp"

echo "[backup] dumping $db_name from container $container ..."
docker exec "$container" pg_dump -U "$db_user" -Fc "$db_name" > "$tmp/crossborder-nav.pg.dump"

if [ ! -s "$tmp/crossborder-nav.pg.dump" ]; then
  echo "[backup] dump file is empty" >&2
  exit 1
fi

docker exec -i "$container" pg_restore --list < "$tmp/crossborder-nav.pg.dump" > "$tmp/TOC.txt"
toc_lines=$(wc -l < "$tmp/TOC.txt" | tr -d ' ')
if [ "$toc_lines" -lt 10 ]; then
  echo "[backup] archive TOC looks too small ($toc_lines lines)" >&2
  exit 1
fi

(
  cd "$tmp"
  sha256sum crossborder-nav.pg.dump > SHA256SUMS
  sha256sum -c SHA256SUMS
)

mv "$tmp" "$final"
trap - EXIT INT TERM

find "$backup_root" -maxdepth 1 -type d -name 'auto-*' -mtime "+$retention_days" -exec rm -rf {} +

echo "[backup] done: $final (TOC entries: $toc_lines, retention: ${retention_days}d)"
