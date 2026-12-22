# syntax=docker/dockerfile:1

# Image de production (forge, via Coolify) : construite par GitHub Actions,
# jamais sur le serveur. L'étage final ne contient que le front construit
# (dist/), le serveur empaqueté (dist-server/), les migrations et les quelques
# paquets que le bundle laisse dehors : pas de sources.

# --- Build ---------------------------------------------------------------------
# glibc (Debian) : les binaires de Vite+ et de sharp.
FROM node:26-slim AS build
WORKDIR /app

# Node 25+ ne fournit plus Corepack : on l'installe pour obtenir la version de
# pnpm de package.json (packageManager).
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    VP_GIT_HOOKS=0
RUN npm install --global corepack@0.36.0 && corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/pnpm/store \
    pnpm install --frozen-lockfile --store-dir /pnpm/store

COPY . .
RUN pnpm exec prisma generate && pnpm build && pnpm build:server

# Paquets chargés à l'exécution, hors du bundle : @react-pdf/renderer (et les
# polices standard de pdfkit, lues par des chemins calculés), sharp (binaire
# natif) et les polices du PDF (@fontsource, lues sur le disque). Mêmes
# versions que le lockfile, en node_modules plat.
RUN --mount=type=cache,target=/pnpm/store \
    mkdir /runtime \
    && cp pnpm-lock.yaml pnpm-workspace.yaml /runtime/ \
    && node -e " \
      const pkg = require('./package.json'); \
      const keep = ['@react-pdf/renderer', 'sharp', '@fontsource/caveat', \
        '@fontsource/courier-prime', '@fontsource/special-elite']; \
      const dependencies = Object.fromEntries(keep.map((n) => [n, pkg.dependencies[n]])); \
      require('fs').writeFileSync('/runtime/package.json', JSON.stringify({ \
        name: 'oniria-runtime', private: true, type: 'module', \
        packageManager: pkg.packageManager, dependencies }, null, 2));" \
    && cd /runtime \
    && pnpm install --prod --no-frozen-lockfile --config.node-linker=hoisted \
      --store-dir /pnpm/store

# --- Exécution -----------------------------------------------------------------
# Debian aussi : le binaire de sharp installé au build est celui de glibc.
FROM node:26-slim
WORKDIR /app

# wget pour les healthchecks : celui de l'image et celui de Coolify, qui
# remplace le premier et n'accepte que curl ou wget.
RUN apt-get update \
    && apt-get install -y --no-install-recommends wget \
    && rm -rf /var/lib/apt/lists/*

# L'image ne tourne que sur forge, contre sa propre base : elle applique les
# migrations en attente au démarrage (server/node.ts), DB_MIGRATE=0 pour s'en
# passer, puis rejoue les catalogues que possède le code (types de Corpus,
# potentiels, compétences) et remplit une seule fois le catalogue d'équipement
# du MJ, DB_SEED=0 pour s'en passer.
ENV NODE_ENV=production \
    PORT=3000 \
    STATIC_ROOT=/app/dist \
    MIGRATIONS_DIR=/app/migrations \
    DB_MIGRATE=1 \
    DB_SEED=1

COPY --from=build --chown=node:node /runtime/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/dist-server ./dist-server
COPY --from=build --chown=node:node /app/prisma/migrations ./migrations

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

# Compléter tous les catalogues à la main ; recrée aussi les modèles
# d'équipement que le MJ a retirés :
# docker exec <conteneur> node dist-server/seed.js
CMD ["node", "--enable-source-maps", "dist-server/node.js"]
