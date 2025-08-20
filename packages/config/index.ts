import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

function findRepoRoot(startDir: string): string {
  let dir = startDir;
  while (true) {
    const candidate = path.join(dir, 'nx.json');
    if (fs.existsSync(candidate)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return startDir; // fallback
    dir = parent;
  }
}

function loadEnvFile(filePath: string) {
  if (fs.existsSync(filePath)) dotenv.config({ path: filePath, override: false });
}

// Load env with precedence: app .env.local > app .env > root .env.local > root .env
(() => {
  const cwd = process.cwd();
  const root = findRepoRoot(cwd);

  loadEnvFile(path.join(cwd, '.env.local'));
  loadEnvFile(path.join(cwd, '.env'));
  if (root !== cwd) {
    loadEnvFile(path.join(root, '.env.local'));
    loadEnvFile(path.join(root, '.env'));
  }
})();

export const config = {
  db: {
    url: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/app',
  },
  temporal: {
    address: process.env.TEMPORAL_ADDRESS || 'localhost:7233',
  },
} as const;
