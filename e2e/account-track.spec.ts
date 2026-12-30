// Track: a saved report made with an older law is marked on /account; checking again clears it.
import { expect, test, type Page } from "@playwright/test";
import { FULL_SCENARIOS, runFull } from "../packages/engine/src/index";
import { answerAll, begin } from "./answering";

// A check that goes to an expert opens a case in their queue, which the expert tests then trip over
// (H1 does). So this uses a scenario that stays automatic, as account.spec does.
const QUIET = FULL_SCENARIOS.find((s) => runFull(s.facts).result.review.level === "automatic")!;

async function signInWithSavedReport(page: Page, email: string) {
  await page.goto("/check");
  await begin(page);
  await answerAll(page, QUIET.facts);
  await page.getByRole("button", { name: "Looks right, show my result" }).click();
  await page.getByRole("button", { name: "Save to my account" }).click();
  await page.getByLabel("Your email, to open your reports later").fill(email);
  await page.getByRole("button", { name: "Save to my account" }).click();
  await expect(page.getByText("We sent a sign-in link")).toBeVisible();
  const mail = await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`);
  const link = /http:\/\/localhost:\d+\/account\/open\?token=\S+/.exec(
    ((await mail.json()) as { text: string }).text,
  )![0];
  await page.goto(link);
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
}

test("an unchanged report shows no notice; an older one does, and checking again clears it", async ({
  page,
}) => {
  await signInWithSavedReport(page, `ada-${Date.now()}@example.test`);
  await expect(
    page.getByText(/none of the rules, dates or articles it rests on has changed/),
  ).toBeVisible();
  await expect(
    page.getByText(/Made with legal content \S+; (today’s is|we have since)/),
  ).toHaveCount(0);

  // Test mode only: make this customer's report look as if it was saved against 2026.09.
  const seeded = await page.request.post("/api/account/test-seed", {
    data: { version: "2026.09" },
  });
  expect(seeded.ok()).toBe(true);
  await page.goto("/account");
  await expect(
    page.getByText(/Made with legal content \S+; (today’s is|we have since)/),
  ).toBeVisible();
  await page.locator("details.changes > summary").click();
  await expect(page.getByText(/not legal advice/i).first()).toBeVisible();

  await page
    .getByRole("button", { name: /^Check again the report about Support Assistant/ })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/rules apply to/);
  await page.getByRole("button", { name: "Save this report" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved to your account" })).toBeVisible();
  await page.goto("/account");
  await expect(
    page.getByText(/Made with legal content \S+; (today’s is|we have since)/),
  ).toHaveCount(0);
  await expect(
    page.getByText(/none of the rules, dates or articles it rests on has changed/),
  ).toBeVisible();
});

test("another customer sees nothing of it, and the seeding route is closed to a stranger", async ({
  page,
  request,
}) => {
  // Neighbour that must not fire: no session, no seeding.
  const stranger = await request.post("/api/account/test-seed", { data: { version: "2026.09" } });
  expect(stranger.status()).toBe(401);
  await signInWithSavedReport(page, `bob-${Date.now()}@example.test`);
  await expect(
    page.getByText(/Made with legal content \S+; (today’s is|we have since)/),
  ).toHaveCount(0);
});
