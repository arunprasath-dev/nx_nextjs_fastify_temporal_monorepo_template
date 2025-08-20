# Temporal Worker Dockerfile
FROM node:22-slim AS base
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.15.0 --activate
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc* .prettierrc* .eslintrc.js* ./
COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps/temporal-worker/package.json ./apps/temporal-worker/package.json
RUN pnpm install --frozen-lockfile=false
# Build all workspace packages so their dist/ types exist for DTS builds
RUN pnpm -r --filter "./packages/**" build
COPY apps/temporal-worker ./apps/temporal-worker
RUN pnpm --filter temporal-worker build
# Keep full node_modules for dev image to avoid missing deps

FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable && corepack prepare pnpm@10.15.0 --activate
COPY --from=base /app/apps/temporal-worker/dist ./apps/temporal-worker/dist
COPY --from=base /app/apps/temporal-worker/package.json ./apps/temporal-worker/package.json
COPY --from=base /app/packages ./packages
# Reconstruct node_modules for runtime to ensure all deps (including @temporalio/worker) are present
COPY --from=base /app/package.json /app/pnpm-workspace.yaml /app/pnpm-lock.yaml ./
COPY --from=base /app/packages/**/package.json ./packages/
RUN pnpm install --prod --frozen-lockfile=false
RUN useradd -m appuser && chown -R appuser:appuser /app
USER appuser
CMD ["node", "apps/temporal-worker/dist/worker.js"]
