// the playable demo on the Sweet Ranker case study
const { test, expect } = require("./fixtures");
const AxeBuilder = require("@axe-core/playwright").default;
const { openRoute, watchPage } = require("./helpers");

const round = page => page.locator(".sd-round");
const names = page => page.locator(".sd-card span").allTextContents();

async function open(page) {
  await openRoute(page, "sweet-ranker");
  await page.locator(".sweet-demo").scrollIntoViewIfNeeded();
  await expect(round(page)).toHaveText("Round 1 of 12");
}

test("always picking the same favourite puts it first, and Play again starts over", async ({ page }) => {
  const problems = watchPage(page);
  await open(page);
  for (let i = 1; i <= 12; i++) {
    await expect(round(page)).toHaveText(`Round ${i} of 12`);
    const both = await names(page);
    expect(both[0]).not.toBe(both[1]);
    await page.locator(".sd-card").nth(both[1] === "Jaffas" ? 1 : 0).click();
  }
  await expect(page.locator(".sd-name")).toHaveText("Jaffas");
  await expect(page.locator(".sd-list li")).toHaveCount(8);
  await expect(page.locator(".sd-list li").first()).toHaveText("Jaffas");
  await page.getByRole("button", { name: "Play again" }).click();
  await expect(round(page)).toHaveText("Round 1 of 12");
  expect(problems).toEqual([]);
});

test("undo brings back the same pair, and still works after the last pick", async ({ page }) => {
  await open(page);
  const first = await names(page);
  await page.locator(".sd-card").first().click();
  await expect(round(page)).toHaveText("Round 2 of 12");
  await page.locator(".sd-undo").click();
  await expect(round(page)).toHaveText("Round 1 of 12");
  expect(await names(page)).toEqual(first);
  await expect(page.locator(".sd-undo")).toBeDisabled();
  for (let i = 1; i <= 12; i++) {
    await expect(round(page)).toHaveText(`Round ${i} of 12`);
    await page.locator(".sd-card").first().click();
  }
  await expect(page.locator(".sd-done")).toBeVisible();
  await page.locator(".sd-undo").click();
  await expect(round(page)).toHaveText("Round 12 of 12");
});

test("setting lollies aside takes them out and shortens the game", async ({ page }) => {
  await open(page);
  const [gone] = await names(page);
  await page.getByRole("button", { name: "Never tried " + gone }).click();
  await expect(round(page)).toHaveText("Round 1 of 11");
  await expect(page.locator(".sd-list li")).toHaveCount(7);
  await expect(page.locator(".sd-list")).not.toContainText(gone);
  for (let i = 0; i < 3; i++) await page.locator(".sd-skip").first().click();
  await expect(round(page)).toHaveText("Round 1 of 6");
  await expect(page.locator(".sd-skip").first()).toBeDisabled();
});

test("the whole game works from the keyboard, and arrows elsewhere are left alone", async ({ page }) => {
  await open(page);
  await page.keyboard.press("ArrowLeft");
  await expect(round(page)).toHaveText("Round 1 of 12");
  await page.locator(".sd-card").first().focus();
  for (let i = 1; i <= 12; i++) {
    await expect(round(page)).toHaveText(`Round ${i} of 12`);
    await page.keyboard.press(i % 2 ? "ArrowLeft" : "ArrowRight");
  }
  await expect(page.locator(".sd-name")).toBeFocused();
  await page.keyboard.press("z");
  await expect(round(page)).toHaveText("Round 12 of 12");
});

test("a swipe picks one side once, and a small nudge picks nothing", async ({ page }) => {
  await open(page);
  const both = await names(page);
  const box = await page.locator(".sd-card").first().boundingBox();
  const drag = async distance => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + distance, box.y + box.height / 2, { steps: 6 });
    await page.mouse.up();
  };
  await drag(30);
  await page.waitForTimeout(500);
  await expect(round(page)).toHaveText("Round 1 of 12");
  await drag(130);
  await expect(round(page)).toHaveText("Round 2 of 12");
  await expect(page.locator(".sd-list li").first()).toHaveText(both[1]);
  await page.waitForTimeout(500);
  await expect(round(page)).toHaveText("Round 2 of 12");
});

test("no accessibility problems while playing or at the end", async ({ page }) => {
  await open(page);
  const scan = async () => (await new AxeBuilder({ page }).include(".sweet-demo").analyze()).violations.map(v => v.id);
  expect(await scan()).toEqual([]);
  for (let i = 1; i <= 12; i++) {
    await expect(round(page)).toHaveText(`Round ${i} of 12`);
    await page.locator(".sd-card").first().click();
  }
  await expect(page.locator(".sd-done")).toBeVisible();
  expect(await scan()).toEqual([]);
});

test("demos download only when you get near them, and never on other pages", async ({ page }) => {
  const demoFiles = [];
  page.on("request", r => { if (/-demo\.(js|css)|\/sd-/.test(r.url())) demoFiles.push(r.url()); });
  for (const route of ["home", "projects", "clash-hub", "sweet-ranker", "alley-apparel"]) {
    await openRoute(page, route);
    await page.waitForTimeout(500);
  }
  expect(demoFiles).toEqual([]);
  await open(page);
  expect(demoFiles.some(f => f.includes("sweet-demo.js?v="))).toBe(true);
  expect(demoFiles.some(f => f.includes("canopy-demo"))).toBe(false);
});

test("without its script the demo leaves a link to the full game", async ({ page }) => {
  await page.route(/sweet-demo\.js/, r => r.abort());
  await openRoute(page, "sweet-ranker");
  await expect(page.locator(".sweet-demo a")).toHaveAttribute("href", "https://sweet-ranker-uw98.vercel.app/");
});

test("tapping works on a phone and nothing runs off the side @mobile", async ({ page }) => {
  await open(page);
  await page.locator(".sd-card").last().tap();
  await expect(round(page)).toHaveText("Round 2 of 12");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
