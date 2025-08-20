# UI Dockerfile
FROM node:22-alpine AS base
WORKDIR /app

# Enable corepack for pnpm
RUN corepack enable && corepack prepare pnpm@10.15.0 --activate

# Install deps (monorepo)
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc* .prettierrc* .eslintrc.js* ./
COPY packages ./packages
COPY apps/ui/package.json ./apps/ui/package.json
RUN pnpm install --frozen-lockfile=false

# Build UI
COPY apps/ui ./apps/ui
COPY tsconfig.base.json ./
RUN pnpm --filter ui build
RUN pnpm prune --prod

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
RUN corepack enable && corepack prepare pnpm@10.15.0 --activate
COPY --from=base /app/apps/ui/.next ./apps/ui/.next
COPY --from=base /app/apps/ui/package.json ./apps/ui/package.json
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/package.json ./package.json
COPY --from=base /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
RUN chown -R node:node /app
USER node
EXPOSE 3000
CMD ["pnpm", "--filter", "ui", "start"]
