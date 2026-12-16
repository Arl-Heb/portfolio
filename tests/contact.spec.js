// the contact form, against a mocked Formspree so no real email is sent
const { test, expect } = require("./fixtures");
const { openRoute, mockForm } = require("./helpers");

async function fill(page, email = "test@example.com") {
  await page.fill("#contactForm input[name=name]", "Test Person");
  await page.fill("#contactForm input[name=email]", email);
  await page.fill("#contactForm textarea", "Kia ora, this is a test.");
}

test.describe("contact form", () => {
  test("won't send with empty fields or a bad email", async ({ page }) => {
    let posts = 0;
    await mockForm(page, r => { posts++; r.fulfill({ status: 200, body: "{}" }); });
    await openRoute(page, "contact");
    await page.click("#contactForm button[type=submit], #contactForm button");
    expect(await page.locator("#contactForm :invalid").count()).toBeGreaterThan(0);
    await fill(page, "not-an-email");
    await page.click("#contactForm button");
    expect(await page.locator("#contactForm input[name=email]").evaluate(e => e.validity.valid)).toBe(false);
    expect(posts).toBe(0);
  });

  test("sends once, shows success and clears the form", async ({ page }) => {
    let posts = 0, body = "";
    await mockForm(page, async r => { posts++; body = r.request().postData() || ""; await new Promise(f => setTimeout(f, 1500)); r.fulfill({ status: 200, body: "{}" }); });
    await openRoute(page, "contact");
    await fill(page);
    const button = page.locator("#contactForm button");
    await button.click();
    // a second submit straight away (double Enter) must not send it again
    await page.evaluate(() => document.getElementById("contactForm").requestSubmit());
    await expect(page.locator("#contactForm")).toHaveAttribute("aria-busy", "true");
    await expect(page.locator(".form-note")).toHaveText(/sent/i);
    await expect(button).toHaveText(/Sent/);
    expect(posts).toBe(1);
    expect(body).toContain("Test Person");
    await expect(page.locator("#contactForm input[name=name]")).toHaveValue("");
    // nothing personal goes in the address bar
    expect(page.url()).not.toContain("example.com");
  });

  test("a sent message flies off as a bird and joins the flock in the coast drawing", async ({ page }) => {
    await mockForm(page, r => r.fulfill({ status: 200, body: "{}" }));
    await openRoute(page, "contact");
    await expect(page.locator('svg[data-vista="coast"]')).toHaveAttribute("data-built", "1");
    await fill(page);
    await page.locator("#contactForm button").click();
    // the flight is drawn on a layer over the page that can't be clicked or read out
    const layer = page.locator(".send-flight");
    await expect(layer).toHaveAttribute("aria-hidden", "true");
    expect(await layer.evaluate(e => getComputedStyle(e).pointerEvents)).toBe("none");
    // then it lands, the layer goes and the bird stays in the drawing
    await expect(page.locator('svg[data-vista="coast"] .sent-bird')).toHaveCount(1, { timeout: 6000 });
    await expect(layer).toHaveCount(0, { timeout: 6000 });
    // a failed send doesn't add one
    await mockForm(page, r => r.fulfill({ status: 500, body: "{}" }));
    await page.route(/^mailto:/, r => r.abort());
    await expect(page.locator("#contactForm button")).toBeEnabled({ timeout: 6000 });
    await fill(page);
    await page.locator("#contactForm button").click();
    await expect(page.locator(".form-note")).toHaveText(/didn't send/i);
    await expect(page.locator(".sent-bird")).toHaveCount(1);
  });

  test("with motion turned down the bird just joins the flock, no flight", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await mockForm(page, r => r.fulfill({ status: 200, body: "{}" }));
    await openRoute(page, "contact");
    await expect(page.locator('svg[data-vista="coast"]')).toHaveAttribute("data-built", "1");
    await fill(page);
    await page.locator("#contactForm button").click();
    await expect(page.locator(".form-note")).toHaveText(/sent/i);
    await expect(page.locator(".sent-bird")).toHaveCount(1);
    await expect(page.locator(".send-flight")).toHaveCount(0);
  });

  test("an email without a full domain is caught before sending", async ({ page }) => {
    let posts = 0;
    await mockForm(page, r => { posts++; r.fulfill({ status: 200, body: "{}" }); });
    await openRoute(page, "contact");
    await fill(page, "a@b");
    await page.locator("#contactForm button").click();
    expect(await page.locator("#contactForm input[name=email]").evaluate(e => e.validationMessage)).toMatch(/full email/i);
    expect(posts).toBe(0);
    // fixing it clears the message and it sends
    await page.fill("#contactForm input[name=email]", "test@example.com");
    await page.locator("#contactForm button").click();
    await expect(page.locator(".form-note")).toHaveText(/sent/i);
    expect(posts).toBe(1);
  });

  test("when Formspree turns a message down, its reason shows and the email app stays closed", async ({ page }) => {
    let mailApp = 0;
    await mockForm(page, r => r.fulfill({ status: 422, contentType: "application/json", body: JSON.stringify({ errors: [{ code: "TYPE_EMAIL", field: "email", message: "should be an email" }] }) }));
    await page.route(/^mailto:/, r => { mailApp++; r.abort(); });
    await openRoute(page, "contact");
    await fill(page);
    await page.locator("#contactForm button").click();
    await expect(page.locator(".form-note")).toHaveText(/didn't send: should be an email\. Please check/i);
    await expect(page.locator("#contactForm input[name=name]")).toHaveValue("Test Person");
    await expect(page.locator("#contactForm button")).toBeEnabled();
    expect(mailApp).toBe(0);
    await expect(page.locator(".sent-bird")).toHaveCount(0);
  });

  test("a failed send keeps what was typed and frees the button", async ({ page }) => {
    await mockForm(page, r => r.fulfill({ status: 500, body: "{}" }));
    await openRoute(page, "contact");
    await page.route(/^mailto:/, r => r.abort());
    await fill(page);
    await page.locator("#contactForm button").click();
    await expect(page.locator(".form-note")).toHaveText(/didn't send/i);
    await expect(page.locator("#contactForm input[name=name]")).toHaveValue("Test Person");
    await expect(page.locator("#contactForm button")).toBeEnabled();
    await expect(page.locator("#contactForm button")).toHaveText("Send message");
  });

  test("a send that hangs gives up after 15 seconds", async ({ page }) => {
    await page.clock.install();
    await mockForm(page, () => { /* never answers */ });
    await openRoute(page, "contact");
    await fill(page);
    await page.locator("#contactForm button").click();
    await expect(page.locator("#contactForm button")).toHaveText(/Sending/);
    await page.clock.fastForward(16_000);
    await expect(page.locator("#contactForm button")).toBeEnabled();
    await expect(page.locator("#contactForm textarea")).toHaveValue(/test/);
  });

  test("the hidden spam field stops a send", async ({ page }) => {
    let posts = 0;
    await mockForm(page, r => { posts++; r.fulfill({ status: 200, body: "{}" }); });
    await openRoute(page, "contact");
    await fill(page);
    await page.evaluate(() => { document.querySelector("[name=_gotcha]").value = "bot"; });
    await page.locator("#contactForm button").click();
    await page.waitForTimeout(500);
    expect(posts).toBe(0);
  });
});
