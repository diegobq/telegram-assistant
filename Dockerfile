# syntax=docker/dockerfile:1

# ============================================================
# Telegram Assistant — multi-stage build
# Node 26 matches .nvmrc (26.15.0) and package.json engines/devEngines.
# ============================================================

ARG NODE_VERSION=26

# ---- Build stage: install deps + compile TypeScript ----
FROM node:${NODE_VERSION}-slim AS builder

# pnpm version must match "packageManager" in package.json
ENV PNPM_VERSION=10.27.0
RUN npm install -g pnpm@${PNPM_VERSION}

WORKDIR /app

# Manifests first (layer caching); lockfile => reproducible installs
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Source + config, then build to ./dist
COPY tsconfig.json ./
COPY src ./src
RUN pnpm build

# ---- Runtime stage: production deps + built output ----
FROM node:${NODE_VERSION}-slim AS runner

ENV PNPM_VERSION=10.27.0
RUN npm install -g pnpm@${PNPM_VERSION}

WORKDIR /app

# Production dependencies only, still locked to the lockfile
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

# Built JavaScript from the builder stage
COPY --from=builder /app/dist ./dist

# Run as the non-root "node" user provided by the base image
USER node

# The bot binds to $PORT (health endpoint) and polls Telegram via long-polling.
EXPOSE 8080

CMD ["node", "dist/index.js"]
