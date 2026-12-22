// every test gets these automatically: no real visitor stats. the site no
// longer loads anything from other sites, but older versions (eg main, for
// the visual comparison) did, so with OFFLINE=1 on a machine that can't
// reach the internet those files are served from local copies
const base = require("@playwright/test");
const fs = require("fs");

const test = base.test.extend({
  site: [async ({ page }, use) => {
    // set on the whole browser context, not just the page, so a link that
    // opens a new tab is covered too
    const context = page.context();
    await context.route(/goatcounter\.com/, r => r.fulfill({ status: 204, body: "" }));
    // the live demos frame my apps on Vercel. tests get a stand-in page, so
    // nothing leaves this machine and a test can tell which app was asked for
    await context.route(/\.vercel\.app(\/|$)/, r => r.fulfill({ contentType: "text/html", body: `<!doctype html><title>stand-in</title><body style="margin:0;background:#123;color:#fff;font:16px sans-serif"><h1 id="standin">Stand-in for ${new URL(r.request().url()).host}</h1><button>inside the demo</button></body>` }));
    if (process.env.OFFLINE) {
      if (process.env.THREE_LOCAL) {
        await page.route(/cdnjs\.cloudflare\.com\/.*three\.min\.js/, r => r.fulfill({ body: fs.readFileSync(process.env.THREE_LOCAL), contentType: "text/javascript", headers: { "Access-Control-Allow-Origin": "*" } }));
      }
      await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ body: "", contentType: "text/css" }));
    }
    await use(page);
    // leave the page before the stand-ins above are taken away, so a demo
    // frame that's still loading can't slip a request out to the real app
    await page.goto("about:blank").catch(() => {});
  }, { auto: true }]
});

module.exports = { test, expect: base.expect };
