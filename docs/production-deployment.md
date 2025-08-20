## Production deployment (Jenkins CI/CD + selective app deploys)

This guide describes a practical CI/CD workflow using Jenkins and GitHub webhooks to deploy only the apps that changed in this Nx monorepo. It covers image building/pushing and deploying to multiple dev/prod servers, with Docker Compose examples. You can adapt the same approach for Kubernetes or other orchestrators.

### Goals

- Trigger pipeline on pushes to dev and main via GitHub webhook.
- Build, test, typecheck, and create images only for affected apps.
- Deploy changes to multiple dev servers on dev branch; to multiple prod servers on main branch.
- Run database migrations safely, once per environment, when schema changed.
- Keep rollbacks easy via image tags (commit SHA) and prior compose releases.

### Prerequisites

- Jenkins with GitHub integration (webhook) and a Pipeline job (Multibranch recommended).
- Credentials in Jenkins:
  - Container registry (e.g., GHCR/ECR/GCR) creds.
  - SSH credentials for target servers, or K8s/AWS creds if deploying there.
- On target servers (for Docker Compose strategy):
  - Docker 24+ and docker compose v2.
  - A directory with docker-compose.prod.yml and an .env per environment.

### Image naming and tagging

Use immutable tags per commit for safe rollbacks. Recommended tags:

- Repos: ghcr.io/myorg/api, ghcr.io/myorg/ui, ghcr.io/myorg/temporal-worker
- Tags: <git-sha> and a rolling branch tag (dev/main)

Example pushed per build:

- ghcr.io/myorg/api:abcd1234 and ghcr.io/myorg/api:main
- ghcr.io/myorg/ui:abcd1234 and ghcr.io/myorg/ui:main
- ghcr.io/myorg/temporal-worker:abcd1234 and ghcr.io/myorg/temporal-worker:main

### Selective deploys with Nx “affected”

Compute changed projects since a base commit and select only those apps to build/deploy.

Key command (Nx 21+):

```zsh
pnpm nx print-affected --base="$BASE" --head="$HEAD" --select=projects
```

Resolve base/head in CI:

```zsh
git fetch --all --tags
BRANCH_NAME=${BRANCH_NAME:-$(git rev-parse --abbrev-ref HEAD)}
HEAD=$(git rev-parse HEAD)
if [ -n "$GIT_PREVIOUS_SUCCESSFUL_COMMIT" ]; then
  BASE=$GIT_PREVIOUS_SUCCESSFUL_COMMIT
else
  REMOTE_BASE=$(git merge-base "origin/$BRANCH_NAME" "$HEAD" || echo "")
  BASE=${REMOTE_BASE:-"$HEAD~1"}
fi
AFFECTED=$(pnpm nx print-affected --base="$BASE" --head="$HEAD" --select=projects | tr -d '\n')
APPS_TO_DEPLOY=$(echo "$AFFECTED" | tr ',' '\n' | grep -E '^(api|ui|temporal-worker)$' || true)
```

### Jenkins Pipeline (declarative) example

Build and push images for affected apps, run DB migrations, and deploy to a list of servers. Adapt paths and credentials.

```groovy
pipeline {
  agent any
  options { timestamps(); ansiColor('xterm') }
  environment {
    REGISTRY = 'ghcr.io/myorg'
    REGISTRY_CREDS = credentials('ghcr-creds')
    SSH_KEY = credentials('ssh-key')
  }
  triggers { githubPush() }
  stages {
    stage('Checkout') { steps { checkout scm } }
    stage('Install') { steps { sh 'corepack enable && pnpm install --frozen-lockfile' } }
    stage('Lint') { steps { sh 'pnpm lint' } }
    stage('Typecheck') { steps { sh 'pnpm typecheck' } }
    stage('Unit tests') { steps { sh 'pnpm test -w' } }

    stage('Determine affected apps') {
      steps {
        sh '''
          set -euxo pipefail
          git fetch --all --tags
          BRANCH_NAME=${BRANCH_NAME:-$(git rev-parse --abbrev-ref HEAD)}
          HEAD=$(git rev-parse HEAD)
          if [ -n "$GIT_PREVIOUS_SUCCESSFUL_COMMIT" ]; then
            BASE=$GIT_PREVIOUS_SUCCESSFUL_COMMIT
          else
            REMOTE_BASE=$(git merge-base "origin/$BRANCH_NAME" "$HEAD" || true)
            BASE=${REMOTE_BASE:-"$HEAD~1"}
          fi
          echo "BASE=$BASE HEAD=$HEAD"
          AFFECTED=$(pnpm nx print-affected --base="$BASE" --head="$HEAD" --select=projects | tr -d '\n')
          echo "$AFFECTED" > .affected
          echo "Affected: $AFFECTED"
        '''
      }
    }

    stage('Build & push images (affected only)') {
      steps {
        sh '''
          set -euxo pipefail
          AFFECTED=$(cat .affected)
          APPS=$(echo "$AFFECTED" | tr ',' '\n' | grep -E '^(api|ui|temporal-worker)$' || true)
          [ -z "$APPS" ] && echo "No app changes; skipping build." && exit 0
          GIT_SHA=$(git rev-parse --short HEAD)
          echo "$REGISTRY_CREDS_PSW" | docker login "$REGISTRY" -u "$REGISTRY_CREDS_USR" --password-stdin
          for APP in $APPS; do
            case $APP in
              api)
                docker build -t $REGISTRY/api:$GIT_SHA -t $REGISTRY/api:$BRANCH_NAME -f apps/api/Dockerfile .
                docker push $REGISTRY/api:$GIT_SHA; docker push $REGISTRY/api:$BRANCH_NAME;;
              ui)
                docker build -t $REGISTRY/ui:$GIT_SHA -t $REGISTRY/ui:$BRANCH_NAME -f apps/ui/Dockerfile .
                docker push $REGISTRY/ui:$GIT_SHA; docker push $REGISTRY/ui:$BRANCH_NAME;;
              temporal-worker)
                docker build -t $REGISTRY/temporal-worker:$GIT_SHA -t $REGISTRY/temporal-worker:$BRANCH_NAME -f apps/temporal-worker/Dockerfile .
                docker push $REGISTRY/temporal-worker:$GIT_SHA; docker push $REGISTRY/temporal-worker:$BRANCH_NAME;;
            esac
          done
        '''
      }
    }

    stage('Migrate DB (if needed)') {
      when { expression { return env.BRANCH_NAME == 'dev' || env.BRANCH_NAME == 'main' } }
      steps {
        sh '''
          set -euxo pipefail
          # Simple policy: always run migrations on deploy; drizzle is idempotent for applied migrations.
          pnpm db:migrate
        '''
      }
    }

    stage('Deploy') {
      when { expression { return env.BRANCH_NAME == 'dev' || env.BRANCH_NAME == 'main' } }
      steps {
        sh '''
          set -euxo pipefail
          AFFECTED=$(cat .affected)
          APPS=$(echo "$AFFECTED" | tr ',' '\n' | grep -E '^(api|ui|temporal-worker)$' || true)
          [ -z "$APPS" ] && echo "No app changes; skipping deploy." && exit 0
          GIT_SHA=$(git rev-parse --short HEAD)
          CHANNEL_TAG=$BRANCH_NAME
          if [ "$BRANCH_NAME" = 'main' ]; then
            TARGETS="prod1.example.com prod2.example.com"
          else
            TARGETS="dev1.example.com dev2.example.com"
          fi
          for HOST in $TARGETS; do
            echo "Deploying to $HOST"
            for APP in $APPS; do
              ssh -o StrictHostKeyChecking=no -i "$SSH_KEY" ubuntu@$HOST \
                "docker login $REGISTRY -u $REGISTRY_CREDS_USR -p $REGISTRY_CREDS_PSW && \
                 export TAG=$CHANNEL_TAG && \
                 docker compose -f /opt/myapp/docker-compose.prod.yml pull $APP && \
                 docker compose -f /opt/myapp/docker-compose.prod.yml up -d $APP"
            done
          done
        '''
      }
    }
  }
}
```

### Production Compose example (per server)

Each server (e.g., /opt/myapp/docker-compose.prod.yml):

```yaml
services:
  api:
    image: ghcr.io/myorg/api:${TAG:-main}
    env_file: .env
    ports: ['4000:4000']
    restart: unless-stopped
    healthcheck:
      test:
        [
          'CMD',
          'node',
          '-e',
          "fetch('http://localhost:4000/health').then(r=>r.ok?process.exit(0):process.exit(1)).catch(()=>process.exit(1))",
        ]
      interval: 10s
      timeout: 5s
      retries: 5

  ui:
    image: ghcr.io/myorg/ui:${TAG:-main}
    env_file: .env
    ports: ['3000:3000']
    restart: unless-stopped
    depends_on:
      api:
        condition: service_healthy

  temporal-worker:
    image: ghcr.io/myorg/temporal-worker:${TAG:-main}
    env_file: .env
    restart: unless-stopped
```

Example .env on the server:

```env
NODE_ENV=production
DATABASE_URL=postgres://USER:PASS@db-host:5432/app
TEMPORAL_ADDRESS=temporal-host:7233
TEMPORAL_TASK_QUEUE=default
TEMPORAL_NAMESPACE=default
NEXT_PUBLIC_API_BASE_URL=https://api.example.com
API_BASE_URL=http://api:4000
PORT=4000
LOG_LEVEL=info
```

### Database migration best practices

- Forward-only migrations, once per deploy; idempotent when already applied.
- Prefer backwards-compatible changes (two-phase deploy) when possible.
- Back up before major migrations; rehearse on a staging dataset.

### Temporal-specific notes

- Use separate namespaces and task queues per environment.
- Workers can roll with zero-downtime; keep versions compatible with running workflows until completion.
- Avoid breaking changes to workflow definitions; use versioning patterns if needed.

### Kubernetes alternative (outline)

- Build and push images as above.
- Use Helm/Kustomize/Argo CD with image tags from Jenkins (commit SHA or branch tag).
- Apply only charts matching affected apps.
- Use progressive rollout and readiness/liveness probes.

### Rollback strategy

- Use commit SHA tags; switch TAG to a previous SHA and redeploy affected services only.
- Maintain a migration changelog; keep backward-compatible fallbacks ready.
