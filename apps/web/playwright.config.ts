import { defineConfig, devices } from '@playwright/test';

const PORT = 5180;
/**
 * The production build for the offline (service worker) tests, served under the
 * same sub-path as GitHub Pages so those tests also cover the deployed setup.
 */
const PREVIEW_PORT = 5181;
const PAGES_BASE = '/fortune-telling/';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  expect: {
    // Allow tiny anti-aliasing differences between runs.
    toHaveScreenshot: { maxDiffPixelRatio: 0.002 },
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: /(phone|pwa)\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1360, height: 1000 } },
    },
    {
      // iPhone-sized touch screen (Chromium, so it runs everywhere CI does).
      name: 'phone',
      testMatch: /phone\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'pwa',
      testMatch: /pwa\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        baseURL: `http://localhost:${PREVIEW_PORT}${PAGES_BASE}`,
      },
    },
  ],
  webServer: [
    {
      command: `npx vite --port ${PORT} --strictPort`,
      port: PORT,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `BASE_PATH=${PAGES_BASE} npx vite build --outDir dist-e2e --emptyOutDir && BASE_PATH=${PAGES_BASE} npx vite preview --outDir dist-e2e --port ${PREVIEW_PORT} --strictPort`,
      url: `http://localhost:${PREVIEW_PORT}${PAGES_BASE}`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
