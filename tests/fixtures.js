// every test gets these automatically: no real visitor stats. the site no
// longer loads anything from other sites, but older versions (eg main, for
// the visual comparison) did, so with OFFLINE=1 on a machine that can't
// reach the internet those files are served from local copies
const base = require("@playwright/test");
const fs = require("fs");

const test = base.test.extend({
  site: [async ({ page }, use) => {
    await page.route(/goatcounter\.com/, r => r.fulfill({ status: 204, body: "" }));
    if (process.env.OFFLINE) {
      if (process.env.THREE_LOCAL) {
        await page.route(/cdnjs\.cloudflare\.com\/.*three\.min\.js/, r => r.fulfill({ body: fs.readFileSync(process.env.THREE_LOCAL), contentType: "text/javascript", headers: { "Access-Control-Allow-Origin": "*" } }));
      }
      await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ body: "", contentType: "text/css" }));
    }
    await use(page);
  }, { auto: true }]
});

module.exports = { test, expect: base.expect };
