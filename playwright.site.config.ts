import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests/site', workers: 1, timeout: 30000,
  use: { baseURL: 'http://localhost:4174', launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] } : {} },
  webServer: { command: 'npm run site:preview', url: 'http://localhost:4174', reuseExistingServer: !process.env.CI },
})
