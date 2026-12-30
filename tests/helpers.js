// shared helpers for the browser tests
const { expect } = require("@playwright/test");

// every page the router knows, and the case studies with a page
const PAGES = ["home", "projects", "about", "contact"];
const CASE_STUDIES = ["arlo", "peptide-lab", "this-site", "alley-apparel", "hot-sauce-3d", "clash-hub", "trade-me-checker", "car-insurance", "op-shop-guide", "fixit", "nzftc", "ecoliving", "diego", "sweet-ranker", "nexus-bioai", "open-new-zealand", "cyclone-3d"];
const ROUTES = [...PAGES, ...CASE_STUDIES];

// collects console errors, uncaught errors and content security policy
// violations so a test can assert there were none
function watchPage(page) {
  const problems = [];
  page.on("pageerror", e => problems.push("pageerror: " + e.message));
  page.on("console", m => {
    if (m.type() === "error" && !/favicon|net::ERR_ABORTED|Failed to load resource/.test(m.text())) problems.push("console: " + m.text());
  });
  page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", e => {
      console.error("CSP violation: " + e.violatedDirective + " " + e.blockedURI);
    });
  });
  return problems;
}

// the view element that's showing right now
async function visibleView(page) {
  return page.evaluate(() => {
    const v = [...document.querySelectorAll("main > [id$=View]")].find(e => !e.hidden);
    return v ? v.id : null;
  });
}

// opens a route and waits for its view to be on screen
async function openRoute(page, route) {
  const hash = route === "home" ? "" : "#" + route;
  await page.goto("/" + hash);
  const view = CASE_STUDIES.includes(route) ? "caseView" : route === "projects" ? "workView" : route + "View";
  await expect(page.locator("#" + view)).toBeVisible();
  return view;
}

// a mocked Formspree, so tests never send real email
async function mockForm(page, handler) {
  await page.route("https://formspree.io/**", handler);
}

// no real visitor stats from tests
async function blockStats(page) {
  await page.route(/goatcounter\.com/, r => r.fulfill({ status: 204, body: "" }));
}

module.exports = { PAGES, CASE_STUDIES, ROUTES, watchPage, visibleView, openRoute, mockForm, blockStats };
