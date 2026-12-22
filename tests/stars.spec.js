// the starfield: which quality level a device gets, and that the stars are
// really drawn (their movement and twinkle now run in a small shader)
const { test, expect } = require("./fixtures");
const { PNG } = require("pngjs");

// pretends to be a device with these specs before the page's scripts run
async function device(page, { cores, memory, saveData }) {
  await page.addInitScript(([cores, memory, saveData]) => {
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => cores });
    Object.defineProperty(navigator, "deviceMemory", { get: () => memory });
    Object.defineProperty(navigator, "connection", { get: () => ({ saveData }) });
  }, [cores, memory, !!saveData]);
}

const quality = page => page.evaluate(() => document.documentElement.dataset.quality);

test.describe("rendering quality levels", () => {
  test("an ordinary laptop gets high", async ({ page }) => {
    await device(page, { cores: 8, memory: 8 });
    await page.goto("/");
    await expect.poll(() => quality(page)).toBe("high");
  });

  test("a big screen on a strong machine gets ultra", async ({ page }) => {
    await device(page, { cores: 16, memory: 8 });
    await page.setViewportSize({ width: 2560, height: 1440 });
    await page.goto("/");
    await expect.poll(() => quality(page)).toBe("ultra");
  });

  test("a weak device, or one saving data, gets low", async ({ page }) => {
    await device(page, { cores: 2, memory: 2 });
    await page.goto("/");
    await expect.poll(() => quality(page)).toBe("low");
    await device(page, { cores: 16, memory: 8, saveData: true });
    await page.goto("/#about");
    await page.reload();
    await expect.poll(() => quality(page)).toBe("low");
  });

  test("a phone gets balanced @mobile", async ({ page }) => {
    await device(page, { cores: 8, memory: 8 });
    await page.goto("/");
    await expect.poll(() => quality(page)).toBe("balanced");
  });
});

test("the stars are drawn, with no shader errors", async ({ page }) => {
  const problems = [];
  page.on("console", m => { if (m.type() === "error" || /shader|GLSL|WebGLProgram/i.test(m.text())) problems.push(m.text()); });
  page.on("pageerror", e => problems.push(e.message));
  await device(page, { cores: 8, memory: 8 });
  await page.goto("/");
  await page.waitForTimeout(6500);
  // a strip of empty sky above the heading: count the lit pixels in it
  const sky = PNG.sync.read(await page.screenshot({ clip: { x: 700, y: 60, width: 720, height: 110 } }));
  let lit = 0;
  for (let i = 0; i < sky.data.length; i += 4) if (sky.data[i] + sky.data[i + 1] + sky.data[i + 2] > 150) lit++;
  // an empty night sky has none, the real one has dozens of star pixels here
  expect(lit).toBeGreaterThan(8);
  expect(problems.filter(p => !/GPU stall|ReadPixels|favicon/.test(p))).toEqual([]);
});

// found by running the tests in Firefox on a machine with no graphics card:
// WebGL wasn't there, and three.js wrote an error to the console on every page
test("with no WebGL the site carries on without stars, and without errors", async ({ page }) => {
  const { watchPage } = require("./helpers");
  const problems = watchPage(page);
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : real.call(this, type, ...rest);
    };
  });
  await page.goto("/");
  // the heading still arrives, and every page still opens
  await expect(page.locator("#homeView h1")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.dataset.quality)).toBe("none");
  await expect(page.locator("#stars")).toBeHidden();
  for (const route of ["projects", "clash-hub", "about", "contact"]) {
    await page.goto("/#" + route);
    await expect(page.locator("main h1:visible")).toHaveCount(1);
  }
  expect(problems).toEqual([]);
});
