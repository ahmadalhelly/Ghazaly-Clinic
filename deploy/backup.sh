#!/usr/bin/env bash
# Daily: encrypted database dump plus an incremental, encrypted copy of uploaded media, both kept off the server.
set -euo pipefail
umask 077

cd "$(dirname "$0")"

env_value() {
  sed -n "s/^$1=//p" .env | tail -n 1
}

REMOTE=$(env_value BACKUP_REMOTE)
MEDIA_REMOTE=$(env_value BACKUP_MEDIA_REMOTE)
DOMAIN=$(env_value DOMAIN)
REPORT_SECRET=$(env_value BACKUP_REPORT_SECRET)
STARTED=$(date -Iseconds)
PASSPHRASE_FILE="$HOME/.config/ghazaly/backup-passphrase"
KEEP_DAYS=30
STAMP=$(date +%Y%m%d-%H%M)

# Tells the dashboard how the run went, so the backup card can warn when a night is missed.
report() {
  local status=$1 error=${2:-}
  [ -n "$DOMAIN" ] && [ -n "$REPORT_SECRET" ] || return 0
  curl -fsS --max-time 15 -X POST "https://$DOMAIN/api/internal/backup-report" \
    -H 'content-type: application/json' -H @<(printf 'x-backup-secret: %s\n' "$REPORT_SECRET") \
    --data "{\"status\":\"$status\",\"startedAt\":\"$STARTED\",\"finishedAt\":\"$(date -Iseconds)\"${error:+,\"error\":\"$error\"}${SIZE:+,\"sizeBytes\":$SIZE}}" \
    >/dev/null || echo "could not report to the dashboard" >&2
}
trap 'report failed "backup.sh stopped at line $LINENO"' ERR

fail() {
  echo "$1" >&2
  report failed "$1"
  exit 1
}

[ -n "$REMOTE" ] || fail "BACKUP_REMOTE is not set"
[ -n "$MEDIA_REMOTE" ] || fail "BACKUP_MEDIA_REMOTE is not set"
[ -r "$PASSPHRASE_FILE" ] || fail "passphrase file is missing"

mkdir -p backups
DUMP="backups/db-$STAMP.dump.gpg"
docker compose exec -T db pg_dump -U postgres --format=custom ghazaly \
  | gpg --batch --yes --quiet --symmetric --cipher-algo AES256 \
      --passphrase-file "$PASSPHRASE_FILE" --output "$DUMP"

find backups -name 'db-*.gpg' -mtime +"$KEEP_DAYS" -delete
rclone copy backups "$REMOTE/db" --include 'db-*.gpg'
rclone delete "$REMOTE/db" --min-age "${KEEP_DAYS}d"

MEDIA_DIR=$(docker volume inspect ghazaly_media --format '{{ .Mountpoint }}')
# Files removed from the dashboard are moved aside instead of deleted, so a mistaken delete can be undone.
rclone sync "$MEDIA_DIR" "$MEDIA_REMOTE/current" --backup-dir "$MEDIA_REMOTE/removed/$STAMP"

SIZE=$(stat -c %s "$DUMP")
trap - ERR
report succeeded
