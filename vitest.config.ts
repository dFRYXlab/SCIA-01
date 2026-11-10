import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/__tests__/**/*.test.ts'],
    exclude: ['legacy/**', 'references/**', 'assessment/**', 'node_modules/**', 'dist/**'],
    globals: true,
  },
});
