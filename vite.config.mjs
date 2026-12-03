import { defineConfig } from 'vite';
import process from 'node:process';

export default defineConfig({
  base: './',
  server: {
    host: process.env.HOST || '127.0.0.1',
    port: Number(process.env.PORT) || 5173,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    target: 'es2020',
  },
});
