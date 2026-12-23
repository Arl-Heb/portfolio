// the one line result on each project in the Projects list, and the signposts
// to the case studies that have something to try
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");

const WITH_DEMO = ["peptide-lab", "alley-apparel", "hot-sauce-3d", "clash-hub", "trade-me-checker", "op-shop-guide", "fixit", "diego", "sweet-ranker"];

test.describe("project results", () => {
  test("every project shows a result, and every number in it comes from its case study", async ({ page }) => {
    await openRoute(page, "projects");
    const checked = await page.evaluate(() => window.PROJECTS.map(function (project) {
      const caseText = [project.tldr ? project.tldr.result : "", project.summary, ...project.sections.map(s => s.html)].join(" ");
      const numbers = (project.result || "").match(/\d+(\.\d+)?/g) || [];
      return { slug: project.slug, result: project.result || "", missing: numbers.filter(n => !caseText.includes(n)) };
    }));
    expect(checked.length).toBeGreaterThanOrEqual(11);
    for (const project of checked) {
      expect(project.result, project.slug + " has no result").not.toBe("");
      expect(project.missing, project.slug + " result has a number its case study doesn't").toEqual([]);
    }
    // and they're on the page, one per project in the main list ("Earlier work" is one line each, with no result)
    const main = await page.evaluate(() => window.PROJECTS.filter(p => !p.earlier).length);
    await expect(page.locator(".project .project-result")).toHaveCount(main);
    // found by name, not by place in the list, so adding or moving a project doesn't break it
    await expect(page.locator(".project", { hasText: "Clash Hub" }).locator(".project-result")).toContainText("15 of 24 screen votes");
  });

  test("the list still fits a phone with the extra line @mobile", async ({ page }) => {
    await openRoute(page, "projects");
    await page.locator(".project").nth(3).scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });
});

test.describe("signposts to the demos", () => {
  test("only the projects with something to try are marked in the list", async ({ page }) => {
    await openRoute(page, "projects");
    const marked = await page.locator(".project").evaluateAll(rows => rows.filter(row => row.querySelector(".project-demo")).map(row => row.querySelector(".project-title a").getAttribute("href").slice(1)));
    // "Earlier work" is one line each, so a demo there isn't marked
    const earlier = await page.evaluate(() => window.PROJECTS.filter(p => p.earlier).map(p => p.slug));
    expect(marked.sort()).toEqual(WITH_DEMO.filter(slug => !earlier.includes(slug)).sort());
  });

  for (const slug of WITH_DEMO) {
    test(`"Try it on this page" takes you to the ${slug} demo`, async ({ page }) => {
      await openRoute(page, slug);
      const button = page.locator("#caseView .buttons .cs-try");
      await expect(button).toHaveText("Try it on this page ↓");
      await button.click();
      const demo = page.locator("#caseView").locator(".live-demo, .tm-demo, .sweet-demo, .canopy-demo, .mitochondrion-demo").first();
      await expect(demo).toBeInViewport();
      // keyboard and screen reader users land on it too
      await expect(demo).toBeFocused();
      // and being near it is what loads it
      await expect(demo).toHaveClass(/demo-ready/);
    });
  }

  test("a case study with nothing to try has no such button", async ({ page }) => {
    for (const slug of ["car-insurance", "nzftc", "ecoliving", "this-site"]) {
      await openRoute(page, slug);
      await expect(page.locator("#caseView .cs-try")).toHaveCount(0);
    }
  });
});
