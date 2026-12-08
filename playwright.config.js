import {defineConfig} from '@playwright/test';

/* Tests drive the built site, as GitHub Pages serves it. */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: 'list',
  snapshotPathTemplate: '{testDir}/snapshots/{arg}{ext}',
  use: {
    baseURL: 'http://localhost:4173',
    viewport: {width: 1400, height: 900},
    /* a service worker would fetch around the blocked fonts; offline.spec.js turns it back on */
    serviceWorkers: 'block',
    locale: 'en-CA',
    timezoneId: 'America/Halifax',
    /* CHROMIUM_PATH points at an already installed browser, if there is one */
    launchOptions: process.env.CHROMIUM_PATH ? {executablePath: process.env.CHROMIUM_PATH} : {}
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false
  }
});
