# syntax=docker/dockerfile:1

FROM node:26-alpine AS base

#---------------------------------
# Stage 1: Install Dependencies
#---------------------------------

FROM base AS deps

WORKDIR /app

COPY package*.json .

RUN --mount=type=cache,target=/root/.npm \
    npm ci

#---------------------------------
# Stage 2: Build
#---------------------------------

FROM base AS build

WORKDIR /app

COPY --from=deps --chown=node:node /app/node_modules ./node_modules

COPY --chown=node:node . .

RUN chown node:node /app

USER node

RUN npm run build

#---------------------------------
# Stage 3: Production
#---------------------------------

FROM base AS production

ENV NODE_ENV=production

WORKDIR /app

COPY --from=build --chown=node:node /app/package*.json ./

# Runtime deps only; tsc/tsx/@types stay in the build stage
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev

COPY --from=build --chown=node:node /app/dist ./dist

USER node

EXPOSE 8000

CMD ["node", "dist/index.js"]