// the one line result on each project in the Projects list, and the signposts
// to the case studies that have something to try
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");

const WITH_DEMO = ["peptide-lab", "alley-apparel", "hot-sauce-3d", "clash-hub", "trade-me-checker", "op-shop-guide", "fixit", "diego", "sweet-ranker", "nexus-bioai", "open-new-zealand", "cyclone-3d"];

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
    // and they're on the page, one per project in the main list ("3D websites" and "Earlier work" are one line each, with no result)
    const main = await page.evaluate(() => window.PROJECTS.filter(p => !p.earlier && !p.shelf).length);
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
    // "3D websites" and "Earlier work" are one line each, so a demo there isn't marked
    const earlier = await page.evaluate(() => window.PROJECTS.filter(p => p.earlier || p.shelf).map(p => p.slug));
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

// ~~~ a case study in layers ~~~
// the top says what the project is in a few seconds, the sections tell the
// story, and long technical detail sits in parts that start closed
test.describe("case study layers", () => {
  test("the top runs: what it is, the buttons, a picture, the quick summary, then the facts", async ({ page }) => {
    await page.goto("/#hot-sauce-3d");
    const view = page.locator("#caseView");
    await expect(view.locator("h1")).toBeVisible();
    const tops = {};
    for (const [name, selector] of [["lede", ".cs-lede"], ["buttons", ".cs-head .buttons"], ["cover", ".cs-cover"], ["summary", ".cs-tldr"], ["facts", ".cs-facts"], ["sections", ".cs-process"]]) {
      tops[name] = (await view.locator(selector).boundingBox()).y;
    }
    expect(Object.keys(tops).sort((a, b) => tops[a] - tops[b])).toEqual(["lede", "buttons", "cover", "summary", "facts", "sections"]);
    // the live site and the code are both one press away, at the top
    await expect(view.locator(".cs-head .buttons a", { hasText: "Open the live site" })).toHaveAttribute("href", /^https:/);
    await expect(view.locator(".cs-head .buttons a", { hasText: "GitHub" })).toHaveAttribute("href", /github\.com/);
  });

  test("every case study says my role once at the top, not twice", async ({ page }) => {
    await openRoute(page, "projects");
    const slugs = await page.evaluate(() => window.PROJECTS.filter(p => p.sections.length).map(p => p.slug));
    for (const slug of slugs) {
      await page.evaluate(s => { location.hash = s; }, slug);
      await expect(page.locator("#caseView .cs-tldr")).toBeVisible();
      await expect(page.locator("#caseView .cs-tldr span", { hasText: "My role" }), slug).toHaveCount(1);
      await expect(page.locator("#caseView .cs-facts dt", { hasText: "My role" }), slug).toHaveCount(0);
    }
  });

  test("anything you can try or watch is never inside a closed part", async ({ page }) => {
    await openRoute(page, "projects");
    const hidden = await page.evaluate(function () {
      const found = [];
      window.PROJECTS.forEach(function (project) {
        project.sections.forEach(function (section) {
          const doc = new DOMParser().parseFromString(section.html, "text/html");
          doc.querySelectorAll("details .live-demo, details .canopy-demo, details .tm-demo, details .sweet-demo, details .mitochondrion-demo, details .cs-clip, details video, details .cs-compare")
            .forEach(el => found.push(project.slug + " / " + section.title + " / " + el.className));
        });
      });
      return found;
    });
    expect(hidden).toEqual([]);
    // and every demo the list promises is still there
    const demos = await page.evaluate(() => window.PROJECTS.filter(p => p.sections.some(s => /class="[^"]*\b(live-demo|tm-demo|sweet-demo|canopy-demo|mitochondrion-demo)\b/.test(s.html))).map(p => p.slug));
    expect(demos.sort()).toEqual([...WITH_DEMO].sort());
  });

  test("closed parts open one at a time or all at once, by mouse or keyboard", async ({ page }) => {
    await page.goto("/#alley-apparel");
    const view = page.locator("#caseView");
    const parts = view.locator("details.cs-more");
    await expect(parts).toHaveCount(4);
    await expect(view.locator("details.cs-more[open]")).toHaveCount(0);
    // each one says what's inside before you open it
    for (const note of await parts.locator("summary small").allTextContents()) expect(note.length).toBeGreaterThan(20);
    // the line under the section list counts them
    const line = view.locator(".cs-folded");
    await expect(line).toContainText("4 parts of this page");
    const all = line.locator("button");
    await expect(all).toHaveText("Open them all");
    await expect(all).toHaveAttribute("aria-pressed", "false");
    // one by keyboard
    const first = parts.first().locator("summary");
    await first.focus();
    await page.keyboard.press("Enter");
    await expect(parts.first()).toHaveAttribute("open", "");
    await expect(parts.first().locator(".cs-more-body")).toBeVisible();
    await expect(all).toHaveText("Open them all");
    // all at once, then closed again
    await all.click();
    await expect(view.locator("details.cs-more[open]")).toHaveCount(4);
    await expect(all).toHaveText("Close them all");
    await expect(all).toHaveAttribute("aria-pressed", "true");
    await all.click();
    await expect(view.locator("details.cs-more[open]")).toHaveCount(0);
  });

  test("a case study with nothing folded away doesn't mention it", async ({ page }) => {
    await page.goto("/#clash-hub");
    await expect(page.locator("#caseView h1")).toBeVisible();
    await expect(page.locator("#caseView details.cs-more")).toHaveCount(0);
    await expect(page.locator("#caseView .cs-folded")).toBeHidden();
  });

  test("the bottom of a case study has the way back to the list and the next project", async ({ page }) => {
    await page.goto("/#clash-hub");
    const back = page.locator("#caseView .cs-back-end");
    await back.scrollIntoViewIfNeeded();
    await expect(back).toHaveAttribute("href", "#projects");
    const next = page.locator("#caseView .cs-next");
    expect((await back.boundingBox()).y).toBeLessThan((await next.boundingBox()).y);
    await back.click();
    await expect(page.locator("#workView")).toBeVisible();
  });

  test("closed parts open and fit on a phone @mobile", async ({ page }) => {
    await page.goto("/#alley-apparel");
    const part = page.locator("#caseView details.cs-more").nth(3);
    await part.scrollIntoViewIfNeeded();
    const summary = part.locator("summary");
    expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await summary.tap();
    await expect(part.locator(".cs-more-body")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });
});

test.describe("films", () => {
  test("the Open New Zealand film shows a still picture and downloads nothing until play is pressed", async ({ page }) => {
    const asked = [];
    page.on("request", req => { if (/\.mp4/.test(req.url())) asked.push(req.url().split("/").pop()); });
    await openRoute(page, "open-new-zealand");
    const box = page.locator("#caseView .cs-film");
    await expect(box).toHaveCount(1);
    await box.scrollIntoViewIfNeeded();
    // a picture and a button big enough to press, and no video on the page yet
    await expect(box.locator(".film-poster")).toBeVisible();
    await expect(box.locator("video")).toHaveCount(0);
    const play = box.locator(".film-play");
    await expect(play).toContainText("Play the film");
    expect((await play.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await page.waitForTimeout(600);
    expect(asked.filter(name => name.startsWith("onz-tour"))).toEqual([]);
    // pressing play, by keyboard, is what fetches it
    await play.focus();
    await page.keyboard.press("Enter");
    const film = box.locator("video");
    await expect(film).toHaveCount(1);
    await expect(play).toHaveCount(0);
    expect(await film.evaluate(v => ({ controls: v.controls, muted: v.muted, loop: v.loop, src: v.getAttribute("src") }))).toEqual({ controls: true, muted: true, loop: false, src: "img/onz-tour.mp4" });
    await expect.poll(() => asked.filter(name => name.startsWith("onz-tour")).length).toBeGreaterThan(0);
  });

  test("the play button sits inside the picture on a phone @mobile", async ({ page }) => {
    await openRoute(page, "open-new-zealand");
    const box = page.locator("#caseView .cs-film .film-box");
    await box.scrollIntoViewIfNeeded();
    const [frame, button] = [await box.boundingBox(), await box.locator(".film-play").boundingBox()];
    expect(button.x).toBeGreaterThanOrEqual(frame.x);
    expect(button.x + button.width).toBeLessThanOrEqual(frame.x + frame.width + 1);
    expect(button.y).toBeGreaterThanOrEqual(frame.y);
    expect(button.y + button.height).toBeLessThanOrEqual(frame.y + frame.height + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  });
});
