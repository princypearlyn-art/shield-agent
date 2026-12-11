import os from 'os';
import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const BACKEND_PORT = process.env.BACKEND_PORT || process.env.PORT || '8010';
const BACKEND_TARGET = process.env.VITE_BACKEND_URL || `http://127.0.0.1:${BACKEND_PORT}`;

const createProxyConfig = () => ({
  '/api': {
    target: BACKEND_TARGET,
    changeOrigin: true,
    ws: true,
  },
  '/projects': {
    target: BACKEND_TARGET,
    changeOrigin: true,
    ws: true,
    // Keep Server-Sent Events (/projects/:id/events) open without proxy timeouts
    timeout: 0,
    proxyTimeout: 0,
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
});

export default defineConfig({
  plugins: [react()],
  // Store Vite pre-bundled dependency cache outside OneDrive to prevent cloud-sync file locks
  cacheDir: path.join(os.tmpdir(), 'shield-agent-vite-cache'),
  server: {
    host: '0.0.0.0',
    port: 5173,
    watch: {
      ignored: ['**/node_modules/**', '**/dist/**'],
    },
    proxy: createProxyConfig(),
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    proxy: createProxyConfig(),
  },
});
