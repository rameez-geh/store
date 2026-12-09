import { defineConfig } from '@playwright/test';

// Runs against the Docker Compose stack (web on :8080). See e2e/global-setup.ts.
export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8080',
    browserName: 'chromium',
    trace: 'retain-on-failure',
  },
});
