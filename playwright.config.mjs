import { defineConfig } from '@playwright/test';

// BASE_URL ustawiony = testy wersji na żywo (bez lokalnego serwera).
const baseURL = process.env.BASE_URL ?? 'http://localhost:4173/bezpieczny-senior/';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  use: {
    baseURL,
    browserName: 'chromium',
    serviceWorkers: 'block',
  },
  webServer: process.env.BASE_URL
    ? undefined
    : { command: 'node tests/serve.mjs', port: 4173, reuseExistingServer: true },
  projects: [
    {
      name: 'phone',
      testMatch: /(smoke|senior-(?!layout)).*\.spec\.mjs/,
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
    },
    {
      name: 'phone-small',
      testMatch: /senior-layout\.spec\.mjs/,
      use: { viewport: { width: 360, height: 640 } },
    },
    {
      name: 'demo-720',
      testMatch: /demo-.*\.spec\.mjs/,
      use: { viewport: { width: 1280, height: 720 } },
    },
    {
      name: 'demo-1080',
      testMatch: /demo-.*\.spec\.mjs/,
      use: { viewport: { width: 1920, height: 1080 } },
    },
  ],
});
