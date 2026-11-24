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
PASSPHRASE_FILE="$HOME/.config/ghazaly/backup-passphrase"
KEEP_DAYS=30
STAMP=$(date +%Y%m%d-%H%M)

[ -n "$REMOTE" ] || { echo "BACKUP_REMOTE is not set" >&2; exit 1; }
[ -n "$MEDIA_REMOTE" ] || { echo "BACKUP_MEDIA_REMOTE is not set" >&2; exit 1; }
[ -r "$PASSPHRASE_FILE" ] || { echo "passphrase file is missing" >&2; exit 1; }

mkdir -p backups
docker compose exec -T db pg_dump -U postgres --format=custom ghazaly \
  | gpg --batch --yes --quiet --symmetric --cipher-algo AES256 \
      --passphrase-file "$PASSPHRASE_FILE" --output "backups/db-$STAMP.dump.gpg"

find backups -name 'db-*.gpg' -mtime +"$KEEP_DAYS" -delete
rclone copy backups "$REMOTE/db" --include 'db-*.gpg'
rclone delete "$REMOTE/db" --min-age "${KEEP_DAYS}d"

MEDIA_DIR=$(docker volume inspect ghazaly_media --format '{{ .Mountpoint }}')
# Files removed from the dashboard are moved aside instead of deleted, so a mistaken delete can be undone.
rclone sync "$MEDIA_DIR" "$MEDIA_REMOTE/current" --backup-dir "$MEDIA_REMOTE/removed/$STAMP"
