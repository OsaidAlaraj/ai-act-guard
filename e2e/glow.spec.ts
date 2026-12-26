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
  await expect(page.locator(".kh-hero .glow canvas")).toBeAttached();
  await page.waitForTimeout(1000);
  const before = await draws(page);
  await page.waitForTimeout(1000);
  expect(await draws(page)).toBeGreaterThan(before + 10);
});

test("the check screen glow stops drawing, also while the pointer moves", async ({ page }) => {
  await countDraws(page);
  await page.goto("/check");
  await expect(page.locator(".keel-stage .glow canvas")).toBeAttached();
  await page.waitForTimeout(1500);
  const before = await draws(page);
  expect(before).toBeGreaterThan(0);
  for (let x = 100; x < 600; x += 50) await page.mouse.move(x, 300);
  await page.waitForTimeout(1000);
  expect(await draws(page)).toBe(before);
});

test("the whole front page heading is white on the glow", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".kh-hero h1 em")).toHaveCSS("color", "rgb(255, 255, 255)");
});
