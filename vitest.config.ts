import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// CI only: the slow GitHub runner starved the worker RPC ('Timeout calling
// "onTaskUpdate"' after all tests passed). Fewer forked workers + longer
// teardown keep it steady; local `npm test` is unchanged.
const CI = !!process.env.CI;

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['tests/**/*.test.ts'],
    ...(CI ? { pool: 'forks', poolOptions: { forks: { maxForks: 2, minForks: 1 } }, teardownTimeout: 60000 } : {}),
  },
});
