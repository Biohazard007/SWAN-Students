import { defineConfig } from '@playwright/test'

// Needs the API running on a database filled by `npm run db:demo`, and this app on E2E_URL. See README.
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 1,
  timeout: 45000,
  reporter: 'list',
  use: {
    baseURL: process.env.E2E_URL || 'http://localhost:8080',
    viewport: { width: 1360, height: 900 },
    screenshot: 'only-on-failure',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
})
