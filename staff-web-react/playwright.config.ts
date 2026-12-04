import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  globalSetup: './tests/start-server.ts',
  fullyParallel: true,
  workers: 3,
  use: {
    baseURL: 'http://127.0.0.1:5196',
    channel: process.env.STAFF_TEST_BROWSER || 'chrome',
    headless: true,
  },
})
