import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { open: true },
  test: { environment: 'node' },
} as any);
