// visual regression: screenshots every page at phone and desktop size on two
// versions of the site and reports any pixel differences.
// usage: npm run test:visual -- [base git ref, default main] [page,page]
// it builds the base version in a temporary git worktree, so nothing is
// committed. stars are seeded and the clock is frozen so runs are repeatable;
// the WebGL canvas is still masked as tiny differences there are expected
import { chromium } from "@playwright/test";
import { execSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";

const base = process.argv[2] || "main";
const only = process.argv[3] ? process.argv[3].split(",") : null;
const out = "tests/.visual";
const SLUGS = ["this-site", "peptide-lab", "hot-sauce-3d", "clash-hub", "trade-me-checker", "car-insurance", "op-shop-guide", "fixit", "nzftc", "ecoliving", "diego", "sweet-ranker", "nexus-bioai"];
const PAGES = only || ["home", "projects", "about", "contact", ...SLUGS];
const SIZES = [[390, 844], [1440, 900]];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
execSync(`git worktree add --force --detach ${out}/base ${base}`, { stdio: "ignore" });

const servers = [
  spawn("node", ["tests/serve.mjs", "4181"], { env: { ...process.env, SITE_ROOT: `${out}/base` } }),
  spawn("node", ["tests/serve.mjs", "4182"], { env: { ...process.env, SITE_ROOT: "." } })
];
await new Promise(r => setTimeout(r, 800));

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--font-render-hinting=none", "--disable-lcd-text"]
});

async function shoot(port, width, height, page) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, bypassCSP: true }); // so the freeze styles below can be added
  await ctx.addInitScript(() => {
    let s = 12345;
    Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  });
  if (process.env.OFFLINE) {
    const fs = await import("node:fs");
    if (process.env.THREE_LOCAL) await ctx.route(/cdnjs\.cloudflare\.com\/.*three\.min\.js/, r => r.fulfill({ body: fs.readFileSync(process.env.THREE_LOCAL), contentType: "text/javascript", headers: { "Access-Control-Allow-Origin": "*" } }));
    // older versions load Sora and Inter from Google. offline they get the
    // same files this version self-hosts, so a font difference never shows
    // up as a false change
    await ctx.route(/fonts\.googleapis\.com/, r => r.fulfill({ contentType: "text/css",
      body: readFileSync("css/fonts.css", "utf8").replace(/url\(\.\.\/fonts\//g, "url(https://fonts.gstatic.com/local/") }));
    await ctx.route(/fonts\.gstatic\.com\/local\//, r => r.fulfill({ contentType: "font/woff2", headers: { "Access-Control-Allow-Origin": "*" },
      body: readFileSync("fonts/" + r.request().url().split("/local/")[1]) }));
  }
  await ctx.route(/goatcounter\.com|formspree\.io/, r => r.fulfill({ status: 204, body: "" }));
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", e => errors.push(e.message));
  await p.clock.install({ time: new Date("2026-12-16T02:00:00Z") });
  await p.goto(`http://localhost:${port}/` + (page === "home" ? "" : "#" + page), { waitUntil: "load" });
  await p.addStyleTag({ content: "*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important;animation-duration:0s!important;animation-delay:0s!important;caret-color:transparent!important}" });
  await p.clock.runFor(12000);
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < H; y += height * 0.8) {
    await p.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), y);
    await p.clock.runFor(600);
    await p.waitForTimeout(40);
  }
  await p.evaluate(() => Promise.all([...document.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 3000); }))));
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await p.clock.runFor(5000);
  await p.waitForTimeout(200);
  const buffer = await p.screenshot({ fullPage: true, mask: [p.locator("#stars")], maskColor: "#000000" });
  await ctx.close();
  return { png: PNG.sync.read(buffer), errors };
}

const report = [];
for (const [w, h] of SIZES) {
  for (const page of PAGES) {
    const a = await shoot(4181, w, h, page);
    const b = await shoot(4182, w, h, page);
    const name = `${w}-${page}`;
    if (a.png.width !== b.png.width || a.png.height !== b.png.height) {
      report.push({ name, result: "SIZE", detail: `${a.png.width}x${a.png.height} -> ${b.png.width}x${b.png.height}` });
      writeFileSync(`${out}/${name}-before.png`, PNG.sync.write(a.png));
      writeFileSync(`${out}/${name}-after.png`, PNG.sync.write(b.png));
      continue;
    }
    const diff = new PNG({ width: a.png.width, height: a.png.height });
    const changed = pixelmatch(a.png.data, b.png.data, diff.data, a.png.width, a.png.height, { threshold: 0.12 });
    if (changed) {
      writeFileSync(`${out}/${name}-diff.png`, PNG.sync.write(diff));
      writeFileSync(`${out}/${name}-before.png`, PNG.sync.write(a.png));
      writeFileSync(`${out}/${name}-after.png`, PNG.sync.write(b.png));
    }
    report.push({ name, result: changed ? "DIFF" : "same", detail: changed ? `${changed} px` : "", errors: b.errors.length });
    console.log(name.padEnd(28), changed ? `DIFF ${changed} px` : "same", b.errors.length ? `errors: ${b.errors.join(" | ")}` : "");
  }
}

await browser.close();
servers.forEach(s => s.kill());
execSync(`git worktree remove --force ${out}/base`, { stdio: "ignore" });
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 1));
const bad = report.filter(r => r.result !== "same");
console.log(bad.length ? `\n${bad.length} of ${report.length} screenshots differ, see ${out}/` : `\nall ${report.length} screenshots match ${base}`);
process.exit(bad.length ? 1 : 0);
