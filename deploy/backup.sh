#!/usr/bin/env bash
# Daily: encrypted database dump and media archive, kept locally for 14 days and copied off the server.
set -euo pipefail
umask 077

cd "$(dirname "$0")"

env_value() {
  sed -n "s/^$1=//p" .env | tail -n 1
}

REMOTE=$(env_value BACKUP_REMOTE)
PASSPHRASE_FILE="$HOME/.config/ghazaly/backup-passphrase"
KEEP_DAYS=14
STAMP=$(date +%Y%m%d-%H%M)

[ -n "$REMOTE" ] || { echo "BACKUP_REMOTE is not set" >&2; exit 1; }
[ -r "$PASSPHRASE_FILE" ] || { echo "passphrase file is missing" >&2; exit 1; }

encrypt() {
  gpg --batch --yes --quiet --symmetric --cipher-algo AES256 \
    --passphrase-file "$PASSPHRASE_FILE" --output "$1"
}

mkdir -p backups
docker compose exec -T db pg_dump -U postgres --format=custom ghazaly | encrypt "backups/db-$STAMP.dump.gpg"
docker compose exec -T web tar -C /app/media -czf - . | encrypt "backups/media-$STAMP.tar.gz.gpg"

find backups -name '*.gpg' -mtime +"$KEEP_DAYS" -delete
rclone copy backups "$REMOTE" --include '*.gpg' --max-age 25h
