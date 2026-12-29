import {defineConfig} from 'vitest/config';
import path from 'node:path';

/**
 * Service tests against a real, local PostgreSQL that holds the demo data from scripts/seed.ts:
 *   DATABASE_DRIVER=pg DATABASE_URL=postgresql://…@127.0.0.1:5432/csr npm run test:db
 * They write and then remove their own records. They refuse to run against any other host.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      'server-only': path.resolve(import.meta.dirname, 'tests/mocks/server-only.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/db/**/*.test.ts'],
    setupFiles: ['tests/db/only-local.ts'],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    fileParallelism: false,
  },
});
