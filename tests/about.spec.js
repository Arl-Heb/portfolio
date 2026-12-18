// the About page's experience and education list
const { test, expect } = require("./fixtures");

const lit = page => page.locator(".timeline li").evaluateAll(steps => steps.findIndex(s => s.classList.contains("lit")));

test("on a phone, the teal star moves down the list as you scroll @mobile", async ({ page }) => {
  await page.goto("/#about");
  await expect(page.locator(".timeline")).toHaveClass(/follow/);
  // at the top of the page, the first step (what I'm doing now) is teal
  expect(await lit(page)).toBe(0);
  // let the drawings finish so nothing moves, then jump (the site scrolls
  // smoothly, which a test would catch halfway) so the fourth step sits
  // with its star (12px into the step) just above the 40% line
  await page.waitForTimeout(1500);
  const fourth = page.locator(".timeline li").nth(3);
  await page.evaluate(el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight * 0.4 + 24, behavior: "instant" }), await fourth.elementHandle());
  await expect.poll(() => lit(page)).toBe(3);
  // the steps above it are marked as passed, so their line turns teal
  await expect(page.locator(".timeline li.passed")).toHaveCount(3);
  // and back up, the teal goes with it
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(() => lit(page)).toBe(0);
});

test("on a computer, the top step stays teal and doesn't move", async ({ page }) => {
  await page.goto("/#about");
  await expect(page.locator(".timeline")).not.toHaveClass(/follow/);
  const first = await page.locator(".timeline li").first().evaluate(li => getComputedStyle(li, "::before").backgroundColor);
  const second = await page.locator(".timeline li").nth(1).evaluate(li => getComputedStyle(li, "::before").backgroundColor);
  expect(first).not.toBe(second);
});
