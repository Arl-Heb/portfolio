import { chromium } from "@playwright/test";
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
for (const w of [1440, 1280, 1024]) {
  const p = await b.newPage({ viewport: { width: w, height: 800 } });
  await p.goto("http://localhost:4193/");
  await p.waitForTimeout(4500);
  await p.locator("#orbit").scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
  await p.evaluate(() => {
    window.__log = [];
    const snap = () => [document.documentElement.clientWidth, document.documentElement.scrollWidth, document.documentElement.scrollHeight, Math.round(scrollY), visualViewport.scale];
    let last = JSON.stringify(snap());
    addEventListener("resize", () => window.__log.push("resize " + innerWidth));
    (function tick() { const s = JSON.stringify(snap()); if (s !== last) { window.__log.push(last + " -> " + s); last = s; } requestAnimationFrame(tick); })();
    new ResizeObserver(e => window.__log.push("orbit resized " + Math.round(e[0].contentRect.width) + "x" + Math.round(e[0].contentRect.height))).observe(document.getElementById("orbit"));
  });
  const box = await p.locator("#orbit").boundingBox();
  for (let k = 0; k < 6; k++) {
    const x = box.x + box.width * (0.3 + 0.08 * k), y = box.y + box.height * (k % 2 ? 0.5 : 0.15);
    await p.mouse.move(x, y); await p.mouse.down();
    for (let i = 1; i <= 14; i++) { await p.mouse.move(x + (k % 2 ? -1 : 1) * i * 25, y + i * 2); await p.waitForTimeout(16); }
    await p.mouse.up(); await p.waitForTimeout(400);
  }
  console.log(w, JSON.stringify(await p.evaluate(() => window.__log.slice(0, 12))));
  await p.close();
}
await b.close();
