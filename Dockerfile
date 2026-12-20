# syntax=docker/dockerfile:1

# IMPORTANT: The Playwright Docker base image tag MUST match the exact
# `playwright` npm version installed in package-lock.json (currently 1.66.1).
ARG PLAYWRIGHT_VERSION=1.66.1

FROM node:26-bookworm-slim AS builder
WORKDIR /app

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/

RUN npm ci

COPY packages/shared packages/shared
COPY apps/api apps/api
COPY apps/web apps/web
COPY scripts/download-geoip.mjs scripts/download-geoip.mjs

RUN npm run build \
 && node scripts/download-geoip.mjs /app/data/geoip \
 && npm prune --omit=dev

FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3001 \
    HOST=0.0.0.0 \
    WEB_DIST_DIR=/app/apps/web/dist \
    GEOIP_DIR=/app/data/geoip \
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

# Copy production dependencies, built artifacts, and DB-IP Lite databases.
COPY --from=builder --chown=pwuser:pwuser /app/package.json ./
COPY --from=builder --chown=pwuser:pwuser /app/node_modules ./node_modules
COPY --from=builder --chown=pwuser:pwuser /app/packages/shared/package.json ./packages/shared/
COPY --from=builder --chown=pwuser:pwuser /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder --chown=pwuser:pwuser /app/apps/api/package.json ./apps/api/
COPY --from=builder --chown=pwuser:pwuser /app/apps/api/dist ./apps/api/dist
COPY --from=builder --chown=pwuser:pwuser /app/apps/web/dist ./apps/web/dist
COPY --from=builder --chown=pwuser:pwuser /app/data/geoip ./data/geoip

USER pwuser
EXPOSE 3001

# Run with `docker run --init` (or `init: true` in docker-compose.yml) so PID 1
# reaps zombie Chromium processes and forwards SIGTERM cleanly.
ENTRYPOINT ["node", "apps/api/dist/server.js"]
