// The result screen's special cases, from the review of 2026-12-17 (J6, J10, J14).
import { expect, test } from "@playwright/test";
import { FULL_SCENARIOS } from "../packages/engine/src/index";
import { answerAll, begin, sheet } from "./answering";

const H1 = FULL_SCENARIOS.find((s) => s.id === "H1")!;
const show = "Looks right, show my result";

test("a tool with no AI is said not to be covered", async ({ page }) => {
  await page.goto("/check");
  await begin(page);
  await answerAll(page, { ...H1.facts, usesAi: "no" });
  await page.getByRole("button", { name: show }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "The AI Act does not cover Support Assistant",
  );
  await expect(page.getByRole("tab")).toHaveCount(0);
});

test("one open answer is named, and changing it returns to the result", async ({ page }) => {
  await page.goto("/check");
  await begin(page);
  await answerAll(page, { ...H1.facts, euLink: "unknown" });
  await page.getByRole("button", { name: show }).click();
  const blocked = page.getByRole("complementary", { name: "One open question" });
  await expect(blocked).toContainText("Duties when using a high-risk tool");
  await blocked.getByRole("button", { name: "Answer it" }).click();
  await sheet(page).locator('input[value="yes"]').check();
  await sheet(page).getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /^\d+ of \d+ rules apply to Support Assistant\.$/,
  );
  await expect(blocked).toHaveCount(0);

  // Starting over asks first, and keeps everything when the answer is no.
  await page.getByRole("button", { name: "Start over" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /^\d+ of \d+ rules apply to Support Assistant\.$/,
  );
});
