import {defineConfig} from 'vitest/config';
import path from 'node:path';

/** Integration tests call a running server (default http://localhost:3100). Set INTEGRATION_BASE_URL to override. */
export default defineConfig({
  resolve: {alias: {'@': path.resolve(import.meta.dirname, 'src')}},
  test: {
    environment: 'node',
    include: ['tests/integration/**/*.test.ts'],
    testTimeout: 240_000,
    hookTimeout: 240_000,
    fileParallelism: false,
  },
});
