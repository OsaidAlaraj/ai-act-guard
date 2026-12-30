// The shared Brightline parts, on the built app: the specimen page at /keel.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { FULL_SCENARIOS, findBannedWording, runFull } from "../packages/engine/src/index";

test("the parts page shows every part, with no axe violations and no banned wording", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/keel");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Each section the page names is on screen (derived from the page, so a new part is covered too).
  const sections = page.locator("main h2");
  expect(await sections.count()).toBeGreaterThan(5);
  for (const heading of await sections.all()) await expect(heading).toBeVisible();
  // One ring line per rule the engine decides (derived from the engine, not typed here).
  // The scope question is a sentence on the result, not a line of the ring.
  const rules = runFull(FULL_SCENARIOS[0]!.facts).result.obligations.filter(
    (o) => o.ruleId !== "2-scope",
  ).length;
  await expect(page.locator("svg.ring").first().locator("g.line")).toHaveCount(rules);
  const tabs = page.getByRole("tab");
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
});
