// @ts-check
const { defineConfig, devices } = require("@playwright/test");

// CHROME_PATH lets the tests use an installed Chrome instead of Playwright's
// own download (handy offline). CI uses Playwright's Chromium
const chrome = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
// software WebGL so the Three.js stars run on machines without a GPU
const args = ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

// Firefox and Safari's engine (WebKit) are run by GitHub Actions, where they
// can be installed: CROSS_BROWSER=1 npx playwright test --project=firefox.
// they run the tests about how the site behaves (pages, keyboard, forms,
// layout, accessibility). the ones that read WebGL pixels or use Chrome's own
// tools stay Chrome-only
const CROSS_TESTS = /(navigation|contact|responsive|a11y|orbit-controls|content|case-rail|lightbox|compare|reduced-motion|signposts|images)\.spec\.js/;
const cross = process.env.CROSS_BROWSER ? [
  { name: "firefox", use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 }, launchOptions: {} }, testMatch: CROSS_TESTS, grepInvert: /@mobile|@chromium/ },
  { name: "webkit", use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 }, launchOptions: {} }, testMatch: CROSS_TESTS, grepInvert: /@mobile|@chromium/ }
] : [];

module.exports = defineConfig({
  testDir: "tests",
  testMatch: /.*\.spec\.js/,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 2,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }], ["github"]] : [["list"]],
  use: {
    baseURL: "http://localhost:4173",
    trace: "retain-on-failure",
    launchOptions: { ...chrome, args }
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }, grepInvert: /@mobile/ },
    { name: "mobile", use: { ...devices["Pixel 7"], browserName: "chromium" }, grep: /@mobile/ },
    ...cross
  ],
  webServer: {
    command: "node tests/serve.mjs 4173",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 20_000
  }
});
