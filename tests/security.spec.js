// content security policy, integrity checks and safe rendering
const { test, expect } = require("./fixtures");
const { ROUTES, watchPage } = require("./helpers");

test("no CSP violations or console errors on any route", async ({ page }) => {
  const problems = watchPage(page);
  for (const route of ROUTES) {
    await page.goto("/" + (route === "home" ? "" : "#" + route));
    await page.waitForTimeout(400);
  }
  expect(problems).toEqual([]);
});

test("the page sets a content security policy that blocks plugins and base tag tricks", async ({ page }) => {
  await page.goto("/");
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'self'");
  expect(csp).toContain("default-src 'self'");
});

test("third-party scripts carry an integrity hash", async ({ page }) => {
  await page.goto("/");
  const external = await page.locator("script[src^='http']").evaluateAll(s => s.map(e => ({ src: e.src, integrity: e.integrity })));
  for (const s of external) expect(s.integrity, s.src).toMatch(/^sha(256|384|512)-/);
});

test("no inline event handlers end up in the rendered page", async ({ page }) => {
  for (const route of ["home", "projects", "clash-hub", "this-site"]) {
    await page.goto("/" + (route === "home" ? "" : "#" + route));
    await page.waitForTimeout(800);
    const handlers = await page.evaluate(() => [...document.querySelectorAll("*")].flatMap(e => [...e.attributes].filter(a => /^on/i.test(a.name)).map(a => e.tagName + " " + a.name)));
    expect(handlers, route).toEqual([]);
  }
});

test("testing log text can't turn into markup", async ({ page }) => {
  await page.route("**/testing.md", r => r.fulfill({ contentType: "text/markdown", body:
    "| Date | Test | Where | What happened | Result | ★ |\n| --- | --- | --- | --- | --- | :---: |\n| 1 Jan | <img src=x onerror=\"window.__pwned=1\"> | Here | <b>bold</b> | pass | ★ |\n" }));
  await page.goto("/#this-site");
  await expect(page.locator(".test-log table")).toBeVisible();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
  await expect(page.locator(".test-log table img")).toHaveCount(0);
  await expect(page.locator(".test-log table")).toContainText("<b>bold</b>");
});
