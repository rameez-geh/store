# syntax=docker/dockerfile:1

# All dependencies (build, test, migrate).
FROM node:24-alpine AS deps
WORKDIR /app
ENV HUSKY=0
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm ci --workspace=@store/api --include-workspace-root

# Runs the API test suite (docker-compose.test.yml).
FROM deps AS test
COPY apps/api apps/api
CMD ["npm", "test", "--workspace=@store/api"]

# Applies versioned migrations as a one-off job, never at API start-up.
FROM deps AS migrate
COPY apps/api/prisma apps/api/prisma
COPY apps/api/prisma.config.ts apps/api/prisma.config.ts
WORKDIR /app/apps/api
USER node
CMD ["npx", "--no", "prisma", "migrate", "deploy"]

FROM deps AS build
COPY apps/api apps/api
RUN npm run build --workspace=@store/api

# Production dependencies only.
FROM node:24-alpine AS prod-deps
WORKDIR /app
ENV HUSKY=0
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm ci --workspace=@store/api --include-workspace-root --omit=dev --ignore-scripts

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
# Keep the workspace layout: npm may install some packages under apps/api/node_modules.
COPY --from=prod-deps --chown=node:node /app /app
COPY --from=build --chown=node:node /app/apps/api/dist /app/apps/api/dist
WORKDIR /app/apps/api
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-3000}/api/health/live" || exit 1
CMD ["node", "dist/main.js"]
