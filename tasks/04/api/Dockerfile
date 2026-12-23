FROM node:26-alpine

ENV NODE_ENV=production
ENV PORT=8000

WORKDIR /app

# Dependencies first so source edits don't bust the npm ci layer
COPY package*.json ./
RUN npm ci --omit=dev

COPY --chown=node:node . .

USER node

EXPOSE 8000

CMD ["npm", "start"]
