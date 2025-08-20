# API Dockerfile
FROM node:22-alpine AS base
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.15.0 --activate
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc* .prettierrc* .eslintrc.js* ./
COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps/api/package.json ./apps/api/package.json
RUN pnpm install --frozen-lockfile=false
RUN pnpm -r --filter "./packages/**" build
COPY apps/api ./apps/api
RUN pnpm --filter api build
# Keep full node_modules for dev image to avoid missing deps

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable && corepack prepare pnpm@10.15.0 --activate
COPY --from=base /app/apps/api/dist ./apps/api/dist
COPY --from=base /app/apps/api/package.json ./apps/api/package.json
COPY --from=base /app/packages ./packages
# Reconstruct node_modules for runtime to ensure deps (e.g., fastify) are present
COPY --from=base /app/package.json /app/pnpm-workspace.yaml /app/pnpm-lock.yaml ./
COPY --from=base /app/packages/**/package.json ./packages/
RUN pnpm install --prod --frozen-lockfile=false
RUN chown -R node:node /app
USER node
EXPOSE 4000
CMD ["node", "apps/api/dist/main.js"]
