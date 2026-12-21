// the standing checklist in CHECKLIST.md, as tests where a point can be
// checked by a machine. the numbers match the checklist
const { test, expect } = require("./fixtures");
const { openRoute, mockForm } = require("./helpers");
const fs = require("fs");
const { execSync } = require("child_process");

const tracked = execSync("git ls-files", { encoding: "utf8" }).trim().split("\n");

test("1: no keys, tokens or secret files in the repo", () => {
  expect(tracked.filter(f => /(^|\/)\.env|\.pem$|\.key$|credentials|secret/i.test(f))).toEqual([]);
  const patterns = /sk_(live|test)_[A-Za-z0-9]{10,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|xox[bap]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|AIza[0-9A-Za-z_-]{35}|eyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}/;
  const text = tracked.filter(f => /\.(js|mjs|json|html|css|md|yml|py|txt)$/.test(f) && !f.startsWith("vendor/") && f !== "tests/checklist.spec.js");
  expect(text.filter(f => patterns.test(fs.readFileSync(f, "utf8")))).toEqual([]);
});

test("2, 3, 7, 11: still a static site with no database, logins, payments or cookies", () => {
  // projects.js is left out: it holds case study text that names these things
  const code = ["js/app.js", "js/boot.js", "js/ink.js", "js/charts.js", "js/send-flight.js", "js/safety-net.js"].map(f => fs.readFileSync(f, "utf8")).join("\n");
  // if any of these ever appear, the matching checklist points stop being
  // "not applicable" and need a real audit
  expect(code).not.toMatch(/document\.cookie|indexedDB|supabase|firebase|stripe|paypal/i);
  expect(Object.keys(require("../package.json").dependencies || {})).toEqual([]);
});

test("6: the contact form has length limits and won't send past them", async ({ page }) => {
  const sent = [];
  await mockForm(page, route => { sent.push(1); return route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' }); });
  await openRoute(page, "contact");
  await expect(page.locator("#contactForm input[name=name]")).toHaveAttribute("maxlength", "100");
  await expect(page.locator("#contactForm input[name=email]")).toHaveAttribute("maxlength", "254");
  await expect(page.locator("#contactForm textarea")).toHaveAttribute("maxlength", "5000");
  // typing stops at the limit
  await page.fill("#contactForm input[name=name]", "x".repeat(150));
  expect((await page.inputValue("#contactForm input[name=name]")).length).toBe(100);
  // a script can still set a longer value, so the send checks too
  await page.fill("#contactForm input[name=name]", "Test Person");
  await page.fill("#contactForm input[name=email]", "test@example.com");
  await page.evaluate(() => { document.querySelector("#contactForm textarea").value = "x".repeat(5001); });
  await page.click("#contactForm button");
  await expect(page.locator("#contactForm .form-note")).toContainText("shorten your message");
  expect(sent.length).toBe(0);
});

test("8: no leftover scratch files, and every site script is used", () => {
  expect(tracked.filter(f => /^tests\/[._]/.test(f) || /\.(bak|orig|tmp|old)$/.test(f))).toEqual([]);
  const html = fs.readFileSync("index.html", "utf8");
  // the demos aren't in index.html, app.js loads them on their own pages
  const app = fs.readFileSync("js/app.js", "utf8");
  const demos = [...app.matchAll(/loadDemo\(box, "([a-z-]+)"/g)].flatMap(m => [`js/${m[1]}.js`, `css/${m[1]}.css`]);
  expect(demos.filter(f => !tracked.includes(f))).toEqual([]);
  const unused = tracked.filter(f => /^js\/.*\.js$/.test(f)).filter(f => !html.includes(f) && !demos.includes(f));
  expect(unused).toEqual([]);
});

test("10: packages, Node and CI actions are pinned to exact versions", () => {
  const pkg = require("../package.json");
  const loose = Object.entries(pkg.devDependencies).filter(([, v]) => !/^\d+\.\d+\.\d+$/.test(v));
  expect(loose).toEqual([]);
  expect(fs.readFileSync(".nvmrc", "utf8").trim()).toMatch(/^\d+\.\d+\.\d+$/);
  const ci = fs.readFileSync(".github/workflows/tests.yml", "utf8");
  const actions = [...ci.matchAll(/uses:\s*(\S+)/g)].map(m => m[1]);
  expect(actions.length).toBeGreaterThan(0);
  expect(actions.filter(a => !/@[0-9a-f]{40}$/.test(a))).toEqual([]);
  expect(ci).toContain("npm audit");
  expect(ci).toMatch(/runs-on: ubuntu-\d+\.\d+/);
});

// 13: daylight saving started in NZ at 2am on Sunday 27 Sep 2026 (clocks went
// to 3am). the visitor here is in New York, so this also shows the clock is
// Christchurch's and not the visitor's
test.describe("13: the Christchurch clock", () => {
  test.use({ timezoneId: "America/New_York" });
  for (const [utc, shown] of [["2026-09-26T13:30:00Z", /Sun.*1:30\s?am/i], ["2026-09-26T14:30:00Z", /Sun.*3:30\s?am/i], ["2027-04-03T13:30:00Z", /Sun.*2:30\s?am/i]]) {
    test(`shows NZ time across a daylight saving change (${utc})`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(utc));
      await page.goto("/");
      await expect(page.locator("#nzTime")).toHaveText(shown);
    });
  }
});

test("16: every local file the site points at exists, and there's no placeholder text", () => {
  const src = fs.readFileSync("index.html", "utf8") + fs.readFileSync("js/projects.js", "utf8") + fs.readFileSync("404.html", "utf8");
  const files = new Set([...src.matchAll(/["'`(]\/?((?:img|og|fonts|vendor|css|js)\/[A-Za-z0-9_./-]+\.[a-z0-9]+)/g)].map(m => m[1]));
  expect(files.size).toBeGreaterThan(10);
  expect([...files].filter(f => !fs.existsSync(f))).toEqual([]);
  // case study pictures are named without their folder
  const pictures = new Set([...fs.readFileSync("js/projects.js", "utf8").matchAll(/["'`]([a-z0-9-]+\.(?:webp|png|jpg|svg|mp4|webm))["'`]/g)].map(m => m[1]));
  expect(pictures.size).toBeGreaterThan(20);
  expect([...pictures].filter(f => !fs.existsSync("img/" + f))).toEqual([]);
  const words = fs.readFileSync("index.html", "utf8") + fs.readFileSync("404.html", "utf8");
  expect(words).not.toMatch(/lorem ipsum|TODO|FIXME|coming soon|your name here/i);
});
