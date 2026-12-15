// The profile card (D14, T-012): it fills in as answers land, and at the checkpoint it can be
// corrected without losing an answer.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { FULL_SCENARIOS, findBannedWording } from "../packages/engine/src/index";
import { answerAll, answerOne, begin, sheet } from "./answering";

const CHATBOT = FULL_SCENARIOS.find((s) => s.id === "H7")!;

test("the profile card fills in, and is corrected at the checkpoint", async ({ page }) => {
  await page.goto("/check");
  await begin(page);
  const card = page.getByRole("complementary", { name: "Your profile" });
  await expect(card).toContainText("Fills in as you answer.");
  await expect(sheet(page)).toBeVisible();
  await answerOne(page, CHATBOT.facts);
  await expect(card.getByText("Uses AI", { exact: true })).toBeVisible();
  await expect(card.getByRole("button")).toHaveCount(0);

  await answerAll(page, CHATBOT.facts);
  await expect(card.getByRole("heading", { name: "Is this you?" })).toBeVisible();
  await page.waitForTimeout(900);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
  // Desktop: the check screen with its card needs no page scroll.
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight),
  ).toBeLessThanOrEqual(0);

  await card.getByRole("button", { name: "Edit names" }).click();
  await card.getByLabel("Company").fill("Northstar Care Ltd");
  await card.getByRole("button", { name: "Save names" }).click();
  await expect(card).toContainText("Northstar Care Ltd");
  await expect(page.getByRole("heading", { name: "Check your answers" })).toBeVisible();

  // Leaving the checkpoint with the form open closes it: it could not be saved elsewhere.
  await card.getByRole("button", { name: "Edit names" }).click();
  await card.getByRole("button", { name: "Edit Uses AI" }).click();
  await expect(card.getByRole("button", { name: "Save names" })).toHaveCount(0);
  await sheet(page).getByRole("button", { name: "Continue" }).click();
  await expect(card.getByRole("heading", { name: "Is this you?" })).toBeVisible();
  await expect(card.getByText("Yes, it uses AI")).toBeVisible();
});
