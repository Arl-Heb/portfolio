// the full-size image viewer on case studies
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");

// the pictures that open full size: not the ones inside a live demo or a wipe
const IMG = "#caseView .cs-fig:not(.phone):not(.live-demo):not(.cs-compare) img";

test.describe("image viewer", () => {
  test("opens on click, closes with its button, focus goes back", async ({ page }) => {
    await openRoute(page, "clash-hub");
    const img = page.locator(IMG).first();
    await img.scrollIntoViewIfNeeded();
    await img.click();
    const dialog = page.locator(".lightbox[role=dialog]");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(page.locator(".lightbox-close")).toBeFocused();
    await page.locator(".lightbox-close").click();
    await expect(dialog).toHaveCount(0);
    await expect(img).toBeFocused();
  });

  test("works from the keyboard: Enter opens, Tab stays inside, Escape closes", async ({ page }) => {
    await openRoute(page, "clash-hub");
    const img = page.locator(IMG).first();
    await img.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".lightbox")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.locator(".lightbox-close")).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator(".lightbox-close")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator(".lightbox")).toHaveCount(0);
    await expect(img).toBeFocused();
  });

  test("Space opens it too, and the page behind can't be reached", async ({ page }) => {
    await openRoute(page, "clash-hub");
    await page.locator(IMG).first().focus();
    await page.keyboard.press(" ");
    await expect(page.locator(".lightbox")).toBeVisible();
    expect(await page.evaluate(() => document.getElementById("main-content").inert)).toBe(true);
    await page.keyboard.press("Escape");
    expect(await page.evaluate(() => document.getElementById("main-content").inert)).toBe(false);
  });

  test("a double click opens it and leaves it open, a later click closes it", async ({ page }) => {
    await openRoute(page, "clash-hub");
    const img = page.locator(IMG).first();
    await img.scrollIntoViewIfNeeded();
    await img.dblclick();
    await expect(page.locator(".lightbox.open")).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page.locator(".lightbox.open")).toBeVisible();
    // the clicks on the backdrop didn't take focus off the close button
    await expect(page.locator(".lightbox-close")).toBeFocused();
    await page.mouse.click(10, 300);
    await expect(page.locator(".lightbox")).toHaveCount(0);
  });

  test("a page change closes it, even straight after opening", async ({ page }) => {
    await openRoute(page, "clash-hub");
    await page.locator(IMG).first().click();
    await page.evaluate(() => { location.hash = "projects"; });
    await expect(page.locator(".lightbox")).toHaveCount(0);
    expect(await page.evaluate(() => document.getElementById("main-content").inert)).toBe(false);
  });

  test("a page change closes it", async ({ page }) => {
    await openRoute(page, "clash-hub");
    await page.locator(IMG).first().click();
    await expect(page.locator(".lightbox")).toBeVisible();
    await page.evaluate(() => { location.hash = "projects"; });
    await expect(page.locator(".lightbox")).toHaveCount(0);
  });
});
