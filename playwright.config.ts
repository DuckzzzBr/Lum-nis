import { defineConfig, devices } from '@playwright/test';

const CI = !!process.env.CI;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  retries: CI ? 1 : 0,
  reporter: CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    // Tests read the Portuguese texts; the English UI has its own test.
    locale: 'pt-BR',
  },
  projects: [
    // Locally we use the Edge that ships with Windows (no browser download);
    // CI installs Playwright's Chromium.
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...(CI ? {} : { channel: 'msedge' }) } },
    { name: 'mobile', use: { ...devices['Pixel 7'], ...(CI ? {} : { channel: 'msedge' }) } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !CI,
    timeout: 120_000,
  },
});
