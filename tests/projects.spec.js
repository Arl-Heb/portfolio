// project list filters, cards, the home orbit and the project stars
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");

test.describe("project filters", () => {
  test("each filter shows exactly the projects of that type", async ({ page }) => {
    await openRoute(page, "projects");
    const filters = await page.locator(".filters button").evaluateAll(bs => bs.map(b => b.dataset.filter));
    // All and the four kinds of work. "With a demo" was taken off to keep the
    // block small on a phone: each project with one still says "Try it inside"
    expect(filters).toEqual(["all", "dev", "design", "ba", "data"]);
    for (const filter of filters) {
      await page.locator(`.filters button[data-filter="${filter}"]`).click();
      const expected = await page.evaluate(f => window.PROJECTS.filter(p => f === "all" || p.types.includes(f)).length, filter);
      // the number on the button is the number it shows
      await expect(page.locator(`.filters button[data-filter="${filter}"] .filter-count`)).toHaveText(String(expected));
      await expect(page.locator("#filterStatus")).toHaveText(`Showing ${expected} ${expected === 1 ? "project" : "projects"}`);
      await expect(page.locator(`.filters button[data-filter="${filter}"]`)).toHaveAttribute("aria-pressed", "true");
      // counted across the main list, "3D websites" and "Earlier work" together
      await expect(page.locator("#projectList .project:not([hidden]), .earlier-item:not([hidden])")).toHaveCount(expected);
    }
  });

  test("older study projects sit under Earlier work as one line each, and each opens its case study", async ({ page }) => {
    await openRoute(page, "projects");
    const earlier = await page.evaluate(() => window.PROJECTS.filter(p => p.earlier).map(p => [p.slug, p.title]));
    expect(earlier.map(e => e[0]).sort()).toEqual(["ecoliving", "fixit", "nzftc"]);
    await expect(page.locator("#earlierWork h2")).toHaveText("Earlier work");
    await expect(page.locator("#earlierList .earlier-item")).toHaveCount(earlier.length);
    // they're not in the main list as well, and they carry no picture
    for (const [slug] of earlier) await expect(page.locator(`#projectList a[href="#${slug}"]`)).toHaveCount(0);
    await expect(page.locator("#earlierList img")).toHaveCount(0);
    // the whole line is one link, and it opens the case study
    for (const [slug, title] of earlier) {
      await openRoute(page, "projects");
      await page.locator(`#earlierList a[href="#${slug}"]`).click();
      await expect(page.locator("#caseView h1")).toHaveText(title);
    }
  });

  test("the Earlier work heading goes when a filter leaves nothing under it", async ({ page }) => {
    await openRoute(page, "projects");
    await expect(page.locator("#earlierWork")).toBeVisible();
    // take UX/UI off the ones under it, and that filter has nothing left to show there
    await page.evaluate(() => document.querySelectorAll(".earlier-item").forEach(item => { item.dataset.types = item.dataset.types.split(" ").filter(type => type !== "design").join(" "); }));
    await page.locator('.filters button[data-filter="design"]').click();
    await expect(page.locator("#earlierList .earlier-item:not([hidden])")).toHaveCount(0);
    await expect(page.locator("#earlierWork")).toBeHidden();
    // all three are business analysis
    await page.locator('.filters button[data-filter="ba"]').click();
    await expect(page.locator("#earlierWork")).toBeVisible();
    await expect(page.locator("#earlierList .earlier-item:not([hidden])")).toHaveCount(3);
    await page.locator('.filters button[data-filter="all"]').click();
    await expect(page.locator("#earlierWork")).toBeVisible();
  });

  test("the other 3D sites sit under 3D websites as one line each, and each opens its case study", async ({ page }) => {
    await openRoute(page, "projects");
    const shelf = await page.evaluate(() => window.PROJECTS.filter(p => p.shelf === "3d").map(p => [p.slug, p.title]));
    expect(shelf.map(s => s[0])).toEqual(["cyclone-3d", "diego"]);
    await expect(page.locator("#threeDWork h2")).toHaveText("3D websites");
    await expect(page.locator("#threeDList .earlier-item")).toHaveCount(shelf.length);
    // it comes before "Earlier work", and these aren't in the main list as well
    expect(await page.evaluate(() => Boolean(document.getElementById("threeDWork").compareDocumentPosition(document.getElementById("earlierWork")) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    for (const [slug] of shelf) await expect(page.locator(`#projectList a[href="#${slug}"]`)).toHaveCount(0);
    for (const [slug, title] of shelf) {
      await openRoute(page, "projects");
      await page.locator(`#threeDList a[href="#${slug}"]`).click();
      await expect(page.locator("#caseView h1")).toHaveText(title);
    }
  });

  test("the 3D websites heading goes when a filter leaves nothing under it", async ({ page }) => {
    await openRoute(page, "projects");
    await expect(page.locator("#threeDWork")).toBeVisible();
    // none of them are business analysis
    await page.locator('.filters button[data-filter="ba"]').click();
    await expect(page.locator("#threeDList .earlier-item:not([hidden])")).toHaveCount(0);
    await expect(page.locator("#threeDWork")).toBeHidden();
    await page.locator('.filters button[data-filter="dev"]').click();
    await expect(page.locator("#threeDWork")).toBeVisible();
  });

  test("a project that's still being built says so beside its name", async ({ page }) => {
    await openRoute(page, "projects");
    const ongoing = await page.evaluate(() => window.PROJECTS.filter(p => p.status).map(p => [p.title, p.status]));
    expect(ongoing).toEqual([["Open New Zealand", "Ongoing"]]);
    // only those projects carry the tag, and it sits in the heading with the name
    await expect(page.locator(".project-status")).toHaveCount(ongoing.length);
    const row = page.locator(".project", { hasText: "Open New Zealand" });
    await expect(row.locator(".project-title .project-status")).toHaveText("Ongoing");
    await row.locator(".project-title a").click();
    await expect(page.locator("#caseView h1")).toHaveText("Open New Zealand");
    await expect(page.locator("#caseView .cs-badges .badge-status")).toHaveText("Ongoing");
  });

  test("the Ongoing tag shows on a phone too, and doesn't push the page sideways @mobile", async ({ page }) => {
    await openRoute(page, "projects");
    const tag = page.locator(".project", { hasText: "Open New Zealand" }).locator(".project-status");
    await tag.scrollIntoViewIfNeeded();
    await expect(tag).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });

  // on a phone each project is a small card, so the page isn't screen after
  // screen of one project each
  test("on a phone each project is a compact card and the whole card opens it @mobile", async ({ page }) => {
    await openRoute(page, "projects");
    const cards = page.locator("#projectList .project");
    const view = page.viewportSize();
    const heights = await cards.evaluateAll(els => els.map(el => el.getBoundingClientRect().height));
    for (const h of heights) expect(h).toBeLessThan(view.height * 0.55);
    // the thumbnail sits beside the title, and the tag list is left to the case study
    const first = cards.first();
    const thumb = await first.locator(".project-thumb").boundingBox();
    const title = await first.locator(".project-title").boundingBox();
    expect(title.x).toBeGreaterThan(thumb.x + thumb.width);
    // no thumbnail is cropped: each is drawn in the picture's own shape
    // (the real shape is in the width and height attributes. clientWidth and
    // clientHeight are the drawn picture without its border, in whole pixels)
    // each card is scrolled to first, as cards far off screen aren't laid out
    const thumbs = page.locator("#projectList img.project-thumb");
    expect(await thumbs.count()).toBeGreaterThan(5);
    for (const thumb of await thumbs.all()) {
      await thumb.scrollIntoViewIfNeeded();
      const shape = await thumb.evaluate(img => ({ name: img.getAttribute("src"), real: img.getAttribute("width") / img.getAttribute("height"), drawn: img.clientWidth / img.clientHeight }));
      expect(Math.abs(shape.drawn / shape.real - 1), shape.name).toBeLessThan(0.04);
    }
    // and no description is cut short with "..."
    const cut = await cards.locator("p").evaluateAll(ps => ps.filter(p => p.scrollHeight > p.clientHeight + 1).length);
    expect(cut).toBe(0);
    await expect(first.locator(".tags")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    // tapping the description, not the link, still opens the case study
    await first.scrollIntoViewIfNeeded();
    const slug = await first.locator(".project-link").getAttribute("href");
    const body = await first.locator(".project-result").boundingBox();
    await page.touchscreen.tap(body.x + body.width / 2, body.y + body.height / 2);
    await expect(page).toHaveURL(new RegExp(slug + "$"));
    await expect(page.locator("#caseView h1")).toBeVisible();
  });

  // the card-wide tap area must stay inside a card. the same link style is
  // used on the home page, where it once covered the whole page
  test("the card-wide tap area doesn't leak onto other pages @mobile", async ({ page }) => {
    await openRoute(page, "home");
    const covering = await page.evaluate(() => [...document.querySelectorAll(".project-link")].filter(a => !a.closest(".project") && getComputedStyle(a, "::after").position === "absolute").length);
    expect(covering).toBe(0);
  });

  // the filters used to be one row you swiped along, and the last one in view
  // was always cut off mid-word
  test("on a phone every filter is in view, none cut off at the edge @mobile", async ({ page }) => {
    await openRoute(page, "projects");
    const row = page.locator(".filters");
    const view = page.viewportSize();
    expect(await row.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    const buttons = row.locator("button");
    expect(await buttons.count()).toBe(5);
    // five filters take two lines on a phone, not three
    expect((await row.boundingBox()).height).toBeLessThan(110);
    for (const box of await buttons.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()))) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(view.width);
      expect(box.height).toBeGreaterThanOrEqual(40);
    }
    // and they still filter
    await buttons.filter({ hasText: "Data analysis" }).tap();
    await expect(page.locator("#projectList .project:not([hidden])").first()).toBeVisible();
    expect(await page.locator("#projectList .project[hidden]").count()).toBeGreaterThan(0);
  });

  test("Earlier work fits a phone @mobile", async ({ page }) => {
    await openRoute(page, "projects");
    await page.locator("#earlierWork").scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    // each line is a comfortable thing to tap
    for (const link of await page.locator("#earlierList .earlier-link").all()) expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
  });

  test("a project card opens its case study", async ({ page }) => {
    await openRoute(page, "projects");
    await page.locator('#projectList a[href="#trade-me-checker"]').first().click();
    await expect(page.locator("#caseView h1")).toHaveText(/Trade Me/);
  });
});

test.describe("home orbit", () => {
  const frontIndex = page => page.locator(".orbit-card").evaluateAll(cs => cs.map(c => c.classList.contains("orbit-front")));

  test("only one card is lit at a time while it spins", async ({ page }) => {
    await page.goto("/");
    await page.locator("#orbit").scrollIntoViewIfNeeded();
    for (let i = 0; i < 6; i++) {
      const lit = (await frontIndex(page)).filter(Boolean).length;
      expect(lit).toBeLessThanOrEqual(1);
      await page.waitForTimeout(250);
    }
  });

  test("tabbing to a card turns it to the front", async ({ page }) => {
    await page.goto("/");
    await page.locator("#orbit").scrollIntoViewIfNeeded();
    await page.locator(".orbit-card").nth(3).focus();
    await expect.poll(async () => (await frontIndex(page)).indexOf(true), { timeout: 8000 }).toBe(3);
  });

  test("dragging turns the ring and a drag doesn't open a card", async ({ page }) => {
    await page.goto("/");
    const orbit = page.locator("#orbit");
    await orbit.scrollIntoViewIfNeeded();
    const box = await orbit.boundingBox();
    const before = await page.locator(".orbit-card").first().getAttribute("style");
    await page.mouse.move(box.x + 200, box.y + 40);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + 200 + i * 30, box.y + 40);
    await page.mouse.up();
    await page.waitForTimeout(200);
    expect(await page.locator(".orbit-card").first().getAttribute("style")).not.toBe(before);
    expect(new URL(page.url()).hash).toBe("");
  });

  test("dragging on a card itself spins the ring, not the browser's link drag", async ({ page }) => {
    await page.goto("/");
    await page.locator("#orbit").scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      window.__dragEvents = [];
      for (const type of ["dragstart", "pointercancel"]) window.addEventListener(type, () => window.__dragEvents.push(type), true);
    });
    const ringAt = () => page.locator(".orbit-card").first().evaluate(c => c.style.transform);
    const box = await page.locator(".orbit-card.orbit-front").boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height * 0.75;
    await page.mouse.move(x, y);
    await page.mouse.down();
    const seen = [];
    for (let i = 1; i <= 16; i++) {
      await page.mouse.move(x - i * 15, y);
      await page.waitForTimeout(30);
      if (i % 4 === 0) seen.push(await ringAt());
    }
    await page.mouse.up();
    // the browser never took over, so the ring followed the mouse the whole way
    expect(await page.evaluate(() => window.__dragEvents)).toEqual([]);
    expect(new Set(seen).size).toBe(seen.length);
    // and letting go over a card after a drag doesn't open it
    await page.waitForTimeout(300);
    expect(new URL(page.url()).hash).toBe("");
  });

  test("pressing a card to drag doesn't glide that card to the front or stop the ring", async ({ page }) => {
    await page.goto("/");
    await page.locator("#orbit").scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    const cards = page.locator(".orbit-card");
    const frontNow = () => cards.evaluateAll(cs => cs.findIndex(c => c.classList.contains("orbit-front")));
    // press the card to the right of the front one and drag right, which
    // brings the card on the left round instead
    const pressed = ((await frontNow()) + 1) % (await cards.count());
    const box = await cards.nth(pressed).boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height * 0.7;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(x + i * 12, y); await page.waitForTimeout(16); }
    await page.mouse.up();
    await page.waitForTimeout(1500);
    expect(await frontNow()).not.toBe(pressed);
    // moving the mouse off the ring, it carries on spinning by itself
    await page.mouse.move(5, 5);
    await page.waitForTimeout(1500);
    const at = () => cards.first().evaluate(c => c.style.transform);
    const before = await at();
    await page.waitForTimeout(600);
    expect(await at()).not.toBe(before);
  });

  test("hovering a card slows the ring to a stop", async ({ page }) => {
    await page.goto("/");
    await page.locator("#orbit").scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    // the card is always moving, so point at where it is rather than waiting for it to stop
    const box = await page.locator(".orbit-card.orbit-front").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(2500);
    const x = () => page.locator(".orbit-card").first().evaluate(c => parseFloat(c.style.transform.match(/translate3d\(([-\d.]+)px/)[1]));
    const a = await x();
    await page.waitForTimeout(500);
    expect(Math.abs((await x()) - a)).toBeLessThan(0.5);
  });
});

test.describe("project stars", () => {
  // Matariki has nine stars. with more projects than that, two stars used to
  // sit on exactly the same spot and only one of them could be opened
  test("the nine stars go to nine projects, one each", async ({ page }) => {
    await openRoute(page, "projects");
    const withStar = await page.evaluate(() => window.PROJECTS.filter(p => p.sections.length && !p.earlier && p.hasStar !== false).map(p => p.slug));
    expect(withStar).toHaveLength(9);
    // every project on the home page ring has one
    const onRing = await page.evaluate(() => window.PROJECTS.filter(p => p.sections.length && !p.earlier && p.orbit !== false).map(p => p.slug));
    for (const slug of onRing) expect(withStar).toContain(slug);
    // the ones without are still in the lists below the sky
    const without = await page.evaluate(() => window.PROJECTS.filter(p => p.sections.length && (p.earlier || p.hasStar === false)).map(p => p.slug));
    expect(without.sort()).toEqual(["car-insurance", "cyclone-3d", "diego", "ecoliving", "fixit", "nzftc", "op-shop-guide", "this-site"]);
    for (const slug of without) await expect(page.locator(`#projectList a.project-link[href="#${slug}"], #threeDList a[href="#${slug}"], #earlierList a[href="#${slug}"]`)).toHaveCount(1);
  });

  // the stars are drawn by WebGL, so the test sweeps the sky for the hover tag
  // waits for the warp intro to finish so the stars have settled
  async function settled(page) {
    await page.waitForFunction(() => document.body.classList.contains("loaded"), null, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(4000);
  }
  // sweeps the sky inside the page with pointer events (fast), then the test
  // uses the real mouse or a real tap on the spot it found. `near` searches a
  // small area around a point, as the sky tilts a little with the pointer
  async function findStar(page, near) {
    return page.evaluate(async near => {
      const tip = document.getElementById("starTip");
      const [x0, x1, y0, y1, step] = near
        ? [near[0] - 48, near[0] + 48, near[1] - 48, near[1] + 48, 4]
        : [16, innerWidth - 16, 100, 520, 8];
      for (let y = y0; y < y1; y += step) {
        for (let x = x0; x < x1; x += step) {
          (document.elementFromPoint(x, y) || document.body).dispatchEvent(new PointerEvent("pointermove", { clientX: x, clientY: y, pointerType: "mouse", bubbles: true }));
          if (!tip.hidden) return [x, y];
        }
        await new Promise(r => requestAnimationFrame(r));
      }
      return null;
    }, near || null);
  }

  // points the real mouse at a star once the tilt has settled
  async function aimAtStar(page) {
    let hit = await findStar(page);
    if (!hit) return null;
    await page.mouse.move(hit[0], hit[1]);
    await page.waitForTimeout(2500);
    hit = (await findStar(page, hit)) || hit;
    await page.mouse.move(hit[0], hit[1]);
    return hit;
  }

  test("hovering a star names the project and clicking flies into it", async ({ page }) => {
    await openRoute(page, "projects");
    await settled(page);
    const hit = await aimAtStar(page);
    expect(hit, "no project star found under the pointer").not.toBeNull();
    await expect(page.locator("#starTip")).toBeVisible();
    await page.mouse.click(hit[0], hit[1]);
    await expect(page.locator("#caseView")).toBeVisible({ timeout: 12000 });
  });

  test("on a phone, the first tap names a star and the second flies in @mobile", async ({ page }) => {
    await openRoute(page, "projects");
    await settled(page);
    const hit = await findStar(page);
    expect(hit, "no project star found").not.toBeNull();
    await page.touchscreen.tap(hit[0], hit[1]);
    await expect(page.locator("#starTip")).toBeVisible();
    expect(await page.evaluate(() => location.hash)).toBe("#projects");
    await page.touchscreen.tap(hit[0], hit[1]);
    await expect(page.locator("#caseView")).toBeVisible({ timeout: 8000 });
  });
});

test.describe("phone project row @mobile", () => {
  test("the row swipes sideways and a tap opens the case study @mobile", async ({ page }) => {
    await page.goto("/");
    const orbit = page.locator("#orbit");
    await orbit.scrollIntoViewIfNeeded();
    await expect(orbit).toHaveClass(/swipe-row/);
    await orbit.evaluate(o => o.scrollBy({ left: 300, behavior: "instant" }));
    await expect.poll(() => orbit.evaluate(o => o.scrollLeft)).toBeGreaterThan(0);
    await page.locator(".orbit-card").nth(1).tap();
    await expect(page.locator("#caseView")).toBeVisible();
  });
});
