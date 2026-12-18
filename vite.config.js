import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { precache } from './scripts/vite/precache.mjs';

const root = import.meta.dirname;

export default defineConfig({
  base: process.env.SITE_BASE || '/',
  plugins: [precache()],
  server: {
    port: 5180,
    strictPort: true,
  },
  preview: {
    port: 5181,
    strictPort: true,
  },
  build: {
    target: 'es2023',
    rollupOptions: {
      input: {
        app: resolve(root, 'index.html'),
        stage: resolve(root, 'stage/index.html'),
      },
    },
  },
  test: {
    include: ['tests/**/*.test.js'],
  },
});
