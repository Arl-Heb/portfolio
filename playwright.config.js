// @ts-check
const { defineConfig, devices } = require("@playwright/test");

// CHROME_PATH lets the tests use an installed Chrome instead of Playwright's
// own download (handy offline). CI uses Playwright's Chromium
const chrome = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
// software WebGL so the Three.js stars run on machines without a GPU
const args = ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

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
    { name: "mobile", use: { ...devices["Pixel 7"], browserName: "chromium" }, grep: /@mobile/ }
  ],
  webServer: {
    command: "node tests/serve.mjs 4173",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 20_000
  }
});
