# syntax=docker/dockerfile:1

# Define Base Image
ARG NODE_VERSION=26-alpine

FROM node:${NODE_VERSION} AS base

# ============================================
# Stage 1: Dependencies Installation Stage
# ============================================
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
	npm ci --no-audit --no-fund

# ============================================
# Stage 2: Run production build
# ============================================
FROM base AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY /src ./src
RUN npm run build


# ============================================
# Stage 3: production-only dependencies
# ============================================
FROM base AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
	npm ci --omit=dev --no-audit --no-fund




# ============================================
# Stage 4: Runner
# ============================================
FROM base AS runner
ENV NODE_ENV=production
ENV PORT=8000
WORKDIR /app
COPY --chown=node:node --from=prod-deps /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/dist ./dist
COPY package.json ./
USER node
EXPOSE 8000
CMD ["node", "dist/index.js"]







