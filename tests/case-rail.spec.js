// the slim list of sections that follows you down a case study on wide screens
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");

test.describe("case study rail", () => {
  test.use({ viewport: { width: 1600, height: 900 } });

  test("appears once you're reading, marks the section you're in, and jumps to others", async ({ page }) => {
    await openRoute(page, "clash-hub");
    const rail = page.locator(".cs-rail");
    // at the top the full list is right there, so the rail stays away
    await expect(rail).not.toHaveClass(/show/);
    await expect(rail).toBeHidden();
    await expect(rail.locator("button")).toHaveCount(await page.locator(".cs-section").count());

    await page.locator("#cs-sketching-two-directions h2").evaluate(el => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 150, behavior: "instant" }));
    await expect(rail).toHaveClass(/show/);
    await expect(rail).toBeVisible();
    const current = rail.locator("button[aria-current=true]");
    await expect(current).toHaveCount(1);
    await expect(current).toContainText("Sketching two directions");

    // pressing another section goes there, and the mark follows
    await rail.locator("button", { hasText: "Testing" }).last().click();
    await expect(page.locator("#cs-testing h2")).toBeInViewport();
    await expect(rail.locator("button[aria-current=true]")).toContainText("Testing");
    await expect(page.locator("#cs-testing h2")).toBeFocused();

    // back at the top it goes away again
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(rail).not.toHaveClass(/show/);
  });

  test("sits in the margin, clear of the text", async ({ page }) => {
    await openRoute(page, "trade-me-checker");
    await page.locator(".cs-section").nth(2).evaluate(el => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 100, behavior: "instant" }));
    await expect(page.locator(".cs-rail")).toBeVisible();
    const rail = await page.locator(".cs-rail").boundingBox();
    const text = await page.locator("#caseView .container").boundingBox();
    expect(rail.x).toBeGreaterThanOrEqual(0);
    expect(rail.x + rail.width).toBeLessThanOrEqual(text.x);
  });

  test("a new case study gets its own rail", async ({ page }) => {
    await openRoute(page, "clash-hub");
    await openRoute(page, "diego");
    await expect(page.locator(".cs-rail")).toHaveCount(1);
    await expect(page.locator(".cs-rail button")).toHaveCount(await page.locator(".cs-section").count());
  });
});

test("there's no rail on screens without room for it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openRoute(page, "clash-hub");
  await page.locator(".cs-section").nth(3).scrollIntoViewIfNeeded();
  await expect(page.locator(".cs-rail")).toBeHidden();
});
