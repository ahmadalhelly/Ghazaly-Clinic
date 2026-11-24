#!/usr/bin/env bash
# Daily: encrypted database dump and media archive, kept locally for 14 days and copied off the server.
set -euo pipefail
umask 077

cd "$(dirname "$0")"

env_value() {
  sed -n "s/^$1=//p" .env | tail -n 1
}

REMOTE=$(env_value BACKUP_REMOTE)
DOMAIN=$(env_value DOMAIN)
REPORT_SECRET=$(env_value BACKUP_REPORT_SECRET)
STARTED=$(date -Iseconds)
PASSPHRASE_FILE="$HOME/.config/ghazaly/backup-passphrase"
KEEP_DAYS=14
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

[ -n "$REMOTE" ] || { echo "BACKUP_REMOTE is not set" >&2; report failed "BACKUP_REMOTE is not set"; exit 1; }
[ -r "$PASSPHRASE_FILE" ] || { echo "passphrase file is missing" >&2; report failed "passphrase file is missing"; exit 1; }

encrypt() {
  gpg --batch --yes --quiet --symmetric --cipher-algo AES256 \
    --passphrase-file "$PASSPHRASE_FILE" --output "$1"
}

mkdir -p backups
docker compose exec -T db pg_dump -U postgres --format=custom ghazaly | encrypt "backups/db-$STAMP.dump.gpg"
docker compose exec -T web tar -C /app/media -czf - . | encrypt "backups/media-$STAMP.tar.gz.gpg"

find backups -name '*.gpg' -mtime +"$KEEP_DAYS" -delete
rclone copy backups "$REMOTE" --include '*.gpg' --max-age 25h

SIZE=$(du -cb backups/*-"$STAMP".*.gpg | tail -n 1 | cut -f 1)
trap - ERR
report succeeded
