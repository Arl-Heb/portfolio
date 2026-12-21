// the testing log on "How I built this site": built from testing.md, shows a
// short preview of the strongest tests and opens to the whole log
const { test, expect } = require("./fixtures");
const fs = require("fs");

const log = fs.readFileSync("testing.md", "utf8");
const rows = log.split("\n").filter(line => /^\| (\d|[0-9]{4}-)/.test(line));
const starred = rows.filter(line => line.trim().replace(/\|$/, "").split("|").pop().includes("★"));

test("the testing log starts short, with the strongest tests, and opens to all of them", async ({ page }) => {
  await page.goto("/#this-site");
  const wrap = page.locator(".test-log .cs-table-wrap");
  const button = page.locator(".test-log .test-more");
  await expect(wrap.locator("tbody tr")).toHaveCount(rows.length);

  // the preview: five rows, the newest starred ones, each cut to three lines
  await expect(wrap.locator("tbody tr:visible")).toHaveCount(5);
  const firstStarred = starred[0].split("|")[2].trim();
  await expect(wrap.locator("tbody tr").first().locator("th")).toHaveText(firstStarred);
  await expect(button).toHaveText(`Show all ${rows.length} tests`);
  await expect(button).toHaveAttribute("aria-expanded", "false");
  const cut = await wrap.locator(".test-what").evaluateAll(spans => spans.slice(0, 5).map(s => s.scrollHeight > s.clientHeight + 2));
  expect(cut).toContain(true);
  // the preview fits in one screen on a laptop
  expect((await wrap.boundingBox()).height).toBeLessThan(900);

  // opened: every row, in full
  await button.click();
  await expect(wrap.locator("tbody tr:visible")).toHaveCount(rows.length);
  await expect(button).toHaveText("Show fewer");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  const stillCut = await wrap.locator(".test-what").evaluateAll(spans => spans.filter(s => s.scrollHeight > s.clientHeight + 2).length);
  expect(stillCut).toBe(0);

  // and closed again
  await button.click();
  await expect(wrap.locator("tbody tr:visible")).toHaveCount(5);
  await expect(button).toHaveAttribute("aria-expanded", "false");
});

test("the trimmed text is still all there for screen readers @mobile", async ({ page }) => {
  await page.goto("/#this-site");
  const first = page.locator(".test-log .test-what").first();
  await expect(first).toBeVisible();
  const full = starred[0].split("|")[4].trim();
  expect(await first.textContent()).toBe(full);
  await expect(page.locator(".test-log tbody tr:visible")).toHaveCount(5);
});
