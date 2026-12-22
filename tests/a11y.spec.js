// automated accessibility scan of every route at phone and desktop width.
// passing this isn't proof of full accessibility, see tests/README.md
const { test, expect } = require("./fixtures");
const AxeBuilder = require("@axe-core/playwright").default;
const { ROUTES } = require("./helpers");

// the not-found page (a mistyped #link) gets scanned too
for (const width of [390, 1440]) {
  for (const route of [...ROUTES, "no-such-page"]) {
    test(`axe: ${route} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/" + (route === "home" ? "" : "#" + route));
      // waits for the intro so the hero text is in its finished state
      await page.waitForFunction(() => document.body.classList.contains("loaded"), null, { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(600);
      // and for anything still fading in. a scan in the middle of a fade
      // reads half-faded text as low contrast, which is what one WebKit run
      // in CI did with the hero's top line. endless animations (the cursor,
      // the twinkle) don't count
      await page.waitForFunction(() => document.getAnimations().every(a =>
        a.playState !== "running" || !a.effect || a.effect.getComputedTiming().iterations === Infinity), null, { timeout: 15000 }).catch(() => {});
      // orbit cards right round the back are left out of the scan. they're
      // mostly hidden behind the cards in front, so axe measures a sliver and
      // calls it too small a target. they can't be pressed there
      // (pointer-events: none), and the ring's buttons, arrow keys and Tab
      // bring each one to the front at full size, which is the "equivalent
      // control" WCAG 2.5.8 allows for
      const results = await new AxeBuilder({ page })
        .exclude(".orbit-card.orbit-back")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      const report = results.violations.map(v => `${v.impact} ${v.id}: ${v.help} (${v.nodes.length}) ${v.nodes.slice(0, 2).map(n => n.target.join(" ")).join(", ")}`);
      expect(report, report.join("\n")).toEqual([]);
    });
  }
}
