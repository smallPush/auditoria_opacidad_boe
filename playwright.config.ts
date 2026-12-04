import { defineConfig, devices } from '@playwright/test';

const baseURL = 'http://localhost:4174';

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  use: { baseURL },
  webServer: {
    command: 'npm run dev -- --port 4174 --strictPort',
    url: baseURL,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
});
