// the clickable Canopy demo on the Alley Apparel case study (js/canopy-demo.js)
const { test, expect } = require("./fixtures");
const AxeBuilder = require("@axe-core/playwright").default;
const { openRoute } = require("./helpers");

async function findDemo(page) {
  await openRoute(page, "alley-apparel");
  const demo = page.locator("#caseView .canopy-demo");
  await demo.scrollIntoViewIfNeeded();
  await expect(demo.locator(".cd-head h3")).toHaveText("Today");
  return demo;
}

async function openDemo(page) {
  const demo = await findDemo(page);
  await demo.getByRole("button", { name: "Try the demo" }).click();
  await expect(demo.locator(".cd-head h3")).toBeFocused();
  return demo;
}

test.describe("Canopy demo", () => {
  test("asleep until Try the demo is pressed, so scrolling past can't press anything", async ({ page }) => {
    const demo = await findDemo(page);
    await expect(demo.locator(".cd-live")).toHaveAttribute("inert", "");
    // a tap that lands on the phone while scrolling hits the cover, not a tab
    await demo.locator(".cd-tabs button", { hasText: "Stock" }).click({ force: true });
    await expect(demo.locator(".cd-head h3")).toHaveText("Today");
    // and the phone's screen doesn't scroll, so the page carries on scrolling
    expect(await demo.locator(".cd-screen").evaluate(el => getComputedStyle(el).overflowY)).toBe("hidden");
    // nothing inside it can take focus either, so Tab goes past it
    const tab = demo.locator(".cd-tabs button", { hasText: "Stock" });
    await tab.evaluate(el => el.focus());
    await expect(tab).not.toBeFocused();
  });

  test("Done puts it back to sleep, and Try the demo wakes it again", async ({ page }) => {
    const demo = await openDemo(page);
    await expect(demo.locator(".cd-live")).not.toHaveAttribute("inert", "");
    await demo.getByRole("button", { name: "Done, back to scrolling" }).click();
    await expect(demo.locator(".cd-live")).toHaveAttribute("inert", "");
    await expect(demo.getByRole("button", { name: "Try the demo" })).toBeFocused();
  });

  test("only Canopy shows, with no store panel", async ({ page }) => {
    const demo = await findDemo(page);
    await expect(demo.locator(".cd-shop")).toHaveCount(0);
    await expect(demo.getByRole("button", { name: "Buy one" })).toHaveCount(0);
  });

  test("a stock change is saved, and Undo puts it back", async ({ page }) => {
    const demo = await openDemo(page);
    await demo.locator(".cd-tabs").getByRole("button", { name: "Stock" }).click();
    await demo.locator('[data-style="pp"]').click();
    await demo.locator('[data-adjust="L"]').click();
    await demo.getByRole("button", { name: "Sold on Trade Me" }).click();
    await demo.locator('[data-sheet="save"]').click();
    await expect(demo.locator(".cd-toast")).toContainText("Purple Peacock L: -1, now 1");
    await expect(demo.locator(".cd-size", { hasText: "L" }).first()).toContainText("1");
    await demo.getByRole("button", { name: "Undo" }).click();
    await expect(demo.locator(".cd-size").nth(1)).toContainText("2");
  });

  test("stock can't be taken below zero", async ({ page }) => {
    const demo = await openDemo(page);
    await demo.locator(".cd-tabs").getByRole("button", { name: "Stock" }).click();
    await demo.locator('[data-style="pp"]').click();
    await demo.locator('[data-adjust="XL"]').click();
    await demo.getByRole("button", { name: "Damaged" }).click();
    await expect(demo.locator(".cd-warnline")).toHaveText("Can't go below 0.");
    await expect(demo.locator('[data-sheet="save"]')).toBeDisabled();
  });

  test("a short delivery is recorded all at once and the short size is called out", async ({ page }) => {
    const demo = await openDemo(page);
    await demo.locator(".cd-card", { hasText: "Pairs on the way" }).click();
    await demo.getByRole("button", { name: "One less White Paisley L" }).click();
    await expect(demo.locator(".cd-warnline")).toContainText("1 size short");
    await demo.getByRole("button", { name: "Record delivery" }).click();
    await expect(demo.locator(".cd-toast")).toContainText("D-0412 recorded, all at once. 1 short");
    await expect(demo.locator(".cd-card", { hasText: "Pairs on the way" })).toContainText("0");
  });

  test("reorder suggestions become a supplier order", async ({ page }) => {
    const demo = await openDemo(page);
    await demo.locator(".cd-card", { hasText: "Sizes to reorder" }).click();
    await demo.getByRole("button", { name: "Start a supplier order" }).click();
    await expect(demo.locator(".cd-head h3")).toHaveText("Delivery D-0412");
    await expect(demo.locator(".cd-toast")).toContainText("Supplier order D-0413 started");
  });

  test("orders are packed then posted with tracking", async ({ page }) => {
    const demo = await openDemo(page);
    await demo.locator(".cd-card", { hasText: "Orders to pack" }).click();
    await demo.locator('[data-pack="AA-1043"]').click();
    await demo.locator('[data-post="AA-1043"]').click();
    await expect(demo.locator(".cd-toast")).toContainText("AA-1043 posted");
    await expect(demo.locator(".cd-tabs [data-go=orders] i")).toHaveText("1");
  });

  test("moving between screens puts focus on the new screen's title, and axe is clean", async ({ page }) => {
    const demo = await openDemo(page);
    await demo.locator(".cd-tabs").getByRole("button", { name: "Stock" }).click();
    await expect(demo.locator(".cd-head h3")).toBeFocused();
    await expect(demo.locator('.cd-tabs [aria-current="page"]')).toHaveText("Stock");
    const results = await new AxeBuilder({ page }).include(".canopy-demo").analyze();
    expect(results.violations).toEqual([]);
  });
});
