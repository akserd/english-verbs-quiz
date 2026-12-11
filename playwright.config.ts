import { defineConfig, devices } from '@playwright/test';

// E2E never hits Gemini: every spec mocks /api/quiz with page.route (see tests/e2e/mock-api.ts).
export default defineConfig({
  testDir: 'tests/e2e',
  reporter: process.env.CI_VERBOSE ? 'list' : 'line',
  retries: 0,
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], colorScheme: 'dark' } }],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
