// The dark grain background (T-061): it draws where it should, and a still one stops drawing.
import { expect, test, type Page } from "@playwright/test";

const countDraws = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { draws: number };
    w.draws = 0;
    const draw = WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      w.draws += 1;
      draw.apply(this, args);
    };
  });
const draws = (page: Page) => page.evaluate(() => (window as unknown as { draws: number }).draws);

test("the front page glow moves", async ({ page }) => {
  await countDraws(page);
  await page.goto("/");
  await expect(page.locator(".hero .glow canvas")).toBeAttached();
  await page.waitForTimeout(1000);
  const before = await draws(page);
  // A machine with no GPU draws slowly, so the glow is judged by whether it keeps drawing over
  // time, not by a rate: a frozen glow never gets past the count it had.
  await expect.poll(() => draws(page), { timeout: 15000 }).toBeGreaterThan(before + 2);
});

test("for a visitor who asks for less motion the glow is drawn and then stays still", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await countDraws(page);
  await page.goto("/");
  await expect(page.locator(".hero .glow canvas")).toBeAttached();
  await page.waitForTimeout(1500);
  const before = await draws(page);
  expect(before).toBeGreaterThan(0);
  for (let x = 100; x < 600; x += 50) await page.mouse.move(x, 300);
  await page.waitForTimeout(1000);
  expect(await draws(page)).toBe(before);
});

test("the check start screen has its glow", async ({ page }) => {
  await page.goto("/check");
  await expect(page.locator(".check-glow canvas")).toBeAttached();
});

test("the whole front page heading is white on the glow", async ({ page }) => {
  await page.goto("/");
  for (const word of await page.locator(".hero h1 span").all()) {
    await expect(word).toHaveCSS("color", "rgb(255, 255, 255)");
  }
});
