# syntax=docker/dockerfile:1.7
ARG NODE_IMAGE=node:22.23.5-alpine3.24

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

FROM ${NODE_IMAGE} AS build
WORKDIR /app
RUN corepack enable
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The config validates its environment at import time. These placeholders only satisfy
# that check during the build; real values are injected when the container starts.
RUN DATABASE_URL=postgres://build:build@127.0.0.1:1/build \
    PAYLOAD_SECRET=build-time-placeholder-not-a-secret-000 \
    SITE_URL=https://build.invalid \
    NOTION_TOKEN=build \
    NOTION_SCHEDULE_DATA_SOURCE_ID=00000000-0000-4000-8000-000000000000 \
    NOTION_CLOSURES_DATA_SOURCE_ID=00000000-0000-4000-8000-000000000000 \
    NOTION_PRICES_DATA_SOURCE_ID=00000000-0000-4000-8000-000000000000 \
    N8N_WEBHOOK_BASE=https://build.invalid \
    N8N_WEBHOOK_SECRET=build-time-placeholder \
    pnpm build

FROM ${NODE_IMAGE} AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
# pg_dump for the "Backup to Drive" button; it must match the Postgres 17 server.
RUN apk add --no-cache postgresql17-client \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
RUN mkdir -p media && chown node:node media
USER node
ARG APP_VERSION
ENV APP_VERSION=${APP_VERSION}
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/admin/login').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
