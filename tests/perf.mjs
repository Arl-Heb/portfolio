// measures how fast the site loads, the way a mid-range phone on mobile data
// would see it: a Pixel 7 sized screen, the processor slowed 4 times and a
// slow 4G connection. run it before and after a change that might cost speed.
//
//   node tests/perf.mjs                 home, projects, about and two case studies
//   node tests/perf.mjs clash-hub diego just those pages
//
// this machine has no graphics card, so the stars are drawn in software and
// the numbers come out slower than a real phone. compare runs with each other,
// not with Lighthouse scores from somewhere else
import { chromium, devices } from "@playwright/test";
import { spawn } from "node:child_process";
import { gzipSync } from "node:zlib";

const PORT = 4176;
const routes = process.argv.slice(2).length ? process.argv.slice(2) : ["", "projects", "about", "clash-hub", "trade-me-checker"];
const server = spawn(process.execPath, ["tests/serve.mjs", String(PORT)], { stdio: "ignore" });
await new Promise(done => setTimeout(done, 800));
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const rows = [];
for (const route of routes) {
  const context = await browser.newContext({ ...devices["Pixel 7"] });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await page.route(/goatcounter|vercel\.app|formspree/, r => r.abort());
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  let requests = 0, raw = 0, zipped = 0;
  page.on("response", async res => {
    try {
      const body = await res.body();
      requests++;
      raw += body.length;
      // GitHub Pages gzips text, the test server doesn't, so work out what it would send
      zipped += /javascript|css|html|svg|json|text/.test(res.headers()["content-type"] || "") ? gzipSync(body).length : body.length;
    } catch { /* a request that was dropped */ }
  });
  await page.addInitScript(() => {
    window.__perf = { lcp: 0, cls: 0, long: 0 };
    new PerformanceObserver(list => { for (const e of list.getEntries()) window.__perf.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__perf.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver(list => { for (const e of list.getEntries()) window.__perf.long += Math.max(0, e.duration - 50); }).observe({ type: "longtask", buffered: true });
  });
  await page.goto(`http://localhost:${PORT}/${route ? "#" + route : ""}`, { waitUntil: "load" });
  await page.waitForTimeout(6000);
  const m = await page.evaluate(() => ({
    fcp: (performance.getEntriesByName("first-contentful-paint")[0] || {}).startTime || 0,
    ...window.__perf,
    dom: document.querySelectorAll("*").length
  }));
  rows.push({ page: route || "home", "first paint (s)": (m.fcp / 1000).toFixed(2), "largest paint (s)": (m.lcp / 1000).toFixed(2), "layout shift": m.cls.toFixed(3), "blocked (ms)": Math.round(m.long), requests, "sent (KB)": Math.round(zipped / 1024), "unzipped (KB)": Math.round(raw / 1024), "page elements": m.dom });
  await context.close();
}
await browser.close();
server.kill();
console.table(rows);
