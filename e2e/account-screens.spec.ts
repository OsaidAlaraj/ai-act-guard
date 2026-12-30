// The customer account in the Brightline design: sign-in, the link pages, settings, the help list.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { findBannedWording } from "../packages/engine/src/index";
import { signInWithSavedReport as signIn } from "./account-session";

async function clean(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
}

test("sign-in: a bad address says so and focus goes to the field; a good one says check your email", async ({
  page,
}) => {
  await page.goto("/account");
  await expect(
    page.getByRole("heading", { name: "Your reports, your tools, one link." }),
  ).toBeVisible();
  await clean(page);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(
    page.getByText("Enter an email address, such as you@company.example."),
  ).toBeVisible();
  await expect(page.getByLabel("Your email")).toBeFocused();
  await page.getByLabel("Your email").fill(`new-${Date.now()}@example.test`);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Check your email." })).toBeFocused();
  await expect(page.getByText(/a sign-in link is on its way/)).toBeVisible();
});

test("the open and unsubscribe pages explain themselves, with and without a token", async ({
  page,
}) => {
  await page.goto("/account/open");
  await expect(page.getByRole("heading", { name: "This link is not complete." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ask for a new link" })).toBeVisible();
  await clean(page);
  await page.goto("/account/open?token=not-a-real-token");
  await expect(page.getByRole("heading", { name: "Open your reports" })).toBeVisible();
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  // A token that is wrong, used or run out ends on the sign-in page and says so.
  await expect(page.getByText("That link has been used or has run out.")).toBeVisible();

  await page.goto("/account/unsubscribe");
  await expect(page.getByRole("heading", { name: "This link is not complete." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Account settings" })).toBeVisible();
  await clean(page);
  await page.goto("/account/unsubscribe?token=not-a-real-token");
  await expect(page.getByRole("heading", { name: "Turn off email notices?" })).toBeVisible();
  await page.getByRole("button", { name: "Turn off these emails" }).click();
  await expect(page.getByRole("status").filter({ hasText: "now off" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Account settings" })).toBeVisible();
});

test("signed in: the sidebar, settings, an empty help list; signed out they send you to sign in", async ({
  page,
}) => {
  const email = `screens-${Date.now()}.with.a.rather.long.address@example.test`;
  await signIn(page, email);
  await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
  await clean(page);

  await page.getByRole("navigation", { name: "Your account" }).getByText("Help requests").click();
  await expect(page.getByRole("heading", { name: "Help requests", level: 1 })).toBeVisible();
  await expect(page.getByText("You have no help requests yet.")).toBeVisible();
  await clean(page);

  await page.goto("/account/settings");
  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
  await clean(page);
  // Delete asks first; Cancel keeps the account.
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.locator("dialog[open]").getByRole("button", { name: "Cancel" }).click();
  await page.goto("/account");
  await expect(page.getByText("Support Assistant at Northstar Support Ltd")).toBeVisible();

  // A report opened from the account is not offered for saving again (F-40).
  await page.getByRole("button", { name: /^Open Support Assistant/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/rules apply to/);
  await expect(page.getByText("Keep this report?")).toHaveCount(0);

  // Signing out ends it, and the pages behind it send the visitor to sign in.
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(
    page.getByRole("heading", { name: "Your reports, your tools, one link." }),
  ).toBeVisible();
  for (const path of ["/account/settings", "/account/help", "/account/tools"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/account$/);
  }
});
