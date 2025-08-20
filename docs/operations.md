# Operations Guide

Practical reference for configuring and operating the local dev stack (Docker), environment variables, databases, and Temporal. For build/test conventions and coding guidelines, see `docs/development.md`. For production deployment, see `docs/production-deployment.md`.

## Prerequisites

- Node.js >= 22
- pnpm >= 10.15 (enable via Corepack)
- Docker (for local Postgres and Temporal)

Install dependencies for local app runs (outside Docker): `pnpm install` at the repo root.

## Environment configuration

Environment variables are loaded by `@repo/config` with precedence (highest to lowest):

1. app/.env.local
2. app/.env
3. repo/.env.local
4. repo/.env

Create a root `.env` (and optional per-app `.env`/`.env.local`). Minimal values:

```env
DATABASE_URL=postgres://postgres:postgres@localhost:5432/app
TEMPORAL_ADDRESS=localhost:7233
TEMPORAL_TASK_QUEUE=default
TEMPORAL_NAMESPACE=default

# API
PORT=4000
LOG_LEVEL=info

# UI
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
# For UI SSR when dockerized
# API_BASE_URL=http://api:4000

# API security examples
# CORS_ORIGIN=http://localhost:3000,https://example.com
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW=1 minute
```

Ports & URLs

- UI: http://localhost:3000
- API: http://localhost:4000 (GET /health, POST /workflows/greet)
- Temporal: 7233 (gRPC)
- Temporal Web UI: http://localhost:8080
- Postgres: 5432

## Local development

Start services (choose one)

```zsh
# Infra only: run apps locally
docker compose -f docker-compose.dev.yml up -d db temporal temporal-ui

# Full stack in Docker (db, temporal, api, ui, worker)
docker compose -f docker-compose.dev.yml up -d

# Full stack with dev override (live-reload)
docker compose -f docker-compose.dev.yml -f docker-compose.dev.override.yml up -d
```

Stop/clean

```zsh
# Stop containers (keep volumes)
docker compose -f docker-compose.dev.yml down

# Stop and remove volumes (DB reset)
docker compose -f docker-compose.dev.yml down -v
```

Status/logs

```zsh
docker compose -f docker-compose.dev.yml ps
docker compose -f docker-compose.dev.yml logs -f api
```

If you started infra only, run apps locally

```zsh
pnpm dev:apps
```

Per-app dev (local)

```zsh
pnpm --filter api dev
pnpm --filter temporal-worker dev
pnpm --filter ui dev
```

## Installing and managing dependencies

Install all workspace deps (run at repo root): `pnpm install`

Add a dependency to a specific project:

```zsh
# App runtime dep (api)
pnpm add fastify --filter api

# App dev dep (ui)
pnpm add -D @types/node --filter ui

# Shared package dep (schemas)
pnpm add zod --filter @repo/schemas

# Root tooling shared across workspace
pnpm add -D eslint @eslint/js -w
```

Optional verification

```zsh
pnpm -r --filter "./packages/**" run build
pnpm typecheck
pnpm lint
```

Notes:

- `pnpm install` at the repo root installs and links all apps/packages; no per-app install is needed.
- Use `--filter` to scope dependency changes to a single app/package.
- In live Docker dev (override compose), the Temporal worker uses a glibc image to support native modules; no extra host setup is required.

## Development tasks

See `docs/development.md` for lint/typecheck/test workflows and Nx usage.

## Database and migrations (Drizzle)

`@repo/db` contains schema and config. With DB up and `DATABASE_URL` set:

```zsh
# Generate SQL from current schema (packages/db/migrations)
pnpm db:generate

# Apply migrations to target database
pnpm db:migrate
```

Entrypoints: `packages/db/src/index.ts`, config `packages/db/drizzle.config.ts`.

## Temporal workflows

- Worker boots from `apps/temporal-worker/src/worker.ts` and loads workflows from `apps/temporal-worker/src/workflows`.
- API exposes `POST /workflows/greet` expecting `{ "name": "Arun" }` on the `default` task queue.
- Worker uses `TEMPORAL_TASK_QUEUE` and `TEMPORAL_NAMESPACE` (default `default`).

## Build and run (production-like)

See `docs/production-deployment.md`. Dockerfiles live under `apps/*/Dockerfile`.

## Dev Docker Compose details

`docker-compose.dev.yml` services:

- db (Postgres 16) on 5432, volume `pgdata` (healthcheck)
- temporal on 7233 (depends on db health)
- temporal-ui on 8080 (depends on temporal health)
- api on 4000 (health: GET /health)
- ui on 3000 (health: GET /)
- temporal-worker connects to `temporal:7233`, processes `default` queue

Live-reload override (`docker-compose.dev.override.yml`) runs api/ui/worker in watch mode with bind mounts. Containers run as your host UID/GID to avoid root-owned files. If needed, create a `.env`:

```zsh
LOCAL_UID=$(id -u)
LOCAL_GID=$(id -g)
```

After dependency changes, restart the affected service so it reinstalls in the container.

### Temporal Web UI

- Service: `temporal-ui` (image pinned: `temporalio/ui:2.39.0`)
- URL: http://localhost:8080
- Start just the UI (if the rest is already running):

```zsh
docker compose -f docker-compose.dev.yml up -d temporal-ui
```

If the UI shows connection issues, ensure the `temporal` service is healthy and listening on `temporal:7233` inside the compose network.

## Production

Use the dedicated guide: `docs/production-deployment.md`.

## CI

See `docs/production-deployment.md` for the Jenkins pipeline and Nx affected usage.

## Security checklist

- Secrets & env: never commit; use secret managers. Only expose `NEXT_PUBLIC_*` to the browser.
- API: strict validation (Zod), explicit CORS in non-dev, size limits, TLS at the edge, rate limiting.
- Temporal: mTLS outside dev; separate namespaces/queues; avoid logging PII.
- Database: least-privilege user; require SSL; migrations as part of deploy; backups + restore drills.
- Logging: set `LOG_LEVEL=info` (or `warn`) in prod; redact sensitive fields.
- Frontend: no secrets client-side; set CSP/headers via reverse proxy.
- Docker/CI: inject secrets at runtime; pin/update base images; verify lockfile in CI.

## Troubleshooting

- Postgres/Temporal connection: ensure `docker compose -f docker-compose.dev.yml up -d` and env match.
- Port in use: change API `PORT` (default 4000) or `next dev -p` for UI.
- Env not applied: check precedence; restart processes.
- Node/pnpm mismatch: Node >= 22, pnpm >= 10.15 (`corepack enable`).
- Root-owned files after running live containers: fix once with `sudo chown -R "$(id -u):$(id -g)" apps/ui/.next apps/api/node_modules .pnpm-store` and ensure `LOCAL_UID`/`LOCAL_GID` are set for override compose.
