# Development Guide

Everything you need to work in this Nx + pnpm monorepo: tools, common commands, dev workflows, and finally the best practices section.

Contents

- Tooling overview
- Common commands (pnpm, Nx)
- Dev workflows (local, Docker live mode)
- Testing and quality gates
- Troubleshooting
- Best practices (at the end)

## Tooling overview

- Node.js >= 22 (use nvm or volta)
- pnpm >= 10.15 via Corepack (Node 22 ships Corepack)
- Nx (comes from package.json scripts/targets)
- Docker (Postgres, Temporal) for local infra
- Jest (unit), Cypress (UI e2e), ESLint + Prettier

Quick setup:

```zsh
corepack enable
pnpm -v
pnpm install
```

## Common commands

Workspace-wide:

```zsh
# Install deps for all apps/packages
pnpm install

# Lint / Typecheck / Build all
pnpm lint
pnpm typecheck
pnpm build

# Visualize project graph
pnpm nx graph
```

Per-project (use --filter):

```zsh
# Development servers
pnpm --filter api dev
pnpm --filter ui dev
pnpm --filter temporal-worker dev

# Build & start
pnpm --filter api build && pnpm --filter api start
pnpm --filter ui build && pnpm --filter ui start
pnpm --filter temporal-worker build && pnpm --filter temporal-worker start

# Tests
pnpm --filter api test
pnpm --filter ui test
pnpm --filter temporal-worker test

# Add deps
pnpm add <pkg> --filter api
pnpm add -D <pkg> --filter ui
pnpm add <pkg> --filter @repo/schemas
```

Nx targeted runs:

```zsh
# Run a target for one project
pnpm nx run api:dev

# Run a target for many
pnpm nx run-many -t build -p api,ui,temporal-worker

# Only what changed
pnpm nx affected -t lint,typecheck,build

# Clean Nx cache
pnpm nx reset
```

Database (Drizzle):

```zsh
pnpm db:generate   # generate SQL migrations
pnpm db:migrate    # apply to DATABASE_URL
```

## Dev workflows

Local with Docker infra only:

```zsh
# Start Postgres + Temporal + Temporal Web UI
docker compose -f docker-compose.dev.yml up -d db temporal temporal-ui

# Run apps on your host
pnpm dev:apps
```

Full stack in Docker (no live reload):

```zsh
docker compose -f docker-compose.dev.yml up -d
```

Live-reload containers (bind mounts):

```zsh
# Optional once: set your UID/GID so files are not owned by root
echo "LOCAL_UID=$(id -u)" >> .env
echo "LOCAL_GID=$(id -g)" >> .env

docker compose -f docker-compose.dev.yml -f docker-compose.dev.override.yml up -d
```

Status/logs/stop:

```zsh
docker compose -f docker-compose.dev.yml ps
docker compose -f docker-compose.dev.yml logs -f api
docker compose -f docker-compose.dev.yml down
docker compose -f docker-compose.dev.yml down -v   # also drop volumes
```

Temporal notes:

- When running the API locally, set `TEMPORAL_ADDRESS=localhost:7233`.
- Inside Docker, services use `temporal:7233` on the compose network.
- The API lazily connects to Temporal on first workflow call.

## Testing and quality gates

```zsh
# Unit tests
pnpm --filter api test
pnpm --filter ui test
pnpm --filter temporal-worker test

# Lint, typecheck, build
pnpm lint && pnpm typecheck && pnpm build
```

UI e2e (Cypress):

```zsh
pnpm --filter ui cy:open
pnpm --filter ui cy:run
```

## Troubleshooting

- Port conflict: change API `PORT` or run `next dev -p` for UI.
- Env not loaded: check `.env` precedence and restart dev server.
- Temporal connect error on API boot: expected if Temporal is down; API connects lazily on first workflow call.
- Root-owned files after live containers: `sudo chown -R "$(id -u):$(id -g)" apps/ui/.next apps/api/node_modules .pnpm-store`.

## Best Practices

Guidelines for building and maintaining production-grade code across apps and packages. Use this as a reference when adding new features or refactoring.

Contents

- Cross-repo standards
- App-specific practices: API, UI, Temporal worker
- Package-specific practices: db, schemas, auth, utils, logger, config, tsconfig, eslint-config

## Cross-repo standards

- Language and modules
  - TypeScript strict mode everywhere. Prefer ESM imports. No CommonJS shims unless unavoidable.
  - Keep functions small and pure when possible. Move shared logic into packages under `packages/*`.
  - Avoid circular dependencies. If you need bidirectional logic, extract a third shared module.
- Project structure
  - New shared code: create or extend a package under `packages/*` (see per-package sections below).
  - New app feature: prefer a domain/module folder inside the app (e.g., `src/modules/<feature>`). Keep HTTP wiring thin.
- Error handling
  - Use typed error classes (e.g., `AppError`) with a code and safe message. Never throw raw strings.
  - Convert external/library errors into typed errors at the boundary layers.
  - Return safe messages to clients; never leak internals/secrets.
- Security
  - Validate all inputs with Zod schemas from `@repo/schemas`. Reject unknown/extra fields where feasible.
  - Enforce least privilege for DB users; never log secrets; mask tokens. Use `NEXT_PUBLIC_*` only for browser-exposed vars.
  - Use rate limiting and sensible request size limits on public endpoints.
- Observability
  - Use structured logs via `@repo/logger`. Include a correlation/request ID in logs where available.
  - Log at appropriate levels: `info` for state changes, `warn` for recoverable issues, `error` for failures.
  - Avoid logging PII. Redact sensitive fields.
- Performance and reliability
  - Always use timeouts and retries with backoff for network calls (client, DB, Temporal activities where applicable).
  - Avoid blocking the event loop; use streaming/iterators for large payloads.
  - Cache safely at the edge or per-request where applicable (see UI section for fetch caching).
- Testing
  - Place unit tests near code: `__tests__/` inside the relevant folder. Keep fast and deterministic.
  - Write at least: happy path, one error path, and a boundary case.
  - Use Cypress in `apps/ui` for e2e user flows.
- CI/CD and quality gates
  - Required on PRs: `lint`, `typecheck`, `test` (where present), `build`.
  - Enforce conventional commits (commitlint). Keep diffs small and scoped.
- Nx and workspace usage
  - Use `workspace:*` ranges for local packages. Avoid importing across app boundaries; prefer shared packages.
  - Leverage Nx targets (dev/build/lint/typecheck/test). Use `nx graph` to understand dependencies.

### When to use Nx vs pnpm

A short decision guide to help contributors choose the right tool for the job.

- Use Nx when you need project-aware orchestration, caching, or to run targets across many projects.
  - Good for CI and PRs: `pnpm nx affected -t build` or `pnpm nx run-many -t test -p api,ui` so only affected work runs and Nx caching is used.
  - Use Nx when you want the project graph, distributed/local cache, or to run consistent multi-project targets.

- Use pnpm for package dependency management and single-project scripts.
  - Install/remove deps: `pnpm add <pkg> --filter <project>` or `pnpm add -D <pkg> --filter ui`.
  - Run a single project's dev/test/start script: `pnpm --filter api dev` or `pnpm --filter ui test`.

- Quick local workflow guidance:
  - Editing one app and running its dev server: prefer `pnpm --filter <app> dev` for fast feedback.
  - Cross-project builds/tests or CI runs where cache/affected logic matters: prefer `pnpm nx ...` to leverage Nx features.

Notes:

- `pnpm nx` is the convenient way to invoke Nx from the workspace (same CLI entrypoint).
- In CI prefer Nx (`nx affected`, `nx run-many`) to minimize work and leverage caching; use pnpm for dependency ops and scoped local runs.
- Dockerfiles and CI that copy repo-level config should continue to expect a single canonical config file — keep tooling consistent.

## API (Fastify) — apps/api

Folder structure (recommended):

```
apps/api/src/
	main.ts               # bootstrap and wiring only
	routes/               # HTTP route definitions and handlers
		health.ts
		workflows.ts
	plugins/              # Fastify plugins (cors, helmet, rate-limit, etc.)
	services/             # business/domain services (pure where possible)
	adapters/             # external system adapters (Temporal, DB accessors)
	middlewares/          # preHandlers and hooks
	schema/               # API-local request/response schemas (prefer @repo/schemas when shared)
	utils/                # small API-local helpers
```

Practices:

- Keep `main.ts` minimal: register plugins, routes, and start server. No business logic.
- Validate every request with Zod. Coerce types as needed; return 400 on validation failures.
- Security: enable helmet, CORS (explicit origins in non-dev), rate limit, and payload limits.
- Error model: map domain errors to HTTP status codes consistently. Return `{ error: { code, message } }`.
- Temporal: call client from a service/adapters layer; avoid coupling route handlers to Temporal APIs.
- Testing: unit-test services and adapters. Use supertest for route-level tests in `src/__tests__/`.
- Configuration: source from `@repo/config`. Do not access `process.env` directly outside config layer.
- Logging: use request ID if available; log route, method, status, and duration.

## UI (Next.js App Router) — apps/ui

Folder structure (recommended):

```
apps/ui/src/
	app/                  # routes, layouts, route handlers
		layout.tsx
		page.tsx
		api/                # route handlers if needed (server-only)
	components/           # shared UI components (client or server)
	modules/              # feature folders (server components by default)
	lib/
		api.ts              # SSR-aware fetch client (provided)
		types.ts
		hooks/              # client hooks
	styles/               # global and module styles
```

Practices:

- Prefer Server Components; use Client Components only when interactivity is needed.
- Data fetching
  - Server-side: use `lib/api.ts` with `API_BASE_URL` for internal calls (in Docker) and `NEXT_PUBLIC_API_BASE_URL` for client.
  - Set appropriate `fetch` caching: `cache: 'no-store'` for dynamic, `revalidate` for ISR-like, or static when possible.
- Route handlers for server-only integrations; never expose secrets to the client.
- Error boundaries and loading states for routes and key components.
- Testing: React Testing Library for components; Cypress for high-value e2e paths.
- Accessibility: semantic HTML, focus management, and labels. Treat a11y warnings as bugs.

## Temporal Worker — apps/temporal-worker

Folder structure (recommended):

```
apps/temporal-worker/src/
	worker.ts            # bootstrap worker and register workflows/activities
	workflows/           # deterministic workflow code
		index.ts
		greet.ts
	activities/          # external side-effects (DB, HTTP, etc.)
		index.ts           # barrel export for activities
```

Practices:

- Determinism: workflows must be pure (no timers outside APIs, no random without stubbing, no non-deterministic IO). Keep side effects in activities.
- Timeouts and retries: define schedule-to-close and retry policies for activities; heartbeat long-running activities.
- Versioning: use workflow versioning when changing workflow logic. Avoid breaking replays.
- Shutdown: handle SIGINT/SIGTERM and allow the worker to drain tasks gracefully.
- Task queues and namespaces: name per environment and feature; avoid cross-environment overlap.
- Observability: log workflow/activity IDs and attempt numbers at `info` level.
- Testing: unit-test activities in isolation (Jest configured to only pick up `src/activities/**/__tests__`). Avoid running workflows in unit tests; use Temporal test environment for integration-level workflow tests if needed.

## Database (Drizzle) — packages/db

Structure:

```
packages/db/
	src/
		index.ts          # schema, client helpers, exports
		schema/           # table schemas by domain
		migrations/       # generated SQL migrations (output)
	drizzle.config.ts
```

Practices:

- Schema organization by domain (e.g., `schema/user.ts`, `schema/order.ts`). Keep naming consistent and singular/plural per convention.
- Migrations: generate with `pnpm db:generate` and commit to VCS. Apply with `pnpm db:migrate` during deploys.
- Connections: reuse a single client/pool per process; avoid creating pools per request.
- Indexes: add necessary indexes for query patterns; monitor query plans.
- Transactions: wrap multi-step writes in transactions; keep transactions short.
- Testing: use an isolated test database or transaction rollbacks in tests.

## Schemas (Zod) — packages/schemas

Structure:

```
packages/schemas/src/
	index.ts            # central exports
	api/                # request/response schemas shared with API/UI
	domain/             # domain models and validation
```

Practices:

- Define once, use everywhere: API handlers and UI clients should import shared schemas where possible.
- Parse at the boundary: validate input on receipt and parse external responses before use.
- Branding and type-safety: use Zod branded types for IDs and constrained strings.

## Auth — packages/auth

Practices:

- Centralize auth logic: token verification, session parsing, role/permission checks.
- Do not depend on app code; expose small, composable helpers and middleware.
- Keep secrets outside code; read via `@repo/config`.

## Utils — packages/utils

Practices:

- Include only pure, side-effect-free helpers. No process.env, IO, or logging.
- Keep functions small; avoid deep dependencies. Document edge cases.

## Logger — packages/logger

Practices:

- Expose a factory to create a `pino` instance with redaction and base fields.
- Provide child loggers for request/workflow contexts. No global mutable logger state.

## Config — packages/config

Practices:

- Single entrypoint to load environment variables with precedence (app .env.local → app .env → repo .env.local → repo .env).
- Parse using Zod; fail fast on invalid/missing required vars. Provide sensible defaults for dev.
- Export typed config objects; avoid reading `process.env` elsewhere.

## tsconfig — packages/tsconfig

Practices:

- Keep base TS options consistent; enable strictness and incremental builds. Share via path references.
- Avoid per-app divergence unless necessary; document deviations.

## eslint-config — packages/eslint-config

Practices:

- Maintain a shared flat config with sensible rules for Node/Next/TS. Disallow unused vars, implicit anys, and extraneous deps.
- Prefer rule warnings flipped to errors in CI for consistency.

## File placement quick reference

- New HTTP endpoint (API): `apps/api/src/routes/<feature>.ts` plus request/response schemas in `packages/schemas/src/api/` (for shared) or API-local under `apps/api/src/schema/` when not reused.
- New domain logic used by API and worker: `packages/<new-lib>/src/` (consider `@repo/<domain>` library).
- New workflow: `apps/temporal-worker/src/workflows/<name>.ts` and export via `workflows/index.ts`; activities under `activities/`.
- New shared type or validation: `packages/schemas/src/(api|domain)/`.
- New UI feature: `apps/ui/src/modules/<feature>/` and shared UI in `apps/ui/src/components/`.
- New DB table: `packages/db/src/schema/<table>.ts` + migration via `pnpm db:generate`.

## Code review checklist

- Inputs validated at boundaries; outputs typed.
- Clear errors and proper HTTP/Temporal status mapping.
- Logs are structured, redact sensitive info, include context IDs.
- No secrets or env reads outside `@repo/config`.
- Tests cover happy, error, and a boundary case; no flaky or time-based assertions without control.
- Performance considerations: timeouts, retries, and non-blocking code paths present.
- Docs updated if public behavior or ops steps change.
