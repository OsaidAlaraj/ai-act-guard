import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { findBannedWording } from "../packages/engine/src/index";

test("the front page explains the tool, has one way in, and reaches the check", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Which EU AI Act rules apply to your AI tool?" }),
  ).toBeVisible();
  for (const name of ["How it works", "What you get", "Where the answers come from"]) {
    await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  }
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);

  await page.getByRole("link", { name: "Check your tool" }).click();
  await expect(page).toHaveURL(/\/check$/);
  await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
});

test("the front page fits a phone without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(wide).toBe(false);
  await expect(page.getByRole("link", { name: "Check your tool" })).toBeInViewport();
});
