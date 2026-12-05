import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.PORT ?? 5197)

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}`, viewport: { width: 1440, height: 900 } },
  webServer: { command: `npx vite --port ${PORT} --host 127.0.0.1 --strictPort`, url: `http://127.0.0.1:${PORT}`, reuseExistingServer: true },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
  ],
})
