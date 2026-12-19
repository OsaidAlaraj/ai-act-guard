// The shared Keel parts (T-044), on the built app: the parts page and the result screen.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { findBannedWording } from "../packages/engine/src/index";

test("the parts page shows every part, with no axe violations and no banned wording", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/keel");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Sections" })).toBeVisible();
  await expect(page.getByRole("group", { name: "Rules by verdict" })).toContainText("apply");
  // One disc per rule in the tally equals the rows listed below it (derived, not a literal 14).
  const rows = await page.locator(".keel-panel li .keel-verdict").count();
  await expect(page.locator(".keel-tally-discs .keel-disc")).toHaveCount(rows);
  const tabs = page.getByRole("tab");
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
});
