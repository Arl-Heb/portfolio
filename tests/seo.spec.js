// search engines and sharing: every case study has its own address with its
// own title, description, share image and structured data, the sitemap lists
// them all, and opening one shows the case study exactly as the site does
const { test, expect } = require("./fixtures");
const { CASE_STUDIES, watchPage } = require("./helpers");

const SITE = "https://arleiahebberd.nz";
const meta = (page, selector) => page.locator(selector).first().getAttribute("content");

test.describe("case study pages", () => {
  for (const slug of CASE_STUDIES) {
    test(`/work/${slug}/ has its own details and opens the case study`, async ({ page, request }) => {
      const problems = watchPage(page);
      const res = await page.goto(`/work/${slug}/`);
      expect(res.status()).toBe(200);

      // its own address, title, description and share image, before any script runs
      const html = await res.text();
      expect(html).toContain(`<link rel="canonical" href="${SITE}/work/${slug}/">`);
      expect(html).toMatch(/<title>[^<]+ · Arleia Hebberd<\/title>/);
      expect(await meta(page, 'meta[property="og:url"]')).toBe(`${SITE}/work/${slug}/`);
      expect((await meta(page, 'meta[name="description"]')).length).toBeLessThan(200);
      const image = await meta(page, 'meta[property="og:image"]');
      expect(image).toMatch(/\.jpg$/);
      const img = await request.get(image.replace(SITE, ""));
      expect(img.status()).toBe(200);

      // structured data search engines can read
      const data = await page.locator('script[type="application/ld+json"]').evaluateAll(s => s.map(e => JSON.parse(e.textContent)));
      const work = data.find(d => d["@type"] === "CreativeWork");
      expect(work.url).toBe(`${SITE}/work/${slug}/`);
      expect(work.author.name).toBe("Arleia Hebberd");

      // the case study opens, at the address the rest of the site uses
      await expect(page.locator("#caseView")).toBeVisible();
      const title = await page.locator("#caseView h1").textContent();
      await expect(page).toHaveTitle(`${title.trim()} · Arleia Hebberd`);
      expect(new URL(page.url()).pathname).toBe("/");
      expect(new URL(page.url()).hash).toBe("#" + slug);
      expect(problems).toEqual([]);
    });
  }

  test("/work/ on its own opens the Projects page instead of a 404", async ({ page }) => {
    const res = await page.goto("/work/");
    expect(res.status()).toBe(200);
    await expect(page.locator("#workView")).toBeVisible();
    await expect(page).toHaveURL(/\/#projects$/);
    await expect(page).toHaveTitle("Projects · Arleia Hebberd");
    const files = await page.evaluate(() => [...document.querySelectorAll('link[rel="stylesheet"], script[src]')].map(e => e.href || e.src));
    files.forEach(f => expect(f).not.toContain("/work/"));
  });

  test("moving on from a case study page doesn't reload the site", async ({ page }) => {
    await page.goto("/work/clash-hub/");
    await expect(page.locator("#caseView")).toBeVisible();
    await page.evaluate(() => { window.__samePage = true; });
    await page.locator("nav").getByRole("link", { name: "Projects" }).first().click();
    await expect(page.locator("#workView")).toBeVisible();
    expect(await page.evaluate(() => window.__samePage)).toBe(true);
    await page.goBack();
    await expect(page.locator("#caseView h1")).toHaveText("Clash Hub");
  });
});

test.describe("site-wide", () => {
  test("the home page describes Arleia for search engines", async ({ page }) => {
    await page.goto("/");
    const data = await page.locator('script[type="application/ld+json"]').evaluateAll(s => s.map(e => JSON.parse(e.textContent)));
    const person = data.find(d => d["@type"] === "Person");
    expect(person.name).toBe("Arleia Hebberd");
    expect(person.url).toBe(`${SITE}/`);
    expect(person.sameAs.length).toBeGreaterThan(0);
    expect(await page.locator('link[rel="canonical"]').getAttribute("href")).toBe(`${SITE}/`);
  });

  test("the sitemap lists home and every case study, and each one loads", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    expect([...urls].sort()).toEqual([`${SITE}/`, ...CASE_STUDIES.map(s => `${SITE}/work/${s}/`)].sort());
    for (const url of urls) expect((await request.get(url.replace(SITE, ""))).status(), url).toBe(200);
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });
});
