// the clickable Canopy demo on the Alley Apparel case study (js/canopy-demo.js)
const { test, expect } = require("./fixtures");
const AxeBuilder = require("@axe-core/playwright").default;
const { openRoute } = require("./helpers");

async function openDemo(page) {
  await openRoute(page, "alley-apparel");
  const demo = page.locator("#caseView .canopy-demo");
  await demo.scrollIntoViewIfNeeded();
  await expect(demo.locator(".cd-head h3")).toHaveText("Today");
  return demo;
}

test.describe("Canopy demo", () => {
  test("a pair bought in the store lands in Canopy to pack and leaves stock", async ({ page }) => {
    const demo = await openDemo(page);
    await expect(demo.locator(".cd-card").first()).toContainText("2");
    await demo.locator('[data-shopsize="M"]').click();
    await expect(demo.locator('[data-shopsize="M"]')).toContainText("4 in stock");
    await demo.getByRole("button", { name: "Buy one" }).click();
    await expect(demo.locator('[data-shopsize="M"]')).toContainText("3 in stock");
    await expect(demo.locator(".cd-toast")).toContainText("New website order AA-1044");
    await expect(demo.locator(".cd-card").first()).toContainText("3");
    await demo.locator(".cd-tabs").getByRole("button", { name: /Orders/ }).click();
    await expect(demo.locator(".cd-order").first()).toContainText("AA-1044");
  });

  test("a stock change shows in the store, and Undo puts it back", async ({ page }) => {
    const demo = await openDemo(page);
    await demo.locator(".cd-tabs").getByRole("button", { name: "Stock" }).click();
    await demo.locator('[data-style="pp"]').click();
    await demo.locator('[data-adjust="L"]').click();
    await demo.getByRole("button", { name: "Sold on Trade Me" }).click();
    await demo.locator('[data-sheet="save"]').click();
    await expect(demo.locator('[data-shopsize="L"]')).toContainText("1 in stock");
    await demo.getByRole("button", { name: "Undo" }).click();
    await expect(demo.locator('[data-shopsize="L"]')).toContainText("2 in stock");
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

  test("moving between screens puts focus on the new screen's title, and axe is clean", async ({ page }) => {
    const demo = await openDemo(page);
    await demo.locator(".cd-tabs").getByRole("button", { name: "Stock" }).click();
    await expect(demo.locator(".cd-head h3")).toBeFocused();
    await expect(demo.locator('.cd-tabs [aria-current="page"]')).toHaveText("Stock");
    const results = await new AxeBuilder({ page }).include(".canopy-demo").analyze();
    expect(results.violations).toEqual([]);
  });
});
