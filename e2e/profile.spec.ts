// The profile card (D14, T-012): it fills in as answers land, and at the checkpoint it can be
// corrected without losing an answer.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { FULL_SCENARIOS, findBannedWording } from "../packages/engine/src/index";
import { answerAll, answerOne, begin, sheet } from "./answering";

const CHATBOT = FULL_SCENARIOS.find((s) => s.id === "H7")!;

test("the answers panel fills in as answers land, and a corrected name starts a new check", async ({
  page,
}) => {
  await page.goto("/check");
  await begin(page);
  await expect(sheet(page)).toBeVisible();
  const panel = page.getByRole("dialog", { name: "Your answers" });
  await page.getByRole("button", { name: /^Your answers/ }).click();
  await expect(panel).toContainText("Fills in as you answer.");
  await expect(panel).toContainText("Northstar Support Ltd");
  await page.keyboard.press("Escape");
  await answerOne(page, CHATBOT.facts);
  await page.getByRole("button", { name: /^Your answers/ }).click();
  await expect(panel.getByText("Uses AI", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");

  await answerAll(page, CHATBOT.facts);
  await expect(page.getByRole("heading", { name: "Check your answers" })).toBeVisible();
  await page.waitForTimeout(900);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);

  // A name is corrected on the start screen.
  for (let i = 0; i < 40 && !(await page.getByLabel("Company name").isVisible()); i += 1) {
    await page.getByRole("button", { name: "Back" }).click();
  }
  await page.getByLabel("Company name").fill("Northstar Care Ltd");
  await page.getByRole("button", { name: "Check this tool" }).click();
  await expect(sheet(page)).toBeVisible();
  await page.getByRole("button", { name: /^Your answers/ }).click();
  await expect(panel).toContainText("Northstar Care Ltd");
  // Another company name is another check: it starts empty.
  await expect(panel).toContainText("Fills in as you answer.");
});
