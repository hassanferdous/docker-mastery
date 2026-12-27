FROM node:26-alpine AS base
WORKDIR /app
COPY --chown=node:node package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
	npm ci --omit=dev
COPY --chown=node:node . .
USER node
EXPOSE 8000
CMD [ "node", "index.js" ]