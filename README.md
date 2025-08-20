# Nx Monorepo (api, ui, temporal-worker)

Minimal quick-start for this Nx + pnpm monorepo. For full details, see the Operations Guide.

## Quick setup

Prerequisites: Node.js >= 22, pnpm >= 10.15, Docker (for local DB/Temporal).

```zsh
corepack enable
pnpm install
```

Start local infrastructure and apps (option A or B):

```zsh
# A) Infra only, run apps locally
docker compose -f docker-compose.dev.yml up -d db temporal
pnpm dev:apps

# B) Full stack in Docker (db, temporal, api, ui, worker)
docker compose -f docker-compose.dev.yml up -d

# C) Full stack in Docker (live mode with override)
# Runs api/ui/worker in watch mode inside containers
docker compose -f docker-compose.dev.yml -f docker-compose.dev.override.yml up -d
```

## Default URLs

- UI: http://localhost:3000
- API: http://localhost:4000 (GET /health, POST /workflows/greet)
- Temporal Web UI: http://localhost:8080
- Temporal server (gRPC): localhost:7233
- Postgres: localhost:5432

## Docs

- Day-to-day development (tools, commands, workflows) and best practices: see docs/development.md
- Operations guide (running the stack, env, DB/Temporal, troubleshooting): see docs/operations.md
- Production deployment (Jenkins CI/CD, selective deploys): see docs/production-deployment.md

## Projects

- apps: api, ui, temporal-worker
- packages: db, schemas, auth, utils, logger, config, tsconfig, eslint-config

## Directory tree (key ones)

```
.
├── apps/                         deployable apps
│   ├── api/                      Fastify API
│   │   └── src/
│   │       ├── routes/           HTTP routes
│   │       ├── services/         business logic
│   │       ├── plugins/          Fastify plugins
│   │       ├── adapters/         external clients (Temporal, etc.)
│   │       └── middlewares/      pre-handlers
│   ├── temporal-worker/          Temporal worker
│   │   └── src/
│   │       ├── workflows/        workflow definitions
│   │       └── activities/       activity implementations
│   └── ui/                       Next.js app
│       └── src/
│           └── app/              App Router
├── packages/                     shared libraries
│   ├── db/                       Drizzle ORM + migrations
│   ├── schemas/                  shared Zod types
│   ├── config/                   env/config loader
│   └── logger/                   logging utilities
├── docs/                         docs & runbooks
│   ├── operations.md
│   └── production-deployment.md
├── docker-compose.dev.yml        dev stack
├── docker-compose.dev.override.yml
├── Jenkinsfile                   CI pipeline
├── nx.json                       Nx workspace config
├── package.json
└── tsconfig.base.json
```

## License

This project is licensed under the MIT License. See the LICENSE file for details.
