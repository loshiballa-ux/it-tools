import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;
const baseUrl = process.env.BASE_URL || 'http://localhost:5050';
const useWebServer = process.env.NO_WEB_SERVER !== 'true';

// Tool folders that are kept in the code but are not part of the Dekrozo site (not in src/tools/index.ts):
// their pages answer "Page not found", so their upstream tests cannot apply.
const NOT_ON_SITE = [
  'http-status-codes', 'iban-validator-and-parser', 'ipv4-range-expander', 'json-to-toml', 'list-converter',
  'mac-address-generator', 'numeronym-generator', 'pdf-signature-checker', 'phone-parser-and-formatter',
  'text-to-binary', 'text-to-unicode', 'toml-to-json', 'toml-to-yaml', 'yaml-to-toml',
];

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './src',
  testMatch: /\.e2e\.(spec\.)?ts$/,
  testIgnore: NOT_ON_SITE.map(name => `**/tools/${name}/**`),
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: isCI,
  /* Retry on CI only */
  retries: isCI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: isCI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: baseUrl,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    testIdAttribute: 'data-test-id',
    locale: 'en-GB',
    /* Dekrozo opens in Albanian by default; the tests check the English texts */
    storageState: { cookies: [], origins: [{ origin: baseUrl, localStorage: [{ name: 'dk_lang', value: 'en' }] }] },
    timezoneId: 'Europe/Paris',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],

  /* Run your local dev server before starting the tests */

  ...(useWebServer
    && {
      webServer: {
        command: 'npm run preview',
        url: 'http://localhost:5050',
        reuseExistingServer: !isCI,
      },
    }
  ),
});
