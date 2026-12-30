// the live demos on case studies: the real app in a phone or browser frame,
// loaded only when "Try it here" is pressed. the apps themselves are swapped
// for a stand-in page (tests/fixtures.js), so nothing leaves this machine
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");
const fs = require("fs");

// a live demo's own files are fetched once you scroll near it
async function open(page, slug) {
  await openRoute(page, slug);
  const demo = page.locator(".live-demo");
  await demo.scrollIntoViewIfNeeded();
  await expect(demo.locator(".live-start")).toBeVisible();
  return demo;
}

const DEMOS = [
  ["clash-hub", "https://alex-arleia-assignment.vercel.app/", "Clash Hub", "phone"],
  ["fixit", "https://fix-it-group-project.vercel.app/", "FixIt", "phone"],
  ["op-shop-guide", "https://mission-2-op-shop-website.vercel.app/", "Christchurch Op Shop Guide", "browser"],
  ["diego", "https://diego-the-owl.vercel.app/", "Diego the owl", "browser"],
  ["hot-sauce-3d", "https://hot-sauce-3d.vercel.app/", "Hot Sauce 3D", "browser"],
  ["nexus-bioai", "https://nexus-bioai.vercel.app/dashboard", "NEXUS BioAI", "browser"],
  ["open-new-zealand", "https://open-new-zealand.vercel.app/", "Open New Zealand", "browser"],
  ["cyclone-3d", "https://cyclone-3d.vercel.app/", "Cyclone 3D", "browser"]
];

for (const [slug, url, name, shape] of DEMOS) {
  test(`${name}: nothing loads until the button is pressed, then the real app opens in a ${shape}`, async ({ page }) => {
    const asked = [];
    page.on("request", req => { if (/vercel\.app/.test(req.url())) asked.push(req.url()); });
    const demo = await open(page, slug);
    await expect(demo).toHaveCount(1);
    await expect(demo).toHaveClass(new RegExp("live-" + shape));
    await page.waitForTimeout(500);
    // the speed promise: no frame and no request to the app yet
    await expect(demo.locator("iframe")).toHaveCount(0);
    expect(asked).toEqual([]);
    await expect(demo.locator(".live-bar")).toBeHidden();

    await demo.locator(".live-start").click();
    const frame = demo.locator("iframe");
    await expect(frame).toHaveAttribute("src", url);
    await expect(frame).toHaveAttribute("title", name + ", live demo");
    // it can run like it does on its own site, but can't move this page
    const sandbox = await frame.getAttribute("sandbox");
    expect(sandbox).toContain("allow-scripts");
    expect(sandbox).not.toContain("allow-top-navigation");
    await expect(demo).toHaveClass(/loaded/);
    await expect(page.frameLocator(".live-demo iframe").locator("#standin")).toContainText(new URL(url).host);
    expect(asked).toEqual([url]);
    // only FixIt may ask where you are
    expect(await frame.getAttribute("allow")).toBe(slug === "fixit" ? "geolocation" : null);
    // there's always a plain link out too
    await expect(demo.locator("figcaption a")).toHaveAttribute("href", url);
    // it says "in its own tab", so it does, without handing the new tab a way back to this page
    await expect(demo.locator("figcaption a")).toHaveAttribute("target", "_blank");
    await expect(demo.locator("figcaption a")).toHaveAttribute("rel", "noopener");
  });
}

test.describe("live demo controls", () => {
  test("works from the keyboard, and focus is never lost", async ({ page }) => {
    const demo = await open(page, "diego");
    await demo.locator(".live-start").focus();
    await page.keyboard.press("Enter");
    await expect(demo.locator("iframe")).toHaveCount(1);
    await expect(demo.locator(".live-close")).toBeFocused();
    // start again gives a fresh copy of the app
    const first = await demo.locator("iframe").elementHandle();
    await demo.locator(".live-restart").click();
    await expect(demo.locator("iframe")).toHaveCount(1);
    expect(await first.evaluate(el => el.isConnected)).toBe(false);
    await expect(demo.locator(".live-restart")).toBeFocused();
    // closing puts everything back
    await demo.locator(".live-close").click();
    await expect(demo.locator("iframe")).toHaveCount(0);
    await expect(demo.locator(".live-start")).toBeFocused();
    await expect(demo.locator(".live-bar")).toBeHidden();
    await expect(demo.locator(".live-intro")).toBeVisible();
  });

  test("leaving the page turns a running demo off", async ({ page }) => {
    await open(page, "diego");
    await page.locator(".live-start").click();
    await expect(page.locator(".live-demo iframe")).toHaveCount(1);
    await page.evaluate(() => { location.hash = "projects"; });
    await expect(page.locator("#workView")).toBeVisible();
    await expect(page.locator("iframe")).toHaveCount(0);
    // and it's ready to go again when you come back
    await open(page, "diego");
    await expect(page.locator("iframe")).toHaveCount(0);
  });

  test("the picture behind the button doesn't open the image viewer", async ({ page }) => {
    await open(page, "op-shop-guide");
    const cover = page.locator(".live-demo .live-cover");
    await expect(cover).not.toHaveAttribute("role", "button");
    await page.locator(".live-demo .live-intro b").click();
    await expect(page.locator(".lightbox")).toHaveCount(0);
  });

  // as a backdrop in a tall phone-sized frame, the wide picture was zoomed in
  // until only a slice showed. on a phone it sits whole above the words
  test("on a phone the picture is shown whole, with the words and button under it @mobile", async ({ page }) => {
    for (const slug of ["hot-sauce-3d", "clash-hub"]) {
      const demo = await open(page, slug);
      const cover = demo.locator(".live-cover");
      await expect.poll(() => cover.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
      const shape = await cover.evaluate(img => ({ real: img.naturalWidth / img.naturalHeight, drawn: img.clientWidth / img.clientHeight }));
      expect(Math.abs(shape.drawn / shape.real - 1), slug).toBeLessThan(0.04);
      const picture = await cover.boundingBox();
      const title = await demo.locator(".live-intro b").boundingBox();
      expect(title.y).toBeGreaterThanOrEqual(picture.y + picture.height);
      // the button is inside the frame, not cut off by it
      const frame = await demo.locator(".live-screen").boundingBox();
      const button = await demo.locator(".live-start").boundingBox();
      expect(button.y + button.height).toBeLessThanOrEqual(frame.y + frame.height);
      // once it starts, the frame is tall enough for the app
      await demo.locator(".live-start").tap();
      await expect(demo.locator("iframe")).toHaveCount(1);
      expect((await demo.locator("iframe").boundingBox()).height).toBeGreaterThan(400);
    }
  });

  test("fits a phone without sideways scrolling, before and after it starts @mobile", async ({ page }) => {
    for (const slug of ["clash-hub", "op-shop-guide"]) {
      const demo = await open(page, slug);
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
      expect(await fits()).toBe(true);
      await demo.locator(".live-start").tap();
      await expect(demo.locator("iframe")).toHaveCount(1);
      expect(await fits()).toBe(true);
      const box = await demo.locator("iframe").boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(300);
      // room is left above or below to scroll the page past it
      expect(box.height).toBeLessThan(page.viewportSize().height * 0.8);
    }
  });
});

test.describe("when the live app is slow or can't be reached", () => {
  test("after ten seconds it says so and points at the link out", async ({ page }) => {
    await page.clock.install();
    // the app never answers
    await page.route(/diego-the-owl\.vercel\.app/, () => {});
    const demo = await open(page, "diego");
    await demo.locator(".live-start").click();
    const wait = demo.locator(".live-wait");
    await expect(wait).toHaveText("Loading the live app…");
    await expect(wait).toHaveAttribute("role", "status");
    await page.clock.fastForward(10500);
    await expect(wait).toContainText("Still loading");
    // closing puts the message back for next time
    await demo.locator(".live-close").click();
    await expect(wait).toHaveText("Loading the live app…");
  });

  test("offline, it says the app can't load instead of waiting", async ({ page, context }) => {
    const demo = await open(page, "diego");
    await context.setOffline(true);
    await demo.locator(".live-start").click();
    await expect(demo.locator(".live-wait")).toContainText("offline");
    await context.setOffline(false);
  });
});

test("if a live demo's files can't be fetched, the link out is still there", async ({ page }) => {
  await page.route(/live-demo\.js/, route => route.abort());
  await openRoute(page, "clash-hub");
  const demo = page.locator(".live-demo");
  await demo.scrollIntoViewIfNeeded();
  await expect(demo).toHaveClass(/demo-ready/);
  await expect(demo.locator(".live-start")).toBeHidden();
  await expect(demo.locator("figcaption a")).toBeVisible();
  await expect(demo.locator("figcaption a")).toHaveAttribute("href", "https://alex-arleia-assignment.vercel.app/");
});

test("the security policy only allows framing the demos that exist", () => {
  const csp = fs.readFileSync("index.html", "utf8").match(/Content-Security-Policy" content="([^"]+)"/)[1];
  const allowed = csp.match(/frame-src ([^;]+)/)[1].trim().split(/\s+/).sort();
  expect(allowed).toEqual(DEMOS.map(d => new URL(d[1]).origin).sort());
  const used = [...fs.readFileSync("js/projects.js", "utf8").matchAll(/\$\{live\("([^"]+)"/g)].map(m => new URL(m[1]).origin).sort();
  expect(used).toEqual(allowed);
});
