import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ciBackend = path.resolve(__dirname, 'shopbackend');
const localBackend = path.resolve(__dirname, '../shopbackend');
const envBackend = globalThis.process?.env?.E2E_BACKEND_DIR;
const backendDir = envBackend
  ? path.resolve(envBackend)
  : (fs.existsSync(ciBackend) ? ciBackend : localBackend);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8108',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    acceptDownloads: true,
  },
  webServer: {
    command: 'node scripts/e2eServer.js',
    cwd: backendDir,
    url: 'http://127.0.0.1:8108/api/health',
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      E2E_PORT: '8108',
      FRONTEND_DIST: path.resolve(__dirname, 'dist'),
    },
  },
});
