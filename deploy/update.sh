#!/usr/bin/env bash
# Every minute from cron: asks the dashboard whether the owner picked a version, then pulls and starts it.
# Rolls back to the version that was running if the new one doesn't come up healthy.
set -euo pipefail
umask 077

cd "$(dirname "$0")"
exec 9>.update.lock
flock -n 9 || exit 0

env_value() {
  sed -n "s/^$1=//p" .env | tail -n 1
}

DOMAIN=$(env_value DOMAIN)
SECRET=$(env_value DEPLOY_AGENT_SECRET)
[ -n "$DOMAIN" ] && [ -n "$SECRET" ] || exit 0

call() {
  curl -fsS --max-time 20 -X POST "https://$DOMAIN/api/internal/deploy/$1" \
    -H @<(printf 'x-deploy-secret: %s\n' "$SECRET") "${@:2}"
}

JOB=$(call claim) || exit 0
[ -n "$JOB" ] || exit 0
read -r ID TAG <<<"$JOB"
[[ "$ID" =~ ^[0-9]+$ && "$TAG" =~ ^[0-9a-f]{40}$ ]] || { echo "unexpected answer from the dashboard" >&2; exit 1; }

report() {
  local status=$1 error=${2:-}
  for attempt in 1 2 3 4 5 6; do
    call report -H 'content-type: application/json' \
      --data "{\"id\":$ID,\"status\":\"$status\"${error:+,\"error\":\"$error\"}}" >/dev/null && return 0
    sleep $((attempt * 10))
  done
  echo "could not report to the dashboard" >&2
}

set_tag() {
  sed -i "s/^APP_TAG=.*/APP_TAG=$1/" .env
}

healthy() {
  for _ in $(seq 1 36); do
    [ "$(docker inspect -f '{{.State.Health.Status}}' ghazaly-web 2>/dev/null)" = healthy ] && return 0
    sleep 5
  done
  return 1
}

PREVIOUS=$(env_value APP_TAG)
echo "$(date -Iseconds) updating $PREVIOUS -> $TAG"

if ! APP_TAG=$TAG docker compose pull --quiet web; then
  report failed "السيرفر ما قدرش يسحب النسخة من GHCR"
  exit 1
fi

set_tag "$TAG"
if docker compose up -d web && healthy; then
  docker image prune -f >/dev/null
  report succeeded
  exit 0
fi

set_tag "$PREVIOUS"
docker compose up -d web || true
report failed "النسخة الجديدة ما اشتغلتش، ورجعنا للي قبلها"
exit 1
