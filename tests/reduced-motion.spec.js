// with reduced motion, nothing animates and nothing is left hidden
const { test, expect } = require("./fixtures");
const { ROUTES } = require("./helpers");

test.use({ reducedMotion: "reduce" });

for (const route of ROUTES) {
  test(`reduced motion: ${route} is still and fully visible`, async ({ page }) => {
    await page.goto("/" + (route === "home" ? "" : "#" + route));
    await page.waitForTimeout(1200);
    const state = await page.evaluate(() => ({
      running: document.getAnimations().filter(a => a.playState === "running").length,
      hiddenHero: getComputedStyle(document.querySelector(".hero-text")).opacity
    }));
    expect(state.running).toBe(0);
    if (route === "home") expect(Number(state.hiddenHero)).toBe(1);
    const card = page.locator(".orbit-card").first();
    if (route === "home") {
      const a = await card.getAttribute("style");
      await page.waitForTimeout(800);
      expect(await card.getAttribute("style")).toBe(a);
    }
  });
}
