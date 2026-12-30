// The result screen's special cases, from the review of 2026-12-17 (J6, J10, J14).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { FULL_SCENARIOS } from "../packages/engine/src/index";
import { answerAll, begin, sheet, tick } from "./answering";

const H1 = FULL_SCENARIOS.find((s) => s.id === "H1")!;
const show = "Looks right, show my result";

test("a tool with no AI is said not to be covered", async ({ page }) => {
  await page.goto("/check");
  await begin(page);
  await answerAll(page, { ...H1.facts, usesAi: "no" });
  await page.getByRole("button", { name: show }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "The AI Act does not cover Support Assistant.",
  );
  // Only the report and the expert remain; there are no rules, to-dos or vendor list to show.
  await expect(page.getByRole("tab")).toHaveText(["Full report", "Ask a lawyer"]);
});

test("one open answer is named, and changing it returns to the result", async ({ page }) => {
  await page.goto("/check");
  await begin(page);
  await answerAll(page, { ...H1.facts, euLink: "unknown" });
  await page.getByRole("button", { name: show }).click();
  const blocked = page.getByRole("complementary", { name: "One open question" });
  await expect(blocked).toContainText("Duties when using a high-risk tool");
  await blocked.getByRole("button", { name: "Answer it" }).click();
  await tick(sheet(page), 'input[value="yes"]');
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

test("each to-do explains how to do it, and the vendor checklist keeps answers over a reload", async ({
  page,
}) => {
  test.setTimeout(180_000); // answers 16 questions, then two axe scans and a reload
  await page.goto("/check");
  await begin(page);
  await answerAll(page, H1.facts);
  await page.getByRole("button", { name: show }).click();

  await page.getByRole("tab", { name: /^To do/ }).click();
  const guide = page.locator(".todo-b details").filter({ hasText: "How to do this" }).first();
  await guide.locator("summary").click();
  await expect(guide.locator(".guide .hint")).toBeVisible();
  await expect(guide).toContainText("What to ask your vendor");
  await expect(page.getByRole("button", { name: /^Get help/ }).first()).toBeAttached();
  const found = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(found.violations.map((v) => v.id)).toEqual([]);

  await page.getByRole("tab", { name: /^Vendor checklist/ }).click();
  const first = page.locator(".vendor fieldset").first();
  await first.locator("label").first().click();
  await expect(first.locator("input:checked")).toHaveCount(1);
  const again = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(again.violations.map((v) => v.id)).toEqual([]);

  await page.reload();
  await page.getByRole("tab", { name: /^Vendor checklist/ }).click();
  await expect(page.locator(".vendor fieldset").first().locator("input:checked")).toHaveCount(1);
});

test("the dates download as a calendar file, and an open rule names its question", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto("/check");
  await begin(page);
  await answerAll(page, { ...H1.facts, publicSector: "unknown" });
  await page.getByRole("button", { name: show }).click();

  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name: "Add dates to calendar" }).click();
  const download = await waiting;
  expect(download.suggestedFilename()).toMatch(/^keel-.+-dates\.ics$/);
  const file = await readFile(await download.path(), "utf8");
  expect(file).toContain("BEGIN:VEVENT\r\n");
  expect(file).toContain("DTSTART;VALUE=DATE:20271202\r\n");

  await page.getByText("Questions that could settle some of these").click();
  const open = page.locator("details.settle");
  const found = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
    .analyze();
  expect(found.violations.map((v) => v.id)).toEqual([]);
  await open
    .getByRole("button", { name: /^Answer: / })
    .first()
    .click();
  await expect(sheet(page).locator('input[value="authority"]')).toBeAttached();
});
