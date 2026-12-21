// the rules demo on the Trade Me Listing Checker case study. the rules are
// the project's own rules/patterns.js, so the expected findings here are the
// ones in the project's unit tests and in the case study's results table
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");

// the demo's files are fetched once you scroll near it
async function open(page) {
  await openRoute(page, "trade-me-checker");
  await page.locator(".tm-demo").scrollIntoViewIfNeeded();
  await expect(page.locator(".tm-form")).toBeVisible();
}

const check = page => page.locator(".tm-form button[type=submit]").click();
const report = page => page.locator(".tm-report");

test.describe("Trade Me rules demo", () => {
  test("its files are only fetched on the Trade Me page, once you scroll near it", async ({ page }) => {
    const fetched = [];
    page.on("request", req => { if (/tm-demo\.(js|css)/.test(req.url())) fetched.push(req.url()); });
    for (const route of ["home", "projects", "clash-hub", "about"]) await openRoute(page, route);
    await openRoute(page, "trade-me-checker");
    await page.waitForTimeout(400);
    expect(fetched).toEqual([]);
    await page.locator(".tm-demo").scrollIntoViewIfNeeded();
    await expect(page.locator(".tm-form")).toBeVisible();
    expect(fetched.length).toBe(2);
    // with the same version stamp as the rest, so an old copy isn't reused
    fetched.forEach(url => expect(url).toMatch(/tm-demo\.(js|css)\?v=\d+$/));
    // and only once, however often the page is opened
    await openRoute(page, "projects");
    await open(page);
    expect(fetched.length).toBe(2);
  });

  test("the risky example trips all four rules and skips the AI", async ({ page }) => {
    await open(page);
    await page.locator(".tm-sample", { hasText: "risky" }).click();
    await expect(report(page).locator(".tm-level")).toContainText("High risk");
    await expect(report(page).locator(".tm-level")).toContainText("4 of 4 rules triggered");
    await expect(report(page).locator(".tm-findings li")).toHaveCount(4);
    await expect(report(page)).toContainText('Title contains hedging language ("generic") that can disclaim branding without actually saying the item isn\'t the real product');
    await expect(report(page)).toContainText('"overseas warehouse", "ships from overseas"), with no mention of condition or local stock');
    await expect(report(page)).toContainText("only 3 reviews on a $320 item");
    await expect(report(page)).toContainText("AI second opinion: skipped");
  });

  test("the ordinary example is low risk, and says the AI would be asked", async ({ page }) => {
    await open(page);
    await page.locator(".tm-sample", { hasText: "ordinary" }).click();
    await expect(report(page).locator(".tm-level")).toContainText("Low risk");
    await expect(report(page).locator(".tm-level")).toContainText("No rules triggered");
    await expect(report(page).locator(".tm-findings")).toHaveCount(0);
    await expect(report(page)).toContainText("the real app would ask for one here");
  });

  // rows from the case study's "What the rules catch" table
  for (const [listing, level, said] of [
    [{ title: "Generic" }, "High", 'Title contains hedging language ("generic")'],
    [{ title: "Nike shoes", description: "inspired by a well known brand" }, "Medium", 'Description contains hedging language ("inspired by")'],
    [{ description: "Direct import, brand new in box, NZ stock ready to ship." }, "Medium", 'vague sourcing language ("direct import")'],
    [{ description: "Buy this [Product Name] today." }, "High", 'leftover placeholder text ("[Product Name]")'],
    [{ title: "Selling my Nike shoes, worn a few times." }, "Low", "No rules triggered"]
  ]) {
    test(`gives the same result as the real checker for ${JSON.stringify(listing)}`, async ({ page }) => {
      await open(page);
      for (const [name, value] of Object.entries(listing)) await page.locator(`.tm-form [name=${name}]`).fill(value);
      await check(page);
      await expect(report(page).locator(".tm-level")).toContainText(level + " risk");
      await expect(report(page)).toContainText(said);
    });
  }

  test("an empty form is refused instead of coming back low risk", async ({ page }) => {
    await open(page);
    await check(page);
    await expect(report(page).locator(".tm-error")).toHaveText("Add at least a listing title or description to check.");
    await expect(report(page).locator(".badge")).toHaveCount(0);
    // and blank extras are named as gaps, not counted against the listing
    await page.locator(".tm-form [name=title]").fill("Road bike");
    await check(page);
    await expect(report(page)).toContainText("left blank: price and seller feedback");
  });

  test("bad numbers get a reason, and the fields carry the real app's limits", async ({ page }) => {
    await open(page);
    await expect(page.locator(".tm-form [name=title]")).toHaveAttribute("maxlength", "200");
    await expect(page.locator(".tm-form [name=description]")).toHaveAttribute("maxlength", "5000");
    await page.locator(".tm-form [name=title]").fill("Road bike");
    await page.locator(".tm-form [name=price]").fill("-5");
    await page.locator(".tm-form [name=reviewCount]").fill("2.5");
    await check(page);
    await expect(report(page).locator(".tm-error")).toHaveText(["Price must be between 0 and 10000000.", "Reviews must be a whole number."]);
  });

  test("listing text is shown as text, never run as HTML", async ({ page }) => {
    let dialogs = 0;
    page.on("dialog", d => { dialogs++; d.dismiss(); });
    await open(page);
    await page.locator(".tm-form [name=title]").fill('generic <img src=x onerror="alert(1)">');
    await page.locator(".tm-form [name=description]").fill("[<b>bold</b>] <script>alert(2)</script> insert product here");
    await check(page);
    await expect(report(page).locator(".tm-level")).toContainText("High risk");
    await expect(report(page)).toContainText("[<b>bold</b>]");
    expect(await report(page).locator("img, script, b:not(.tm-findings li > b)").count()).toBe(0);
    expect(dialogs).toBe(0);
  });

  test("works from the keyboard and announces the result", async ({ page }) => {
    await open(page);
    await expect(report(page)).toHaveAttribute("role", "status");
    await page.locator(".tm-form [name=title]").fill("Generic");
    await page.keyboard.press("Enter");
    await expect(report(page).locator(".tm-level")).toContainText("High risk");
  });

  test("if the script can't be fetched the note stays, and the page still works", async ({ page }) => {
    await page.route(/tm-demo\.js/, route => route.abort());
    await openRoute(page, "trade-me-checker");
    await page.locator(".tm-demo").scrollIntoViewIfNeeded();
    await expect(page.locator(".tm-demo")).toHaveClass(/demo-ready/);
    await expect(page.locator(".tm-demo")).toContainText("The demo didn't load");
    await expect(page.locator("#caseView h1")).toHaveText("Trade Me Listing Checker");
  });

  test("fits a phone without sideways scrolling @mobile", async ({ page }) => {
    await open(page);
    await page.locator(".tm-sample", { hasText: "risky" }).tap();
    await expect(report(page).locator(".tm-findings li")).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    // big enough to tap
    const sizes = await page.locator(".tm-form button").evaluateAll(buttons => buttons.map(b => b.getBoundingClientRect().height));
    sizes.forEach(height => expect(height).toBeGreaterThanOrEqual(44));
  });
});
