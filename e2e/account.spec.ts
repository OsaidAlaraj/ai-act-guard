// Accounts: save a report after seeing it, the PDF asks for an address, and the dashboard.
import { expect, test, type Page } from "@playwright/test";
import { FULL_SCENARIOS, runFull } from "../packages/engine/src/index";
import { answerAll, begin } from "./answering";

// A finished check that goes to an expert opens a case in their queue, and these tests would leave
// those cases behind for the expert tests to trip over. So they use a scenario that stays automatic.
const QUIET = FULL_SCENARIOS.find((s) => runFull(s.facts).result.review.level === "automatic")!;

async function toResult(page: Page) {
  await page.goto("/check");
  await begin(page);
  await answerAll(page, QUIET.facts);
  await page.getByRole("button", { name: "Looks right, show my result" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/rules apply to/);
}

test("the report shows first; going on without an account asks nothing more", async ({ page }) => {
  await toResult(page);
  const offer = page.getByText("Keep this report", { exact: true });
  await expect(offer).toBeVisible();
  await page.getByRole("button", { name: /^Not now/ }).click();
  await expect(offer).toHaveCount(0);
  // The PDF now downloads at once.
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).click();
  expect((await download).suggestedFilename()).toMatch(/^brightline-.+-report\.pdf$/);
});

test("the PDF asks for an email and can be had without one", async ({ page }) => {
  await toResult(page);
  await page.getByRole("button", { name: "Download PDF" }).click();
  await expect(page.getByLabel("Your email, so we can keep this report for you")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Just download" }).click();
  expect((await download).suggestedFilename()).toMatch(/^brightline-.+-report\.pdf$/);
});

test("a PDF asked for before the account status arrives still asks for the email first", async ({
  page,
}) => {
  // Regression: CI went red because the click beat the status reply and the PDF went out unasked.
  await page.route("**/api/account/status", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2500));
    await route.continue();
  });
  await toResult(page);
  await page.getByRole("button", { name: "Download PDF" }).click();
  await expect(page.getByLabel("Your email, so we can keep this report for you")).toBeVisible({
    timeout: 10_000,
  });
});

test("a saved report appears only after the emailed link is opened, and can be deleted", async ({
  page,
}) => {
  const email = `ada-${Date.now()}@example.test`;
  await toResult(page);
  await page.getByRole("button", { name: "Save to my account" }).click();
  await page.getByLabel("Your email, to open your reports later").fill(email);
  await page.getByRole("button", { name: "Save to my account" }).click();
  await expect(page.locator(".keep").filter({ hasText: "We sent a sign-in link" })).toBeVisible();

  // Typing an address is not enough: nothing is shown until the link is opened.
  await page.goto("/account");
  await expect(
    page.getByRole("heading", { name: "Your reports, your tools, one link." }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Support Assistant" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Send me a link" })).toBeVisible();

  const mail = await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`);
  const link = /http:\/\/localhost:\d+\/account\/open\?token=\S+/.exec(
    ((await mail.json()) as { text: string }).text,
  )![0];
  await page.goto(link);
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Support Assistant" })).toBeVisible();
  await expect(page.getByText(/^Northstar Support Ltd, saved /)).toBeVisible();

  // The link works once.
  await page.context().clearCookies();
  await page.goto(link);
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  await expect(page.getByText("That link has been used or has run out.")).toBeVisible();

  // Sign in again, open the report, then delete it and the account.
  await page.request.post("/api/account/sign-in", { data: { email } });
  const second = await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`);
  const again = /http:\/\/localhost:\d+\/account\/open\?token=\S+/.exec(
    ((await second.json()) as { text: string }).text,
  )![0];
  await page.goto(again);
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  await page.getByRole("button", { name: /^Open the report about Support Assistant/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/rules apply to/);

  await page.goto("/account");
  await page.getByRole("button", { name: /^Delete the report about Support Assistant/ }).click();
  await page.getByRole("button", { name: "Delete report" }).click();
  await expect(page.getByText("You have no saved reports yet.")).toBeVisible();
  await page.goto("/account/settings");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("button", { name: "Delete everything" }).click();
  await expect(page.getByText("Your account and its reports are deleted.")).toBeVisible();
});

test("an address nobody used before gets an account from the sign-in page, and it starts empty", async ({
  page,
}) => {
  const email = `newcomer-${Date.now()}@example.test`;
  await page.goto("/account");
  await expect(async () => {
    await page.getByLabel("Email").fill(email);
    await expect(page.getByLabel("Email")).toHaveValue(email);
  }).toPass();
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email.");
  const mail = await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`);
  const link = /http:\/\/localhost:\d+\/account\/open\?token=\S+/.exec(
    ((await mail.json()) as { text: string }).text,
  )![0];
  await page.goto(link);
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  await expect(page.getByText("You have no saved reports yet.")).toBeVisible();
});

test("the header on the front page shows 'Your account' once signed in, and 'Sign in' before", async ({
  page,
}) => {
  const email = `header-${Date.now()}@example.test`;
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Sign in" })).toBeVisible();
  await expect(header.getByRole("link", { name: "Your account" })).toHaveCount(0);
  // The check page has its own frame but the same answer: signed out, it says Sign in.
  await page.goto("/check");
  await expect(header.getByRole("link", { name: "Sign in" })).toBeVisible();
  await page.goto("/account");
  await expect(async () => {
    await page.getByLabel("Email").fill(email);
    await expect(page.getByLabel("Email")).toHaveValue(email);
  }).toPass();
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email.");
  const mail = await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`);
  const body = (await mail.json()) as { text: string; html?: string };
  expect(body.html).toContain("Open my account");
  const link = /http:\/\/localhost:\d+\/account\/open\?token=\S+/.exec(body.text)![0];
  await page.goto(link);
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  await expect(page.getByText("You have no saved reports yet.")).toBeVisible();
  for (const path of ["/", "/changelog", "/privacy", "/check"]) {
    await page.goto(path);
    await expect(header.getByRole("link", { name: "Your account" })).toBeVisible();
    await expect(header.getByRole("link", { name: "Sign in" })).toHaveCount(0);
  }
});
