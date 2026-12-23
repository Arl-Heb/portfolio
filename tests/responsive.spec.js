// no sideways scrolling and nothing missing at the sizes people use
const { test, expect } = require("./fixtures");
const { ROUTES } = require("./helpers");

const WIDTHS = [320, 357, 375, 390, 768, 1024, 1440, 1920];
// rows that are meant to scroll sideways on their own (a swipe row, wide charts)
const ALLOWED = ".swipe-row, .filters, .fc-scroll, .cs-table-wrap";

for (const width of WIDTHS) {
  test(`no sideways scrolling at ${width}px on any page`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ROUTES) {
      await page.goto("/" + (route === "home" ? "" : "#" + route));
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(allowed => {
        const doc = document.documentElement;
        const wide = [...document.querySelectorAll("main *")].filter(e => {
          if (e.closest(allowed) || e.closest("svg")) return false;
          const r = e.getBoundingClientRect();
          return r.width > 0 && r.right > doc.clientWidth + 1 && getComputedStyle(e).position !== "fixed";
        }).slice(0, 3).map(e => e.tagName + "." + e.className);
        return { page: doc.scrollWidth - doc.clientWidth, wide };
      }, ALLOWED);
      expect(overflow.page, `${route} scrolls sideways at ${width}px`).toBeLessThanOrEqual(0);
      expect(overflow.wide, `${route} has content past the edge at ${width}px`).toEqual([]);
      // the nav stays usable
      await expect(page.locator(".navbar")).toBeVisible();
    }
  });
}

// on a touch screen the GitHub icon is 44px wide for a finger, which made the
// links 2px too wide for a 360px phone: the icon dropped onto a second line and
// the bar doubled in height over the page. the sizes above run with a mouse,
// where the icon is smaller, so they never saw it
for (const width of [320, 344, 360, 375]) {
  test(`the navbar stays on one line on a ${width}px touch phone @mobile`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await page.goto("/#projects");
    await expect(page.locator("#workView")).toBeVisible();
    const bar = await page.locator(".navbar").boundingBox();
    expect(bar.height).toBeLessThan(80);
    const links = await page.locator(".navbar a").evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
    expect(links.length).toBe(5);
    // all on the same line, in order, none past the edge, each big enough to tap
    for (const [i, link] of links.entries()) {
      expect(Math.abs(link.top - links[0].top)).toBeLessThan(2);
      expect(link.right).toBeLessThanOrEqual(width);
      expect(link.height).toBeGreaterThanOrEqual(44);
      if (i) expect(link.left).toBeGreaterThanOrEqual(links[i - 1].right);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
}

test("on a 360px phone the email address sits on one line @mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await page.goto("/#contact");
  const email = page.locator('.contact-list a[href^="mailto:"]');
  await expect(email).toBeVisible();
  expect(await email.evaluate(a => a.getClientRects().length)).toBe(1);
});

// flow charts are wider than a phone. they used to open at their left edge,
// which on a chart with nothing down the left was a blank space with the main
// path cut off at the right
for (const [slug, nth, shape] of [["peptide-lab", 0, "two columns"], ["alley-apparel", 1, "three columns"]]) {
  test(`a flow chart with ${shape} opens with its main path in view on a phone @mobile`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/#" + slug);
    const chart = page.locator(".cs-chart.fc").nth(nth);
    await chart.scrollIntoViewIfNeeded();
    const scroller = chart.locator(".fc-scroll");
    await expect(chart).toHaveAttribute("data-right", "true");
    // the first box is on the main path: all of it is inside the view
    const view = await scroller.boundingBox();
    const start = await chart.locator("svg .fc-end").first().boundingBox();
    expect(start.x).toBeGreaterThanOrEqual(view.x);
    expect(start.x + start.width).toBeLessThanOrEqual(view.x + view.width);
    await expect(chart.locator(".fc-hint")).toBeVisible();
    if (shape === "two columns") {
      // the unused left column isn't drawn, so there's nothing blank to open on
      expect(await chart.locator("svg").getAttribute("viewBox")).not.toMatch(/^0 /);
      await expect(chart).toHaveAttribute("data-left", "false");
    } else {
      // side paths both ways, so it opens in the middle
      await expect(chart).toHaveAttribute("data-left", "true");
    }
    // swiping to the end clears the mark on that side
    await scroller.evaluate(el => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
    await expect(chart).toHaveAttribute("data-right", "false");
  });
}

test("a flow chart that fits the screen has no swipe hint", async ({ page }) => {
  await page.goto("/#peptide-lab");
  const chart = page.locator(".cs-chart.fc").first();
  await chart.scrollIntoViewIfNeeded();
  await expect(chart).toHaveAttribute("data-right", "false");
  await expect(chart.locator(".fc-hint")).toBeHidden();
  // drawn at the same scale as a full chart: a box is about 212px wide
  const box = await chart.locator("svg .fc-action").first().boundingBox();
  expect(box.width).toBeGreaterThan(200);
  expect(box.width).toBeLessThan(240);
});

test("400% zoom (320px wide) keeps every page readable without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await page.goto("/#about");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

// the type tags on each project sat on one line on phones, so a project with
// three (FixIt, EcoLiving) ran past its card at 360px and "Development" was cut
// off. found by the monkey test
for (const width of [320, 360]) {
  test(`project type tags stay inside their project at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/#projects");
    await expect(page.locator("#workView")).toBeVisible();
    const over = await page.locator("#workView .badges").evaluateAll(rows => rows.flatMap(row => {
      const edge = row.getBoundingClientRect().right;
      return [...row.children].filter(tag => tag.getBoundingClientRect().right > edge + 0.5).map(tag => tag.textContent.trim());
    }));
    expect(over).toEqual([]);
  });
}

// sharp screens: a phone at 3x and a laptop at 2x. the layout is the same as
// at 1x, the stars aren't drawn sharper than the quality level allows (drawing
// 9 pixels for every 1 is what makes a phone hot), and the sharper version of
// a picture is the one asked for
for (const [name, width, height, scale] of [["phone at 3x", 390, 844, 3], ["laptop at 2x", 1440, 900, 2]]) {
  test.describe(`high-DPI, ${name}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: scale });

    test("no sideways scrolling, and the stars stay within their sharpness limit", async ({ page }) => {
      for (const route of ["home", "projects", "about", "clash-hub"]) {
        await page.goto("/" + (route === "home" ? "" : "#" + route));
        await page.waitForTimeout(300);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), route).toBeLessThanOrEqual(0);
      }
      await page.goto("/");
      const canvas = page.locator("#stars");
      await expect(canvas).toBeAttached();
      // a browser with no WebGL has no stars to measure (see stars.spec.js)
      if (await page.evaluate(() => document.documentElement.dataset.quality) === "none") return;
      const drawn = await canvas.evaluate(el => el.width / el.getBoundingClientRect().width);
      expect(drawn).toBeGreaterThanOrEqual(1);
      expect(drawn).toBeLessThanOrEqual(2.01);
    });

    test("a case study picture is fetched at the sharper size", async ({ page }) => {
      await page.goto("/#clash-hub");
      const cover = page.locator("#caseView .cs-cover");
      await expect(cover).toBeVisible();
      await expect.poll(() => cover.evaluate(img => img.currentSrc)).toMatch(/\/img\/(?!sm\/)/);
    });
  });
}
