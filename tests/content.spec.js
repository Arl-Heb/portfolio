// the words on the home and About pages that say who Arleia is, and the
// skills section's links to the projects each skill is used in
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");

test("every project link in Skills goes to a real case study", async ({ page }) => {
  await openRoute(page, "about");
  const links = await page.locator("#skills .seen-in a, #skills .skill-groups a").evaluateAll(as => as.map(a => a.getAttribute("href").slice(1)));
  expect(links.length).toBeGreaterThanOrEqual(12);
  const real = await page.evaluate(() => window.PROJECTS.filter(p => p.sections.length).map(p => p.slug));
  expect(links.filter(slug => !real.includes(slug))).toEqual([]);
  // and one really opens
  await page.locator("#skills .seen-in a", { hasText: "Clash Hub" }).first().click();
  await expect(page.locator("#caseView h1")).toHaveText("Clash Hub");
});

test("each tech group says in plain words what it's for", async ({ page }) => {
  await openRoute(page, "about");
  await expect(page.locator("#skills .stack-groups > div")).toHaveCount(4);
  await expect(page.locator("#skills .stack-what")).toHaveCount(4);
  await expect(page.locator("#skills .stack-what").first()).toHaveText("What you see, click and move through.");
  await expect(page.locator("#skills .skill-groups h3")).toHaveText(["UX, BA and people", "Studied and practised", "Testing and quality", "Certifications"]);
});

test("About and the home page mention the interest in AI, with its examples", async ({ page }) => {
  await openRoute(page, "about");
  const para = page.locator("#aboutView p", { hasText: "AI most of all" });
  await expect(para).toHaveCount(1);
  // its examples are the three projects that show it best
  expect(await para.locator("a").evaluateAll(links => links.map(a => a.getAttribute("href")))).toEqual(["#peptide-lab", "#nexus-bioai", "#arlo"]);
  // and it says plainly which were built with AI-assisted coding
  await expect(para).toContainText("AI-assisted coding");
  await openRoute(page, "home");
  await expect(page.locator(".teaser-text")).toContainText("years of leading teams");
  await expect(page.locator(".teaser-text")).toContainText("curious about AI");
  // the hero itself is unchanged
  await expect(page.locator(".hero .tagline")).toHaveText("Building better systems.");
});

test("the skills section fits a phone @mobile", async ({ page }) => {
  await openRoute(page, "about");
  await page.locator("#skills").scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});
