import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.SUT_PORT || 3100);
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
// Optional: point at an installed Chrome instead of Playwright's bundled browser.
const executablePath = process.env.CHROME_PATH || undefined;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'results/junit.xml' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: process.env.PW_VIDEO === 'off' ? 'off' : 'retain-on-failure',
  },
  projects: [
    { name: 'api', testMatch: /.*\.api\.spec\.ts/ },
    { name: 'chromium', testMatch: /ui\/.*\.spec\.ts/, use: { ...devices['Desktop Chrome'], launchOptions: { executablePath } } },
    ...(process.env.ALL_BROWSERS
      ? [
          { name: 'firefox', testMatch: /ui\/.*\.spec\.ts/, use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', testMatch: /ui\/.*\.spec\.ts/, use: { ...devices['Desktop Safari'] } },
        ]
      : []),
  ],
  // Starts the demo app before tests; reuses it if already running locally.
  webServer: process.env.BASE_URL
    ? undefined
    : { command: 'node sut/server.js', url: `${BASE_URL}/health`, reuseExistingServer: !process.env.CI, timeout: 30_000 },
});
