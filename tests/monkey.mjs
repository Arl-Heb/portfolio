// monkey testing: a seeded robot that uses the site like an impatient,
// random visitor (clicks, taps, drags, keys, typing, scrolling, Back and
// Forward, made up links, window resizes) and checks after every action that
// nothing has broken. the same seed always does the same things, so any bug
// it finds can be replayed.
//
//   node tests/monkey.mjs                    20 runs, desktop and phone
//   node tests/monkey.mjs --runs 60 --steps 200
//   node tests/monkey.mjs --seed 1234 --device mobile --runs 1   replay one
//
// Formspree is mocked (no real email), visitor stats are blocked and links to
// other sites are stopped before they leave, so nothing goes off this machine.
import { chromium, devices } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const arg = (name, fallback) => {
  const i = process.argv.indexOf("--" + name);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const RUNS = Number(arg("runs", 20));
const STEPS = Number(arg("steps", 150));
const FIRST_SEED = Number(arg("seed", 1));
const DEVICE = arg("device", "both");
const WORKERS = Number(arg("workers", 2));
const PORT = Number(arg("port", 4174));
const BASE = `http://localhost:${PORT}`;
const OUT = "tests/.monkey";

const CASES = ["this-site", "peptide-lab", "alley-apparel", "hot-sauce-3d", "sweet-ranker", "clash-hub", "trade-me-checker", "car-insurance", "op-shop-guide", "fixit", "nzftc", "ecoliving", "diego", "sweet-ranker", "nexus-bioai"];
const HASHES = ["", "#home", "#projects", "#about", "#contact", "#work", "#skills", "#say-hello", ...CASES.map(c => "#" + c),
  "#nope", "#", "#%3Cimg%20src%3Dx%3E", "#" + "x".repeat(300), "#caseView", "#contactView", "#main", "#notFoundView", "#ABOUT"];
const BAD_PATHS = ["/nope", "/work/not-a-project/"];
const TEXT = ["hello", "Arleia", "a@b", "test@example.com", "<img src=x onerror=alert(1)>", "😀 kia ora ō ā", "x".repeat(2000), "   ", "'; DROP TABLE--", "\n\n\n"];

// a small seeded random number generator (mulberry32)
function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { next, int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), pick: list => list[Math.floor(next() * list.length)] };
}

// everything that should be true whatever the robot just did. returns a list
// of problems. deep checks wait for animations to finish first
async function checkPage(page, mobile, deep) {
  return page.evaluate(({ mobile, deep }) => {
    const out = [];
    // the separate 404.html page (a made up path, not a made up #link)
    if (!document.getElementById("homeView")) {
      if (!document.querySelector("h1") || !document.querySelector("a[href]")) out.push("404 page has no heading or links");
      return out;
    }
    const views = ["homeView", "workView", "aboutView", "contactView", "caseView", "notFoundView"].map(id => document.getElementById(id));
    const shown = views.filter(v => v && !v.hidden);
    if (shown.length !== 1) out.push(`${shown.length} pages showing at once: ${shown.map(v => v.id).join(", ")}`);
    const view = shown[0];
    // the image viewer: any in the page (opening, open or fading out), and
    // one that's fully open
    const box = document.querySelector(".lightbox");
    const openBox = document.querySelector(".lightbox.open");
    // what the address says should be showing
    const slug = decodeURIComponent(location.hash.slice(1));
    const cases = (window.PROJECTS || []).filter(p => p.sections && p.sections.length).map(p => p.slug);
    let want = null;
    if (slug === "" || slug === "home") want = "homeView";
    else if (slug === "projects" || slug === "work") want = "workView";
    else if (slug === "about" || slug === "skills") want = "aboutView";
    else if (slug === "contact") want = "contactView";
    else if (slug === "say-hello") want = "homeView";
    else if (cases.includes(slug)) want = "caseView";
    else if (!document.getElementById(slug)) want = "notFoundView";
    if (want && view && view.id !== want) out.push(`address #${slug.slice(0, 40)} shows ${view.id}, expected ${want}`);
    if (view) {
      const h1s = [...view.querySelectorAll("h1")];
      if (h1s.length !== 1) out.push(`${view.id} has ${h1s.length} h1 headings`);
      const text = view.innerText || "";
      const junk = text.match(/\bundefined\b|\bNaN\b|\[object Object\]|\$\{/);
      if (junk) out.push(`"${junk[0]}" showing on ${view.id}`);
      if (view.id === "caseView" && !text.trim()) out.push("case study is empty");
    }
    // things only the image viewer should do
    const inert = [...document.querySelectorAll("[inert]")].filter(el => !el.closest(".lightbox"));
    if (!box && inert.length) out.push(`page left unclickable (inert) with no image viewer open: ${inert.map(el => el.tagName.toLowerCase() + (el.className ? "." + String(el.className).split(" ")[0] : "")).join(", ")}`);
    if (document.querySelectorAll(".lightbox.open").length > 1) out.push("two image viewers open");
    if (openBox && !openBox.contains(document.activeElement)) out.push("focus escaped the image viewer");
    const bodyStyle = getComputedStyle(document.body);
    if (!openBox && (bodyStyle.overflow === "hidden" || getComputedStyle(document.documentElement).overflow === "hidden")) out.push("page scrolling locked with no image viewer open");
    // focus on something you can't see
    const active = document.activeElement;
    if (active && active !== document.body && (active.closest("[hidden]") || (active.getClientRects().length === 0 && active.tagName !== "BODY"))) {
      out.push(`focus is on a hidden ${active.tagName.toLowerCase()}${active.id ? "#" + active.id : ""}`);
    }
    // the project ring's maths
    document.querySelectorAll(".orbit-card").forEach(card => {
      if (/NaN|Infinity/.test(card.style.transform + card.style.opacity + card.style.zIndex)) out.push("project ring card has NaN in its position");
    });
    // the nav shows where you are
    const current = [...document.querySelectorAll(".nav-links a[aria-current]")].map(a => a.getAttribute("href"));
    if (current.length > 1) out.push(`${current.length} nav links marked current`);
    if (!document.title || /undefined|NaN/.test(document.title)) out.push(`bad page title "${document.title}"`);
    if (deep) {
      const wide = document.documentElement.scrollWidth - window.innerWidth;
      if (wide > 1) {
        const fixed = el => { for (let e = el; e; e = e.parentElement) if (getComputedStyle(e).position === "fixed") return true; return false; };
        const over = [...document.querySelectorAll("body *")].filter(el => el.getBoundingClientRect().right > window.innerWidth + 1 && el.getClientRects().length && !fixed(el))
          .filter(el => !el.parentElement || el.parentElement.getBoundingClientRect().right <= window.innerWidth + 1)
          .slice(0, 3).map(el => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).join(".") : "") + ` "${(el.textContent || "").trim().slice(0, 20)}" in ${el.parentElement.tagName.toLowerCase()}.${String(el.parentElement.className).split(" ")[0]} right ${Math.round(el.getBoundingClientRect().right)}`);
        out.push(`page scrolls sideways by ${wide}px at ${window.innerWidth}px wide (${over.join(", ") || "nothing visible"})`);
      }
      if (view) {
        const h1 = view.querySelector("h1");
        if (h1 && performance.now() > 5000) {
          const s = getComputedStyle(h1);
          let o = 1, faded = "";
          for (let el = h1; el && el !== document.body; el = el.parentElement) {
            const eo = Number(getComputedStyle(el).opacity);
            if (eo < 1 && !faded) faded = el.tagName.toLowerCase() + "." + String(el.className).split(" ")[0];
            o *= eo;
          }
          if (o < 0.9 || s.visibility !== "visible") out.push(`${view.id} heading stuck invisible (opacity ${o.toFixed(2)} on ${faded}, body ${document.body.className || "no class"})`);
        }
        view.querySelectorAll("img").forEach(img => {
          if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) out.push(`broken image ${img.getAttribute("src")}`);
        });
      }
      if (mobile && window.visualViewport && window.__routeChanged && Math.abs(window.visualViewport.scale - 1) > 0.02) out.push(`still zoomed in (${window.visualViewport.scale.toFixed(2)}x) after a page change`);
    }
    return out;
  }, { mobile, deep });
}

// visible things that do something when clicked
async function targets(page) {
  return page.evaluate(() => {
    const sel = "a[href], button, input, textarea, select, summary, label, [tabindex], img, video, .orbit-card, .project-star, svg circle, [role=button], h2, p";
    const vh = window.innerHeight, vw = window.innerWidth;
    return [...document.querySelectorAll(sel)].map(el => {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || el.closest("[hidden]")) return null;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, onScreen: r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw, docY: r.top + window.scrollY, label: (el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/)[0] : "") + " " + (el.getAttribute("aria-label") || el.textContent || el.getAttribute("href") || "").trim().replace(/\s+/g, " ").slice(0, 30)).trim() };
    }).filter(Boolean);
  });
}

async function touchDrag(cdp, from, to, steps) {
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: from.x, y: from.y }] });
  for (let i = 1; i <= steps; i++) {
    const x = from.x + (to.x - from.x) * i / steps, y = from.y + (to.y - from.y) * i / steps;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function run(seed, kind) {
  const r = rng(seed * 7919 + (kind === "mobile" ? 1 : 0));
  const mobile = kind === "mobile";
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--disable-background-networking", "--disable-component-update", "--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const problems = new Map();
  try {
    const context = await browser.newContext(mobile ? { ...devices["Pixel 7"] } : { viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const log = [];
    let step = 0;
    let externalAt = -9;
    const report = (msg) => {
      if (problems.has(msg)) return;
      problems.set(msg, { msg, step, recent: log.slice(-12) });
    };

    // keep everything on this machine
    await page.route("**/*", route => {
      const url = route.request().url();
      if (url.startsWith(BASE) || url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
      if (/formspree\.io/.test(url)) {
        const pickReply = r.pick(["ok", "ok", "refused", "down", "slow"]);
        if (pickReply === "ok") return route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
        if (pickReply === "refused") return route.fulfill({ status: 422, contentType: "application/json", body: '{"errors":[{"message":"should be an email"}]}' });
        if (pickReply === "slow") return new Promise(res => setTimeout(res, 3000)).then(() => route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' })).catch(() => {});
        return route.abort();
      }
      if (route.request().isNavigationRequest()) externalAt = step;
      return route.abort();
    });
    page.on("pageerror", e => report("script error: " + e.message));
    page.on("console", m => {
      if (m.type() === "error" && !/favicon|ERR_ABORTED|ERR_FAILED|Failed to load resource|formspree|Not allowed to launch 'mailto:/i.test(m.text())) report("console error: " + m.text().slice(0, 200));
    });
    page.on("response", res => {
      const url = res.url();
      if (url.startsWith(BASE) && res.status() >= 400 && !BAD_PATHS.some(p => url === BASE + p)) report(`${res.status()} for ${url.replace(BASE, "")}`);
    });
    page.on("dialog", d => { report("browser dialog: " + d.message()); d.dismiss().catch(() => {}); });
    context.on("page", p => { log.push("(a new tab opened: " + p.url() + ")"); p.close().catch(() => {}); });
    await page.addInitScript(() => {
      document.addEventListener("securitypolicyviolation", e => console.error("CSP violation: " + e.violatedDirective + " " + e.blockedURI));
      window.addEventListener("hashchange", () => { window.__routeChanged = true; });
    });

    await page.goto(BASE + "/" + r.pick(["", "", "#projects", "#about", "#contact", "#" + r.pick(CASES)]));
    await page.waitForTimeout(1500);

    const actions = [
      [26, "click"], [8, "click anywhere"], [4, "double click"], [8, "drag"], [12, "scroll"], [12, "key"], [5, "type"],
      [4, "back"], [3, "forward"], [5, "address"], [3, "spam click"], [mobile ? 0 : 3, "resize"], [1, "reload"],
      [3, "contact form"], [mobile ? 2 : 0, "pinch"], [1, "reduced motion"], [1, "goto bad path"]
    ];
    const total = actions.reduce((s, [w]) => s + w, 0);

    for (step = 1; step <= STEPS; step++) {
      let roll = r.next() * total, action = actions[0][1];
      for (const [w, name] of actions) { if ((roll -= w) < 0) { action = name; break; } }
      let did = action;
      let hung = null;
      const limit = new Promise((_, fail) => { hung = setTimeout(() => fail(new Error("took over 20s, moved on")), 20000); });
      try {
        await Promise.race([limit, (async () => {
          const vp = page.viewportSize();
          const tap = async (x, y) => mobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
          if (action === "click" || action === "double click" || action === "spam click") {
            const all = await targets(page);
            const list = all.filter(t => t.onScreen).length && r.next() < 0.8 ? all.filter(t => t.onScreen) : all;
            if (list.length) {
              const t = r.pick(list);
              if (!t.onScreen) {
                await page.evaluate(y => window.scrollTo({ top: y - window.innerHeight / 2, behavior: "instant" }), t.docY);
                await page.waitForTimeout(100);
              }
              const fresh = (await targets(page)).find(x => x.label === t.label && x.onScreen) || t;
              did = `${action} ${fresh.label}`;
              if (action === "double click") await (mobile ? tap(fresh.x, fresh.y).then(() => tap(fresh.x, fresh.y)) : page.mouse.dblclick(fresh.x, fresh.y));
              else if (action === "spam click") for (let i = r.int(4, 10); i > 0; i--) await tap(fresh.x, fresh.y);
              else await tap(fresh.x, fresh.y);
            }
          } else if (action === "click anywhere") {
            const x = r.int(2, vp.width - 2), y = r.int(2, vp.height - 2);
            did = `click at ${x},${y}`;
            await tap(x, y);
          } else if (action === "drag") {
            // half the time start on the project ring or a card, if it's there
            let from = { x: r.int(5, vp.width - 5), y: r.int(60, vp.height - 5) };
            const card = (await targets(page)).filter(t => t.onScreen && /orbit-card|project-star|swipe/.test(t.label));
            if (card.length && r.next() < 0.5) from = r.pick(card);
            const to = { x: Math.max(1, Math.min(vp.width - 1, from.x + r.int(-600, 600))), y: Math.max(1, Math.min(vp.height - 1, from.y + r.int(-300, 300))) };
            did = `drag ${Math.round(from.x)},${Math.round(from.y)} to ${to.x},${to.y}`;
            if (mobile) await touchDrag(cdp, from, to, r.int(3, 12));
            else {
              await page.mouse.move(from.x, from.y);
              await page.mouse.down();
              await page.mouse.move(to.x, to.y, { steps: r.int(2, 15) });
              if (r.next() < 0.2) { did += " (left the window)"; await page.mouse.move(-10, -10); }
              await page.mouse.up();
            }
          } else if (action === "scroll") {
            const dy = r.pick([-1, 1, 1]) * r.int(100, 3000);
            did = `scroll ${dy}`;
            if (mobile) await touchDrag(cdp, { x: vp.width / 2, y: dy > 0 ? vp.height * 0.8 : vp.height * 0.2 }, { x: vp.width / 2 + r.int(-30, 30), y: dy > 0 ? vp.height * 0.2 : vp.height * 0.8 }, 6);
            else if (r.next() < 0.5) await page.mouse.wheel(0, dy);
            else await page.evaluate(top => window.scrollBy({ top, behavior: Math.random() < 0.5 ? "smooth" : "instant" }), dy);
          } else if (action === "key") {
            const key = r.pick(["Tab", "Tab", "Tab", "Shift+Tab", "Enter", "Space", "Escape", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageDown", "PageUp"]);
            did = `press ${key}`;
            for (let i = key === "Tab" ? r.int(1, 6) : 1; i > 0; i--) await page.keyboard.press(key);
          } else if (action === "type") {
            const fields = page.locator("#contactView:not([hidden]) input:not([type=hidden]), #contactView:not([hidden]) textarea");
            const text = r.pick(TEXT);
            if (await fields.count() && r.next() < 0.7) {
              const f = fields.nth(r.int(0, (await fields.count()) - 1));
              if (await f.isVisible()) await f.click({ timeout: 2000 }).catch(() => {});
            }
            did = `type "${text.slice(0, 20)}"`;
            await page.keyboard.type(text.slice(0, 300), { delay: 0 });
          } else if (action === "back") { did = "Back"; await page.goBack({ timeout: 3000 }).catch(() => {}); }
          else if (action === "forward") { did = "Forward"; await page.goForward({ timeout: 3000 }).catch(() => {}); }
          else if (action === "address") {
            const h = r.pick(HASHES);
            did = `address ${h.slice(0, 40)}`;
            await page.evaluate(h => { location.hash = h; }, h);
          } else if (action === "resize") {
            const size = { width: r.pick([320, 360, 390, 768, 1024, 1280, 1440, 1920, 2560, r.int(320, 2560)]), height: r.int(480, 1400) };
            did = `resize to ${size.width}x${size.height}`;
            await page.setViewportSize(size);
          } else if (action === "reload") { did = "reload"; await page.reload(); }
          else if (action === "contact form") {
            did = "contact form";
            if (r.next() < 0.5) await page.evaluate(() => { location.hash = "contact"; });
            await page.waitForTimeout(300);
            const form = page.locator("#contactView:not([hidden]) form");
            if (await form.count()) {
              const inputs = form.locator("input:not([type=hidden]):visible, textarea:visible");
              for (let i = 0; i < await inputs.count(); i++) {
                const type = await inputs.nth(i).getAttribute("type");
                await inputs.nth(i).fill(type === "email" ? r.pick(["me@example.com", "bad", ""]) : r.pick(TEXT).slice(0, 500));
              }
              const send = form.locator("button[type=submit], button:not([type])").first();
              if (await send.isVisible()) {
                const box = await send.boundingBox();
                if (box) for (let i = r.int(1, 3); i > 0; i--) await tap(box.x + box.width / 2, box.y + box.height / 2);
                did += " filled and sent";
              }
            }
          } else if (action === "pinch") {
            did = "pinch zoom in";
            await cdp.send("Input.synthesizePinchGesture", { x: vp.width / 2, y: vp.height / 2, scaleFactor: 2.5, gestureSourceType: "touch" });
            await page.evaluate(() => { window.__routeChanged = false; });
          } else if (action === "reduced motion") {
            const m = r.pick(["reduce", "no-preference"]);
            did = `reduced motion ${m}`;
            await page.emulateMedia({ reducedMotion: m });
          } else if (action === "goto bad path") {
            const p = r.pick([...BAD_PATHS, "/work/", "/work/clash-hub/", "/work/diego/", "/index.html", "/work/fixit/"]);
            did = `goto bad path ${p}`;
            log.push(did);
            await page.goto(BASE + p);
          }
          })()]);
      } catch (e) {
        did += ` (robot step failed: ${String(e.message).split("\n")[0].slice(0, 80)})`;
        if (/over 20s/.test(e.message)) {
          // a stuck gesture or navigation: start again from a fresh page
          await page.goto(BASE + "/", { timeout: 15000 }).catch(() => {});
          await page.waitForTimeout(1500);
        }
      } finally {
        clearTimeout(hung);
      }
      if (!log.length || log[log.length - 1] !== did) log.push(did);
      // stay on this site
      // a link to another site (GitHub, LinkedIn) or Back past the first page
      // leaves the site. both are fine, the robot just comes back (below)
      const deep = step % 10 === 0 || step === STEPS;
      await page.waitForTimeout(deep ? 1600 : 220);
      // this machine draws pages in software, no graphics card, so a page's
      // fade in can take a few seconds here. deep checks wait for it to finish
      if (deep) await page.waitForFunction(() => !document.querySelector(".page-in:not([hidden])"), null, { timeout: 6000 }).catch(async () => report("a page fade never finished: " + await page.evaluate(() => [...document.querySelectorAll(".page-in:not([hidden])")].map(el => `${el.id} animations [${el.getAnimations().map(a => a.animationName + " " + a.playState + " " + Math.round(a.currentTime)).join(", ")}] css ${getComputedStyle(el).animationName}`).join("; ")).catch(() => "?")));
      // a page you left mid fade shouldn't keep its fade
      if (deep) {
        const stale = await page.evaluate(() => [...document.querySelectorAll("[hidden].page-in")].map(e => e.id).join(", ")).catch(() => "");
        if (stale) report("fade left on a page you left: " + stale);
      }
      if (!page.url().startsWith(BASE) || step - externalAt <= 1) {
        if (!page.url().startsWith(BASE) && step - externalAt > 1 && page.url() !== "about:blank") report(`left the site for ${page.url().slice(0, 80)}`);
        log.push("(came back to the site)");
        await page.goto(BASE + "/").catch(() => {});
        await page.waitForTimeout(1200);
        continue;
      }
      try {
        const frozen = new Promise((_, fail) => setTimeout(() => fail(new Error("frozen")), 15000));
        let found = await Promise.race([checkPage(page, mobile, deep), frozen]);
        // a check can land mid page change on a busy machine, so anything
        // wrong is looked at again a moment later and only counts if it stays
        if (found.length) {
          await page.waitForTimeout(1500);
          const again = await Promise.race([checkPage(page, mobile, deep), frozen]);
          found = found.filter(p => again.includes(p));
        }
        for (const p of found) report(p);
      } catch (e) {
        if (e.message === "frozen") {
          report("the page stopped responding for 15s");
          await page.goto(BASE + "/", { timeout: 15000 }).catch(() => {});
        } else if (!/Execution context was destroyed|navigation/.test(e.message)) {
          report("check failed: " + e.message.split("\n")[0]);
        }
      }
      if (deep) await page.evaluate(() => { window.__routeChanged = false; }).catch(() => {});
      if (problems.size && ![...problems.values()].some(p => p.shot)) {
        const first = [...problems.values()][0];
        first.shot = `${OUT}/${kind}-${seed}-step${first.step}.png`;
        await page.screenshot({ path: first.shot }).catch(() => {});
      }
    }
  } finally {
    await browser.close().catch(() => {});
  }
  return { seed, kind, steps: STEPS, problems: [...problems.values()] };
}

mkdirSync(OUT, { recursive: true });
const server = spawn(process.execPath, ["tests/serve.mjs", String(PORT)], { stdio: "ignore" });
await new Promise(res => setTimeout(res, 800));
const jobs = [];
for (let i = 0; i < RUNS; i++) {
  const seed = FIRST_SEED + i;
  if (DEVICE !== "mobile") jobs.push([seed, "desktop"]);
  if (DEVICE !== "desktop") jobs.push([seed, "mobile"]);
}
const results = [];
const started = Date.now();
await Promise.all(Array.from({ length: WORKERS }, async () => {
  while (jobs.length) {
    const [seed, kind] = jobs.shift();
    const res = await run(seed, kind).catch(e => ({ seed, kind, steps: 0, problems: [{ msg: "robot crashed: " + e.message.split("\n")[0], step: 0, recent: [] }] }));
    results.push(res);
    console.log(`${kind.padEnd(7)} seed ${String(seed).padStart(4)}: ${res.problems.length ? res.problems.length + " problem(s)" : "ok"}`);
    for (const p of res.problems) console.log(`   step ${p.step}: ${p.msg}\n      after: ${p.recent.slice(-4).join(" | ")}`);
  }
}));
server.kill();
const actionsRun = results.reduce((s, r) => s + r.steps, 0);
const grouped = {};
for (const r of results) for (const p of r.problems) (grouped[p.msg] ||= []).push(`${r.kind} ${r.seed}`);
console.log(`\n${results.length} runs, ${actionsRun} random actions, ${Math.round((Date.now() - started) / 1000)}s`);
console.log(Object.keys(grouped).length ? "distinct problems:\n" + Object.entries(grouped).map(([m, runs]) => ` - ${m}  [${runs.length}: ${runs.slice(0, 6).join(", ")}]`).join("\n") : "no problems found");
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
process.exitCode = Object.keys(grouped).length ? 1 : 0;
