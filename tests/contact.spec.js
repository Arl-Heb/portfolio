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
