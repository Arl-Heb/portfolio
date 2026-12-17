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

test("the policy allows no inline code and no outside script, style or font hosts", async ({ page }) => {
  await page.goto("/");
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content");
  const directive = name => (csp.split(";").map(d => d.trim()).find(d => d.startsWith(name + " ")) || "");
  for (const name of ["script-src", "style-src", "font-src"]) {
    expect(directive(name), name).toBe(name + " 'self'");
  }
  expect(csp).not.toContain("unsafe-inline");
  expect(csp).not.toContain("unsafe-eval");
});

test("the page has no inline scripts or style blocks", async ({ page }) => {
  for (const path of ["/", "/no-such-page"]) {
    await page.goto(path);
    // JSON-LD (data for search engines) is fine, it's never run as code
    expect(await page.locator("script:not([src]):not([type='application/ld+json'])").count(), path).toBe(0);
    expect(await page.locator("style").count(), path).toBe(0);
  }
});

test("loading the site sends nothing to other sites", async ({ page }) => {
  const outside = [];
  page.on("request", r => { if (!r.url().startsWith("http://localhost") && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) outside.push(r.url()); });
  for (const route of ["home", "projects", "about", "contact", "clash-hub"]) {
    await page.goto("/" + (route === "home" ? "" : "#" + route));
    await page.waitForTimeout(600);
  }
  expect(outside).toEqual([]);
});

test("scripts that aren't the site's own carry an integrity hash", async ({ page }) => {
  await page.goto("/");
  const vendor = await page.locator("script[src*='vendor/'], script[src^='http']").evaluateAll(s => s.map(e => ({ src: e.src, integrity: e.integrity })));
  expect(vendor.length).toBeGreaterThan(0);
  for (const s of vendor) expect(s.integrity, s.src).toMatch(/^sha(256|384|512)-/);
});

test("a changed copy of three.js is refused and the site still works", async ({ page }) => {
  const problems = watchPage(page);
  await page.route("**/vendor/three-r128.min.js", r => r.fulfill({ contentType: "text/javascript", body: "window.__tampered = 1;" }));
  await page.goto("/");
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => window.__tampered)).toBeUndefined();
  await page.goto("/#projects");
  await expect(page.locator("#workView h1")).toBeVisible();
  // the refused script is the only error allowed
  expect(problems.filter(p => !/integrity|three/i.test(p))).toEqual([]);
});

test("no javascript: links end up on the page", async ({ page }) => {
  await page.goto("/");
  const kept = await page.evaluate(() => {
    const links = [...document.querySelectorAll("#caseView a, #projectList a")].map(a => a.getAttribute("href"));
    return links.filter(h => /^\s*javascript:/i.test(h));
  });
  expect(kept).toEqual([]);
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
