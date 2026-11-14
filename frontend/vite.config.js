import os from 'os';
import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const BACKEND_TARGET = process.env.VITE_BACKEND_URL || 'http://127.0.0.1:8010';

export default defineConfig({
  plugins: [react()],
  // Store Vite pre-bundled dependency cache outside OneDrive to prevent cloud-sync file locks
  cacheDir: path.join(os.tmpdir(), 'shield-agent-vite-cache'),
  server: {
    host: '127.0.0.1',
    port: 5173,
    watch: {
      ignored: ['**/node_modules/**', '**/dist/**'],
    },
    proxy: {
      '/api': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/projects': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/tasks': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/issues': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/evaluation': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/me': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
      '/auth': {
        target: BACKEND_TARGET,
        changeOrigin: true,
      },
    },
  },
});
