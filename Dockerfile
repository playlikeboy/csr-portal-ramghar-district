# Ramgarh CSR Connect — self-hosted Node.js image (PostgreSQL + local disk storage).
# See docs/handover/SELF-HOSTING.md. The Cloudflare Workers deployment does not use this file.
#
# Targets:
#   tools  — full source and dependencies; runs migrations, the demo seed and create-admin.
#   runner — the slim production server (default).

# ---------- dependencies ----------
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---------- build ----------
FROM node:22-bookworm-slim AS tools
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Some public pages are pre-rendered at build time and read DEMO_MODE then, so DEMO_MODE is a build argument:
# change it in .env and rebuild (docker compose up -d --build). The database URL and secret below are
# placeholders that only satisfy configuration checks during the build; nothing connects to them.
ARG DEMO_MODE=false
# BUILD_TARGET=node produces .next/standalone (see next.config.ts).
RUN DEMO_MODE=$DEMO_MODE \
    DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build \
    BETTER_AUTH_SECRET=build-time-placeholder-not-used-at-runtime-000000 \
    npm run build:node

# ---------- runtime ----------
FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    DATABASE_DRIVER=pg \
    STORAGE_DRIVER=local \
    STORAGE_DIR=/data/uploads
COPY --from=tools --chown=node:node /app/.next/standalone ./
COPY --from=tools --chown=node:node /app/.next/static ./.next/static
COPY --from=tools --chown=node:node /app/public ./public
RUN mkdir -p /data/uploads && chown -R node:node /data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
