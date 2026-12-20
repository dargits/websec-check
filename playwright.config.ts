import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:3101',
    locale: 'vi-VN',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node e2e/fixtures/servers.mjs',
      url: 'http://127.0.0.1:4103',
      reuseExistingServer: false,
      timeout: 15_000,
    },
    {
      command: 'node apps/api/dist/server.js',
      url: 'http://127.0.0.1:3101/healthz',
      reuseExistingServer: false,
      timeout: 20_000,
      env: {
        NODE_ENV: 'test',
        PORT: '3101',
        HOST: '127.0.0.1',
        LOG_LEVEL: 'warn',
        EGRESS_PROXY_PORT: '0',
        ALLOWED_PORTS: '80,443,4101,4102,4103,4104',
        SSRF_TEST_ALLOW_LOOPBACK: 'true',
        TEST_IGNORE_HTTPS_ERRORS: 'true',
        TEST_HTTP_REDIRECT_PORT: '4102',
        RESULT_CACHE_TTL_MINUTES: '0',
      },
    },
  ],
});
