import { defineConfig } from '@playwright/test';

const chromiumPath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const projects = [{ name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath: chromiumPath } } }];
if (process.env.E2E_ALL_BROWSERS === '1') {
  projects.push(...['firefox', 'webkit'].map((browserName) => ({ name: browserName, use: { browserName } })));
}

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.pw.js',
  projects,
  workers: 2,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
  },
});
