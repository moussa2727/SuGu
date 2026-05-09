# ============================================
# STAGE 1: BUILD
# ============================================
FROM node:20-alpine AS builder

# Installer openssl et les dépendances PostgreSQL
RUN apk add --no-cache openssl openssl-dev postgresql16-client

# Activer corepack pour pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Copier les fichiers de dépendances
COPY package.json pnpm-lock.yaml ./
COPY prisma ./prisma

# Installer les dépendances
RUN pnpm install --frozen-lockfile

# Générer Prisma Client
RUN pnpm prisma generate

# Copier le reste du code source
COPY . .

# Build l'application NestJS
RUN pnpm build

# ============================================
# STAGE 2: PRODUCTION
# ============================================
FROM node:20-alpine AS runner

# Installer openssl ET PostgreSQL client pour les migrations
RUN apk add --no-cache openssl openssl-dev postgresql16-client

# Activer corepack pour pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app

# Créer un utilisateur non-root pour la sécurité
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copier les fichiers nécessaires depuis le builder
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nodejs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nodejs:nodejs /app/pnpm-lock.yaml ./pnpm-lock.yaml

# Copier le script d'entrypoint
COPY --chown=nodejs:nodejs docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Passer à l'utilisateur non-root
USER nodejs

# Exposer le port
EXPOSE 10000

# Entrypoint pour gérer les migrations avant le démarrage
ENTRYPOINT ["docker-entrypoint.sh"]

# Commande par défaut
CMD ["node", "dist/src/main.js"]