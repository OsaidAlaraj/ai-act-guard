// Track: a saved report made with an older law is marked on /account; checking again clears it.
import { expect, test } from "@playwright/test";
import { signInWithSavedReport } from "./account-session";

test("an unchanged report shows no notice; an older one does, and checking again clears it", async ({
  page,
}) => {
  await signInWithSavedReport(page, `ada-${Date.now()}@example.test`);
  await expect(
    page.getByText(/none of the rules, dates or articles it rests on has changed/),
  ).toBeVisible();
  await expect(page.getByText("Our legal content changed since you saved this")).toHaveCount(0);

  // Test mode only: make this customer's report look as if it was saved against 2026.09.
  const seeded = await page.request.post("/api/account/test-seed", {
    data: { version: "2026.09" },
  });
  expect(seeded.ok()).toBe(true);
  await page.goto("/account");
  await expect(page.getByText("Our legal content changed since you saved this")).toBeVisible();
  await expect(page.getByText(/not legal advice/i).first()).toBeVisible();

  await page.getByRole("button", { name: /^Check again Support Assistant/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/rules apply to/);
  await page.getByRole("button", { name: "Save this report" }).click();
  await expect(page.getByText(/Saved to your account/)).toBeVisible();
  await page.goto("/account");
  await expect(page.getByText("Our legal content changed since you saved this")).toHaveCount(0);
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
  await expect(page.getByText("Our legal content changed since you saved this")).toHaveCount(0);
});
