import { defineConfig } from 'drizzle-kit';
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

(function loadEnv() {
  const cwd = process.cwd();
  const root = findRepoRoot(cwd);
  const tryLoad = (p: string) => {
    if (fs.existsSync(p)) dotenv.config({ path: p, override: false });
  };
  tryLoad(path.join(cwd, '.env.local'));
  tryLoad(path.join(cwd, '.env'));
  if (root !== cwd) {
    tryLoad(path.join(root, '.env.local'));
    tryLoad(path.join(root, '.env'));
  }
})();

export default defineConfig({
  schema: './src/index.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL || '' },
});
