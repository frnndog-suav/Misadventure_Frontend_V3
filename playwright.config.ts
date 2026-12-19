import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  use: { baseURL: 'http://localhost:5173' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    // A configuração local pode apontar para uma fixture real.
    env: { VITE_USE_MOCKS: 'true', VITE_API_URL: '' },
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
})
