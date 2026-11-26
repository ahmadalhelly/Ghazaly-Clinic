#!/bin/sh
# Run by cron: each site folder pulls its image tag (main or preview)
# and restarts only when GitHub has published a newer build.
set -eu

for dir in "$HOME/sites/ghazaly-web" "$HOME/sites/ghazaly-preview"; do
  [ -f "$dir/docker-compose.yml" ] || continue
  (cd "$dir" && docker compose pull --quiet web && docker compose up -d --quiet-pull)
done
docker image prune -f --filter 'until=168h' >/dev/null
