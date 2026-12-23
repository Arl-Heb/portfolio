// the before and after pictures you wipe between, on the car insurance case
// study: a lo-fi wireframe on top of the hi-fi design, with a line to drag
const { test, expect } = require("./fixtures");
const { openRoute } = require("./helpers");

const split = box => box.locator(".compare-frame").evaluate(el => parseFloat(el.style.getPropertyValue("--split")));

test.describe("before and after compare", () => {
  test("both pictures are the same size, so they line up", async ({ page }) => {
    await openRoute(page, "car-insurance");
    const boxes = page.locator(".cs-compare");
    await expect(boxes).toHaveCount(2);
    for (let i = 0; i < 2; i++) {
      const box = boxes.nth(i);
      await box.scrollIntoViewIfNeeded();
      // wait for both to arrive. (decode() alone isn't enough: in WebKit it
      // doesn't start a lazy picture loading, found by the WebKit run in CI)
      await expect.poll(() => box.locator("img").evaluateAll(imgs => imgs.every(img => img.complete && img.naturalWidth > 0))).toBe(true);
      const sizes = await box.locator("img").evaluateAll(imgs => imgs.map(img => [img.naturalWidth, img.naturalHeight, img.getAttribute("width"), img.getAttribute("height"), img.alt]));
      expect(sizes[0].slice(0, 2)).toEqual(sizes[1].slice(0, 2));
      // the sizes written in the page are the real ones, so nothing jumps as they load
      sizes.forEach(([w, h, attrW, attrH]) => expect([String(w), String(h)]).toEqual([attrW, attrH]));
      expect(sizes[0][4]).toMatch(/^Hi-fi: /);
      expect(sizes[1][4]).toMatch(/^Lo-fi: /);
    }
  });

  test("starts half and half, and the slider moves the line from the keyboard", async ({ page }) => {
    await openRoute(page, "car-insurance");
    const box = page.locator(".cs-compare").first();
    await box.scrollIntoViewIfNeeded();
    expect(await split(box)).toBe(50);
    const range = box.locator(".compare-range");
    await expect(range).toHaveAttribute("aria-label", /How much of the Lo-fi version to show/);
    await range.focus();
    await page.keyboard.press("ArrowRight");
    expect(await split(box)).toBe(51);
    await page.keyboard.press("Home");
    expect(await split(box)).toBe(0);
    // at 0 the lo-fi picture is cut away completely, at 100 it covers the hi-fi
    const clip = () => box.locator(".compare-before").evaluate(el => getComputedStyle(el).clipPath);
    expect(await clip()).toContain("100%");
    await page.keyboard.press("End");
    expect(await split(box)).toBe(100);
    expect(await clip()).toMatch(/inset\(0(px)? 0(%|px)? /);
  });

  test("dragging across the picture moves the line and doesn't open the image viewer", async ({ page }) => {
    await openRoute(page, "car-insurance");
    const box = page.locator(".cs-compare").first();
    await box.scrollIntoViewIfNeeded();
    const frame = await box.locator(".compare-frame").boundingBox();
    const y = frame.y + frame.height / 2;
    await page.mouse.move(frame.x + frame.width * 0.5, y);
    await page.mouse.down();
    await page.mouse.move(frame.x + frame.width * 0.2, y, { steps: 5 });
    await page.mouse.up();
    expect(await split(box)).toBe(20);
    await expect(box.locator(".compare-range")).toHaveValue("20");
    // a plain click jumps the line there
    await page.mouse.click(frame.x + frame.width * 0.8, y);
    expect(await split(box)).toBe(80);
    await expect(page.locator(".lightbox")).toHaveCount(0);
    // moving the mouse with no button held does nothing
    await page.mouse.move(frame.x + frame.width * 0.1, y);
    expect(await split(box)).toBe(80);
  });

  test("works by touch and fits a phone @mobile", async ({ page }) => {
    await openRoute(page, "car-insurance");
    const box = page.locator(".cs-compare").first();
    await box.scrollIntoViewIfNeeded();
    const frame = await box.locator(".compare-frame").boundingBox();
    await page.touchscreen.tap(frame.x + frame.width * 0.25, frame.y + frame.height / 2);
    expect(await split(box)).toBe(25);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    // up and down swipes on it still scroll the page
    expect(await box.locator(".compare-frame").evaluate(el => getComputedStyle(el).touchAction)).toBe("pan-y");
  });
  // the NZFTC case study wipes between the payroll screen as handed in and
  // after the overhaul. the two pictures have to be the same shape or the
  // screens won't line up
  test("the NZFTC before and after pictures load and are the same shape", async ({ page }) => {
    await openRoute(page, "nzftc");
    const box = page.locator(".cs-compare").first();
    await box.scrollIntoViewIfNeeded();
    await expect.poll(() => box.locator("img").evaluateAll(imgs => imgs.every(img => img.complete && img.naturalWidth > 0))).toBe(true);
    const sizes = await box.locator("img").evaluateAll(imgs => imgs.map(img => [img.naturalWidth / img.naturalHeight, img.getAttribute("width"), img.getAttribute("height"), img.alt]));
    expect(sizes).toHaveLength(2);
    expect(Math.abs(sizes[0][0] - sizes[1][0])).toBeLessThan(0.01);
    expect(sizes[0].slice(1, 3)).toEqual(sizes[1].slice(1, 3));
    expect(sizes.map(s => s[3].split(":")[0]).sort()).toEqual(["After", "Before"]);
    await expect(box.locator(".compare-range")).toHaveAttribute("aria-label", /Before/);
  });
});
