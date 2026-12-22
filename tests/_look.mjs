import { chromium, devices } from "@playwright/test";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"] });
const shots = [];
for (const [name, opts] of [["d", { viewport: { width: 1440, height: 900 } }], ["m", devices["Pixel 7"]]]) {
  const p = await (await b.newContext(opts)).newPage();
  await p.route(/goatcounter|vercel\.app/, r => r.abort());
  for (const [route, y] of [["about", 0], ["about", 1400], ["contact", 0], ["car-insurance", 1800], ["", 3200]]) {
    await p.goto("http://localhost:4192/" + (route ? "#" + route : "")); await p.waitForTimeout(route ? 1500 : 5500);
    await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(1200);
    const f = `/tmp/n-${name}-${route || "home"}-${y}.png`; await p.screenshot({ path: f }); shots.push(f);
  }
}
await b.close(); console.log(shots.join(" "));
