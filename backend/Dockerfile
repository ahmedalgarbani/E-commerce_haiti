FROM node:24-alpine AS base
WORKDIR /app

FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM base
ENV NODE_ENV=production UPLOADS_DIR=/data/uploads
# A new volume takes its owner from here, so the service can write pictures without being root.
RUN mkdir -p /data/uploads && chown node:node /data/uploads
COPY package.json ./
COPY drizzle ./drizzle
COPY samples ./samples
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 4000
HEALTHCHECK --interval=5s --timeout=4s --start-period=60s CMD wget -qO /dev/null http://127.0.0.1:4000/api/health || exit 1
CMD ["node", "dist/main.js"]
