import { defineConfig } from '@playwright/test';

/* npm run test:ekranai – sukuria bandomąjį turinį, paleidžia svetainę ir patikrina ją visuose
   ekranų pločiuose „Chromium“ ir „WebKit“ varikliais. Pirmą kartą: npx playwright install chromium webkit */
const PRIEVADAS = 4398;
export default defineConfig({
  testDir: 'tests',
  testMatch: '*.ekranai.ts',
  fullyParallel: true,
  workers: 6,
  timeout: 60_000,
  reporter: [['list', { printSteps: false }]],
  use: { baseURL: `http://localhost:${PRIEVADAS}`, locale: 'lt-LT', timezoneId: 'Europe/Vilnius' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: { command: `node tests/serveris.mjs ${PRIEVADAS}`, port: PRIEVADAS, reuseExistingServer: false, timeout: 90_000 },
});
