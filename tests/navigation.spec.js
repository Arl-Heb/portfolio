// every route loads, history works, page changes are announced and focused
const { test, expect } = require("./fixtures");
const { ROUTES, CASE_STUDIES, watchPage, visibleView, openRoute } = require("./helpers");

test.describe("routes", () => {
  for (const route of ROUTES) {
    test(`${route} loads with one h1 and no errors`, async ({ page }) => {
      const problems = watchPage(page);
      const view = await openRoute(page, route);
      await expect(page.locator(`#${view} h1`)).toHaveCount(1);
      if (route !== "home") await expect(page).toHaveTitle(/Arleia Hebberd/);
      await page.waitForTimeout(500);
      expect(problems).toEqual([]);
    });
  }

  test("a direct link to a case study renders it", async ({ page }) => {
    await page.goto("/#clash-hub");
    await expect(page.locator("#caseView h1")).toHaveText(/Clash/);
    await expect(page.locator("#caseView .cs-section").first()).toBeAttached();
  });

  test("old #work links land on Projects", async ({ page }) => {
    await page.goto("/#work");
    expect(await visibleView(page)).toBe("workView");
  });

  test("an unknown hash shows the not-found page", async ({ page }) => {
    await page.goto("/#no-such-page");
    await expect(page.locator("#notFoundView")).toBeVisible();
    await expect(page.locator("#notFoundView h1")).toBeVisible();
    await expect(page).toHaveTitle(/not found/i);
  });

  test("the not-found page's links go home and to projects", async ({ page }) => {
    await page.goto("/#no-such-page");
    await page.locator("#notFoundView").getByRole("link", { name: "See my projects" }).click();
    await expect(page.locator("#workView")).toBeVisible();
    await page.goto("/#another-typo");
    await page.locator("#notFoundView").getByRole("link", { name: "Back to home" }).click();
    await expect(page.locator("#homeView")).toBeVisible();
    await expect(page.locator("#notFoundView")).toBeHidden();
  });

  test("links to a section still open its page, not the not-found page", async ({ page }) => {
    await page.goto("/#skills");
    await expect(page.locator("#aboutView")).toBeVisible();
    await expect(page.locator("#notFoundView")).toBeHidden();
    await expect(page.locator("#skills h2")).toBeInViewport();
    await page.goto("/#say-hello");
    await expect(page.locator("#homeView")).toBeVisible();
  });

  test("an unknown path gets the 404 page, with its styles and working links", async ({ page }) => {
    const missing = [];
    page.on("response", r => { if (r.status() >= 400 && !r.url().includes("/no/such/path")) missing.push(r.url()); });
    const res = await page.goto("/no/such/path");
    expect(res.status()).toBe(404);
    await expect(page.locator("h1")).toBeVisible();
    // its files load from the site root even though the address is deeper
    expect(missing).toEqual([]);
    expect(await page.locator("h1").evaluate(e => getComputedStyle(e).fontFamily)).toMatch(/Sora/);
    await page.getByRole("link", { name: "See my projects" }).click();
    await expect(page.locator("#workView")).toBeVisible();
  });
});

test.describe("history", () => {
  test("Back and Forward move between pages", async ({ page }) => {
    await openRoute(page, "projects");
    await page.evaluate(() => { location.hash = "clash-hub"; });
    await expect(page.locator("#caseView h1")).toHaveText(/Clash/);
    await page.evaluate(() => { location.hash = "about"; });
    await expect(page.locator("#aboutView")).toBeVisible();
    await page.goBack();
    await expect(page.locator("#caseView")).toBeVisible();
    await page.goBack();
    await expect(page.locator("#workView")).toBeVisible();
    await page.goForward();
    await expect(page.locator("#caseView h1")).toHaveText(/Clash/);
  });

  test("a new page starts at the top", async ({ page }) => {
    await openRoute(page, "clash-hub");
    await page.evaluate(() => window.scrollTo(0, 3000));
    await page.evaluate(() => { location.hash = "trade-me-checker"; });
    await expect(page.locator("#caseView h1")).toHaveText(/Trade Me/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(5);
  });
});

test.describe("page fade", () => {
  test("leaving a page mid fade doesn't leave it half faded, and the next page fades in fully", async ({ page }) => {
    await page.goto("/#projects");
    await expect(page.locator("#workView")).toBeVisible();
    await page.evaluate(() => { location.hash = "about"; });
    await page.waitForTimeout(80);
    await page.evaluate(() => { location.hash = "contact"; });
    await expect(page.locator("#contactView")).toBeVisible();
    // About was left before its fade finished, Contact's fade runs to the end
    await expect(page.locator("#aboutView")).not.toHaveClass(/page-in/);
    await expect(page.locator("#contactView")).not.toHaveClass(/page-in/, { timeout: 5000 });
    expect(await page.locator("#contactView").evaluate(el => getComputedStyle(el).opacity)).toBe("1");
    // and About fades in properly when you come back
    await page.evaluate(() => { location.hash = "about"; });
    await expect(page.locator("#aboutView")).not.toHaveClass(/page-in/, { timeout: 5000 });
    expect(await page.locator("#aboutView").evaluate(el => getComputedStyle(el).opacity)).toBe("1");
  });

  test("turning reduced motion on while the site is open stops the fades", async ({ page }) => {
    await page.goto("/#projects");
    await expect(page.locator("#workView")).toBeVisible();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => { location.hash = "about"; });
    await expect(page.locator("#aboutView")).toBeVisible();
    await expect(page.locator("#aboutView")).not.toHaveClass(/page-in/);
  });

  test("turning reduced motion on part way through a fade finishes it", async ({ page }) => {
    await page.goto("/#projects");
    await expect(page.locator("#workView")).toBeVisible();
    await page.evaluate(() => { location.hash = "about"; });
    await expect(page.locator("#aboutView")).toHaveClass(/page-in/);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("#aboutView")).not.toHaveClass(/page-in/);
    expect(await page.locator("#aboutView").evaluate(el => getComputedStyle(el).opacity)).toBe("1");
  });

  test("an animation inside a page doesn't cut its fade short", async ({ page }) => {
    await page.goto("/#projects");
    await expect(page.locator("#workView")).toBeVisible();
    const fading = await page.evaluate(async () => {
      const view = document.getElementById("aboutView");
      const changed = new Promise(r => window.addEventListener("hashchange", r, { once: true }));
      location.hash = "about";
      await changed;
      const before = view.classList.contains("page-in");
      // the same event a finished animation inside the page sends up
      view.querySelector("h1").dispatchEvent(new AnimationEvent("animationend", { animationName: "something-else", bubbles: true }));
      return [before, view.classList.contains("page-in")];
    });
    expect(fading).toEqual([true, true]);
  });
});

test.describe("page change accessibility", () => {
  test("focus moves to the new heading and the page is announced", async ({ page }) => {
    await openRoute(page, "projects");
    await page.locator(`#workView a[href="#${CASE_STUDIES[1]}"]`).first().click();
    await expect(page.locator("#caseView h1")).toBeFocused();
    await expect(page.locator("#pageAnnounce")).toHaveText(/page$/);
  });

  test("the skip link is the first Tab stop and jumps to the content", async ({ page }) => {
    await openRoute(page, "about");
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("main nav links reach each page", async ({ page }) => {
    await openRoute(page, "contact");
    for (const [href, view] of [["#about", "aboutView"], ["#projects", "workView"], ["#contact", "contactView"]]) {
      await page.locator(`.nav-links a[href="${href}"]`).click();
      await expect(page.locator("#" + view)).toBeVisible();
    }
  });
});
