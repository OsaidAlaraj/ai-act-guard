// A signed-in customer without driving the check: the first save makes the account, the mailed link opens it.
import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { FULL_SCENARIOS, runFull } from "../packages/engine/src/index";

// A check that goes to an expert opens a case in their queue, so this uses one that stays automatic.
const QUIET = FULL_SCENARIOS.find((s) => runFull(s.facts).result.review.level === "automatic")!;

export async function signInWithSavedReport(page: Page, email: string) {
  const saved = await page.request.post("/api/account/save", {
    data: {
      started: true,
      // The check's own id, as the check itself sends it, so a re-check replaces this report.
      check: randomUUID(),
      company: "Northstar Support Ltd",
      tool: "Support Assistant",
      order: runFull(QUIET.facts).questionsAsked,
      answers: QUIET.facts,
      email,
    },
  });
  expect(saved.ok()).toBe(true);
  const mail = await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`);
  const link = /http:\/\/localhost:\d+\/account\/open\?token=\S+/.exec(
    ((await mail.json()) as { text: string }).text,
  )![0];
  await page.goto(link);
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  await expect(page.getByRole("heading", { name: "Saved reports", level: 1 })).toBeVisible();
}
