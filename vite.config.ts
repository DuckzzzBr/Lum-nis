import { defineConfig } from 'vitest/config';
import { serviceWorker } from './tools/vite-sw.ts';

export default defineConfig({
  base: './',
  plugins: [serviceWorker()],
  build: { target: 'es2020', sourcemap: true },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
