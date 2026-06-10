# ============================================
# STAGE 1 — DEPENDENCIES
# ============================================
FROM oven/bun:1 AS deps

WORKDIR /app

RUN apt-get update && apt-get install -y \
    openssl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package.json bun.lockb* ./
COPY prisma ./prisma

RUN bun install --frozen-lockfile

# ============================================
# STAGE 2 — BUILD
# ============================================
FROM oven/bun:1 AS builder

WORKDIR /app

RUN apt-get update && apt-get install -y \
    openssl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json ./bun.lockb* ./
COPY --from=deps /app/prisma ./prisma
COPY . .

RUN bunx prisma generate
RUN bun run build

# ============================================
# STAGE 3 — PRODUCTION
# ============================================
FROM oven/bun:1-slim AS runner

WORKDIR /app

ENV NODE_ENV=production \
    PORT=10000

RUN apt-get update && apt-get install -y \
    openssl \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

RUN groupadd -g 1001 bunjs && \
    useradd -u 1001 -g bunjs -s /bin/sh -m bunjs

COPY --from=builder --chown=bunjs:bunjs /app/dist ./dist
COPY --from=builder --chown=bunjs:bunjs /app/node_modules ./node_modules
COPY --from=builder --chown=bunjs:bunjs /app/prisma ./prisma
COPY --from=builder --chown=bunjs:bunjs /app/package.json ./package.json

USER bunjs

EXPOSE ${PORT}

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:${PORT}/health || exit 1

CMD ["sh", "-c", "bunx prisma migrate deploy && bun dist/src/main.js"]