import { defineConfig, devices } from '@playwright/test';

// Local runs build + preview the site under the same base path as GitHub Pages.
const BASE_PATH = process.env.BASE_PATH ?? '/conveythis-task';
const TARGET_URL = process.env.TARGET_URL; // set to test the live site instead
const localURL = `http://localhost:4321${BASE_PATH}/`;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    baseURL: TARGET_URL ?? localURL,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'phone-390', use: { ...devices['Pixel 5'], viewport: { width: 390, height: 844 } } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: TARGET_URL
    ? undefined
    : {
        command: 'npm run build && node scripts/serve.mjs',
        url: localURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
