// case study pictures carry their real size (js/image-sizes.js), so the page
// holds each one's space before it loads and nothing jumps as you read
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");
const fs = require("fs");

test("the sizes file covers every picture, and matches the real pictures", async ({ page }) => {
  await openRoute(page, "home");
  const sizes = await page.evaluate(() => window.IMG_SIZES);
  const files = fs.readdirSync("img").filter(name => /\.(webp|png|jpe?g)$/i.test(name));
  expect(Object.keys(sizes).sort()).toEqual(files.sort());
  // ask the browser for each picture's real size
  const wrong = await page.evaluate(async sizes => {
    const out = [];
    await Promise.all(Object.entries(sizes).map(([name, [w, h]]) => new Promise(done => {
      const img = new Image();
      img.onload = () => { if (img.naturalWidth !== w || img.naturalHeight !== h) out.push(`${name}: file says ${w}x${h}, picture is ${img.naturalWidth}x${img.naturalHeight}`); done(); };
      img.onerror = () => { out.push(name + " didn't load"); done(); };
      img.src = "img/" + name;
    })));
    return out;
  }, sizes);
  expect(wrong, "run python3 scripts/image-sizes.py").toEqual([]);
});

for (const slug of ["clash-hub", "ecoliving", "nzftc", "fixit", "alley-apparel"]) {
  test(`${slug}: every figure has its size, so its space is held before it loads`, async ({ page }) => {
    await openRoute(page, slug);
    const missing = await page.locator("#caseView .cs-fig:not(.live-demo) img, #caseView .cs-cover").evaluateAll(imgs => imgs.filter(img => !img.getAttribute("width") || !img.getAttribute("height")).map(img => img.getAttribute("src")));
    expect(missing).toEqual([]);
  });
}

test("jumping to a late section lands on it and stays there while pictures above load", async ({ page }) => {
  // pictures arrive slowly, like on a phone
  await page.route(/\/img\/.*\.webp/, async route => { await new Promise(r => setTimeout(r, 700)); route.continue(); });
  await openRoute(page, "clash-hub");
  await page.locator(".cs-process button", { hasText: /^\s*\d*\s*Testing\s*$/ }).last().click();
  const heading = page.locator("#cs-testing h2");
  await expect(heading).toBeInViewport();
  const top = () => heading.evaluate(el => Math.round(el.getBoundingClientRect().top));
  await page.waitForTimeout(1200);
  const first = await top();
  // everything above has had time to load now. the heading hasn't moved
  await page.waitForTimeout(2500);
  expect(Math.abs(await top() - first)).toBeLessThanOrEqual(4);
  // and it sits in the top half of the screen, under the header
  expect(first).toBeGreaterThan(0);
  expect(first).toBeLessThan(450);
});

for (const slug of ["clash-hub", "car-insurance", "alley-apparel", "fixit"]) {
  test(`${slug}: the page is as tall before its pictures load as after`, async ({ page }) => {
    // hold every case study picture back until the page has been measured
    let release;
    const held = new Promise(done => { release = done; });
    await page.route(/\/img\/.*\.webp/, async route => { await held; route.continue(); });
    // (the page's own "loaded" moment waits for pictures, so don't wait for it)
    await page.goto("/#" + slug, { waitUntil: "domcontentloaded" });
    await expect(page.locator("#caseView .cs-section").first()).toBeVisible();
    await page.waitForTimeout(500);
    const height = () => page.evaluate(() => document.documentElement.scrollHeight);
    const before = await height();
    release();
    await page.locator("#caseView .cs-fig:not(.live-demo) img, #caseView .cs-cover").evaluateAll(imgs => Promise.all(imgs.map(img => {
      img.loading = "eager";
      return img.complete && img.naturalWidth ? 0 : new Promise(done => { img.onload = img.onerror = done; });
    })));
    await page.waitForTimeout(300);
    expect(Math.abs(await height() - before)).toBeLessThanOrEqual(8);
  });
}

// the paper grain is a layer over the whole screen. over a dark screenshot or
// a recording it showed as white speckle, so case studies sit above it
test("the paper grain never sits over a case study's pictures", async ({ page }) => {
  const stack = () => page.evaluate(() => ({
    content: Number(getComputedStyle(document.querySelector("main")).zIndex),
    paper: Math.max(...[...document.querySelectorAll(".paper, .paper-aged")].map(el => Number(getComputedStyle(el).zIndex))),
    navbar: Number(getComputedStyle(document.querySelector(".navbar")).zIndex),
  }));
  // the other pages keep the grain over everything, which is the look
  await page.goto("/#about");
  await expect(page.locator("#aboutView")).toBeVisible();
  const about = await stack();
  expect(about.content).toBeLessThan(about.paper);
  for (const slug of ["nexus-bioai", "clash-hub", "arlo"]) {
    await page.goto("/#" + slug);
    await expect(page.locator("#caseView h1")).toBeVisible();
    const order = await stack();
    expect(order.content, slug).toBeGreaterThan(order.paper);
    // and the navbar is still on top of the page
    expect(order.navbar, slug).toBeGreaterThan(order.content);
    // the page behind the pictures still has its grain
    expect(await page.locator("#caseView").evaluate(el => getComputedStyle(el).backgroundImage), slug).toContain("feTurbulence");
  }
});
