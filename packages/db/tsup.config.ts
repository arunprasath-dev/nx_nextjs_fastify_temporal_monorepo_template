import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  dts: true,
  sourcemap: false,
  clean: true,
  external: ['@repo/*', 'pg', 'drizzle-orm', 'drizzle-orm/node-postgres'],
});
