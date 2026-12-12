import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: { channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 } } },
  ],
  globalSetup: './e2e/serve-builds.ts',
});
