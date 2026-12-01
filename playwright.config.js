import { defineConfig } from '@playwright/test'

const url = 'http://127.0.0.1:4175'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 2,
  timeout: 60_000,
  reporter: 'list',
  use: {
    baseURL: url,
    browserName: 'chromium',
    channel: process.env.SPLITTRIP_BROWSER_CHANNEL || undefined,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4175 --strictPort',
    url,
    reuseExistingServer: false,
  },
})
