pipeline {
  agent any
  stages {
    stage('Install') {
      steps {
        sh 'corepack enable || true'
        sh 'corepack prepare pnpm@9 --activate || true'
        sh 'pnpm install --frozen-lockfile=false'
      }
    }
    stage('Lint') { steps { sh 'pnpm lint' } }
    stage('Typecheck') { steps { sh 'pnpm typecheck' } }
    stage('Build') { steps { sh 'pnpm build' } }
  }
}
