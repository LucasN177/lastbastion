import { defineConfig } from 'vitest/config';

// GitHub Pages serves the site under /<repo>/, locally we use the root.
const base = process.env.GITHUB_ACTIONS ? '/lastbastion/' : '/';

export default defineConfig({
  base,
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
