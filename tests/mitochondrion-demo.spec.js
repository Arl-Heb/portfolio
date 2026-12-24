// the 3D mitochondrion on the Peptide Lab case study (js/mitochondrion-demo.js), and the
// parts of that page that start closed (more() in projects.js)
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");
const AxeBuilder = require("@axe-core/playwright").default;

// still pictures, so a machine with no graphics card isn't drawing the whole time
test.use({ contextOptions: { reducedMotion: "reduce" } });

async function openDemo(page) {
  await openRoute(page, "peptide-lab");
  const demo = page.locator(".mitochondrion-demo");
  await demo.scrollIntoViewIfNeeded();
  await expect(demo.locator("canvas")).toBeVisible({ timeout: 30000 });
  await demo.locator(".md-stage").scrollIntoViewIfNeeded();
  return demo;
}

// how many different colours a small copy of the picture has
const colours = canvas => canvas.evaluate(el => new Promise(done => requestAnimationFrame(() => {
  const small = Object.assign(document.createElement("canvas"), { width: 60, height: 40 });
  const ink = small.getContext("2d");
  const image = new Image();
  image.onload = () => {
    ink.drawImage(image, 0, 0, 60, 40);
    const seen = new Set(), data = ink.getImageData(0, 0, 60, 40).data;
    for (let i = 0; i < data.length; i += 4) seen.add([data[i] >> 4, data[i + 1] >> 4, data[i + 2] >> 4].join());
    done(seen.size);
  };
  image.src = el.dataset.shot;
})));

// the second scene is made in the background once the first is showing
const chainReady = demo => expect(demo).toHaveAttribute("data-chain", "ready", { timeout: 60000 });

test.describe("mitochondrion demo", () => {
  test("every part opens from its button, and says what is measured and what is drawn", async ({ page }) => {
    const demo = await openDemo(page);
    await expect(demo.locator("h3")).toHaveText("The mitochondrion");
    await expect(demo.locator(".md-air")).toBeHidden();
    for (const [stop, title, basis] of [["cristae", "Cristae", /^Illustration/], ["matrix", "Matrix", /^Illustration/], ["complex-1", "Complex I", /5XTD/], ["complex-4", "Complex IV", /5Z62/], ["atp-synthase", "ATP synthase", /8H9S/]]) {
      await demo.locator(`[data-stop="${stop}"]`).click();
      await expect(demo.locator("h3")).toHaveText(title);
      await expect(demo.locator(".md-basis")).toHaveText(basis);
      await expect(demo.locator(`[data-stop="${stop}"]`)).toHaveAttribute("aria-pressed", "true");
      await expect(demo.locator(".md-tabs [aria-pressed=true]")).toHaveCount(1);
    }
    await expect(demo.locator(".md-air")).toBeVisible();
    await demo.locator('[data-stop="whole"]').click();
    await expect(demo.locator(".md-air")).toBeHidden();
  });

  test("it really draws both scenes", async ({ page }) => {
    const demo = await openDemo(page);
    const canvas = demo.locator("canvas");
    await chainReady(demo);
    for (const stop of ["whole", "atp-synthase"]) {
      await demo.locator(`[data-stop="${stop}"]`).click();
      await page.waitForTimeout(1500);
      const shot = "data:image/png;base64," + (await canvas.screenshot()).toString("base64");
      await canvas.evaluate((el, data) => { el.dataset.shot = data; }, shot);
      expect(await colours(canvas), stop).toBeGreaterThan(40);
    }
  });

  test("cutting off the oxygen stops the chain, and letting it back in starts it again", async ({ page }) => {
    const demo = await openDemo(page);
    await chainReady(demo);
    await demo.locator('[data-stop="complex-4"]').click();
    const air = demo.locator("[data-air]"), note = demo.locator(".md-air-note");
    await expect(note).toContainText("Electrons are flowing");
    await air.click();
    await expect(air).toHaveAttribute("aria-pressed", "true");
    await expect(note).toContainText("backs up and stops");
    // it stays off when you move along to the rotor
    await demo.locator('[data-stop="atp-synthase"]').click();
    await expect(note).toContainText("the rotor stops");
    await air.click();
    await expect(air).toHaveText("Cut off the oxygen");
    await expect(note).toContainText("the rotor turns");
  });

  test("tapping a part goes to it", async ({ page }) => {
    const demo = await openDemo(page);
    const canvas = demo.locator("canvas"), box = await canvas.boundingBox();
    // across the middle there's always matrix or a fold
    await canvas.click({ position: { x: box.width * 0.6, y: box.height * 0.5 } });
    await expect(demo.locator("h3")).toHaveText(/^(Matrix|Cristae)$/);
    await chainReady(demo);
    await demo.locator('[data-stop="complex-1"]').click();
    await page.waitForTimeout(1500);
    await canvas.click({ position: { x: box.width * 0.93, y: box.height * 0.5 } });
    await expect(demo.locator("h3")).toHaveText("Complex III");
  });

  test("a drag turns it without going anywhere", async ({ page }) => {
    const demo = await openDemo(page);
    const box = await demo.locator("canvas").boundingBox();
    await page.waitForTimeout(500);
    const before = await demo.locator("canvas").screenshot();
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5, { steps: 6 });
    await page.mouse.up();
    await expect(demo.locator("h3")).toHaveText("The mitochondrion");
    await page.waitForTimeout(500);
    expect(before.equals(await demo.locator("canvas").screenshot())).toBe(false);
  });

  test("nothing for it downloads until you're near it, and nothing comes from another site", async ({ page }) => {
    const asked = [];
    page.on("request", request => asked.push(request.url()));
    await openRoute(page, "projects");
    expect(asked.filter(url => url.includes("mitochondrion"))).toEqual([]);
    await openDemo(page);
    expect(asked.filter(url => /mitochondrion(-demo)?\.(js|css|json)\?v=\d+$/.test(url))).toHaveLength(3);
    expect(asked.filter(url => /vercel\.app/.test(url))).toEqual([]);
  });

  test("without its data there's still a picture and a link", async ({ page }) => {
    await page.route(/mitochondrion\.json/, route => route.abort());
    await openRoute(page, "peptide-lab");
    const demo = page.locator(".mitochondrion-demo");
    await demo.scrollIntoViewIfNeeded();
    await expect(demo).toHaveClass(/demo-ready/);
    await expect(demo.locator("img")).toBeVisible();
    await expect(demo.locator("a")).toHaveAttribute("href", "https://peptide-lab-phi.vercel.app/explore/mitochondrion/");
  });

  test("has no accessibility problems", async ({ page }) => {
    const demo = await openDemo(page);
    await demo.locator('[data-stop="atp-synthase"]').click();
    const results = await new AxeBuilder({ page }).include(".mitochondrion-demo").analyze();
    expect(results.violations.map(v => v.id)).toEqual([]);
  });

  test("fits a phone, and leaves up and down swipes to the page @mobile", async ({ page }) => {
    const demo = await openDemo(page);
    await demo.locator('[data-stop="complex-3"]').tap();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    expect(await demo.locator("canvas").evaluate(el => getComputedStyle(el).touchAction)).toBe("pan-y");
    for (const button of await demo.locator("button:visible").all()) expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect((await demo.locator(".md-stage").boundingBox()).height).toBeLessThan(page.viewportSize().height * 0.8);
  });
});

test.describe("closed sections", () => {
  test("the wireframes and site map start closed and open from the keyboard", async ({ page }) => {
    await openRoute(page, "peptide-lab");
    const parts = page.locator("#caseView .cs-more");
    expect(await parts.count()).toBeGreaterThan(5);
    await expect(page.locator("#caseView .cs-more[open]")).toHaveCount(0);
    // the lo-fi and final sliders used to be in a closed part too. anything you
    // can try stays in view now, so they're straight on the page
    await expect(page.locator("#cs-planning .cs-compare").first()).toBeVisible();
    for (const [name, inside] of [["Site map", ".cs-chart"], ["Lo-fi wireframes", "img"]]) {
      const part = parts.filter({ has: page.locator("summary b", { hasText: new RegExp("^" + name + "$") }) });
      await expect(part.locator(inside).first()).toBeHidden();
      await part.locator("summary").focus();
      await page.keyboard.press("Enter");
      await expect(part.locator(inside).first()).toBeVisible();
    }
  });

  test("opened up, the page still fits a phone and has no accessibility problems @mobile", async ({ page }) => {
    await openRoute(page, "peptide-lab");
    await page.evaluate(() => document.querySelectorAll(".cs-more").forEach(part => { part.open = true; }));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    const results = await new AxeBuilder({ page }).include("#caseView .cs-more").analyze();
    expect(results.violations.map(v => v.id)).toEqual([]);
  });
});
