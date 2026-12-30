// the project ring's previous and next buttons and arrow keys. dragging was
// the only way to turn it, which WCAG 2.2 (2.5.7) says needs another way
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");

const frontTitle = page => page.locator(".orbit-card.orbit-front h3").textContent();

async function ready(page) {
  await openRoute(page, "home");
  await page.locator("#orbit").scrollIntoViewIfNeeded();
  await expect(page.locator(".orbit-card.orbit-front")).toHaveCount(1);
}

test.describe("project ring controls", () => {
  test("Next and Previous bring the neighbouring card to the front and say which", async ({ page }) => {
    await ready(page);
    const titles = await page.locator(".orbit-card h3").allTextContents();
    // step to a known place first, the ring has been turning by itself
    await page.locator("#orbitNext").click();
    await expect(page.locator("#orbitStatus")).toContainText(" of " + titles.length);
    const said = await page.locator("#orbitStatus").textContent();
    const at = titles.findIndex(t => said.startsWith(t + ","));
    expect(at).toBeGreaterThanOrEqual(0);
    await expect.poll(() => frontTitle(page)).toBe(titles[at]);

    await page.locator("#orbitNext").click();
    const next = titles[(at + 1) % titles.length];
    await expect(page.locator("#orbitStatus")).toHaveText(`${next}, project ${(at + 1) % titles.length + 1} of ${titles.length}`);
    await expect.poll(() => frontTitle(page)).toBe(next);

    await page.locator("#orbitPrev").click();
    await page.locator("#orbitPrev").click();
    const before = titles[(at - 1 + titles.length) % titles.length];
    await expect.poll(() => frontTitle(page)).toBe(before);
  });

  test("the ring waits on the card you stepped to before turning again", async ({ page }) => {
    await ready(page);
    await page.locator("#orbitNext").click();
    const said = await page.locator("#orbitStatus").textContent();
    await page.waitForTimeout(2500);
    // still the same card at the front 2.5 seconds later
    expect(said.startsWith(await frontTitle(page) + ",")).toBe(true);
  });

  test("the buttons work from the keyboard and are big enough to press", async ({ page }) => {
    await ready(page);
    await expect(page.locator("#orbitPrev")).toHaveAttribute("aria-label", "Previous project");
    await expect(page.locator("#orbitNext")).toHaveAttribute("aria-label", "Next project");
    await page.locator("#orbitNext").focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#orbitStatus")).not.toHaveText("");
    for (const id of ["#orbitPrev", "#orbitNext"]) {
      const box = await page.locator(id).boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("left and right arrows move between the cards", async ({ page }) => {
    await ready(page);
    const cards = page.locator(".orbit-card");
    await cards.nth(2).focus();
    await page.keyboard.press("ArrowRight");
    await expect(cards.nth(3)).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(cards.nth(1)).toBeFocused();
    // and it wraps round the ends
    await cards.first().focus();
    await page.keyboard.press("ArrowLeft");
    await expect(cards.last()).toBeFocused();
    // the focused card is the one that comes to the front
    await expect.poll(() => page.locator(".orbit-card.orbit-front").evaluate(el => el === document.activeElement)).toBe(true);
  });

  test("with reduced motion a step jumps straight there", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await ready(page);
    await page.locator("#orbitNext").click();
    const said = await page.locator("#orbitStatus").textContent();
    expect(said.startsWith(await frontTitle(page) + ",")).toBe(true);
  });

  test("on a phone the buttons scroll the row of cards @mobile", async ({ page }) => {
    await openRoute(page, "home");
    await page.locator("#orbit").scrollIntoViewIfNeeded();
    const before = await page.locator("#orbit").evaluate(el => el.scrollLeft);
    await page.locator("#orbitNext").tap();
    await expect.poll(() => page.locator("#orbit").evaluate(el => el.scrollLeft)).toBeGreaterThan(before + 100);
    await page.locator("#orbitPrev").tap();
    await expect.poll(() => page.locator("#orbit").evaluate(el => el.scrollLeft)).toBeLessThan(before + 50);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });

  test("phones fetch the small card pictures, not the full size ones @mobile", async ({ page }) => {
    const big = [];
    page.on("request", req => { const m = req.url().match(/\/img\/([^/]+\.webp)$/); if (m) big.push(m[1]); });
    await openRoute(page, "home");
    await page.locator("#orbit").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    // covers that have a small version must use it
    const covers = await page.evaluate(() => window.PROJECTS.map(p => p.cover));
    const hasSmall = await page.locator(".orbit-card img[srcset]").evaluateAll(imgs => imgs.map(img => img.getAttribute("src").split("/").pop()));
    expect(big.filter(name => covers.includes(name) && hasSmall.includes(name))).toEqual([]);
  });
});

// cards right at the back show as slivers behind the cards in front (found
// when a twelfth card went on). a sliver is easy to press by accident
test("cards right round the back can't be pressed, and come back as they turn to the front", async ({ page }) => {
  await page.goto("/");
  await page.locator("#orbit").scrollIntoViewIfNeeded();
  const cards = page.locator(".orbit-card");
  const count = await cards.count();
  const back = page.locator(".orbit-card.orbit-back");
  // some are round the back, most aren't, and the front one never is
  await expect.poll(() => back.count()).toBeGreaterThan(0);
  expect(await back.count()).toBeLessThan(count / 2);
  await expect(page.locator(".orbit-card.orbit-front.orbit-back")).toHaveCount(0);
  for (const card of await back.all()) await expect(card).toHaveCSS("pointer-events", "none");
  // Tab still reaches a back card, and that brings it round to where it can be pressed
  const one = back.first();
  const href = await one.getAttribute("href");
  await one.focus();
  await expect(page.locator(`.orbit-card[href="${href}"]`)).toHaveClass(/orbit-front/, { timeout: 10000 });
  await expect(page.locator(`.orbit-card[href="${href}"]`)).not.toHaveClass(/orbit-back/);
});

// the ring is kept to the strongest projects. the rest are on the Projects page
test("the ring shows eight projects, and the ones left off it are still on the Projects page", async ({ page }) => {
  await page.goto("/");
  const onRing = await page.locator(".orbit-card").evaluateAll(cards => cards.map(c => c.getAttribute("href").slice(1)));
  expect(onRing).toHaveLength(8);
  expect(new Set(onRing).size).toBe(8);
  expect(onRing).toContain("hot-sauce-3d");
  const leftOff = await page.evaluate(() => window.PROJECTS.filter(p => p.sections.length && (p.orbit === false || p.earlier)).map(p => p.slug));
  expect(leftOff.sort()).toEqual(["car-insurance", "cyclone-3d", "diego", "ecoliving", "fixit", "nzftc", "op-shop-guide", "open-new-zealand", "sweet-ranker"]);
  for (const slug of leftOff) expect(onRing).not.toContain(slug);
  // numbered 01 to 08 with no gap
  expect(await page.locator(".orbit-label").allTextContents()).toEqual(onRing.map((_, i) => "Project " + String(i + 1).padStart(2, "0")));
  await page.goto("/#projects");
  for (const slug of leftOff) await expect(page.locator(`.project a.project-link[href="#${slug}"], a.earlier-link[href="#${slug}"]`)).toHaveCount(1);
});
